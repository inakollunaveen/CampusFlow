import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { extractApiError, studentApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StudentProfile } from '../../types/campusflow';

export const StudentProfilePage: React.FC = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    studentApi
      .getProfile()
      .then(setProfile)
      .catch((err) => showToast(extractApiError(err), 'error'));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await studentApi.updateProfile({
        fullName: profile.fullName,
        phone: profile.phone,
        department: profile.department,
        academicYear: profile.academicYear,
        hostelBlock: profile.hostelBlock,
        roomNumber: profile.roomNumber,
      });
      setProfile(updated);
      showToast('Profile saved.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Student Profile" breadcrumb="Profile">
      {!profile ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-500">
          Loading profile...
        </div>
      ) : (
        <form onSubmit={handleSave} className="max-w-2xl bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Roll Number</label>
              <input
                disabled
                value={profile.studentRollNumber}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Campus Email</label>
              <input
                disabled
                value={profile.email}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input
                required
                value={profile.department}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year</label>
              <select
                value={profile.academicYear}
                onChange={(e) => setProfile({ ...profile, academicYear: Number(e.target.value) })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {[1, 2, 3, 4, 5].map((y) => (
                  <option key={y} value={y}>Year {y}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hostel Block</label>
              <input
                value={profile.hostelBlock}
                onChange={(e) => setProfile({ ...profile, hostelBlock: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Room Number</label>
              <input
                value={profile.roomNumber}
                onChange={(e) => setProfile({ ...profile, roomNumber: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
};
