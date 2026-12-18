import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { extractApiError, staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StaffMember } from '../../types/campusflow';

export const StaffProfilePage: React.FC = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StaffMember | null>(null);

  useEffect(() => {
    staffApi
      .getProfile()
      .then(setProfile)
      .catch((err) => showToast(extractApiError(err), 'error'));
  }, [showToast]);

  return (
    <DashboardLayout title="Maintenance Specialist Profile" breadcrumb="Profile">
      {!profile ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-500">Loading profile...</div>
      ) : (
        <div className="max-w-xl bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <dl className="space-y-4 text-sm">
            <div className="flex justify-between pb-3 border-b border-slate-100">
              <dt className="text-slate-500">Full Name</dt>
              <dd className="font-medium text-slate-900">{profile.fullName}</dd>
            </div>
            <div className="flex justify-between pb-3 border-b border-slate-100">
              <dt className="text-slate-500">Employee Code</dt>
              <dd className="font-mono text-slate-900">{profile.employeeCode}</dd>
            </div>
            <div className="flex justify-between pb-3 border-b border-slate-100">
              <dt className="text-slate-500">Email</dt>
              <dd className="text-slate-900">{profile.email}</dd>
            </div>
            <div className="flex justify-between pb-3 border-b border-slate-100">
              <dt className="text-slate-500">Specialization</dt>
              <dd className="font-medium text-slate-900">{profile.specialization}</dd>
            </div>
            <div className="flex justify-between pb-3 border-b border-slate-100">
              <dt className="text-slate-500">Department</dt>
              <dd className="text-slate-900">{profile.department}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Availability</dt>
              <dd className="font-medium text-emerald-700">{profile.availabilityStatus}</dd>
            </div>
          </dl>
        </div>
      )}
    </DashboardLayout>
  );
};
