import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { complaintApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Complaint, ComplaintStatus } from '../../types/campusflow';

export const StudentComplaintsPage: React.FC = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState<Complaint[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    complaintApi
      .listMine(page, 10)
      .then((res) => {
        setItems(res.content);
        setTotalPages(res.totalPages);
      })
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [page, showToast]);

  const filtered = items.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.ticketCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.locationBuilding.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardLayout
      title="My Complaints"
      breadcrumb="My Complaints"
      action={
        <Link
          to="/student/submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Complaint</span>
        </Link>
      }
    >
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket, title, building..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'ALL')}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REOPENED">Reopened</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading your complaints...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No matching complaints found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Title & Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">SLA Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-blue-700 whitespace-nowrap">
                      <Link to={`/student/complaints/${c.id}`} className="hover:underline">
                        {c.ticketCode}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <Link to={`/student/complaints/${c.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                        {c.title}
                      </Link>
                      <p className="text-xs text-slate-500">{c.categoryName} · {c.targetDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{c.locationBuilding}</td>
                    <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                    <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                    <td className={`py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap ${c.overdue ? 'text-red-700 font-semibold' : 'text-slate-500'}`}>
                      {formatDateTime(c.slaDueAt)} {c.overdue ? '(Overdue)' : ''}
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
