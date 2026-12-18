import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { adminApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StudentDirectoryItem } from '../../types/campusflow';

export const AdminStudentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState<StudentDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState<StudentDirectoryItem | null>(null);

  const load = () => {
    setLoading(true);
    adminApi
      .listStudents()
      .then(setStudents)
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [showToast]);

  const handleToggle = async () => {
    if (!confirmTarget) return;
    try {
      await adminApi.toggleUserActive(confirmTarget.userId);
      showToast('Student account status updated.', 'success');
      setConfirmTarget(null);
      load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Manage Students" breadcrumb="Students">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading students...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Name & Email</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Year</th>
                  <th className="py-3 px-4">Hostel</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">{s.studentRollNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{s.department}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">Year {s.academicYear}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{s.hostelBlock || 'Day Scholar'}</td>
                    <td className="py-3 px-4 text-xs font-medium">
                      <span className={s.active ? 'text-emerald-700' : 'text-red-700'}>
                        {s.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(s)}
                        className="px-3 py-1 text-xs font-medium border border-slate-300 rounded hover:bg-slate-50"
                      >
                        {s.active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.active ? 'Suspend Student Account?' : 'Activate Student Account?'}
        description={`Change access status for ${confirmTarget?.fullName} (${confirmTarget?.studentRollNumber}).`}
        confirmLabel={confirmTarget?.active ? 'Suspend' : 'Activate'}
        destructive={Boolean(confirmTarget?.active)}
        onConfirm={handleToggle}
        onCancel={() => setConfirmTarget(null)}
      />
    </DashboardLayout>
  );
};
