import axios, { type AxiosInstance } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined'
    ? localStorage.getItem('access_token')
    : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — try refresh
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('access_token', data.accessToken);
          localStorage.setItem('refresh_token', data.refreshToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  },
);

// ─── Auth ────────────────────────────────────────────────────────────────────

export const authApi = {
  signup: (data: { email: string; password: string; name: string }) =>
    api.post('/auth/signup', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout'),
};

// ─── Problems ────────────────────────────────────────────────────────────────

export const problemsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/problems', { params }).then((r) => r.data),
  get: (id: string) => api.get(`/problems/${id}`).then((r) => r.data),
};

// ─── Submissions ─────────────────────────────────────────────────────────────

export const submissionsApi = {
  submit: (data: { problemId: string; language: string; code: string; contestId?: string }) =>
    api.post('/submissions', data).then((r) => r.data),
  get: (id: string) => api.get(`/submissions/${id}`).then((r) => r.data),
  mySubmissions: (params?: Record<string, any>) =>
    api.get('/submissions/me', { params }).then((r) => r.data),
  byProblem: (problemId: string) =>
    api.get(`/submissions/problem/${problemId}`).then((r) => r.data),
};

// ─── Contests ────────────────────────────────────────────────────────────────

export const contestsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/contests', { params }).then((r) => r.data),
  get: (id: string) => api.get(`/contests/${id}`).then((r) => r.data),
  join: (contestId: string) => api.post('/contests/join', { contestId }),
  leaderboard: (id: string) => api.get(`/contests/${id}/leaderboard`).then((r) => r.data),
};

// ─── AI ──────────────────────────────────────────────────────────────────────

export const aiApi = {
  hint: (data: { problemId: string; code: string; language: string }) =>
    api.post('/ai/hint', data).then((r) => r.data),
  evaluate: (data: { problemDescription: string; studentApproach: string }) =>
    api.post('/ai/evaluate', data).then((r) => r.data),
};
