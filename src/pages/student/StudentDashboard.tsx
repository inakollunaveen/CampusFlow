import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { complaintApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Complaint } from '../../types/campusflow';

export const StudentDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    complaintApi
      .listMine(0, 20)
      .then((res) => setComplaints(res.content))
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const total = complaints.length;
  const open = complaints.filter((c) => !['RESOLVED', 'REJECTED'].includes(c.status)).length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const awaitingFeedback = complaints.filter((c) => c.status === 'RESOLVED' && !c.feedback).length;

  return (
    <DashboardLayout
      title="Student Dashboard"
      breadcrumb="Dashboard"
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Submitted</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Active / Open</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">{open}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Resolved</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">{resolved}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Pending Feedback</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">{awaitingFeedback}</p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Complaints</h2>
          <Link to="/student/complaints" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No complaints submitted yet</p>
            <p className="text-xs text-slate-500 mt-1">Report a classroom, Wi-Fi, lab, or hostel issue to start tracking.</p>
            <Link
              to="/student/submit"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Submit First Complaint
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {complaints.slice(0, 6).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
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
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(c.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};
