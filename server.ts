import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import multer from 'multer';

type Role = 'STUDENT' | 'ADMIN' | 'STAFF';
type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
type SeverityLevel = 'MINOR' | 'MODERATE' | 'MAJOR' | 'EMERGENCY';
type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'REOPENED';
type NotificationType =
  | 'COMPLAINT_SUBMITTED'
  | 'COMPLAINT_ASSIGNED'
  | 'STATUS_UPDATED'
  | 'COMPLAINT_RESOLVED'
  | 'COMPLAINT_REOPENED';

interface UserRecord {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

interface StudentRecord {
  id: number;
  userId: number;
  studentRollNumber: string;
  department: string;
  academicYear: number;
  hostelBlock: string;
  roomNumber: string;
}

interface StaffRecord {
  id: number;
  userId: number;
  employeeCode: string;
  specialization: string;
  department: string;
  availabilityStatus: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
}

interface CategoryRecord {
  id: number;
  name: string;
  description: string;
  defaultPriority: Priority;
  slaHours: number;
  active: boolean;
}

interface ComplaintRecord {
  id: number;
  ticketCode: string;
  studentId: number | null;
  submittedByUserId?: number;
  categoryId: number;
  assignedStaffId: number | null;
  title: string;
  description: string;
  locationBuilding: string;
  roomOrArea: string;
  targetDepartment: string;
  severityLevel: SeverityLevel;
  suggestedPriority: Priority;
  priority: Priority;
  status: ComplaintStatus;
  attachmentUrl: string | null;
  resolutionRemarks: string | null;
  resolutionImageUrl: string | null;
  slaDueAt: string;
  assignedAt: string | null;
  resolvedAt: string | null;
  reopenedCount: number;
  createdAt: string;
  updatedAt: string;
}

interface HistoryRecord {
  id: number;
  complaintId: number;
  changedByUserId: number;
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  remarks: string;
  createdAt: string;
}

interface NotificationRecord {
  id: number;
  userId: number;
  complaintId: number | null;
  title: string;
  message: string;
  eventType: NotificationType;
  read: boolean;
  createdAt: string;
}

interface FeedbackRecord {
  id: number;
  complaintId: number;
  studentId: number | null;
  submittedByUserId?: number;
  rating: number;
  comments: string;
  createdAt: string;
}

interface AuthPayload {
  sub: string;
  userId: number;
  role: Role;
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const IS_AISTUDIO_SANDBOX = Boolean(process.env.CONTROL_PLANE_PORT || process.env.NGINX_PORT);
const SPRING_BOOT_URL =
  !IS_AISTUDIO_SANDBOX && process.env.CAMPUSFLOW_SPRING_URL ? process.env.CAMPUSFLOW_SPRING_URL.trim() : '';
const UPLOAD_DIR = path.resolve(process.env.FILE_UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(user: UserRecord): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload: AuthPayload = {
    sub: user.email,
    userId: user.id,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payloadB64}`)
    .digest('base64url');
  return `${header}.${payloadB64}.${signature}`;
}

function verifyToken(token: string): AuthPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payloadB64}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AuthPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

const demoHash = hashPassword('Password@123');

const db = {
  users: [
    { id: 1, fullName: 'Dr. Elena Vance', email: 'admin@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0101', role: 'ADMIN' as Role, active: true, createdAt: hoursAgo(400) },
    { id: 2, fullName: 'Aarav Sharma', email: 'student@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0102', role: 'STUDENT' as Role, active: true, createdAt: hoursAgo(320) },
    { id: 3, fullName: 'Maya Lin', email: 'maya.lin@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0103', role: 'STUDENT' as Role, active: true, createdAt: hoursAgo(280) },
    { id: 4, fullName: 'Marcus Reid', email: 'staff@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0104', role: 'STAFF' as Role, active: true, createdAt: hoursAgo(360) },
    { id: 5, fullName: 'Priya Nair', email: 'priya.staff@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0105', role: 'STAFF' as Role, active: true, createdAt: hoursAgo(340) },
    { id: 6, fullName: 'David Kowalski', email: 'david.staff@campusflow.edu', passwordHash: demoHash, phone: '+1-555-0106', role: 'STAFF' as Role, active: true, createdAt: hoursAgo(310) },
  ] as UserRecord[],
  students: [
    { id: 1, userId: 2, studentRollNumber: 'CS2024018', department: 'Computer Science & Engineering', academicYear: 3, hostelBlock: 'North Residence Hall B', roomNumber: 'B-304' },
    { id: 2, userId: 3, studentRollNumber: 'EE2023042', department: 'Electrical Engineering', academicYear: 4, hostelBlock: 'West Residence Hall A', roomNumber: 'A-212' },
  ] as StudentRecord[],
  staff: [
    { id: 1, userId: 4, employeeCode: 'EMP-IT-101', specialization: 'Network & Lab Systems', department: 'IT Infrastructure', availabilityStatus: 'AVAILABLE' },
    { id: 2, userId: 5, employeeCode: 'EMP-EL-104', specialization: 'Electrical & HVAC', department: 'Facilities Engineering', availabilityStatus: 'AVAILABLE' },
    { id: 3, userId: 6, employeeCode: 'EMP-PL-109', specialization: 'Plumbing & Civil Maintenance', department: 'Campus Maintenance', availabilityStatus: 'BUSY' },
  ] as StaffRecord[],
  categories: [
    { id: 1, name: 'Classroom Maintenance', description: 'Projectors, seating, whiteboards, doors, and acoustic panels', defaultPriority: 'MEDIUM', slaHours: 48, active: true },
    { id: 2, name: 'Wi-Fi Connectivity', description: 'Campus wireless access points, dead zones, and authentication drops', defaultPriority: 'HIGH', slaHours: 12, active: true },
    { id: 3, name: 'Computer Laboratory', description: 'Workstation hardware, lab software licenses, and peripherals', defaultPriority: 'HIGH', slaHours: 24, active: true },
    { id: 4, name: 'Electricity & Power', description: 'Power outages, tripped breakers, lighting circuits, and backup UPS', defaultPriority: 'CRITICAL', slaHours: 6, active: true },
    { id: 5, name: 'Water Supply', description: 'Drinking water dispensers, pipe leaks, and pressure issues', defaultPriority: 'CRITICAL', slaHours: 8, active: true },
    { id: 6, name: 'Hostel Maintenance', description: 'Dormitory furniture, locks, laundry machines, and corridor fixtures', defaultPriority: 'MEDIUM', slaHours: 36, active: true },
    { id: 7, name: 'Library Facilities', description: 'Reading room climate, study carrels, and digital catalog terminals', defaultPriority: 'LOW', slaHours: 72, active: true },
    { id: 8, name: 'Washroom Cleanliness', description: 'Sanitation, supplies replenishment, and drainage maintenance', defaultPriority: 'HIGH', slaHours: 12, active: true },
    { id: 9, name: 'Campus Transportation', description: 'Shuttle schedule disruptions, bus AC, and stop signage', defaultPriority: 'MEDIUM', slaHours: 24, active: true },
    { id: 10, name: 'Other Campus Issues', description: 'General campus grounds, pathways, and miscellaneous requests', defaultPriority: 'LOW', slaHours: 72, active: true },
  ] as CategoryRecord[],
  complaints: [
    {
      id: 1,
      ticketCode: 'CF-2026-1001',
      studentId: 1,
      categoryId: 2,
      assignedStaffId: 1,
      title: 'Packet loss and frequent drops on 3rd floor Wi-Fi',
      description: 'Eduroam access point AP-CS-302 drops connections every 10 minutes during lectures.',
      locationBuilding: 'Academic Block A',
      roomOrArea: 'Room 302',
      targetDepartment: 'IT Infrastructure',
      severityLevel: 'MAJOR',
      suggestedPriority: 'HIGH',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      attachmentUrl: null,
      resolutionRemarks: null,
      resolutionImageUrl: null,
      slaDueAt: hoursFromNow(6),
      assignedAt: hoursAgo(4),
      resolvedAt: null,
      reopenedCount: 0,
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2),
    },
    {
      id: 2,
      ticketCode: 'CF-2026-1002',
      studentId: 2,
      categoryId: 4,
      assignedStaffId: 2,
      title: 'Breaker tripping in High-Voltage Lab B',
      description: 'Main lighting and bench outlets on the east row trip whenever two oscilloscopes run concurrently.',
      locationBuilding: 'Engineering Annex',
      roomOrArea: 'Lab 104',
      targetDepartment: 'Facilities Engineering',
      severityLevel: 'EMERGENCY',
      suggestedPriority: 'CRITICAL',
      priority: 'CRITICAL',
      status: 'ASSIGNED',
      attachmentUrl: null,
      resolutionRemarks: null,
      resolutionImageUrl: null,
      slaDueAt: hoursAgo(2),
      assignedAt: hoursAgo(5),
      resolvedAt: null,
      reopenedCount: 0,
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(5),
    },
    {
      id: 3,
      ticketCode: 'CF-2026-1003',
      studentId: 1,
      categoryId: 3,
      assignedStaffId: 1,
      title: 'Six workstations unable to mount network home drives',
      description: 'Terminals 12 through 17 in Systems Lab 2 fail with NFS timeout after login.',
      locationBuilding: 'Innovation Center',
      roomOrArea: 'Systems Lab 2',
      targetDepartment: 'IT Infrastructure',
      severityLevel: 'MODERATE',
      suggestedPriority: 'HIGH',
      priority: 'HIGH',
      status: 'RESOLVED',
      attachmentUrl: null,
      resolutionRemarks: 'Restored VLAN 40 routing and verified all 6 workstations mount cleanly.',
      resolutionImageUrl: null,
      slaDueAt: hoursFromNow(12),
      assignedAt: hoursAgo(22),
      resolvedAt: hoursAgo(14),
      reopenedCount: 0,
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(14),
    },
    {
      id: 4,
      ticketCode: 'CF-2026-1004',
      studentId: 2,
      categoryId: 5,
      assignedStaffId: null,
      title: 'Low water pressure on 2nd floor water cooler',
      description: 'Water dispenser near the West Hall stairwell dispenses at a trickle since yesterday evening.',
      locationBuilding: 'West Residence Hall A',
      roomOrArea: '2nd Floor Corridor',
      targetDepartment: 'Campus Maintenance',
      severityLevel: 'MAJOR',
      suggestedPriority: 'CRITICAL',
      priority: 'HIGH',
      status: 'SUBMITTED',
      attachmentUrl: null,
      resolutionRemarks: null,
      resolutionImageUrl: null,
      slaDueAt: hoursFromNow(5),
      assignedAt: null,
      resolvedAt: null,
      reopenedCount: 0,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
    {
      id: 5,
      ticketCode: 'CF-2026-1005',
      studentId: 1,
      categoryId: 1,
      assignedStaffId: null,
      title: 'Ceiling projector HDMI input flickering in Lecture Hall 4',
      description: 'HDMI cable at podium loses signal intermittently during slide transitions.',
      locationBuilding: 'Academic Block B',
      roomOrArea: 'Lecture Hall 4',
      targetDepartment: 'Facilities Engineering',
      severityLevel: 'MODERATE',
      suggestedPriority: 'MEDIUM',
      priority: 'MEDIUM',
      status: 'UNDER_REVIEW',
      attachmentUrl: null,
      resolutionRemarks: null,
      resolutionImageUrl: null,
      slaDueAt: hoursFromNow(36),
      assignedAt: null,
      resolvedAt: null,
      reopenedCount: 0,
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(10),
    },
    {
      id: 6,
      ticketCode: 'CF-2026-1006',
      studentId: 1,
      categoryId: 8,
      assignedStaffId: 3,
      title: 'Blocked sink drain in North Hall washroom',
      description: 'Left basin in ground floor washroom drains very slowly.',
      locationBuilding: 'North Residence Hall B',
      roomOrArea: 'Ground Floor West',
      targetDepartment: 'Campus Maintenance',
      severityLevel: 'MODERATE',
      suggestedPriority: 'HIGH',
      priority: 'HIGH',
      status: 'RESOLVED',
      attachmentUrl: null,
      resolutionRemarks: 'Cleared P-trap obstruction and tested continuous drainage flow.',
      resolutionImageUrl: null,
      slaDueAt: hoursAgo(40),
      assignedAt: hoursAgo(50),
      resolvedAt: hoursAgo(44),
      reopenedCount: 0,
      createdAt: hoursAgo(54),
      updatedAt: hoursAgo(44),
    },
    {
      id: 7,
      ticketCode: 'CF-2026-1007',
      studentId: 1,
      categoryId: 3,
      assignedStaffId: null,
      title: 'Compiler toolchain license error in CSE Lab 3',
      description: 'Lab workstations 04 through 11 fail to authenticate with the department license server during practical sessions.',
      locationBuilding: 'Innovation Center',
      roomOrArea: 'CSE Lab 3',
      targetDepartment: 'IT Infrastructure',
      severityLevel: 'MAJOR',
      suggestedPriority: 'HIGH',
      priority: 'HIGH',
      status: 'SUBMITTED',
      attachmentUrl: null,
      resolutionRemarks: null,
      resolutionImageUrl: null,
      slaDueAt: hoursFromNow(18),
      assignedAt: null,
      resolvedAt: null,
      reopenedCount: 0,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
  ] as ComplaintRecord[],
  history: [
    { id: 1, complaintId: 1, changedByUserId: 2, previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Complaint submitted by student.', createdAt: hoursAgo(6) },
    { id: 2, complaintId: 1, changedByUserId: 1, previousStatus: 'SUBMITTED', newStatus: 'ASSIGNED', remarks: 'Assigned to Marcus Reid (IT Infrastructure).', createdAt: hoursAgo(4) },
    { id: 3, complaintId: 1, changedByUserId: 4, previousStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', remarks: 'Inspecting ceiling access point logs and switch diagnostics.', createdAt: hoursAgo(2) },
    { id: 4, complaintId: 2, changedByUserId: 3, previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Complaint submitted by student.', createdAt: hoursAgo(9) },
    { id: 5, complaintId: 2, changedByUserId: 1, previousStatus: 'SUBMITTED', newStatus: 'ASSIGNED', remarks: 'Escalated to Priya Nair for immediate breaker check.', createdAt: hoursAgo(5) },
    { id: 6, complaintId: 3, changedByUserId: 2, previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Complaint submitted by student.', createdAt: hoursAgo(26) },
    { id: 7, complaintId: 3, changedByUserId: 1, previousStatus: 'SUBMITTED', newStatus: 'ASSIGNED', remarks: 'Assigned to Marcus Reid.', createdAt: hoursAgo(22) },
    { id: 8, complaintId: 3, changedByUserId: 4, previousStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', remarks: 'Updating NIC firmware and NFS mount flags.', createdAt: hoursAgo(18) },
    { id: 9, complaintId: 3, changedByUserId: 4, previousStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', remarks: 'Restored VLAN 40 routing and verified all 6 workstations mount cleanly.', createdAt: hoursAgo(14) },
    { id: 10, complaintId: 6, changedByUserId: 2, previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Complaint submitted by student.', createdAt: hoursAgo(54) },
    { id: 11, complaintId: 6, changedByUserId: 3, previousStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', remarks: 'Cleared P-trap obstruction and tested continuous drainage flow.', createdAt: hoursAgo(44) },
  ] as HistoryRecord[],
  notifications: [
    { id: 1, userId: 2, complaintId: 1, title: 'Complaint In Progress', message: 'Marcus Reid started working on CF-2026-1001 (Packet loss on 3rd floor Wi-Fi).', eventType: 'STATUS_UPDATED', read: false, createdAt: hoursAgo(2) },
    { id: 2, userId: 2, complaintId: 3, title: 'Complaint Resolved', message: 'CF-2026-1003 has been marked RESOLVED. Please share your feedback.', eventType: 'COMPLAINT_RESOLVED', read: false, createdAt: hoursAgo(14) },
    { id: 3, userId: 4, complaintId: 1, title: 'New Assignment', message: 'You have been assigned ticket CF-2026-1001 in Academic Block A.', eventType: 'COMPLAINT_ASSIGNED', read: true, createdAt: hoursAgo(4) },
    { id: 4, userId: 5, complaintId: 2, title: 'Urgent Assignment', message: 'Critical ticket CF-2026-1002 assigned in Engineering Annex.', eventType: 'COMPLAINT_ASSIGNED', read: false, createdAt: hoursAgo(5) },
  ] as NotificationRecord[],
  feedback: [
    { id: 1, complaintId: 3, studentId: 1, rating: 5, comments: 'Workstations were back online before our afternoon operating systems lab. Fast turnaround.', createdAt: hoursAgo(10) },
    { id: 2, complaintId: 6, studentId: 1, rating: 4, comments: 'Drainage works properly now. Appreciated the quick response.', createdAt: hoursAgo(36) },
  ] as FeedbackRecord[],
};

function nextId(arr: { id: number }[]): number {
  return arr.length === 0 ? 1 : Math.max(...arr.map((x) => x.id)) + 1;
}

function suggestPriority(cat: CategoryRecord, severity: SeverityLevel): Priority {
  const base = cat.defaultPriority;
  if (severity === 'EMERGENCY') return 'CRITICAL';
  if (severity === 'MAJOR') return base === 'CRITICAL' || base === 'HIGH' ? 'CRITICAL' : 'HIGH';
  if (severity === 'MINOR') return base === 'CRITICAL' ? 'HIGH' : 'LOW';
  return base;
}

function defaultDepartmentForCategory(categoryName: string, fallbackDept: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes('wi-fi') || lower.includes('computer')) return 'IT Infrastructure';
  if (lower.includes('electric') || lower.includes('classroom') || lower.includes('library')) return 'Facilities Engineering';
  if (lower.includes('hostel')) return 'Hostel Operations';
  if (lower.includes('transport')) return 'Transport & Logistics';
  if (lower.includes('water') || lower.includes('washroom')) return 'Campus Maintenance';
  return fallbackDept || 'Campus Maintenance';
}

function getComplaintReporterUser(c: ComplaintRecord): UserRecord | undefined {
  if (c.submittedByUserId) {
    return db.users.find((u) => u.id === c.submittedByUserId);
  }
  if (c.studentId) {
    const student = db.students.find((s) => s.id === c.studentId);
    if (student) return db.users.find((u) => u.id === student.userId);
  }
  return undefined;
}

function isComplaintInStaffDepartment(c: ComplaintRecord, staff: StaffRecord): boolean {
  const dept = (staff.department || '').trim().toLowerCase();
  if (!dept) return false;
  if ((c.targetDepartment || '').trim().toLowerCase() === dept) return true;
  if (c.studentId) {
    const student = db.students.find((s) => s.id === c.studentId);
    if (student && student.department.trim().toLowerCase() === dept) return true;
  }
  if (c.submittedByUserId) {
    const reporterStaff = db.staff.find((s) => s.userId === c.submittedByUserId);
    if (reporterStaff && reporterStaff.department.trim().toLowerCase() === dept) return true;
  }
  if (c.assignedStaffId) {
    const assigned = db.staff.find((s) => s.id === c.assignedStaffId);
    if (assigned && assigned.department.trim().toLowerCase() === dept) return true;
  }
  return false;
}

function serializeComplaint(c: ComplaintRecord, includeDetails = false) {
  const student = c.studentId ? db.students.find((s) => s.id === c.studentId) : undefined;
  const reporterUser = getComplaintReporterUser(c);
  const reporterStaff =
    !student && reporterUser ? db.staff.find((st) => st.userId === reporterUser.id) : undefined;
  const cat = db.categories.find((ct) => ct.id === c.categoryId);
  const staff = c.assignedStaffId ? db.staff.find((st) => st.id === c.assignedStaffId) : undefined;
  const staffUser = staff ? db.users.find((u) => u.id === staff.userId) : undefined;

  const resolutionDurationMinutes =
    c.resolvedAt && c.createdAt
      ? Math.max(1, Math.round((new Date(c.resolvedAt).getTime() - new Date(c.createdAt).getTime()) / 60000))
      : null;

  const terminal = c.status === 'RESOLVED' || c.status === 'REJECTED';
  const overdue = !terminal && Date.now() > new Date(c.slaDueAt).getTime();

  const fb = db.feedback.find((f) => f.complaintId === c.id);

  const studentDept = student?.department || reporterStaff?.department || 'Staff Operations';

  return {
    ...c,
    targetDepartment: c.targetDepartment || studentDept || 'Campus Maintenance',
    categoryName: cat?.name || 'Unknown',
    studentName: reporterUser?.fullName || 'Campus Member',
    studentRollNumber: student?.studentRollNumber || reporterStaff?.employeeCode || reporterUser?.role || '',
    studentDepartment: studentDept,
    submittedByUserId: reporterUser?.id ?? null,
    submittedByName: reporterUser?.fullName || 'Campus Member',
    submittedByRole: reporterUser?.role || 'STUDENT',
    assignedStaffName: staffUser?.fullName || null,
    assignedStaffSpecialization: staff?.specialization || null,
    assignedStaffDepartment: staff?.department || null,
    resolutionDurationMinutes,
    overdue,
    feedback: fb ? { id: fb.id, rating: fb.rating, comments: fb.comments, createdAt: fb.createdAt } : null,
    history: includeDetails
      ? db.history
          .filter((h) => h.complaintId === c.id)
          .map((h) => {
            const actor = db.users.find((u) => u.id === h.changedByUserId);
            return {
              id: h.id,
              previousStatus: h.previousStatus,
              newStatus: h.newStatus,
              remarks: h.remarks,
              changedByName: actor?.fullName || 'System',
              changedByRole: actor?.role || 'ADMIN',
              createdAt: h.createdAt,
            };
          })
      : undefined,
  };
}

function addNotification(userId: number, complaintId: number | null, title: string, message: string, eventType: NotificationType) {
  db.notifications.unshift({
    id: nextId(db.notifications),
    userId,
    complaintId,
    title,
    message,
    eventType,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function requireAuth(roles?: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    const payload = verifyToken(header.slice(7));
    if (!payload) {
      res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
      return;
    }
    const user = db.users.find((u) => u.id === payload.userId);
    if (!user || !user.active) {
      res.status(403).json({ success: false, message: 'Account is disabled or unavailable.' });
      return;
    }
    if (roles && !roles.includes(user.role)) {
      res.status(403).json({ success: false, message: 'You do not have permission for this resource.' });
      return;
    }
    req.auth = payload;
    next();
  };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype.toLowerCase())) {
      cb(new Error('Only JPG, PNG, and WEBP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Health check endpoint for container / Render health probes
  app.get('/healthz', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Streaming reverse proxy to live Java Spring Boot backend when CAMPUSFLOW_SPRING_URL is set.
  // Mounted BEFORE express.json() so multipart/form-data file uploads and raw request streams
  // (plus binary image download responses) pass through intact with exact Content-Type boundaries.
  if (SPRING_BOOT_URL) {
    const upstreamBase = new URL(SPRING_BOOT_URL.replace(/\/$/, ''));
    const client = upstreamBase.protocol === 'https:' ? https : http;
    const hopByHopHeaders = new Set([
      'connection',
      'keep-alive',
      'proxy-authenticate',
      'proxy-authorization',
      'te',
      'trailer',
      'transfer-encoding',
      'upgrade',
      'host',
    ]);

    app.use('/api', (req: Request, res: Response) => {
      const targetPath = `/api${req.url}`;
      const forwardHeaders: http.OutgoingHttpHeaders = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (value === undefined) continue;
        if (hopByHopHeaders.has(key.toLowerCase())) continue;
        forwardHeaders[key] = value;
      }
      forwardHeaders.host = upstreamBase.host;
      if (req.headers.host) {
        forwardHeaders['x-forwarded-host'] = req.headers.host;
      }
      forwardHeaders['x-forwarded-proto'] = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      if (req.ip) {
        forwardHeaders['x-forwarded-for'] = req.headers['x-forwarded-for']
          ? `${req.headers['x-forwarded-for']}, ${req.ip}`
          : req.ip;
      }

      const proxyReq = client.request(
        {
          protocol: upstreamBase.protocol,
          hostname: upstreamBase.hostname,
          port: upstreamBase.port || (upstreamBase.protocol === 'https:' ? 443 : 80),
          path: targetPath,
          method: req.method,
          headers: forwardHeaders,
        },
        (proxyRes) => {
          const responseHeaders: http.OutgoingHttpHeaders = {};
          for (const [key, value] of Object.entries(proxyRes.headers)) {
            if (value === undefined) continue;
            if (hopByHopHeaders.has(key.toLowerCase())) continue;
            responseHeaders[key] = value;
          }
          res.writeHead(proxyRes.statusCode || 502, responseHeaders);
          proxyRes.pipe(res);
        }
      );

      proxyReq.on('error', () => {
        if (!res.headersSent) {
          res.status(502).json({ success: false, message: 'Unable to reach Spring Boot backend.' });
        } else {
          res.end();
        }
      });

      req.on('aborted', () => {
        proxyReq.destroy();
      });

      req.pipe(proxyReq);
    });
  } else {
    app.use(express.json({ limit: '2mb' }));
    // Preview-mode API mirror matching the exact Spring Boot REST contract
    app.post('/api/auth/register', (req, res) => {
      const { fullName, email, password, phone, studentRollNumber, department, academicYear, hostelBlock, roomNumber } = req.body || {};
      if (!fullName || !email || !password || password.length < 8 || !studentRollNumber || !department || !academicYear) {
        res.status(400).json({ success: false, message: 'Please complete all required registration fields (password min 8 chars).' });
        return;
      }
      const normEmail = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
        res.status(400).json({ success: false, message: 'An account with this email already exists.' });
        return;
      }
      const normRoll = String(studentRollNumber).trim().toUpperCase();
      if (db.students.some((s) => s.studentRollNumber.toUpperCase() === normRoll)) {
        res.status(400).json({ success: false, message: 'A student with this roll number is already registered.' });
        return;
      }

      const user: UserRecord = {
        id: nextId(db.users),
        fullName: String(fullName).trim(),
        email: normEmail,
        passwordHash: hashPassword(String(password)),
        phone: String(phone || ''),
        role: 'STUDENT',
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      db.students.push({
        id: nextId(db.students),
        userId: user.id,
        studentRollNumber: normRoll,
        department: String(department).trim(),
        academicYear: Number(academicYear),
        hostelBlock: String(hostelBlock || ''),
        roomNumber: String(roomNumber || ''),
      });
      const token = signToken(user);
      res.status(201).json({
        success: true,
        message: 'Student account registered successfully.',
        data: { token, userId: user.id, fullName: user.fullName, email: user.email, role: user.role },
      });
    });

    app.post('/api/auth/login', (req, res) => {
      const { email, password } = req.body || {};
      const user = db.users.find((u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase());
      if (!user || !verifyPassword(String(password || ''), user.passwordHash)) {
        res.status(401).json({ success: false, message: 'Invalid email or password.' });
        return;
      }
      if (!user.active) {
        res.status(403).json({ success: false, message: 'This account has been deactivated by an administrator.' });
        return;
      }
      const token = signToken(user);
      res.json({
        success: true,
        message: 'Login successful.',
        data: { token, userId: user.id, fullName: user.fullName, email: user.email, role: user.role },
      });
    });

    app.get('/api/categories', (_req, res) => {
      res.json({ success: true, message: 'Categories loaded.', data: db.categories });
    });

    app.post('/api/files/upload', requireAuth(), (req, res) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ success: false, message: err.message || 'Upload failed.' });
          return;
        }
        if (!req.file) {
          res.status(400).json({ success: false, message: 'No image file provided.' });
          return;
        }
        res.json({ success: true, message: 'Image uploaded.', data: { url: `/api/files/${req.file.filename}` } });
      });
    });

    app.get('/api/files/:filename', (req, res) => {
      const safeName = path.basename(req.params.filename);
      const target = path.resolve(UPLOAD_DIR, safeName);
      if (!target.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(target)) {
        res.status(404).json({ success: false, message: 'File not found.' });
        return;
      }
      res.sendFile(target);
    });

    app.get('/api/students/profile', requireAuth(['STUDENT']), (req: AuthedRequest, res) => {
      const student = db.students.find((s) => s.userId === req.auth!.userId);
      const user = db.users.find((u) => u.id === req.auth!.userId);
      if (!student || !user) {
        res.status(404).json({ success: false, message: 'Student profile not found.' });
        return;
      }
      res.json({
        success: true,
        message: 'Profile loaded.',
        data: {
          id: student.id,
          userId: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          studentRollNumber: student.studentRollNumber,
          department: student.department,
          academicYear: student.academicYear,
          hostelBlock: student.hostelBlock,
          roomNumber: student.roomNumber,
        },
      });
    });

    app.put('/api/students/profile', requireAuth(['STUDENT']), (req: AuthedRequest, res) => {
      const student = db.students.find((s) => s.userId === req.auth!.userId);
      const user = db.users.find((u) => u.id === req.auth!.userId);
      if (!student || !user) {
        res.status(404).json({ success: false, message: 'Student profile not found.' });
        return;
      }
      const { fullName, phone, department, academicYear, hostelBlock, roomNumber } = req.body || {};
      if (!fullName || !department || !academicYear) {
        res.status(400).json({ success: false, message: 'Full name, department, and year are required.' });
        return;
      }
      user.fullName = String(fullName).trim();
      user.phone = String(phone || '');
      student.department = String(department).trim();
      student.academicYear = Number(academicYear);
      student.hostelBlock = String(hostelBlock || '');
      student.roomNumber = String(roomNumber || '');
      res.json({
        success: true,
        message: 'Profile updated.',
        data: {
          id: student.id,
          userId: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          studentRollNumber: student.studentRollNumber,
          department: student.department,
          academicYear: student.academicYear,
          hostelBlock: student.hostelBlock,
          roomNumber: student.roomNumber,
        },
      });
    });

    app.get('/api/complaints/check-duplicates', requireAuth(['STUDENT', 'STAFF']), (req, res) => {
      const categoryId = Number(req.query.categoryId);
      const locationBuilding = String(req.query.locationBuilding || '').trim().toLowerCase();
      if (!categoryId || !locationBuilding) {
        res.json({ success: true, message: 'Duplicate check completed.', data: [] });
        return;
      }
      const sevenDaysAgo = Date.now() - 7 * 24 * 3600_000;
      const matches = db.complaints
        .filter(
          (c) =>
            c.categoryId === categoryId &&
            c.locationBuilding.toLowerCase() === locationBuilding &&
            c.status !== 'RESOLVED' &&
            c.status !== 'REJECTED' &&
            new Date(c.createdAt).getTime() >= sevenDaysAgo
        )
        .map((c) => ({
          id: c.id,
          ticketCode: c.ticketCode,
          title: c.title,
          status: c.status,
          createdAt: c.createdAt,
        }));
      res.json({ success: true, message: 'Duplicate check completed.', data: matches });
    });

    app.post('/api/complaints', requireAuth(['STUDENT', 'STAFF']), (req: AuthedRequest, res) => {
      const actor = db.users.find((u) => u.id === req.auth!.userId);
      if (!actor) {
        res.status(404).json({ success: false, message: 'User account not found.' });
        return;
      }
      const student = req.auth!.role === 'STUDENT' ? db.students.find((s) => s.userId === req.auth!.userId) : undefined;
      const staffReporter = req.auth!.role === 'STAFF' ? db.staff.find((s) => s.userId === req.auth!.userId) : undefined;
      if (req.auth!.role === 'STUDENT' && !student) {
        res.status(404).json({ success: false, message: 'Student profile not found.' });
        return;
      }
      if (req.auth!.role === 'STAFF' && !staffReporter) {
        res.status(404).json({ success: false, message: 'Staff profile not found.' });
        return;
      }

      const {
        categoryId,
        title,
        description,
        locationBuilding,
        roomOrArea,
        targetDepartment,
        assignedStaffId,
        severityLevel,
        priority,
        attachmentUrl,
      } = req.body || {};
      const cat = db.categories.find((c) => c.id === Number(categoryId));
      if (!cat) {
        res.status(404).json({ success: false, message: 'Category not found.' });
        return;
      }
      if (!title || String(title).trim().length < 5 || !description || String(description).trim().length < 10 || !locationBuilding) {
        res.status(400).json({ success: false, message: 'Provide a descriptive title, detailed description (10+ chars), and building.' });
        return;
      }

      const reporterDept = student?.department || staffReporter?.department || 'Campus Maintenance';
      const resolvedTargetDept =
        targetDepartment && String(targetDepartment).trim()
          ? String(targetDepartment).trim()
          : defaultDepartmentForCategory(cat.name, reporterDept);

      let initialStaff: StaffRecord | undefined;
      if (req.auth!.role === 'STAFF' && assignedStaffId) {
        initialStaff = db.staff.find((s) => s.id === Number(assignedStaffId));
        if (!initialStaff) {
          res.status(404).json({ success: false, message: 'Selected staff member not found.' });
          return;
        }
      }

      const sev: SeverityLevel = (['MINOR', 'MODERATE', 'MAJOR', 'EMERGENCY'].includes(severityLevel) ? severityLevel : 'MODERATE') as SeverityLevel;
      const suggested = suggestPriority(cat, sev);
      const finalPriority: Priority = (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority) ? priority : suggested) as Priority;
      const id = nextId(db.complaints);
      const now = new Date().toISOString();
      const complaint: ComplaintRecord = {
        id,
        ticketCode: `CF-2026-${1000 + id}`,
        studentId: student ? student.id : null,
        submittedByUserId: actor.id,
        categoryId: cat.id,
        assignedStaffId: initialStaff ? initialStaff.id : null,
        title: String(title).trim(),
        description: String(description).trim(),
        locationBuilding: String(locationBuilding).trim(),
        roomOrArea: String(roomOrArea || ''),
        targetDepartment: resolvedTargetDept,
        severityLevel: sev,
        suggestedPriority: suggested,
        priority: finalPriority,
        status: initialStaff ? 'ASSIGNED' : 'SUBMITTED',
        attachmentUrl: attachmentUrl || null,
        resolutionRemarks: null,
        resolutionImageUrl: null,
        slaDueAt: hoursFromNow(cat.slaHours),
        assignedAt: initialStaff ? now : null,
        resolvedAt: null,
        reopenedCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      db.complaints.unshift(complaint);

      const initialStaffUser = initialStaff ? db.users.find((u) => u.id === initialStaff!.userId) : undefined;
      const submitterLabel = req.auth!.role === 'STAFF' ? 'staff member' : 'student';
      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: null,
        newStatus: complaint.status,
        remarks: initialStaffUser
          ? `Complaint submitted by ${submitterLabel} for ${resolvedTargetDept} and assigned to ${initialStaffUser.fullName}.`
          : `Complaint submitted by ${submitterLabel} for ${resolvedTargetDept}.`,
        createdAt: now,
      });

      if (initialStaffUser && initialStaffUser.id !== actor.id) {
        addNotification(
          initialStaffUser.id,
          complaint.id,
          'New Ticket Assigned',
          `Ticket ${complaint.ticketCode} in ${complaint.locationBuilding} was assigned to you by ${actor.fullName}.`,
          'COMPLAINT_ASSIGNED'
        );
      }

      addNotification(
        req.auth!.userId,
        complaint.id,
        'Complaint Submitted',
        `Your ticket ${complaint.ticketCode} has been registered for ${resolvedTargetDept}.`,
        'COMPLAINT_SUBMITTED'
      );
      db.users
        .filter((u) => u.role === 'ADMIN')
        .forEach((admin) =>
          addNotification(
            admin.id,
            complaint.id,
            'New Campus Complaint',
            `${complaint.ticketCode} (${cat.name}) reported in ${complaint.locationBuilding}.`,
            'COMPLAINT_SUBMITTED'
          )
        );
      db.staff.forEach((st) => {
        const stUser = db.users.find((u) => u.id === st.userId);
        if (
          stUser?.active &&
          stUser.id !== actor.id &&
          (st.department.toLowerCase() === resolvedTargetDept.toLowerCase() ||
            st.department.toLowerCase() === reporterDept.toLowerCase())
        ) {
          addNotification(
            stUser.id,
            complaint.id,
            'New Department Complaint',
            `${complaint.ticketCode} submitted for ${resolvedTargetDept} in ${complaint.locationBuilding}.`,
            'COMPLAINT_SUBMITTED'
          );
        }
      });
      res.status(201).json({ success: true, message: 'Complaint submitted successfully.', data: serializeComplaint(complaint, true) });
    });

    app.get('/api/complaints/my', requireAuth(['STUDENT', 'STAFF']), (req: AuthedRequest, res) => {
      const student = req.auth!.role === 'STUDENT' ? db.students.find((s) => s.userId === req.auth!.userId) : undefined;
      if (req.auth!.role === 'STUDENT' && !student) {
        res.status(404).json({ success: false, message: 'Student profile not found.' });
        return;
      }
      const page = Math.max(0, Number(req.query.page || 0));
      const size = Math.min(50, Math.max(1, Number(req.query.size || 10)));
      const mine = db.complaints
        .filter((c) =>
          req.auth!.role === 'STUDENT'
            ? c.studentId === student!.id || c.submittedByUserId === req.auth!.userId
            : c.submittedByUserId === req.auth!.userId
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const slice = mine.slice(page * size, (page + 1) * size).map((c) => serializeComplaint(c, false));
      res.json({
        success: true,
        message: 'Submitted complaints loaded.',
        data: {
          content: slice,
          totalElements: mine.length,
          totalPages: Math.max(1, Math.ceil(mine.length / size)),
          number: page,
          size,
        },
      });
    });

    app.get('/api/complaints', requireAuth(['ADMIN', 'STAFF']), (req, res) => {
      const q = String(req.query.query || '').trim().toLowerCase();
      const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
      const priority = req.query.priority ? String(req.query.priority) : null;
      const status = req.query.status ? String(req.query.status) : null;
      const fromDate = req.query.fromDate ? new Date(String(req.query.fromDate)) : null;
      const toDate = req.query.toDate ? new Date(String(req.query.toDate) + 'T23:59:59') : null;
      const page = Math.max(0, Number(req.query.page || 0));
      const size = Math.min(50, Math.max(1, Number(req.query.size || 10)));

      const filtered = db.complaints
        .filter((c) => {
          if (q) {
            const hay = `${c.ticketCode} ${c.title} ${c.locationBuilding}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          if (categoryId && c.categoryId !== categoryId) return false;
          if (priority && c.priority !== priority) return false;
          if (status && c.status !== status) return false;
          if (fromDate && new Date(c.createdAt) < fromDate) return false;
          if (toDate && new Date(c.createdAt) > toDate) return false;
          return true;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const slice = filtered.slice(page * size, (page + 1) * size).map((c) => serializeComplaint(c, false));
      res.json({
        success: true,
        message: 'Complaints loaded.',
        data: {
          content: slice,
          totalElements: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / size)),
          number: page,
          size,
        },
      });
    });

    app.get('/api/complaints/:id', requireAuth(), (req: AuthedRequest, res) => {
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }
      if (req.auth!.role === 'STUDENT') {
        const student = db.students.find((s) => s.userId === req.auth!.userId);
        if (!student || complaint.studentId !== student.id) {
          res.status(403).json({ success: false, message: 'Students can only view their own complaints.' });
          return;
        }
      }
      res.json({ success: true, message: 'Complaint details loaded.', data: serializeComplaint(complaint, true) });
    });

    app.put('/api/complaints/:id/assign', requireAuth(['ADMIN']), (req: AuthedRequest, res) => {
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }
      const staff = db.staff.find((s) => s.id === Number(req.body?.staffId));
      if (!staff) {
        res.status(404).json({ success: false, message: 'Staff member not found.' });
        return;
      }
      const staffUser = db.users.find((u) => u.id === staff.userId)!;
      const reporterUser = getComplaintReporterUser(complaint);
      const now = new Date().toISOString();
      const prev = complaint.status;

      complaint.assignedStaffId = staff.id;
      complaint.assignedAt = now;
      complaint.status = 'ASSIGNED';
      complaint.updatedAt = now;
      if (req.body?.priorityOverride) {
        complaint.priority = req.body.priorityOverride;
      }
      const notes = String(req.body?.assignmentNotes || '').trim();
      const remarkText = notes
        ? `Assigned to ${staffUser.fullName}. Note: ${notes}`
        : `Assigned to ${staffUser.fullName} (${staff.specialization}).`;

      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: prev,
        newStatus: 'ASSIGNED',
        remarks: remarkText,
        createdAt: now,
      });

      addNotification(
        staffUser.id,
        complaint.id,
        'New Ticket Assigned',
        `Ticket ${complaint.ticketCode} in ${complaint.locationBuilding} has been assigned to you.`,
        'COMPLAINT_ASSIGNED'
      );
      if (reporterUser) {
        addNotification(
          reporterUser.id,
          complaint.id,
          'Complaint Assigned',
          `Your complaint ${complaint.ticketCode} was assigned to ${staffUser.fullName}.`,
          'COMPLAINT_ASSIGNED'
        );
      }

      res.json({ success: true, message: 'Complaint assigned successfully.', data: serializeComplaint(complaint, true) });
    });

    app.put('/api/complaints/:id/status', requireAuth(['ADMIN', 'STAFF']), (req: AuthedRequest, res) => {
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }
      const { status, priorityOverride, remarks } = req.body || {};
      const now = new Date().toISOString();
      if (req.auth!.role === 'STAFF') {
        const staff = db.staff.find((s) => s.userId === req.auth!.userId);
        if (!staff) {
          res.status(404).json({ success: false, message: 'Staff profile not found.' });
          return;
        }
        const canUpdate =
          complaint.assignedStaffId === staff.id ||
          complaint.assignedStaffId === null ||
          isComplaintInStaffDepartment(complaint, staff);
        if (!canUpdate) {
          res.status(403).json({ success: false, message: 'You can only update unassigned, department, or assigned complaints.' });
          return;
        }
        if (status === 'REJECTED') {
          res.status(403).json({ success: false, message: 'Only administrators can reject complaints.' });
          return;
        }
        if (complaint.assignedStaffId === null) {
          complaint.assignedStaffId = staff.id;
          complaint.assignedAt = now;
        }
      }
      const prev = complaint.status;
      complaint.status = status;
      complaint.updatedAt = now;
      if (req.auth!.role === 'ADMIN' && priorityOverride) {
        complaint.priority = priorityOverride;
      }
      if (status === 'RESOLVED') {
        complaint.resolvedAt = now;
        if (remarks) complaint.resolutionRemarks = String(remarks);
      }
      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: prev,
        newStatus: status,
        remarks: String(remarks || `Status changed to ${status}.`),
        createdAt: now,
      });

      const reporterUser = getComplaintReporterUser(complaint);
      if (reporterUser) {
        addNotification(
          reporterUser.id,
          complaint.id,
          `Status Updated: ${String(status).replace('_', ' ')}`,
          `Ticket ${complaint.ticketCode} moved from ${prev} to ${status}.`,
          status === 'RESOLVED' ? 'COMPLAINT_RESOLVED' : 'STATUS_UPDATED'
        );
      }
      res.json({ success: true, message: 'Complaint status updated.', data: serializeComplaint(complaint, true) });
    });

    app.put('/api/complaints/:id/reopen', requireAuth(['STUDENT', 'STAFF']), (req: AuthedRequest, res) => {
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }
      const reporterUser = getComplaintReporterUser(complaint);
      if (!reporterUser || reporterUser.id !== req.auth!.userId) {
        res.status(403).json({ success: false, message: 'You can only reopen your own complaints.' });
        return;
      }
      if (complaint.status !== 'RESOLVED') {
        res.status(400).json({ success: false, message: 'Only resolved complaints can be reopened.' });
        return;
      }
      const reason = String(req.body?.reason || '').trim();
      if (!reason) {
        res.status(400).json({ success: false, message: 'Please provide a reason for reopening.' });
        return;
      }
      const now = new Date().toISOString();
      complaint.status = 'REOPENED';
      complaint.resolvedAt = null;
      complaint.reopenedCount += 1;
      complaint.updatedAt = now;

      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: 'RESOLVED',
        newStatus: 'REOPENED',
        remarks: reason,
        createdAt: now,
      });

      if (complaint.assignedStaffId) {
        const st = db.staff.find((s) => s.id === complaint.assignedStaffId);
        if (st) {
          addNotification(
            st.userId,
            complaint.id,
            'Complaint Reopened',
            `${reporterUser.fullName} reopened ${complaint.ticketCode}: ${reason}`,
            'COMPLAINT_REOPENED'
          );
        }
      }
      db.users
        .filter((u) => u.role === 'ADMIN')
        .forEach((admin) =>
          addNotification(
            admin.id,
            complaint.id,
            'Complaint Reopened',
            `${complaint.ticketCode} was reopened by ${reporterUser.fullName}.`,
            'COMPLAINT_REOPENED'
          )
        );
      res.json({ success: true, message: 'Complaint reopened.', data: serializeComplaint(complaint, true) });
    });

    app.get('/api/staff/assigned-complaints', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const staff = db.staff.find((s) => s.userId === req.auth!.userId);
      if (!staff) {
        res.status(404).json({ success: false, message: 'Staff profile not found.' });
        return;
      }
      const page = Math.max(0, Number(req.query.page || 0));
      const size = Math.min(50, Math.max(1, Number(req.query.size || 10)));
      const assigned = db.complaints
        .filter((c) => c.assignedStaffId === staff.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const slice = assigned.slice(page * size, (page + 1) * size).map((c) => serializeComplaint(c, false));
      res.json({
        success: true,
        message: 'Assigned complaints loaded.',
        data: {
          content: slice,
          totalElements: assigned.length,
          totalPages: Math.max(1, Math.ceil(assigned.length / size)),
          number: page,
          size,
        },
      });
    });

    app.get('/api/staff/department-complaints', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const staff = db.staff.find((s) => s.userId === req.auth!.userId);
      if (!staff) {
        res.status(404).json({ success: false, message: 'Staff profile not found.' });
        return;
      }
      const page = Math.max(0, Number(req.query.page || 0));
      const size = Math.min(50, Math.max(1, Number(req.query.size || 10)));
      const deptComplaints = db.complaints
        .filter((c) => isComplaintInStaffDepartment(c, staff))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const slice = deptComplaints.slice(page * size, (page + 1) * size).map((c) => serializeComplaint(c, false));
      res.json({
        success: true,
        message: 'Department complaints loaded.',
        data: {
          content: slice,
          totalElements: deptComplaints.length,
          totalPages: Math.max(1, Math.ceil(deptComplaints.length / size)),
          number: page,
          size,
        },
      });
    });

    app.put('/api/staff/complaints/:id/claim', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const staff = db.staff.find((s) => s.userId === req.auth!.userId);
      const staffUser = db.users.find((u) => u.id === req.auth!.userId);
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!staff || !staffUser || !complaint) {
        res.status(404).json({ success: false, message: 'Record not found.' });
        return;
      }
      if (complaint.assignedStaffId !== null && !isComplaintInStaffDepartment(complaint, staff)) {
        res.status(403).json({ success: false, message: 'You can only claim complaints in your department.' });
        return;
      }
      const prev = complaint.status;
      const now = new Date().toISOString();
      complaint.assignedStaffId = staff.id;
      complaint.assignedAt = now;
      if (complaint.status === 'SUBMITTED' || complaint.status === 'UNDER_REVIEW' || complaint.status === 'REOPENED') {
        complaint.status = 'ASSIGNED';
      }
      complaint.updatedAt = now;

      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: prev,
        newStatus: complaint.status,
        remarks: `Claimed by ${staffUser.fullName} (${staff.department}).`,
        createdAt: now,
      });

      const reporterUser = getComplaintReporterUser(complaint);
      if (reporterUser) {
        addNotification(
          reporterUser.id,
          complaint.id,
          'Complaint Assigned',
          `${complaint.ticketCode} was claimed by ${staffUser.fullName} (${staff.department}).`,
          'COMPLAINT_ASSIGNED'
        );
      }
      res.json({ success: true, message: 'Complaint claimed and assigned to you.', data: serializeComplaint(complaint, true) });
    });

    app.put('/api/staff/complaints/:id/resolve', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const staff = db.staff.find((s) => s.userId === req.auth!.userId);
      const staffUser = db.users.find((u) => u.id === req.auth!.userId);
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!staff || !staffUser || !complaint) {
        res.status(404).json({ success: false, message: 'Record not found.' });
        return;
      }
      const canResolve =
        complaint.assignedStaffId === staff.id ||
        complaint.assignedStaffId === null ||
        isComplaintInStaffDepartment(complaint, staff);
      if (!canResolve) {
        res.status(403).json({ success: false, message: 'You can only resolve unassigned, department, or assigned complaints.' });
        return;
      }
      const remarks = String(req.body?.resolutionRemarks || '').trim();
      if (!remarks) {
        res.status(400).json({ success: false, message: 'Resolution remarks are required.' });
        return;
      }
      const prev = complaint.status;
      const now = new Date().toISOString();
      if (complaint.assignedStaffId === null) {
        complaint.assignedStaffId = staff.id;
        complaint.assignedAt = now;
      }
      complaint.status = 'RESOLVED';
      complaint.resolutionRemarks = remarks;
      complaint.resolutionImageUrl = req.body?.resolutionImageUrl || null;
      complaint.resolvedAt = now;
      complaint.updatedAt = now;

      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: prev,
        newStatus: 'RESOLVED',
        remarks,
        createdAt: now,
      });

      const reporterUser = getComplaintReporterUser(complaint);
      if (reporterUser) {
        addNotification(
          reporterUser.id,
          complaint.id,
          'Complaint Resolved',
          `${complaint.ticketCode} has been resolved by ${staffUser.fullName}. Please submit your feedback.`,
          'COMPLAINT_RESOLVED'
        );
      }
      res.json({ success: true, message: 'Complaint resolved successfully.', data: serializeComplaint(complaint, true) });
    });

    app.get('/api/staff/directory', requireAuth(['STAFF', 'ADMIN']), (_req, res) => {
      const data = db.staff
        .map((st) => {
          const u = db.users.find((usr) => usr.id === st.userId);
          if (!u || !u.active) return null;
          return {
            id: st.id,
            userId: u.id,
            fullName: u.fullName,
            email: u.email,
            phone: u.phone,
            employeeCode: st.employeeCode,
            specialization: st.specialization,
            department: st.department,
            availabilityStatus: st.availabilityStatus,
            active: u.active,
          };
        })
        .filter(Boolean);
      res.json({ success: true, message: 'Staff directory loaded.', data });
    });

    app.put('/api/staff/complaints/:id/reassign', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const currentStaff = db.staff.find((s) => s.userId === req.auth!.userId);
      const currentUser = db.users.find((u) => u.id === req.auth!.userId);
      const complaint = db.complaints.find((c) => c.id === Number(req.params.id));
      if (!currentStaff || !currentUser || !complaint) {
        res.status(404).json({ success: false, message: 'Record not found.' });
        return;
      }
      const isAssignedToMe = complaint.assignedStaffId === currentStaff.id;
      const isDepartmentUnassigned = complaint.assignedStaffId === null && isComplaintInStaffDepartment(complaint, currentStaff);
      if (!isAssignedToMe && !isDepartmentUnassigned) {
        res.status(403).json({ success: false, message: 'You can only assign complaints assigned to you or unassigned in your department.' });
        return;
      }
      const targetStaff = db.staff.find((s) => s.id === Number(req.body?.staffId));
      if (!targetStaff) {
        res.status(404).json({ success: false, message: 'Target staff member not found.' });
        return;
      }
      const targetUser = db.users.find((u) => u.id === targetStaff.userId)!;
      const prev = complaint.status;
      const now = new Date().toISOString();
      complaint.assignedStaffId = targetStaff.id;
      complaint.assignedAt = now;
      complaint.status = 'ASSIGNED';
      complaint.updatedAt = now;

      const notes = String(req.body?.assignmentNotes || '').trim();
      const remarkText = notes
        ? `Reassigned by ${currentUser.fullName} to ${targetUser.fullName} (${targetStaff.department}). Note: ${notes}`
        : `Reassigned by ${currentUser.fullName} to ${targetUser.fullName} (${targetStaff.department}).`;

      db.history.push({
        id: nextId(db.history),
        complaintId: complaint.id,
        changedByUserId: req.auth!.userId,
        previousStatus: prev,
        newStatus: 'ASSIGNED',
        remarks: remarkText,
        createdAt: now,
      });

      addNotification(
        targetUser.id,
        complaint.id,
        'Complaint Transferred to You',
        `${complaint.ticketCode} was transferred to you by ${currentUser.fullName}.`,
        'COMPLAINT_ASSIGNED'
      );
      const reporterUser = getComplaintReporterUser(complaint);
      if (reporterUser) {
        addNotification(
          reporterUser.id,
          complaint.id,
          'Specialist Updated',
          `Your complaint ${complaint.ticketCode} is now assigned to ${targetUser.fullName} (${targetStaff.department}).`,
          'COMPLAINT_ASSIGNED'
        );
      }
      res.json({ success: true, message: 'Complaint reassigned successfully.', data: serializeComplaint(complaint, true) });
    });

    app.get('/api/staff/profile', requireAuth(['STAFF']), (req: AuthedRequest, res) => {
      const staff = db.staff.find((s) => s.userId === req.auth!.userId);
      const user = db.users.find((u) => u.id === req.auth!.userId);
      if (!staff || !user) {
        res.status(404).json({ success: false, message: 'Staff profile not found.' });
        return;
      }
      res.json({
        success: true,
        message: 'Staff profile loaded.',
        data: {
          id: staff.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          employeeCode: staff.employeeCode,
          specialization: staff.specialization,
          department: staff.department,
          availabilityStatus: staff.availabilityStatus,
        },
      });
    });

    app.get('/api/admin/dashboard', requireAuth(['ADMIN']), (_req, res) => {
      const all = db.complaints;
      const resolvedDurations = all
        .filter((c) => c.resolvedAt)
        .map((c) => (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / 3600_000);
      const avgHrs = resolvedDurations.length
        ? Math.round((resolvedDurations.reduce((a, b) => a + b, 0) / resolvedDurations.length) * 10) / 10
        : 0;

      res.json({
        success: true,
        message: 'Dashboard summary loaded.',
        data: {
          totalComplaints: all.length,
          pendingComplaints: all.filter((c) => ['SUBMITTED', 'UNDER_REVIEW', 'REOPENED'].includes(c.status)).length,
          inProgressComplaints: all.filter((c) => ['ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length,
          resolvedComplaints: all.filter((c) => c.status === 'RESOLVED').length,
          rejectedComplaints: all.filter((c) => c.status === 'REJECTED').length,
          overdueComplaints: all.filter((c) => !['RESOLVED', 'REJECTED'].includes(c.status) && Date.now() > new Date(c.slaDueAt).getTime()).length,
          averageResolutionHours: avgHrs,
        },
      });
    });

    app.get('/api/admin/analytics', requireAuth(['ADMIN']), (_req, res) => {
      const all = db.complaints;
      const catCounts = new Map<string, number>();
      all.forEach((c) => {
        const name = db.categories.find((ct) => ct.id === c.categoryId)?.name || 'Other';
        catCounts.set(name, (catCounts.get(name) || 0) + 1);
      });
      const byCategory = Array.from(catCounts.entries()).map(([name, count]) => ({ name, count }));

      const statuses: ComplaintStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'REOPENED'];
      const byStatus = statuses.map((status) => ({ status, count: all.filter((c) => c.status === status).length }));

      const monthMap = new Map<string, number>();
      all.forEach((c) => {
        const d = new Date(c.createdAt);
        const key = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        monthMap.set(key, (monthMap.get(key) || 0) + 1);
      });
      const monthlyTrend = Array.from(monthMap.entries()).map(([month, complaints]) => ({ month, complaints }));

      const staffPerformance = db.staff.map((st) => {
        const user = db.users.find((u) => u.id === st.userId)!;
        const assigned = all.filter((c) => c.assignedStaffId === st.id);
        const resolved = assigned.filter((c) => c.status === 'RESOLVED');
        const avgHrs = resolved.length
          ? Math.round(
              (resolved.reduce((acc, c) => acc + (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / 3600_000, 0) /
                resolved.length) *
                10
            ) / 10
          : 0;
        return {
          staffId: st.id,
          name: user.fullName,
          specialization: st.specialization,
          assignedCount: assigned.length,
          resolvedCount: resolved.length,
          avgResolutionHours: avgHrs,
        };
      });

      const resolvedAll = all.filter((c) => c.status === 'RESOLVED' && c.resolvedAt);
      const avgResolutionHours = resolvedAll.length
        ? Math.round(
            (resolvedAll.reduce((acc, c) => acc + (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / 3600_000, 0) /
              resolvedAll.length) *
              10
          ) / 10
        : 0;
      const withinSla = resolvedAll.filter((c) => new Date(c.resolvedAt!).getTime() <= new Date(c.slaDueAt).getTime()).length;
      const slaComplianceRate = resolvedAll.length ? Math.round((withinSla / resolvedAll.length) * 1000) / 10 : 100;

      res.json({
        success: true,
        message: 'Analytics report loaded.',
        data: { byCategory, byStatus, monthlyTrend, staffPerformance, averageResolutionHours: avgResolutionHours, slaComplianceRate },
      });
    });

    app.get('/api/admin/students', requireAuth(['ADMIN']), (_req, res) => {
      const data = db.students.map((s) => {
        const u = db.users.find((usr) => usr.id === s.userId)!;
        return {
          id: s.id,
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          studentRollNumber: s.studentRollNumber,
          department: s.department,
          academicYear: s.academicYear,
          hostelBlock: s.hostelBlock,
          active: u.active,
        };
      });
      res.json({ success: true, message: 'Students loaded.', data });
    });

    app.get('/api/admin/staff', requireAuth(['ADMIN']), (_req, res) => {
      const data = db.staff.map((st) => {
        const u = db.users.find((usr) => usr.id === st.userId)!;
        return {
          id: st.id,
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          employeeCode: st.employeeCode,
          specialization: st.specialization,
          department: st.department,
          availabilityStatus: st.availabilityStatus,
          active: u.active,
        };
      });
      res.json({ success: true, message: 'Staff members loaded.', data });
    });

    app.post('/api/admin/staff', requireAuth(['ADMIN']), (req, res) => {
      const { fullName, email, password, phone, employeeCode, specialization, department, availabilityStatus } = req.body || {};
      if (!fullName || !email || !password || password.length < 8 || !employeeCode || !specialization || !department) {
        res.status(400).json({ success: false, message: 'All staff fields are required (password min 8 chars).' });
        return;
      }
      const normEmail = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
        res.status(400).json({ success: false, message: 'Email already registered.' });
        return;
      }
      const normCode = String(employeeCode).trim().toUpperCase();
      if (db.staff.some((s) => s.employeeCode.toUpperCase() === normCode)) {
        res.status(400).json({ success: false, message: 'Employee code already exists.' });
        return;
      }
      const user: UserRecord = {
        id: nextId(db.users),
        fullName: String(fullName).trim(),
        email: normEmail,
        passwordHash: hashPassword(String(password)),
        phone: String(phone || ''),
        role: 'STAFF',
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      const staff: StaffRecord = {
        id: nextId(db.staff),
        userId: user.id,
        employeeCode: String(employeeCode).trim().toUpperCase(),
        specialization: String(specialization).trim(),
        department: String(department).trim(),
        availabilityStatus: availabilityStatus || 'AVAILABLE',
      };
      db.staff.push(staff);
      res.status(201).json({
        success: true,
        message: 'Staff member created.',
        data: { ...staff, fullName: user.fullName, email: user.email, active: user.active },
      });
    });

    app.put('/api/admin/users/:id/toggle-active', requireAuth(['ADMIN']), (req, res) => {
      const user = db.users.find((u) => u.id === Number(req.params.id));
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }
      user.active = !user.active;
      res.json({ success: true, message: 'User active state updated.', data: null });
    });

    app.post('/api/admin/categories', requireAuth(['ADMIN']), (req, res) => {
      const { name, description, defaultPriority, slaHours, active } = req.body || {};
      if (!name || !defaultPriority || !slaHours) {
        res.status(400).json({ success: false, message: 'Name, default priority, and SLA hours are required.' });
        return;
      }
      const cat: CategoryRecord = {
        id: nextId(db.categories),
        name: String(name).trim(),
        description: String(description || ''),
        defaultPriority,
        slaHours: Number(slaHours),
        active: active !== false,
      };
      db.categories.push(cat);
      res.status(201).json({ success: true, message: 'Category created.', data: cat });
    });

    app.put('/api/admin/categories/:id', requireAuth(['ADMIN']), (req, res) => {
      const cat = db.categories.find((c) => c.id === Number(req.params.id));
      if (!cat) {
        res.status(404).json({ success: false, message: 'Category not found.' });
        return;
      }
      const { name, description, defaultPriority, slaHours, active } = req.body || {};
      if (name) cat.name = String(name).trim();
      if (description !== undefined) cat.description = String(description);
      if (defaultPriority) cat.defaultPriority = defaultPriority;
      if (slaHours) cat.slaHours = Number(slaHours);
      if (active !== undefined) cat.active = Boolean(active);
      res.json({ success: true, message: 'Category updated.', data: cat });
    });

    app.get('/api/admin/feedback', requireAuth(['ADMIN']), (_req, res) => {
      const data = db.feedback.map((f) => {
        const c = db.complaints.find((cmp) => cmp.id === f.complaintId);
        const s = f.studentId ? db.students.find((st) => st.id === f.studentId) : undefined;
        const u = s
          ? db.users.find((usr) => usr.id === s.userId)
          : f.submittedByUserId
          ? db.users.find((usr) => usr.id === f.submittedByUserId)
          : undefined;
        return {
          id: f.id,
          complaintId: f.complaintId,
          ticketCode: c?.ticketCode || '',
          complaintTitle: c?.title || '',
          studentName: u?.fullName || 'Campus Member',
          rating: f.rating,
          comments: f.comments,
          createdAt: f.createdAt,
        };
      });
      res.json({ success: true, message: 'Feedback loaded.', data });
    });

    app.get('/api/notifications', requireAuth(), (req: AuthedRequest, res) => {
      const list = db.notifications.filter((n) => n.userId === req.auth!.userId);
      res.json({ success: true, message: 'Notifications loaded.', data: list });
    });

    app.put('/api/notifications/:id/read', requireAuth(), (req: AuthedRequest, res) => {
      const notif = db.notifications.find((n) => n.id === Number(req.params.id));
      if (!notif) {
        res.status(404).json({ success: false, message: 'Notification not found.' });
        return;
      }
      if (notif.userId !== req.auth!.userId) {
        res.status(403).json({ success: false, message: 'Forbidden.' });
        return;
      }
      notif.read = true;
      res.json({ success: true, message: 'Notification marked as read.', data: notif });
    });

    app.post('/api/feedback', requireAuth(['STUDENT', 'STAFF']), (req: AuthedRequest, res) => {
      const { complaintId, rating, comments } = req.body || {};
      const complaint = db.complaints.find((c) => c.id === Number(complaintId));
      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }
      const reporterUser = getComplaintReporterUser(complaint);
      if (!reporterUser || reporterUser.id !== req.auth!.userId) {
        res.status(403).json({ success: false, message: 'You can only rate your own complaints.' });
        return;
      }
      if (complaint.status !== 'RESOLVED') {
        res.status(400).json({ success: false, message: 'Feedback can only be submitted for resolved complaints.' });
        return;
      }
      if (db.feedback.some((f) => f.complaintId === complaint.id)) {
        res.status(400).json({ success: false, message: 'Feedback already submitted for this complaint.' });
        return;
      }
      const r = Number(rating);
      if (!r || r < 1 || r > 5) {
        res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
        return;
      }
      const fb: FeedbackRecord = {
        id: nextId(db.feedback),
        complaintId: complaint.id,
        studentId: complaint.studentId,
        submittedByUserId: reporterUser.id,
        rating: r,
        comments: String(comments || '').trim(),
        createdAt: new Date().toISOString(),
      };
      db.feedback.push(fb);
      res.status(201).json({ success: true, message: 'Feedback submitted.', data: fb });
    });
  }

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `CampusFlow server listening on http://0.0.0.0:${port} (mode=${process.env.NODE_ENV || 'development'}, proxy=${SPRING_BOOT_URL || 'preview-mirror'})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down Express server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
