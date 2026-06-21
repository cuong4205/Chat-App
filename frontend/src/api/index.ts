import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost/api';
const api: AxiosInstance = axios.create({ baseURL: BASE, timeout: 10000 });

api.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const t = localStorage.getItem('accessToken');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

let refreshing = false;
let queue: Array<{ resolve: (t: string) => void; reject: (e: any) => void }> = [];

api.interceptors.response.use(
  r => r,
  async error => {
    const orig = error.config;
    if (error.response?.status !== 401 || orig._retry) return Promise.reject(error);
    orig._retry = true;
    const uid = localStorage.getItem('userId');
    const rt = localStorage.getItem('refreshToken');
    if (!uid || !rt) {
      clearAuth();
      window.location.href = '/login';
      return Promise.reject(error);
    }
    if (refreshing)
      return new Promise((res, rej) => {
        queue.push({ resolve: res, reject: rej });
      }).then(t => {
        orig.headers.Authorization = `Bearer ${t}`;
        return api(orig);
      });
    refreshing = true;
    try {
      const { data } = await axios.post(`${BASE}/auth/refresh`, { userId: uid, refreshToken: rt });
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      queue.forEach(p => p.resolve(data.accessToken));
      queue = [];
      orig.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(orig);
    } catch (e) {
      queue.forEach(p => p.reject(e));
      queue = [];
      clearAuth();
      window.location.href = '/login';
      return Promise.reject(e);
    } finally {
      refreshing = false;
    }
  },
);

export function clearAuth() {
  ['accessToken', 'refreshToken', 'userId'].forEach(k => localStorage.removeItem(k));
}
export default api;

export const authApi = {
  register: (d: { email: string; username: string; displayName: string; password: string }) =>
    api.post('/auth/register', d).then(r => r.data),
  login: (d: { email: string; password: string }) => api.post('/auth/login', d).then(r => r.data),
  logout: () => api.post('/auth/logout').then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }).then(r => r.data),
  resetPassword: (token: string, newPassword: string) =>
    api.post('/auth/reset-password', { token, newPassword }).then(r => r.data),
  verifyEmail: (token: string) => api.get(`/auth/verify-email?token=${token}`).then(r => r.data),
};

export const usersApi = {
  search: (q: string) => api.get(`/users/search?q=${encodeURIComponent(q)}`).then(r => r.data),
  getById: (id: string) => api.get(`/users/${id}`).then(r => r.data),
  update: (id: string, data: { displayName?: string; avatarUrl?: string }) =>
    api.patch(`/users/${id}`, data).then(r => r.data),
};

export const roomsApi = {
  list: () => api.get('/rooms').then(r => r.data),
  get: (id: string) => api.get(`/rooms/${id}`).then(r => r.data),
  getMembers: (roomId: string) => api.get(`/rooms/${roomId}/members`).then(r => r.data),
  createDirect: (targetUserId: string) =>
    api.post('/rooms/direct', { targetUserId }).then(r => r.data),
  createGroup: (name: string, memberIds: string[]) =>
    api.post('/rooms/group', { name, memberIds }).then(r => r.data),
  addMember: (roomId: string, userId: string) =>
    api.post(`/rooms/${roomId}/members`, { userId }).then(r => r.data),
  removeMember: (roomId: string, userId: string) =>
    api.delete(`/rooms/${roomId}/members/${userId}`).then(r => r.data),
};

export const messagesApi = {
  history: (roomId: string, page = 1, limit = 50) =>
    api.get(`/messages?roomId=${roomId}&page=${page}&limit=${limit}`).then(r => r.data),
  send: (roomId: string, content: string) =>
    api.post('/messages', { roomId, content }).then(r => r.data),
  delete: (messageId: string) => api.delete(`/messages/${messageId}`).then(r => r.data),
  markRead: (roomId: string) => api.post(`/messages/${roomId}/read`).then(r => r.data),
  unread: (roomId: string) => api.get(`/messages/${roomId}/unread`).then(r => r.data),
};
