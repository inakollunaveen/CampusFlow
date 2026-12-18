export type Role = 'STUDENT' | 'ADMIN' | 'STAFF';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SeverityLevel = 'MINOR' | 'MODERATE' | 'MAJOR' | 'EMERGENCY';
export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'REOPENED';

export interface AuthUser {
  token: string;
  userId: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  defaultPriority: Priority;
  slaHours: number;
  active: boolean;
}

export interface HistoryItem {
  id: number;
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  remarks: string;
  changedByName: string;
  changedByRole: Role;
  createdAt: string;
}

export interface FeedbackItem {
  id: number;
  rating: number;
  comments: string;
  createdAt: string;
}

export interface Complaint {
  id: number;
  ticketCode: string;
  title: string;
  description: string;
  categoryId: number;
  categoryName: string;
  studentId: number | null;
  studentName: string;
  studentRollNumber: string;
  studentDepartment: string;
  submittedByUserId?: number | null;
  submittedByName?: string;
  submittedByRole?: Role;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  assignedStaffSpecialization: string | null;
  assignedStaffDepartment: string | null;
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
  resolutionDurationMinutes: number | null;
  overdue: boolean;
  reopenedCount: number;
  createdAt: string;
  updatedAt: string;
  history?: HistoryItem[];
  feedback?: FeedbackItem | null;
}

export interface DuplicateWarningItem {
  id: number;
  ticketCode: string;
  title: string;
  status: ComplaintStatus;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  complaintId: number | null;
  title: string;
  message: string;
  eventType: string;
  read: boolean;
  createdAt: string;
}

export interface StudentProfile {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  studentRollNumber: string;
  department: string;
  academicYear: number;
  hostelBlock: string;
  roomNumber: string;
}

export interface StaffMember {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  employeeCode: string;
  specialization: string;
  department: string;
  availabilityStatus: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
  active: boolean;
}

export interface StudentDirectoryItem {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  studentRollNumber: string;
  department: string;
  academicYear: number;
  hostelBlock: string;
  active: boolean;
}

export interface AdminDashboardSummary {
  totalComplaints: number;
  pendingComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  rejectedComplaints: number;
  overdueComplaints: number;
  averageResolutionHours: number;
}

export interface AnalyticsReport {
  byCategory: { name: string; count: number }[];
  byStatus: { status: string; count: number }[];
  monthlyTrend: { month: string; complaints: number }[];
  staffPerformance: {
    staffId: number;
    name: string;
    specialization: string;
    assignedCount: number;
    resolvedCount: number;
    avgResolutionHours: number;
  }[];
  averageResolutionHours: number;
  slaComplianceRate: number;
}

export interface AdminFeedbackRow {
  id: number;
  complaintId: number;
  ticketCode: string;
  complaintTitle: string;
  studentName: string;
  rating: number;
  comments: string;
  createdAt: string;
}
