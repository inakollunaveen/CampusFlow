import axios from 'axios';
import type {
  AdminDashboardSummary,
  AdminFeedbackRow,
  AnalyticsReport,
  ApiResponse,
  AuthUser,
  Category,
  Complaint,
  ComplaintStatus,
  DuplicateWarningItem,
  FeedbackItem,
  NotificationItem,
  PagedResponse,
  Priority,
  SeverityLevel,
  StaffMember,
  StudentDirectoryItem,
  StudentProfile,
} from '../types/campusflow';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

let inMemoryToken: string | null = null;

export function setApiAuthToken(token: string | null) {
  inMemoryToken = token;
}

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiResponse<Record<string, string>> | undefined;
    if (data?.data && typeof data.data === 'object') {
      const first = Object.values(data.data)[0];
      if (first) return first;
    }
    if (data?.message) return data.message;
  }
  return fallback;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await api.post<ApiResponse<AuthUser>>('/auth/login', { email, password });
    return res.data.data;
  },
  register: async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    studentRollNumber: string;
    department: string;
    academicYear: number;
    hostelBlock?: string;
    roomNumber?: string;
  }) => {
    const res = await api.post<ApiResponse<AuthUser>>('/auth/register', payload);
    return res.data.data;
  },
};

export const categoryApi = {
  list: async () => {
    const res = await api.get<ApiResponse<Category[]>>('/categories');
    return res.data.data;
  },
};

export const fileApi = {
  uploadImage: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await api.post<ApiResponse<{ url: string }>>('/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.url;
  },
};

export const studentApi = {
  getProfile: async () => {
    const res = await api.get<ApiResponse<StudentProfile>>('/students/profile');
    return res.data.data;
  },
  updateProfile: async (payload: {
    fullName: string;
    phone: string;
    department: string;
    academicYear: number;
    hostelBlock: string;
    roomNumber: string;
  }) => {
    const res = await api.put<ApiResponse<StudentProfile>>('/students/profile', payload);
    return res.data.data;
  },
};

export const complaintApi = {
  checkDuplicates: async (categoryId: number, locationBuilding: string) => {
    const res = await api.get<ApiResponse<DuplicateWarningItem[]>>('/complaints/check-duplicates', {
      params: { categoryId, locationBuilding },
    });
    return res.data.data;
  },
  create: async (payload: {
    categoryId: number;
    title: string;
    description: string;
    locationBuilding: string;
    roomOrArea?: string;
    targetDepartment?: string;
    assignedStaffId?: number;
    severityLevel: SeverityLevel;
    priority?: Priority;
    attachmentUrl?: string | null;
  }) => {
    const res = await api.post<ApiResponse<Complaint>>('/complaints', payload);
    return res.data.data;
  },
  listMine: async (page = 0, size = 10) => {
    const res = await api.get<ApiResponse<PagedResponse<Complaint>>>('/complaints/my', {
      params: { page, size },
    });
    return res.data.data;
  },
  getById: async (id: number | string) => {
    const res = await api.get<ApiResponse<Complaint>>(`/complaints/${id}`);
    return res.data.data;
  },
  searchAll: async (params: {
    query?: string;
    categoryId?: number | '';
    priority?: Priority | '';
    status?: ComplaintStatus | '';
    fromDate?: string;
    toDate?: string;
    page?: number;
    size?: number;
  }) => {
    const cleaned: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 10,
    };
    if (params.query) cleaned.query = params.query;
    if (params.categoryId) cleaned.categoryId = params.categoryId;
    if (params.priority) cleaned.priority = params.priority;
    if (params.status) cleaned.status = params.status;
    if (params.fromDate) cleaned.fromDate = params.fromDate;
    if (params.toDate) cleaned.toDate = params.toDate;
    const res = await api.get<ApiResponse<PagedResponse<Complaint>>>('/complaints', { params: cleaned });
    return res.data.data;
  },
  assign: async (id: number, payload: { staffId: number; priorityOverride?: Priority; assignmentNotes?: string }) => {
    const res = await api.put<ApiResponse<Complaint>>(`/complaints/${id}/assign`, payload);
    return res.data.data;
  },
  updateStatus: async (
    id: number,
    payload: { status: ComplaintStatus; priorityOverride?: Priority; remarks?: string }
  ) => {
    const res = await api.put<ApiResponse<Complaint>>(`/complaints/${id}/status`, payload);
    return res.data.data;
  },
  reopen: async (id: number, reason: string) => {
    const res = await api.put<ApiResponse<Complaint>>(`/complaints/${id}/reopen`, { reason });
    return res.data.data;
  },
};

