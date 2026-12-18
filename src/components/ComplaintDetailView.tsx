import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, CheckCircle2, Clock, RotateCcw, Star, Upload } from 'lucide-react';
import { DashboardLayout } from './DashboardLayout';
import { formatDateTime, formatDurationMinutes, PriorityLabel, StatusLabel } from './StatusBadge';
import { adminApi, complaintApi, extractApiError, feedbackApi, fileApi, staffApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Complaint, ComplaintStatus, Priority, StaffMember } from '../types/campusflow';

export const ComplaintDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [myStaffProfile, setMyStaffProfile] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin assignment & status states
  const [assignDepartment, setAssignDepartment] = useState('ALL');
  const [assignStaffId, setAssignStaffId] = useState<number | ''>('');
  const [assignPriority, setAssignPriority] = useState<Priority>('MEDIUM');
  const [assignNotes, setAssignNotes] = useState('');
  const [newStatus, setNewStatus] = useState<ComplaintStatus>('UNDER_REVIEW');
  const [statusRemarks, setStatusRemarks] = useState('');

  // Staff resolve & department reassignment states
  const [resolveRemarks, setResolveRemarks] = useState('');
  const [resolveImageUrl, setResolveImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [reassignDepartment, setReassignDepartment] = useState('ALL');
  const [reassignStaffId, setReassignStaffId] = useState<number | ''>('');
  const [reassignNotes, setReassignNotes] = useState('');

  // Student reopen & feedback states
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackComments, setFeedbackComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await complaintApi.getById(id);
      setComplaint(data);
      setAssignPriority(data.priority);
      setNewStatus(data.status);
      if (data.assignedStaffId) setAssignStaffId(data.assignedStaffId);
      if (user?.role === 'ADMIN') {
        const staff = await adminApi.listStaff();
        setStaffList(staff);
      } else if (user?.role === 'STAFF') {
        const [staff, me] = await Promise.all([staffApi.getDirectory(), staffApi.getProfile()]);
        setStaffList(staff);
        setMyStaffProfile(me);
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load complaint details.'));
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !assignStaffId) return;
    setSubmitting(true);
    try {
      const updated = await complaintApi.assign(complaint.id, {
        staffId: Number(assignStaffId),
        priorityOverride: assignPriority,
        assignmentNotes: assignNotes,
      });
      setComplaint(updated);
      setAssignNotes('');
      showToast('Ticket assigned to maintenance specialist.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setSubmitting(true);
    try {
      const updated = await complaintApi.updateStatus(complaint.id, {
        status: newStatus,
        priorityOverride: user?.role === 'ADMIN' ? assignPriority : undefined,
        remarks: statusRemarks,
      });
      setComplaint(updated);
      setStatusRemarks('');
      showToast(`Status updated to ${newStatus.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartWork = async () => {
    if (!complaint) return;
    setSubmitting(true);
    try {
      const updated = await complaintApi.updateStatus(complaint.id, {
        status: 'IN_PROGRESS',
        remarks: 'Maintenance specialist started on-site inspection.',
      });
      setComplaint(updated);
      showToast('Ticket moved to In Progress.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolutionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await fileApi.uploadImage(file);
      setResolveImageUrl(url);
      showToast('Resolution photo uploaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Image upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !resolveRemarks.trim()) return;
    setSubmitting(true);
    try {
      const updated = await staffApi.resolveComplaint(complaint.id, {
        resolutionRemarks: resolveRemarks,
        resolutionImageUrl: resolveImageUrl,
      });
      setComplaint(updated);
      showToast('Complaint marked as resolved.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimByStaff = async () => {
    if (!complaint) return;
    setSubmitting(true);
    try {
      const updated = await staffApi.claimComplaint(complaint.id);
      setComplaint(updated);
      showToast(`Ticket ${updated.ticketCode} claimed and assigned to you.`, 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStaffReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !reassignStaffId) return;
    setSubmitting(true);
    try {
      const updated = await staffApi.reassignComplaint(complaint.id, {
        staffId: Number(reassignStaffId),
        assignmentNotes: reassignNotes,
      });
      setComplaint(updated);
      setReassignNotes('');
      setReassignStaffId('');
      showToast(
        `Ticket assigned to ${updated.assignedStaffName} (${updated.assignedStaffDepartment || 'Maintenance'}).`,
        'success'
      );
      if (myStaffProfile && updated.assignedStaffId !== myStaffProfile.id) {
        navigate('/staff/tasks');
      }
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !reopenReason.trim()) return;
    setSubmitting(true);
    try {
      const updated = await complaintApi.reopen(complaint.id, reopenReason);
      setComplaint(updated);
      setReopenOpen(false);
      setReopenReason('');
      showToast('Complaint reopened and escalated to staff.', 'info');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setSubmitting(true);
    try {
      const fb = await feedbackApi.submit(complaint.id, rating, feedbackComments);
      setComplaint({ ...complaint, feedback: fb });
      showToast('Thank you for your feedback.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const departments = Array.from(new Set(staffList.map((s) => s.department).filter(Boolean))).sort();
  const filteredAdminStaff = staffList.filter(
    (s) => assignDepartment === 'ALL' || s.department === assignDepartment
  );
  const filteredReassignStaff = staffList.filter(
    (s) =>
      (reassignDepartment === 'ALL' || s.department === reassignDepartment) &&
      s.id !== complaint?.assignedStaffId
  );

  return (
    <DashboardLayout
      title={complaint ? `${complaint.ticketCode} — ${complaint.title}` : 'Complaint Details'}
      breadcrumb={complaint ? complaint.ticketCode : 'Details'}
      action={
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="h-32 bg-white border border-slate-200 rounded-lg animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
        </div>
      ) : error || !complaint ? (
        <div className="bg-white border border-red-200 rounded-lg p-6 text-sm text-red-700">
          {error || 'Complaint not found.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="font-mono font-medium text-slate-900">{complaint.ticketCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{complaint.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{complaint.locationBuilding}{complaint.roomOrArea ? ` (${complaint.roomOrArea})` : ''}</span>
                </div>
                <div className="flex items-center gap-3">
                  <PriorityLabel priority={complaint.priority} />
                  <StatusLabel status={complaint.status} />
                </div>
              </div>

              {complaint.overdue && (
                <div className="mt-4 flex items-center gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>SLA Breach: Target resolution deadline ({formatDateTime(complaint.slaDueAt)}) has passed.</span>
                </div>
              )}

              <div className="mt-4">
                <h2 className="text-sm font-semibold text-slate-900 mb-2">Issue Description</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{complaint.description}</p>
              </div>

              {complaint.attachmentUrl && (
                <div className="mt-5">
                  <h3 className="text-xs font-semibold text-slate-600 mb-2">Submitted Photo Evidence</h3>
                  <img
                    src={complaint.attachmentUrl}
                    alt="Submitted complaint attachment"
                    referrerPolicy="no-referrer"
                    className="max-h-72 rounded-md border border-slate-200 object-cover"
                  />
                </div>
              )}

              {complaint.resolutionRemarks && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <h3 className="text-sm font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Resolution Summary</span>
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{complaint.resolutionRemarks}</p>
                  {complaint.resolutionImageUrl && (
                    <img
                      src={complaint.resolutionImageUrl}
                      alt="Resolution proof"
                      referrerPolicy="no-referrer"
                      className="mt-3 max-h-64 rounded-md border border-slate-200 object-cover"
                    />
                  )}
                </div>
              )}
            </section>

            {/* Timeline */}
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">Activity & Status History</h2>
              <div className="space-y-4">
                {(complaint.history || []).map((item) => (
                  <div key={item.id} className="flex items-start gap-3 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-medium text-slate-900">
                          {item.previousStatus ? `${item.previousStatus.replace('_', ' ')} → ` : ''}
                          {item.newStatus.replace('_', ' ')}
                        </div>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{item.remarks}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        By {item.changedByName} · {item.changedByRole}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Submitter Reopen & Feedback */}
            {(user?.role === 'STUDENT' ||
              (user?.role === 'STAFF' && complaint.submittedByUserId === user.userId)) &&
              complaint.status === 'RESOLVED' && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Confirm Resolution or Reopen</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      If the issue persists, reopen this ticket so maintenance is alerted immediately.
                    </p>
                  </div>
                  {!reopenOpen && (
                    <button
                      type="button"
                      onClick={() => setReopenOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-orange-800 bg-orange-50 border border-orange-200 rounded-md hover:bg-orange-100"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Complaint</span>
                    </button>
                  )}
                </div>

                {reopenOpen && (
                  <form onSubmit={handleReopen} className="space-y-3 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-medium text-slate-700">Reason for Reopening</label>
                    <textarea
                      required
                      rows={3}
                      value={reopenReason}
                      onChange={(e) => setReopenReason(e.target.value)}
                      placeholder="Explain why the issue is not resolved..."
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setReopenOpen(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-1.5 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-md"
                      >
                        Confirm Reopen
                      </button>
                    </div>
                  </form>
                )}

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Post-Resolution Feedback</h3>
                  {complaint.feedback ? (
                    <div className="rounded-md bg-slate-50 border border-slate-200 p-4">
                      <div className="flex items-center gap-1 text-amber-500">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${n <= complaint.feedback!.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                          />
                        ))}
                        <span className="ml-2 text-xs font-mono text-slate-600 tabular-nums">
                          {complaint.feedback.rating}/5
                        </span>
                      </div>
                      {complaint.feedback.comments && (
                        <p className="mt-2 text-sm text-slate-700">{complaint.feedback.comments}</p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleFeedback} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">Satisfaction Rating</label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setRating(n)}
                              className={`p-1.5 rounded border ${
                                rating >= n ? 'border-amber-300 bg-amber-50 text-amber-500' : 'border-slate-200 text-slate-300'
                              }`}
                            >
                              <Star className={`w-4 h-4 ${rating >= n ? 'fill-amber-400' : ''}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Comments</label>
                        <textarea
                          rows={2}
                          value={feedbackComments}
                          onChange={(e) => setFeedbackComments(e.target.value)}
                          placeholder="Share feedback on turnaround time and repair quality..."
                          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                      >
                        Submit Feedback
                      </button>
                    </form>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: SLA Telemetry + Role Actions */}
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">SLA & Ticket Metadata</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Submitted By</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {complaint.studentName}{complaint.studentRollNumber ? ` (${complaint.studentRollNumber})` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">
                    {complaint.submittedByRole === 'STAFF' ? 'Reporter Department' : 'Student Department'}
                  </dt>
                  <dd className="font-medium text-slate-800 text-right">{complaint.studentDepartment}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Target Department</dt>
                  <dd className="font-medium text-blue-700 text-right">{complaint.targetDepartment}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Suggested Priority</dt>
                  <dd><PriorityLabel priority={complaint.suggestedPriority} /></dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Submitted At</dt>
                  <dd className="font-mono text-xs text-slate-800 tabular-nums">{formatDateTime(complaint.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Assigned At</dt>
                  <dd className="font-mono text-xs text-slate-800 tabular-nums">{formatDateTime(complaint.assignedAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">SLA Target</dt>
                  <dd className="font-mono text-xs text-slate-800 tabular-nums">{formatDateTime(complaint.slaDueAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Resolved At</dt>
                  <dd className="font-mono text-xs text-slate-800 tabular-nums">{formatDateTime(complaint.resolvedAt)}</dd>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                  <dt className="text-slate-500">Total Resolution Time</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatDurationMinutes(complaint.resolutionDurationMinutes)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Assigned Specialist</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {complaint.assignedStaffName || 'Unassigned'}
                  </dd>
                </div>
                {complaint.assignedStaffDepartment && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Staff Department</dt>
                    <dd className="font-medium text-slate-800 text-right">{complaint.assignedStaffDepartment}</dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Admin Controls */}
            {user?.role === 'ADMIN' && (
              <>
                <form onSubmit={handleAssign} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">Assign Staff by Department</h2>
                    <span className="text-[11px] font-medium text-slate-500">{complaint.studentDepartment}</span>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Staff Department</label>
                    <select
                      value={assignDepartment}
                      onChange={(e) => {
                        const dept = e.target.value;
                        setAssignDepartment(dept);
                        if (dept !== 'ALL') {
                          const current = staffList.find((s) => s.id === Number(assignStaffId));
                          if (current && current.department !== dept) setAssignStaffId('');
                        }
                      }}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="ALL">All Departments ({staffList.length})</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept} ({staffList.filter((s) => s.department === dept).length})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Staff Member</label>
                    <select
                      required
                      value={assignStaffId}
                      onChange={(e) => setAssignStaffId(e.target.value ? Number(e.target.value) : '')}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select staff member...</option>
                      {filteredAdminStaff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} — {st.department} · {st.specialization} ({st.availabilityStatus})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Priority Override</label>
                    <select
                      value={assignPriority}
                      onChange={(e) => setAssignPriority(e.target.value as Priority)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Notes</label>
                    <textarea
                      rows={2}
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      placeholder="Diagnostic instructions or access details..."
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !assignStaffId}
                    className="w-full py-2 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
                  >
                    Assign Ticket
                  </button>
                </form>

                <form onSubmit={handleStatusUpdate} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <h2 className="text-sm font-semibold text-slate-900">Update Status</h2>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="SUBMITTED">SUBMITTED</option>
                      <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                      <option value="ASSIGNED">ASSIGNED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
                    <input
                      type="text"
                      value={statusRemarks}
                      onChange={(e) => setStatusRemarks(e.target.value)}
                      placeholder="Optional status transition note..."
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2 px-4 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md"
                  >
                    Save Status Change
                  </button>
                </form>
              </>
            )}

            {/* Staff Controls */}
            {user?.role === 'STAFF' && complaint.status !== 'RESOLVED' && complaint.status !== 'REJECTED' && (() => {
              const myDept = (myStaffProfile?.department || '').toLowerCase();
              const isAssignedToMe = Boolean(myStaffProfile && complaint.assignedStaffId === myStaffProfile.id);
              const isInMyDept = Boolean(
                myDept &&
                  (complaint.targetDepartment.toLowerCase() === myDept ||
                    complaint.studentDepartment.toLowerCase() === myDept ||
                    (complaint.assignedStaffDepartment || '').toLowerCase() === myDept)
              );
              const canManageTicket = !complaint.assignedStaffId || isAssignedToMe || isInMyDept;

              return (
                <>
                  {!isAssignedToMe && (!complaint.assignedStaffId || isInMyDept) && (
                    <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                      <h2 className="text-sm font-semibold text-slate-900">Department Queue Action</h2>
                      <p className="text-xs text-slate-600">
                        This ticket is in {complaint.targetDepartment}. Claim it directly or update its status and resolve below.
                      </p>
                      <button
                        type="button"
                        onClick={handleClaimByStaff}
                        disabled={submitting}
                        className="w-full py-2 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
                      >
                        Claim Ticket (Assign to Me)
                      </button>
                    </div>
                  )}

                  {canManageTicket && (
                    <>
                      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                        <h2 className="text-sm font-semibold text-slate-900">Maintenance & Resolve Actions</h2>
                        {complaint.status !== 'IN_PROGRESS' && (
                          <button
                            type="button"
                            onClick={handleStartWork}
                            disabled={submitting}
                            className="w-full py-2 px-4 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md"
                          >
                            Start Work (Mark In Progress)
                          </button>
                        )}

                        <form onSubmit={handleResolveSubmit} className="space-y-4 pt-3 border-t border-slate-100">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Resolution Remarks</label>
                            <textarea
                              required
                              rows={3}
                              value={resolveRemarks}
                              onChange={(e) => setResolveRemarks(e.target.value)}
                              placeholder="Describe root cause and repair verified..."
                              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Resolution Photo (Optional)</label>
                            <label className="flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-md text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
                              <Upload className="w-4 h-4" />
                              <span>{uploading ? 'Uploading...' : resolveImageUrl ? 'Photo Attached' : 'Upload JPG / PNG'}</span>
                              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleResolutionUpload} />
                            </label>
                          </div>
                          <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="w-full py-2 px-4 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md disabled:opacity-60"
                          >
                            Mark as Resolved
                          </button>
                        </form>
                      </div>

                      <form onSubmit={handleStatusUpdate} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                        <div>
                          <h2 className="text-sm font-semibold text-slate-900">Update Status & Notify Student</h2>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Changes here update the complaint timeline and alert {complaint.studentName}.
                          </p>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                          <select
                            value={newStatus === 'REJECTED' ? 'UNDER_REVIEW' : newStatus}
                            onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                          >
                            <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                            <option value="ASSIGNED">ASSIGNED</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="REOPENED">REOPENED</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Update Note for Student</label>
                          <input
                            type="text"
                            value={statusRemarks}
                            onChange={(e) => setStatusRemarks(e.target.value)}
                            placeholder="Share progress or inspection update..."
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full py-2 px-4 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md disabled:opacity-60"
                        >
                          Save Status & Notify Student
                        </button>
                      </form>
                    </>
                  )}

                  {(!complaint.assignedStaffId || isAssignedToMe) && (
                    <form onSubmit={handleStaffReassign} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Assign to Staff in Department</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Transfer this complaint to a specialist in the appropriate department.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                    <select
                      value={reassignDepartment}
                      onChange={(e) => {
                        setReassignDepartment(e.target.value);
                        setReassignStaffId('');
                      }}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="ALL">All Departments ({staffList.filter((s) => s.id !== complaint.assignedStaffId).length})</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Staff Member</label>
                    <select
                      required
                      value={reassignStaffId}
                      onChange={(e) => setReassignStaffId(e.target.value ? Number(e.target.value) : '')}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select staff in department...</option>
                      {filteredReassignStaff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} — {st.department} · {st.specialization} ({st.availabilityStatus})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Transfer Notes</label>
                    <textarea
                      rows={2}
                      value={reassignNotes}
                      onChange={(e) => setReassignNotes(e.target.value)}
                      placeholder="Reason for transfer or department handoff notes..."
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !reassignStaffId}
                    className="w-full py-2 px-4 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md disabled:opacity-60"
                  >
                    Assign to Department Staff
                  </button>
                  </form>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
