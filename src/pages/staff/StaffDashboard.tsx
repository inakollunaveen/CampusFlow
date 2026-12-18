import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatDateTime, PriorityLabel, StatusLabel } from '../../components/StatusBadge';
import { complaintApi, extractApiError, staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Complaint, StaffMember } from '../../types/campusflow';

export const StaffDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StaffMember | null>(null);
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [deptComplaints, setDeptComplaints] = useState<Complaint[]>([]);
  const [campusComplaints, setCampusComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<number | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      staffApi.getProfile(),
      staffApi.getAssigned(0, 20),
      staffApi.getDepartmentComplaints(0, 20),
      complaintApi.searchAll({ page: 0, size: 10 }),
    ])
      .then(([prof, assignedRes, deptRes, allRes]) => {
        setProfile(prof);
        setTasks(assignedRes.content);
        setDeptComplaints(deptRes.content);
        setCampusComplaints(allRes.content);
      })
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleClaim = async (id: number) => {
    setClaimingId(id);
    try {
      const claimed = await staffApi.claimComplaint(id);
      showToast(`Ticket ${claimed.ticketCode} assigned to you.`, 'success');
      loadData();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const activeTasks = tasks.filter((t) => !['RESOLVED', 'REJECTED'].includes(t.status));
  const openDeptQueue = deptComplaints.filter((c) => !['RESOLVED', 'REJECTED'].includes(c.status));
  const openCampus = campusComplaints.filter((c) => !['RESOLVED', 'REJECTED'].includes(c.status));
  const completed = tasks.filter((t) => t.status === 'RESOLVED').length;
  const overdue = activeTasks.filter((t) => t.overdue).length;

  return (
    <DashboardLayout
      title={profile ? `Staff Dashboard · ${profile.department}` : 'Maintenance Staff Dashboard'}
      breadcrumb="Dashboard"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/staff/submit"
            className="px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            + Add Complaint
          </Link>
          <Link
            to="/staff/tasks?tab=all"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            All Complaints
          </Link>
          <Link
            to="/staff/tasks"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            Task Queue
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Assigned to Me</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{activeTasks.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Department Queue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">{openDeptQueue.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">{completed}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Overdue SLA</p>
          <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${overdue > 0 ? 'text-red-700' : 'text-slate-900'}`}>
            {overdue}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Active Assigned Complaints</h2>
            <Link to="/staff/tasks" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>All tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading tasks...</div>
          ) : activeTasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No active assignments right now.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Issue & Building</th>
                    <th className="py-3 px-4">Student Dept</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">SLA Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeTasks.map((c) => (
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
                        <p className="text-xs text-slate-500">{c.locationBuilding}{c.roomOrArea ? ` · ${c.roomOrArea}` : ''}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{c.studentDepartment}</td>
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
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Department Complaints {profile ? `(${profile.department})` : ''}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Student-submitted complaints routed to your department. Claim unassigned tickets or inspect details.
              </p>
            </div>
            <Link to="/staff/tasks?tab=department" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>Full department queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading department complaints...</div>
          ) : openDeptQueue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No open student complaints in your department right now.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Issue</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Assigned Staff</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {openDeptQueue.slice(0, 6).map((c) => (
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
                        <p className="text-xs text-slate-500">{c.categoryName} · {c.locationBuilding}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{c.studentName}</p>
                        <p className="text-slate-500">{c.studentDepartment}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {c.assignedStaffName || <span className="text-amber-700 font-medium">Unassigned</span>}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                      <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!c.assignedStaffId ? (
                          <button
                            type="button"
                            disabled={claimingId === c.id}
                            onClick={() => handleClaim(c.id)}
                            className="px-3 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded disabled:opacity-60"
                          >
                            {claimingId === c.id ? 'Claiming...' : 'Claim Ticket'}
                          </button>
                        ) : (
                          <Link
                            to={`/staff/complaints/${c.id}`}
                            className="px-3 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50"
                          >
                            Open
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Open Campus Complaints</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Campus-wide open student tickets available for staff review, status updates, and resolution.
              </p>
            </div>
            <Link to="/staff/tasks?tab=all" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>View all campus complaints</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading campus complaints...</div>
          ) : openCampus.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No open campus complaints right now.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Issue</th>
                    <th className="py-3 px-4">Target Dept</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {openCampus.slice(0, 6).map((c) => (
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
                        <p className="text-xs text-slate-500">{c.studentName} ({c.studentDepartment}) · {c.locationBuilding}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">{c.targetDepartment}</td>
                      <td className="py-3 px-4 whitespace-nowrap"><PriorityLabel priority={c.priority} /></td>
                      <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={c.status} /></td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/staff/complaints/${c.id}`}
                          className="px-3 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded"
                        >
                          Manage & Resolve
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};
