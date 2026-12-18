import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { adminApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StaffMember } from '../../types/campusflow';

const SPECIALIZATIONS = [
  'Network & Lab Systems',
  'Electrical & HVAC',
  'Plumbing & Civil Maintenance',
  'Classroom AV & Projectors',
  'Hostel Facilities & Carpentry',
  'Campus Transport & Fleet',
  'General Facilities Maintenance',
];

const DEPARTMENTS = [
  'IT Infrastructure',
  'Facilities Engineering',
  'Campus Maintenance',
  'Hostel Operations',
  'Transport & Logistics',
  'Computer Science & Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Applied Sciences',
];

export const AdminStaffRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    employeeCode: '',
    specialization: SPECIALIZATIONS[0],
    department: DEPARTMENTS[0],
    availabilityStatus: 'AVAILABLE' as 'AVAILABLE' | 'BUSY' | 'ON_LEAVE',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdStaff, setCreatedStaff] = useState<StaffMember | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Initial password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await adminApi.createStaff({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        employeeCode: form.employeeCode.trim().toUpperCase(),
      });
      setCreatedStaff(created);
      showToast(`Staff account created for ${created.fullName}.`, 'success');
    } catch (err) {
      setError(extractApiError(err, 'Unable to register maintenance staff member.'));
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCreatedStaff(null);
    setError('');
    setForm({
      fullName: '',
      email: '',
      password: '',
      phone: '',
      employeeCode: '',
      specialization: SPECIALIZATIONS[0],
      department: DEPARTMENTS[0],
      availabilityStatus: 'AVAILABLE',
    });
  };

  return (
    <DashboardLayout
      title="Staff Registration"
      breadcrumb="Staff Registration"
      action={
        <Link
          to="/admin/staff"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Staff Directory</span>
        </Link>
      }
    >
      <div className="max-w-2xl bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        {createdStaff ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-emerald-900">Maintenance Staff Registered</h2>
                <p className="mt-1 text-xs text-emerald-800">
                  {createdStaff.fullName} ({createdStaff.employeeCode}) can now sign in at the login page using{' '}
                  <span className="font-mono font-semibold">{createdStaff.email}</span> and receive complaint assignments.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
              >
                Register Another Staff Member
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/staff')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                View Staff Directory
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Register Maintenance Specialist</h2>
              <p className="mt-1 text-xs text-slate-500">
                Create login credentials and department assignment for campus maintenance technicians.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g., Suresh Verma"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Campus Staff Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="suresh.staff@campusflow.edu"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter temporary password"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employee Code</label>
                <input
                  required
                  value={form.employeeCode}
                  onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                  placeholder="EMP-EL-205"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1-555-0148"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
                <select
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {SPECIALIZATIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Availability Status</label>
                <select
                  value={form.availabilityStatus}
                  onChange={(e) =>
                    setForm({ ...form, availabilityStatus: e.target.value as 'AVAILABLE' | 'BUSY' | 'ON_LEAVE' })
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="AVAILABLE">AVAILABLE — Ready for immediate assignment</option>
                  <option value="BUSY">BUSY — Currently handling existing tickets</option>
                  <option value="ON_LEAVE">ON_LEAVE — Scheduled off-duty</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Link
                  to="/admin/staff"
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-60"
                >
                  {submitting ? 'Registering Staff...' : 'Register Staff Account'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