export const staffApi = {
  getAssigned: async (page = 0, size = 10) => {
    const res = await api.get<ApiResponse<PagedResponse<Complaint>>>('/staff/assigned-complaints', {
      params: { page, size },
    });
    return res.data.data;
  },
  getDepartmentComplaints: async (page = 0, size = 10) => {
    const res = await api.get<ApiResponse<PagedResponse<Complaint>>>('/staff/department-complaints', {
      params: { page, size },
    });
    return res.data.data;
  },
  claimComplaint: async (id: number) => {
    const res = await api.put<ApiResponse<Complaint>>(`/staff/complaints/${id}/claim`);
    return res.data.data;
  },
  getDirectory: async () => {
    const res = await api.get<ApiResponse<StaffMember[]>>('/staff/directory');
    return res.data.data;
  },
  reassignComplaint: async (id: number, payload: { staffId: number; assignmentNotes?: string }) => {
    const res = await api.put<ApiResponse<Complaint>>(`/staff/complaints/${id}/reassign`, payload);
    return res.data.data;
  },
  resolveComplaint: async (id: number, payload: { resolutionRemarks: string; resolutionImageUrl?: string | null }) => {
    const res = await api.put<ApiResponse<Complaint>>(`/staff/complaints/${id}/resolve`, payload);
    return res.data.data;
  },
  getProfile: async () => {
    const res = await api.get<ApiResponse<StaffMember>>('/staff/profile');
    return res.data.data;
  },
};

export const adminApi = {
  getDashboard: async () => {
    const res = await api.get<ApiResponse<AdminDashboardSummary>>('/admin/dashboard');
    return res.data.data;
  },
  getAnalytics: async () => {
    const res = await api.get<ApiResponse<AnalyticsReport>>('/admin/analytics');
    return res.data.data;
  },
  listStudents: async () => {
    const res = await api.get<ApiResponse<StudentDirectoryItem[]>>('/admin/students');
    return res.data.data;
  },
  listStaff: async () => {
    const res = await api.get<ApiResponse<StaffMember[]>>('/admin/staff');
    return res.data.data;
  },
  createStaff: async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    employeeCode: string;
    specialization: string;
    department: string;
    availabilityStatus?: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
  }) => {
    const res = await api.post<ApiResponse<StaffMember>>('/admin/staff', payload);
    return res.data.data;
  },
  toggleUserActive: async (userId: number) => {
    await api.put(`/admin/users/${userId}/toggle-active`);
  },
  createCategory: async (payload: {
    name: string;
    description: string;
    defaultPriority: Priority;
    slaHours: number;
    active: boolean;
  }) => {
    const res = await api.post<ApiResponse<Category>>('/admin/categories', payload);
    return res.data.data;
  },
  updateCategory: async (
    id: number,
    payload: {
      name: string;
      description: string;
      defaultPriority: Priority;
      slaHours: number;
      active: boolean;
    }
  ) => {
    const res = await api.put<ApiResponse<Category>>(`/admin/categories/${id}`, payload);
    return res.data.data;
  },
  listFeedback: async () => {
    const res = await api.get<ApiResponse<AdminFeedbackRow[]>>('/admin/feedback');
    return res.data.data;
  },
};

export const notificationApi = {
  list: async () => {
    const res = await api.get<ApiResponse<NotificationItem[]>>('/notifications');
    return res.data.data;
  },
  markRead: async (id: number) => {
    const res = await api.put<ApiResponse<NotificationItem>>(`/notifications/${id}/read`);
    return res.data.data;
  },
};

export const feedbackApi = {
  submit: async (complaintId: number, rating: number, comments: string) => {
    const res = await api.post<ApiResponse<FeedbackItem>>('/feedback', { complaintId, rating, comments });
    return res.data.data;
  },
};

export default api;
