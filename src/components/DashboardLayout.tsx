import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../services/api';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FileText,
  FolderCog,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  UserCheck,
  UserCircle2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export const DashboardLayout: React.FC<{
  title: string;
  breadcrumb: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, breadcrumb, action, children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    notificationApi
      .list()
      .then((items) => {
        if (active) setUnreadCount(items.filter((n) => !n.read).length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const navItems: NavItem[] =
    user?.role === 'ADMIN'
      ? [
          { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/admin/complaints', label: 'All Complaints', icon: <ClipboardList className="w-4 h-4" /> },
          { to: '/admin/students', label: 'Students', icon: <Users className="w-4 h-4" /> },
          { to: '/admin/staff', label: 'Maintenance Staff', icon: <UserCheck className="w-4 h-4" /> },
          { to: '/admin/staff/register', label: 'Staff Registration', icon: <UserPlus className="w-4 h-4" /> },
          { to: '/admin/categories', label: 'Categories', icon: <FolderCog className="w-4 h-4" /> },
          { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
          { to: '/admin/reports', label: 'Reports & Feedback', icon: <FileText className="w-4 h-4" /> },
        ]
      : user?.role === 'STAFF'
      ? [
          { to: '/staff/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/staff/submit', label: 'Add Complaint', icon: <MessageSquarePlus className="w-4 h-4" /> },
          { to: '/staff/tasks', label: 'Assigned Tasks', icon: <ClipboardList className="w-4 h-4" /> },
          { to: '/staff/tasks?tab=department', label: 'Department Complaints', icon: <Users className="w-4 h-4" /> },
          { to: '/staff/tasks?tab=my', label: 'My Submitted', icon: <FileText className="w-4 h-4" /> },
          { to: '/staff/tasks?tab=all', label: 'All Complaints', icon: <FileText className="w-4 h-4" /> },
          { to: '/staff/history', label: 'Task History', icon: <History className="w-4 h-4" /> },
          { to: '/staff/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
          { to: '/staff/profile', label: 'Profile', icon: <UserCircle2 className="w-4 h-4" /> },
        ]
      : [
          { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/student/submit', label: 'Submit Complaint', icon: <MessageSquarePlus className="w-4 h-4" /> },
          { to: '/student/complaints', label: 'My Complaints', icon: <ClipboardList className="w-4 h-4" /> },
          { to: '/student/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
          { to: '/student/profile', label: 'Profile', icon: <UserCircle2 className="w-4 h-4" /> },
        ];

  const notificationsPath =
    user?.role === 'ADMIN'
      ? '/admin/notifications'
      : user?.role === 'STAFF'
      ? '/staff/notifications'
      : '/student/notifications';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            CampusFlow
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-4 flex-1 overflow-y-auto">
          <p className="px-3 mb-2 text-xs font-medium text-slate-500">
            {user?.role === 'ADMIN' ? 'Administration' : user?.role === 'STAFF' ? 'Maintenance Portal' : 'Student Portal'}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const currentFull = `${location.pathname}${location.search}`;
              const active = item.to.includes('?')
                ? currentFull === item.to
                : (location.pathname === item.to && !location.search) ||
                  (item.to === '/admin/complaints' && location.pathname.startsWith('/admin/complaints/')) ||
                  (item.to === '/student/complaints' && location.pathname.startsWith('/student/complaints/')) ||
                  (item.to === '/staff/tasks' && location.pathname.startsWith('/staff/complaints/'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-md border border-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>CampusFlow</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-slate-900 font-medium">{breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={notificationsPath}
              aria-label="View notifications"
              className="relative inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
            >
              <Bell className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-semibold text-blue-700">
                  ({unreadCount})
                </span>
              )}
            </Link>
            {action}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};
