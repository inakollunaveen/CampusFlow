import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Role } from './types/campusflow';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ComplaintDetailView } from './components/ComplaintDetailView';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { SubmitComplaintPage } from './pages/student/SubmitComplaintPage';
import { StudentComplaintsPage } from './pages/student/StudentComplaintsPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { AdminStaffRegisterPage } from './pages/admin/AdminStaffRegisterPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';

import { StaffDashboard } from './pages/staff/StaffDashboard';
import { StaffTasksPage } from './pages/staff/StaffTasksPage';
import { StaffHistoryPage } from './pages/staff/StaffHistoryPage';
import { StaffProfilePage } from './pages/staff/StaffProfilePage';

const ProtectedRoute: React.FC<{ roles: Role[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    const fallback =
      user.role === 'ADMIN'
        ? '/admin/dashboard'
        : user.role === 'STAFF'
        ? '/staff/dashboard'
        : '/student/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Student Routes */}
            <Route path="/student/dashboard" element={<ProtectedRoute roles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/submit" element={<ProtectedRoute roles={['STUDENT']}><SubmitComplaintPage /></ProtectedRoute>} />
            <Route path="/student/complaints" element={<ProtectedRoute roles={['STUDENT']}><StudentComplaintsPage /></ProtectedRoute>} />
            <Route path="/student/complaints/:id" element={<ProtectedRoute roles={['STUDENT']}><ComplaintDetailView /></ProtectedRoute>} />
            <Route path="/student/notifications" element={<ProtectedRoute roles={['STUDENT']}><NotificationsPage /></ProtectedRoute>} />
            <Route path="/student/profile" element={<ProtectedRoute roles={['STUDENT']}><StudentProfilePage /></ProtectedRoute>} />

            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/complaints" element={<ProtectedRoute roles={['ADMIN']}><AdminComplaintsPage /></ProtectedRoute>} />
            <Route path="/admin/complaints/:id" element={<ProtectedRoute roles={['ADMIN']}><ComplaintDetailView /></ProtectedRoute>} />
            <Route path="/admin/students" element={<ProtectedRoute roles={['ADMIN']}><AdminStudentsPage /></ProtectedRoute>} />
            <Route path="/admin/staff" element={<ProtectedRoute roles={['ADMIN']}><AdminStaffPage /></ProtectedRoute>} />
            <Route path="/admin/staff/register" element={<ProtectedRoute roles={['ADMIN']}><AdminStaffRegisterPage /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute roles={['ADMIN']}><AdminCategoriesPage /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute roles={['ADMIN']}><AdminAnalyticsPage /></ProtectedRoute>} />
            <Route path="/admin/reports" element={<ProtectedRoute roles={['ADMIN']}><AdminReportsPage /></ProtectedRoute>} />
            <Route path="/admin/notifications" element={<ProtectedRoute roles={['ADMIN']}><NotificationsPage /></ProtectedRoute>} />

            {/* Staff Routes */}
            <Route path="/staff/dashboard" element={<ProtectedRoute roles={['STAFF']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/submit" element={<ProtectedRoute roles={['STAFF']}><SubmitComplaintPage /></ProtectedRoute>} />
            <Route path="/staff/tasks" element={<ProtectedRoute roles={['STAFF']}><StaffTasksPage /></ProtectedRoute>} />
            <Route path="/staff/complaints/:id" element={<ProtectedRoute roles={['STAFF']}><ComplaintDetailView /></ProtectedRoute>} />
            <Route path="/staff/history" element={<ProtectedRoute roles={['STAFF']}><StaffHistoryPage /></ProtectedRoute>} />
            <Route path="/staff/notifications" element={<ProtectedRoute roles={['STAFF']}><NotificationsPage /></ProtectedRoute>} />
            <Route path="/staff/profile" element={<ProtectedRoute roles={['STAFF']}><StaffProfilePage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
