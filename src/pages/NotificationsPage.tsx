import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { formatDateTime } from '../components/StatusBadge';
import { extractApiError, notificationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { NotificationItem } from '../types/campusflow';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    notificationApi
      .list()
      .then(setItems)
      .catch((err) => showToast(extractApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const markRead = async (id: number) => {
    try {
      const updated = await notificationApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  const basePrefix =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'STAFF' ? '/staff' : '/student';

  return (
    <DashboardLayout title="Notifications" breadcrumb="Notifications">
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">You are all caught up</p>
            <p className="text-xs text-slate-500 mt-1">
              Status updates, assignments, and resolution alerts appear here.
            </p>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                n.read ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900 text-sm">{n.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDateTime(n.createdAt)}</span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-blue-700 font-medium">Unread</span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.complaintId && (
                  <Link
                    to={`${basePrefix}/complaints/${n.complaintId}`}
                    className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 bg-white rounded-md hover:bg-blue-50"
                  >
                    View Ticket
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
};
