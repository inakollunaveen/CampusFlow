import React from 'react';
import { ComplaintStatus, Priority } from '../types/campusflow';
import { AlertTriangle, CheckCircle2, Clock, FileCheck2, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';

export const StatusLabel: React.FC<{ status: ComplaintStatus }> = ({ status }) => {
  const map: Record<ComplaintStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    SUBMITTED: {
      label: 'Submitted',
      cls: 'text-slate-700 bg-slate-100 border-slate-200',
      icon: <Clock className="w-3.5 h-3.5 text-slate-500" />,
    },
    UNDER_REVIEW: {
      label: 'Under Review',
      cls: 'text-blue-800 bg-blue-50 border-blue-200',
      icon: <FileCheck2 className="w-3.5 h-3.5 text-blue-700" />,
    },
    ASSIGNED: {
      label: 'Assigned',
      cls: 'text-indigo-800 bg-indigo-50 border-indigo-200',
      icon: <Clock className="w-3.5 h-3.5 text-indigo-700" />,
    },
    IN_PROGRESS: {
      label: 'In Progress',
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
      icon: <Clock className="w-3.5 h-3.5 text-amber-700" />,
    },
    RESOLVED: {
      label: 'Resolved',
      cls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />,
    },
    REJECTED: {
      label: 'Rejected',
      cls: 'text-red-800 bg-red-50 border-red-200',
      icon: <XCircle className="w-3.5 h-3.5 text-red-700" />,
    },
    REOPENED: {
      label: 'Reopened',
      cls: 'text-orange-800 bg-orange-50 border-orange-200',
      icon: <RotateCcw className="w-3.5 h-3.5 text-orange-700" />,
    },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${cfg.cls}`}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
};

export const PriorityLabel: React.FC<{ priority: Priority }> = ({ priority }) => {
  const map: Record<Priority, { label: string; cls: string; icon?: React.ReactNode }> = {
    LOW: { label: 'Low', cls: 'text-slate-600' },
    MEDIUM: { label: 'Medium', cls: 'text-blue-700' },
    HIGH: { label: 'High', cls: 'text-amber-700', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    CRITICAL: { label: 'Critical', cls: 'text-red-700 font-semibold', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
  };
  const cfg = map[priority];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${cfg.cls}`}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
};

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (minutes == null) return '—';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
