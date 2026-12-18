import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { adminApi, categoryApi, complaintApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Category, Complaint, ComplaintStatus, Priority, StaffMember } from '../../types/campusflow';

export const AdminComplaintsPage: React.FC = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [items, setItems] = useState<Complaint[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [status, setStatus] = useState<ComplaintStatus | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Quick-assign modal state
  const [assignTarget, setAssignTarget] = useState<Complaint | null>(null);
  const [assignDept, setAssignDept] = useState('ALL');
  const [assignStaffId, setAssignStaffId] = useState<number | ''>('');
  const [assignPriority, setAssignPriority] = useState<Priority>('MEDIUM');
  const [assignNotes, setAssignNotes] = useState('');
  const [assignSubmitting, setAssignSubmitting] = useState(false);

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => {});
    adminApi.listStaff().then(setStaffList).catch(() => {});
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await complaintApi.searchAll({
        query,
        categoryId,
        priority,
        status,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        size: 10,
      });
      setItems(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [query, categoryId, priority, status, fromDate, toDate, page, showToast]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const resetFilters = () => {
    setQuery('');
    setCategoryId('');
    setPriority('');
    setStatus('');
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  const openAssignModal = (c: Complaint) => {
    setAssignTarget(c);
    const hasDeptStaff = staffList.some((s) => s.department === c.targetDepartment);
    setAssignDept(hasDeptStaff ? c.targetDepartment : 'ALL');
    setAssignStaffId(c.assignedStaffId || '');
    setAssignPriority(c.priority);
    setAssignNotes('');
  };

  const handleQuickAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !assignStaffId) return;
    setAssignSubmitting(true);
    try {
      await complaintApi.assign(assignTarget.id, {
        staffId: Number(assignStaffId),
        priorityOverride: assignPriority,
        assignmentNotes: assignNotes,
      });
      showToast(`Ticket ${assignTarget.ticketCode} assigned.`, 'success');
      setAssignTarget(null);
      loadComplaints();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setAssignSubmitting(false);
    }
  };

  const staffDepartments = Array.from(new Set(staffList.map((s) => s.department).filter(Boolean))).sort();
  const filteredModalStaff = staffList.filter(
    (s) => assignDept === 'ALL' || s.department === assignDept
  );

  return (
    <DashboardLayout title="All Campus Complaints" breadcrumb="All Complaints">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(0); }}
              placeholder="Search ticket, title, building..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => { setCategoryId(e.target.value ? Number(e.target.value) : ''); setPage(0); }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => { setPriority(e.target.value as Priority | ''); setPage(0); }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value as ComplaintStatus | ''); setPage(0); }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REOPENED">Reopened</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md"
          >
            Reset Filters
          </button>

          <div className="lg:col-span-3 flex items-center gap-2 text-xs text-slate-600">
            <span>From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <span>To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(0); }}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="lg:col-span-3 flex items-center justify-end text-xs font-mono text-slate-500 tabular-nums">
            {totalElements} total matching tickets
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading complaints...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No complaints match your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Assign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-blue-700 whitespace-nowrap">
                      <Link to={`/admin/complaints/${c.id}`} className="hover:underline">
                        {c.ticketCode}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <Link to={`/admin/complaints/${c.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                        {c.title}
                      </Link>
                      <p className="text-xs text-slate-500">{c.categoryName} · {c.locationBuilding} · {c.targetDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{c.studentName}</p>
                      <p className="text-slate-500">{c.studentDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {c.assignedStaffName ? (
                        <div>
                          <p className="font-medium text-slate-900">{c.assignedStaffName}</p>
                          {c.assignedStaffDepartment && <p className="text-slate-500">{c.assignedStaffDepartment}</p>}
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                    <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(c.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {c.status !== 'RESOLVED' && c.status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => openAssignModal(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{c.assignedStaffId ? 'Reassign' : 'Assign'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="font-mono tabular-nums">Page {page + 1} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Assign Staff by Department</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {assignTarget.ticketCode} · Target: {assignTarget.targetDepartment}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickAssign} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Staff Department</label>
                <select
                  value={assignDept}
                  onChange={(e) => {
                    const dept = e.target.value;
                    setAssignDept(dept);
                    if (dept !== 'ALL') {
                      const current = staffList.find((s) => s.id === Number(assignStaffId));
                      if (current && current.department !== dept) setAssignStaffId('');
                    }
                  }}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="ALL">All Departments ({staffList.length})</option>
                  {staffDepartments.map((dept) => (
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
                  {filteredModalStaff.map((st) => (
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
                  placeholder="Instructions or access details..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignSubmitting || !assignStaffId}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
                >
                  {assignSubmitting ? 'Assigning...' : 'Assign Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
