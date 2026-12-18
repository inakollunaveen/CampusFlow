import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { complaintApi, extractApiError, staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Complaint, ComplaintStatus, StaffMember } from '../../types/campusflow';

export const StaffTasksPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab =
    rawTab === 'department'
      ? 'department'
      : rawTab === 'all'
      ? 'all'
      : rawTab === 'my'
      ? 'my'
      : 'assigned';

  const [profile, setProfile] = useState<StaffMember | null>(null);
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<number | null>(null);

  useEffect(() => {
    staffApi.getProfile().then(setProfile).catch(() => {});
  }, []);

  const loadTasks = useCallback(() => {
    setLoading(true);
    const fetcher =
      activeTab === 'department'
        ? staffApi.getDepartmentComplaints(page, 10)
        : activeTab === 'all'
        ? complaintApi.searchAll({ query, status: statusFilter, page, size: 10 })
        : activeTab === 'my'
        ? complaintApi.listMine(page, 10)
        : staffApi.getAssigned(page, 10);
    fetcher
      .then((res) => {
        setTasks(res.content);
        setTotalPages(res.totalPages);
      })
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [activeTab, page, query, statusFilter, showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const switchTab = (tab: 'assigned' | 'department' | 'my' | 'all') => {
    setPage(0);
    if (tab === 'assigned') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const handleClaim = async (id: number) => {
    setClaimingId(id);
    try {
      const updated = await staffApi.claimComplaint(id);
      showToast(`Ticket ${updated.ticketCode} claimed and assigned to you.`, 'success');
      loadTasks();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const pageTitle =
    activeTab === 'department'
      ? `Department Complaints (${profile?.department || 'Department'})`
      : activeTab === 'my'
      ? 'My Submitted Complaints'
      : activeTab === 'all'
      ? 'All Campus Complaints'
      : 'Assigned Complaints';

  return (
    <DashboardLayout
      title={pageTitle}
      breadcrumb={pageTitle}
      action={
        <Link
          to="/staff/submit"
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
        >
          + Add Complaint
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => switchTab('assigned')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'assigned'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Assigned to Me
        </button>
        <button
          type="button"
          onClick={() => switchTab('department')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'department'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Department Complaints {profile ? `(${profile.department})` : ''}
        </button>
        <button
          type="button"
          onClick={() => switchTab('my')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'my'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          My Submitted
        </button>
        <button
          type="button"
          onClick={() => switchTab('all')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'all'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          All Campus Complaints
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {activeTab === 'all' && (
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search ticket, title, building..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ComplaintStatus | '');
                setPage(0);
              }}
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
          </div>
        )}

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading complaints...</div>
        ) : tasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {activeTab === 'department'
              ? 'No complaints in your department yet.'
              : activeTab === 'my'
              ? 'You have not submitted any complaints yet.'
              : activeTab === 'all'
              ? 'No complaints match your filters.'
              : 'No complaints assigned to you yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Student & Dept</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Assigned Staff</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">SLA Due</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tasks.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-blue-700 whitespace-nowrap">
                      <Link to={`/staff/complaints/${c.id}`} className="hover:underline">
                        {c.ticketCode}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <Link to={`/staff/complaints/${c.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                        {c.title}
                      </Link>
                      <p className="text-xs text-slate-500">{c.categoryName} · {c.targetDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{c.studentName}</p>
                      <p className="text-slate-500">{c.studentDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{c.locationBuilding}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {c.assignedStaffName || <span className="text-amber-700 font-medium">Unassigned</span>}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                    <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                    <td className={`py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap ${c.overdue ? 'text-red-700 font-semibold' : 'text-slate-500'}`}>
                      {formatDateTime(c.slaDueAt)} {c.overdue ? '(Overdue)' : ''}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {!c.assignedStaffId && c.status !== 'RESOLVED' && c.status !== 'REJECTED' && (
                          <button
                            type="button"
                            disabled={claimingId === c.id}
                            onClick={() => handleClaim(c.id)}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded disabled:opacity-60"
                          >
                            {claimingId === c.id ? 'Claiming...' : 'Claim'}
                          </button>
                        )}
                        <Link
                          to={`/staff/complaints/${c.id}`}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50"
                        >
                          Manage
                        </Link>
                      </div>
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
    </DashboardLayout>
  );
};
