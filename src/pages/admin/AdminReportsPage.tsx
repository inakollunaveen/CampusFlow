import React, { useEffect, useState } from 'react';
import { Download, Star } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime } from '../../components/StatusBadge';
import { adminApi, complaintApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { AdminFeedbackRow, Complaint } from '../../types/campusflow';

export const AdminReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [feedback, setFeedback] = useState<AdminFeedbackRow[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.listFeedback(), complaintApi.searchAll({ page: 0, size: 50 })])
      .then(([fb, cmp]) => {
        setFeedback(fb);
        setComplaints(cmp.content);
      })
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const exportCsv = () => {
    const header = ['Ticket Code', 'Title', 'Category', 'Building', 'Priority', 'Status', 'Student', 'Assigned Staff', 'Created At', 'Resolved At'];
    const rows = complaints.map((c) => [
      c.ticketCode,
      `"${c.title.replace(/"/g, '""')}"`,
      c.categoryName,
      c.locationBuilding,
      c.priority,
      c.status,
      c.studentName,
      c.assignedStaffName || 'Unassigned',
      c.createdAt,
      c.resolvedAt || '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusflow-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV report downloaded.', 'success');
  };

  return (
    <DashboardLayout
      title="Reports & Student Feedback"
      breadcrumb="Reports & Feedback"
      action={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      }
    >
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Student Post-Resolution Feedback</h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading feedback...</div>
        ) : feedback.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No student feedback submitted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {feedback.map((f) => (
              <div key={f.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-blue-700">{f.ticketCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-900">{f.complaintTitle}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">{f.comments || 'No written comments.'}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    By {f.studentName} · {formatDateTime(f.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${n <= f.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-200'}`}
                    />
                  ))}
                  <span className="ml-2 font-mono text-xs font-semibold text-slate-800 tabular-nums">{f.rating}/5</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
