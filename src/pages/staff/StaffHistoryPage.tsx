import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, formatDurationMinutes, StatusLabel } from '../../components/StatusBadge';
import { extractApiError, staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Complaint } from '../../types/campusflow';

export const StaffHistoryPage: React.FC = () => {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    staffApi
      .getAssigned(0, 50)
      .then((res) => setTasks(res.content.filter((c) => c.status === 'RESOLVED')))
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout title="Completed Task History" breadcrumb="Task History">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading task history...</div>
        ) : tasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No completed tasks recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Issue & Resolution</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Resolved At</th>
                  <th className="py-3 px-4 text-right">Duration</th>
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
                      <p className="font-medium text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{c.resolutionRemarks}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(c.resolvedAt)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 tabular-nums text-right whitespace-nowrap">
                      {formatDurationMinutes(c.resolutionDurationMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
