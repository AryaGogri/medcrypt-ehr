import axios from 'axios';
import {
  User,
  MedicalReport,
  ReportPermission,
  AuditLog,
  AccessRequest,
  DashboardStats,
  VerificationResult,
} from '../types/index.ts';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // Send HttpOnly cookies
});

// Interceptor to attach Authorization header if token stored in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('medcrypt_jwt');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const apiService = {
  // Authentication
  auth: {
    login: async (credentials: { email: string; password: string }) => {
      const res = await api.post('/auth/login', credentials);
      if (res.data.token) {
        localStorage.setItem('medcrypt_jwt', res.data.token);
      }
      return res.data;
    },
    register: async (payload: any) => {
      const res = await api.post('/auth/register', payload);
      if (res.data.token) {
        localStorage.setItem('medcrypt_jwt', res.data.token);
      }
      return res.data;
    },
    logout: async () => {
      localStorage.removeItem('medcrypt_jwt');
      return (await api.post('/auth/logout')).data;
    },
    getMe: async (): Promise<{ user: User }> => {
      return (await api.get('/auth/me')).data;
    },
    updateProfile: async (payload: any) => {
      return (await api.put('/auth/profile', payload)).data;
    },
  },

  // Medical Reports
  reports: {
    upload: async (formData: FormData): Promise<{ report: MedicalReport }> => {
      return (
        await api.post('/reports/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      ).data;
    },
    getPatientReports: async (): Promise<{ reports: MedicalReport[] }> => {
      return (await api.get('/reports/patient-reports')).data;
    },
    getDoctorShared: async (): Promise<{ reports: any[] }> => {
      return (await api.get('/reports/doctor-shared')).data;
    },
    getDetails: async (id: string | number): Promise<{ report: MedicalReport; permission?: any; sharedWith?: ReportPermission[] }> => {
      return (await api.get(`/reports/${id}/details`)).data;
    },
    verifyIntegrity: async (id: string | number): Promise<VerificationResult> => {
      return (await api.get(`/reports/${id}/verify`)).data;
    },
    download: async (id: string | number, filename: string) => {
      const response = await api.get(`/reports/${id}/download`, {
        responseType: 'blob',
      });
      const contentType = response.headers['content-type'] ? String(response.headers['content-type']) : 'application/octet-stream';
      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
  },

  // Sharing & Permissions
  sharing: {
    getDoctors: async (): Promise<{ doctors: any[] }> => {
      return (await api.get('/sharing/doctors')).data;
    },
    grant: async (payload: { report_id: number | string; doctor_id: number; expires_at?: string; notes?: string }) => {
      return (await api.post('/sharing/grant', payload)).data;
    },
    revoke: async (permission_id: number | string) => {
      return (await api.post('/sharing/revoke', { permission_id })).data;
    },
    getRequests: async (): Promise<{ requests: AccessRequest[] }> => {
      return (await api.get('/sharing/requests')).data;
    },
    respondRequest: async (payload: { request_id: number | string; decision: 'approved' | 'rejected'; expires_at?: string }) => {
      return (await api.post('/sharing/requests/respond', payload)).data;
    },
    requestAccess: async (payload: { report_id: number | string; reason: string }) => {
      return (await api.post('/sharing/requests/create', payload)).data;
    },
  },

  // Admin Governance
  admin: {
    getStats: async (): Promise<{ stats: DashboardStats; recentLogs: AuditLog[] }> => {
      return (await api.get('/admin/stats')).data;
    },
    getUsers: async (): Promise<{ users: User[] }> => {
      return (await api.get('/admin/users')).data;
    },
    toggleUser: async (user_id: number, is_active: boolean) => {
      return (await api.post('/admin/users/toggle-active', { user_id, is_active })).data;
    },
    getAuditLogs: async (params?: { status?: string; action?: string; limit?: number }): Promise<{ logs: AuditLog[] }> => {
      return (await api.get('/admin/audit-logs', { params })).data;
    },
  },

  // Academic Tampering Simulation
  tampering: {
    simulate: async (payload: { report_id: number | string; tamper_type: 'ciphertext' | 'auth_tag' | 'sha256_hash' | 'metadata_hmac' }) => {
      return (await api.post('/tampering/simulate', payload)).data;
    },
    restore: async (report_id: number | string) => {
      return (await api.post('/tampering/restore', { report_id })).data;
    },
    getStatus: async (report_id: number | string): Promise<{ is_tampered: boolean; tamper_type?: string; tampered_at?: string }> => {
      return (await api.get(`/tampering/status/${report_id}`)).data;
    },
  },

  // Health
  health: {
    check: async () => {
      return (await api.get('/health')).data;
    },
  },
};
