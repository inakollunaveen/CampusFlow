import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { adminApi, complaintApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { AdminDashboardSummary, Complaint } from '../../types/campusflow';

export const AdminDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [recent, setRecent] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getDashboard(), complaintApi.searchAll({ page: 0, size: 8 })])
      .then(([sum, page]) => {
        setSummary(sum);
        setRecent(page.content);
      })
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout
      title="Administration Dashboard"
      breadcrumb="Dashboard"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/staff/register"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            Register Staff
          </Link>
          <Link
            to="/admin/analytics"
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            View Analytics
          </Link>
        </div>
      }
    >
      {loading || !summary ? (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">Total Complaints</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{summary.totalComplaints}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">Pending Review</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">{summary.pendingComplaints}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">{summary.inProgressComplaints}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">Resolved</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">{summary.resolvedComplaints}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">Rejected</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-600 tabular-nums">{summary.rejectedComplaints}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">SLA Overdue</p>
            <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${summary.overdueComplaints > 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {summary.overdueComplaints}
            </p>
          </div>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Incoming & Active Tickets</h2>
          <Link to="/admin/complaints" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
            <span>Manage all complaints</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Issue</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">SLA Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recent.map((c) => (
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
                    <p className="text-xs text-slate-500">{c.categoryName} · {c.locationBuilding}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">{c.studentName}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {c.assignedStaffName || <span className="text-slate-400">Unassigned</span>}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                  <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                  <td className={`py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap ${c.overdue ? 'text-red-700 font-semibold' : 'text-slate-500'}`}>
                    {formatDateTime(c.slaDueAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
};
