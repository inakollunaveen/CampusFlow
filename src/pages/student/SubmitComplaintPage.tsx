import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Upload, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { categoryApi, complaintApi, extractApiError, fileApi, staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Category, DuplicateWarningItem, Priority, SeverityLevel, StaffMember } from '../../types/campusflow';

const CAMPUS_BUILDINGS = [
  'Academic Block A',
  'Academic Block B',
  'Engineering Annex',
  'Innovation Center',
  'Central Library',
  'North Residence Hall B',
  'West Residence Hall A',
  'Student Activity Center',
  'Campus Transport Hub',
];

const MAINTENANCE_DEPARTMENTS = [
  'IT Infrastructure',
  'Facilities Engineering',
  'Campus Maintenance',
  'Hostel Operations',
  'Transport & Logistics',
];

const ACADEMIC_DEPARTMENTS = [
  'Computer Science & Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Applied Sciences',
];

const QUICK_STUDENT_TEMPLATES = [
  {
    label: 'Wi-Fi Outage',
    categoryKeyword: 'wi-fi',
    building: 'Academic Block A',
    department: 'IT Infrastructure',
    severity: 'MAJOR' as SeverityLevel,
    title: 'Classroom Wi-Fi signal dropping repeatedly',
    description: 'Wireless network disconnects during lectures and students cannot access course portals.',
  },
  {
    label: 'Lab Computer Issue',
    categoryKeyword: 'computer',
    building: 'Innovation Center',
    department: 'IT Infrastructure',
    severity: 'MODERATE' as SeverityLevel,
    title: 'Lab workstations failing to boot or connect',
    description: 'Multiple lab terminals show network authentication or OS startup errors before practical sessions.',
  },
  {
    label: 'Power / AC Fault',
    categoryKeyword: 'electric',
    building: 'Engineering Annex',
    department: 'Facilities Engineering',
    severity: 'EMERGENCY' as SeverityLevel,
    title: 'Power sockets or classroom lighting outage',
    description: 'Main power outlets and overhead lights are unresponsive and require immediate electrical inspection.',
  },
  {
    label: 'Water / Plumbing',
    categoryKeyword: 'water',
    building: 'West Residence Hall A',
    department: 'Campus Maintenance',
    severity: 'MAJOR' as SeverityLevel,
    title: 'Water cooler pressure drop or leak',
    description: 'Drinking water dispenser or washroom supply line has low pressure and needs plumbing repair.',
  },
  {
    label: 'Hostel Repair',
    categoryKeyword: 'hostel',
    building: 'North Residence Hall B',
    department: 'Hostel Operations',
    severity: 'MODERATE' as SeverityLevel,
    title: 'Hostel room fixture or door lock issue',
    description: 'Room door latch / ceiling fan fixture is loose and needs hostel maintenance support.',
  },
];

function defaultDepartmentForCategory(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes('wi-fi') || lower.includes('computer')) return 'IT Infrastructure';
  if (lower.includes('electric') || lower.includes('classroom') || lower.includes('library')) return 'Facilities Engineering';
  if (lower.includes('hostel')) return 'Hostel Operations';
  if (lower.includes('transport')) return 'Transport & Logistics';
  return 'Campus Maintenance';
}

function computeSuggestedPriority(cat: Category | undefined, severity: SeverityLevel): Priority {
  if (!cat) return 'MEDIUM';
  const base = cat.defaultPriority;
  if (severity === 'EMERGENCY') return 'CRITICAL';
  if (severity === 'MAJOR') return base === 'CRITICAL' || base === 'HIGH' ? 'CRITICAL' : 'HIGH';
  if (severity === 'MINOR') return base === 'CRITICAL' ? 'HIGH' : 'LOW';
  return base;
}

