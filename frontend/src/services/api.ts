import type {
  AdminOverview,
  AuthResponse,
  ChatResponse,
  DashboardStats,
  ScanAnalysisResponse,
  ScanHistoryItem,
  ScanRequest,
  SessionInfo,
  UserProfile,
  UserReport,
  UserSettings,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');

let authToken: string | null = localStorage.getItem('scamshield_token');

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token) {
    localStorage.setItem('scamshield_token', token);
  } else {
    localStorage.removeItem('scamshield_token');
  }
}

export function getAuthToken(): string | null {
  return authToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        message = errBody.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join('; ');
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  const raw = await res.text();
  if (!raw) {
    throw new Error('Empty response from server. Ensure the backend API is running.');
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    if (!import.meta.env.VITE_API_BASE_URL && window.location.hostname.endsWith('.onrender.com')) {
      throw new Error('VITE_API_BASE_URL is not configured on this Render static site. Set it to your backend /api/v1 URL and redeploy.');
    }
    throw new Error('Server returned an unexpected non-JSON response. Check your API URL.');
  }
}

export const api = {
  register: (payload: { email: string; full_name: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  me: () => request<UserProfile>('/auth/me'),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  verifyEmail: (email: string, token: string) =>
    request<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ email, token }) }),

  updateProfile: (full_name: string) =>
    request<UserProfile>('/auth/profile', { method: 'PUT', body: JSON.stringify({ full_name }) }),

  changePassword: (current_password: string, new_password: string) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),

  listSessions: () => request<SessionInfo[]>('/auth/sessions'),

  revokeSession: (sessionId: string) =>
    request<{ message: string }>(`/auth/sessions/${sessionId}`, { method: 'DELETE' }),

  exportUserData: () => request<Record<string, unknown>>('/auth/export-data'),

  deleteAccount: () => request<{ message: string }>('/auth/account', { method: 'DELETE' }),

  runScan: (payload: ScanRequest) =>
    request<ScanAnalysisResponse>('/scans', { method: 'POST', body: JSON.stringify(payload) }),

  listScans: (params?: {
    limit?: number;
    offset?: number;
    risk_level?: string;
    scan_mode?: string;
    search?: string;
    date_from?: string;
    sort_by?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.offset) qs.set('offset', String(params.offset));
    if (params?.risk_level) qs.set('risk_level', params.risk_level);
    if (params?.scan_mode) qs.set('scan_mode', params.scan_mode);
    if (params?.search) qs.set('search', params.search);
    if (params?.date_from) qs.set('date_from', params.date_from);
    if (params?.sort_by) qs.set('sort_by', params.sort_by);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ items: ScanHistoryItem[]; total: number }>(`/scans${suffix}`);
  },

  getScan: (scanId: string) => request<ScanAnalysisResponse>(`/scans/${scanId}`),

  deleteScan: (scanId: string) => request<void>(`/scans/${scanId}`, { method: 'DELETE' }),

  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),

  getThreatIntelStatus: () =>
    request<{ providers: Record<string, string>; recent_lookups: Array<Record<string, unknown>> }>('/threat-intel/status'),

  createReport: (payload: { scan_id?: string | null; report_type: string; notes: string }) =>
    request<UserReport>('/reports', { method: 'POST', body: JSON.stringify(payload) }),

  listReports: () => request<UserReport[]>('/reports'),

  getSettings: () => request<UserSettings>('/settings'),

  updateSettings: (payload: Partial<UserSettings>) =>
    request<UserSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getAdminOverview: () => request<AdminOverview>('/admin/overview'),

  adminUpdateUser: (userId: string, payload: { is_active?: boolean; role?: 'user' | 'admin' }) =>
    request<{ id: string; is_active: boolean; role: string }>(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  submitContact: (payload: { name: string; email: string; message: string }) =>
    request<{ message: string }>('/contact', { method: 'POST', body: JSON.stringify(payload) }),

  chatWithAssistant: (payload: { message: string; scan_id?: string | null }) =>
    request<ChatResponse>('/chat', { method: 'POST', body: JSON.stringify(payload) }),
};