export const SubmitComplaintPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'STAFF';

  const [categories, setCategories] = useState<Category[]>([]);
  const [staffDirectory, setStaffDirectory] = useState<StaffMember[]>([]);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationBuilding, setLocationBuilding] = useState('');
  const [roomOrArea, setRoomOrArea] = useState('');
  const [targetDepartment, setTargetDepartment] = useState('IT Infrastructure');
  const [assignedStaffId, setAssignedStaffId] = useState<number | ''>('');
  const [departmentManual, setDepartmentManual] = useState(false);
  const [severityLevel, setSeverityLevel] = useState<SeverityLevel>('MODERATE');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [priorityManual, setPriorityManual] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateWarningItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    categoryApi
      .list()
      .then((list) => {
        const active = list.filter((c) => c.active);
        setCategories(active);
        if (active.length > 0) {
          setCategoryId(active[0].id);
          setTargetDepartment(defaultDepartmentForCategory(active[0].name));
        }
      })
      .catch((err) => showToast(extractApiError(err), 'error'));

    if (isStaff) {
      staffApi
        .getDirectory()
        .then(setStaffDirectory)
        .catch(() => {});
    }
  }, [isStaff, showToast]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === Number(categoryId)),
    [categories, categoryId]
  );

  const suggestedPriority = useMemo(
    () => computeSuggestedPriority(selectedCategory, severityLevel),
    [selectedCategory, severityLevel]
  );

  useEffect(() => {
    if (!priorityManual) {
      setPriority(suggestedPriority);
    }
  }, [suggestedPriority, priorityManual]);

  useEffect(() => {
    if (!departmentManual && selectedCategory) {
      setTargetDepartment(defaultDepartmentForCategory(selectedCategory.name));
    }
  }, [selectedCategory, departmentManual]);

  const applyTemplate = (tpl: (typeof QUICK_STUDENT_TEMPLATES)[number]) => {
    const matchedCat = categories.find((c) => c.name.toLowerCase().includes(tpl.categoryKeyword));
    if (matchedCat) setCategoryId(matchedCat.id);
    setLocationBuilding(tpl.building);
    setTargetDepartment(tpl.department);
    setDepartmentManual(true);
    setSeverityLevel(tpl.severity);
    setPriorityManual(false);
    setTitle(tpl.title);
    setDescription(tpl.description);
  };

  // Duplicate Complaint Detection
  useEffect(() => {
    if (!categoryId || !locationBuilding) {
      setDuplicates([]);
      return;
    }
    let active = true;
    complaintApi
      .checkDuplicates(Number(categoryId), locationBuilding)
      .then((items) => {
        if (active) setDuplicates(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [categoryId, locationBuilding]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await fileApi.uploadImage(file);
      setAttachmentUrl(url);
      showToast('Photo uploaded securely.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Image upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const departmentStaffOptions = useMemo(() => {
    const exact = staffDirectory.filter(
      (s) => s.department.toLowerCase() === targetDepartment.toLowerCase()
    );
    return exact.length > 0 ? exact : staffDirectory;
  }, [staffDirectory, targetDepartment]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!categoryId || title.trim().length < 5 || description.trim().length < 10 || !locationBuilding) {
      setError('Please complete category, building, title (5+ chars), and description (10+ chars).');
      return;
    }
    setSubmitting(true);
    try {
      const created = await complaintApi.create({
        categoryId: Number(categoryId),
        title: title.trim(),
        description: description.trim(),
        locationBuilding,
        roomOrArea: roomOrArea.trim(),
        targetDepartment,
        assignedStaffId: isStaff && assignedStaffId ? Number(assignedStaffId) : undefined,
        severityLevel,
        priority,
        attachmentUrl,
      });
      showToast(`Ticket ${created.ticketCode} submitted to ${created.targetDepartment}.`, 'success');
      navigate(`${isStaff ? '/staff/complaints' : '/student/complaints'}/${created.id}`);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title={isStaff ? 'Add Department / Staff Complaint' : 'Submit New Complaint'}
      breadcrumb={isStaff ? 'Add Complaint' : 'Submit Complaint'}
    >
      <div className="max-w-3xl bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        {error && (
          <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {duplicates.length > 0 && (
          <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-amber-900">
                  Similar open complaint(s) found in {locationBuilding}
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Another member recently reported a matching category here. You may still submit if your issue is distinct.
                </p>
                <ul className="mt-2 space-y-1.5">
                  {duplicates.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-2 text-xs bg-white border border-amber-200 rounded px-3 py-1.5">
                      <Link
                        to={`${isStaff ? '/staff/complaints' : '/student/complaints'}/${d.id}`}
                        className="font-medium text-slate-900 hover:text-blue-700 truncate"
                      >
                        <span className="font-mono text-amber-800 mr-2">{d.ticketCode}</span>
                        {d.title}
                      </Link>
                      <StatusLabel status={d.status} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="mb-6 pb-5 border-b border-slate-100">
          <p className="text-xs font-medium text-slate-600 mb-2">Common Issue Templates (Optional Quick-Fill)</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_STUDENT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 border border-slate-200 rounded-md transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Category</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} (SLA: {cat.slaHours}h)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Required Handling Department</label>
              <select
                required
                value={targetDepartment}
                onChange={(e) => {
                  setDepartmentManual(true);
                  setTargetDepartment(e.target.value);
                  setAssignedStaffId('');
                }}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <optgroup label="Maintenance & Operations">
                  {MAINTENANCE_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </optgroup>
                <optgroup label="Academic Departments">
                  {ACADEMIC_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Campus Building / Location</label>
              <select
                required
                value={locationBuilding}
                onChange={(e) => setLocationBuilding(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Select building...</option>
                {CAMPUS_BUILDINGS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Room / Floor / Area</label>
              <input
                value={roomOrArea}
                onChange={(e) => setRoomOrArea(e.target.value)}
                placeholder="e.g., Room 302, Lab 2, 2nd Floor"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {isStaff && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assign to Department Staff (Optional)
              </label>
              <select
                value={assignedStaffId}
                onChange={(e) => setAssignedStaffId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Leave unassigned (Route to {targetDepartment} queue)</option>
                {departmentStaffOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName} — {st.department} · {st.specialization} ({st.availabilityStatus})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Impact Severity</label>
            <select
              value={severityLevel}
              onChange={(e) => setSeverityLevel(e.target.value as SeverityLevel)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="MINOR">Minor (Low disruption)</option>
              <option value="MODERATE">Moderate (Standard class/dorm impact)</option>
              <option value="MAJOR">Major (Affects multiple students/labs)</option>
              <option value="EMERGENCY">Emergency (Safety, power, or water hazard)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Complaint Title</label>
            <input
              required
              minLength={5}
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Concise summary of the problem..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Detailed Description</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exact symptoms, equipment IDs, and when it started..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Smart Priority Management */}
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Smart Suggested Priority:</span>
                <PriorityLabel priority={suggestedPriority} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Computed from category SLA ({selectedCategory?.slaHours ?? 48}h) and severity level.
              </p>
            </div>
            <div className="sm:w-48">
              <label className="block text-xs font-medium text-slate-700 mb-1">Selected Priority</label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriorityManual(true);
                  setPriority(e.target.value as Priority);
                }}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm bg-white"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Attachment Photo (Optional, JPG/PNG/WEBP max 5MB)
            </label>
            {attachmentUrl ? (
              <div className="relative inline-block">
                <img
                  src={attachmentUrl}
                  alt="Uploaded evidence"
                  referrerPolicy="no-referrer"
                  className="max-h-44 rounded-md border border-slate-200 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setAttachmentUrl(null)}
                  aria-label="Remove image"
                  className="absolute top-2 right-2 p-1 bg-white border border-slate-200 rounded-full text-slate-700 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 px-4 py-6 border border-dashed border-slate-300 rounded-md text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-4 h-4 text-slate-500" />
                <span>{uploading ? 'Uploading image...' : 'Click to upload complaint photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(isStaff ? '/staff/tasks?tab=my' : '/student/complaints')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="px-6 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
