import axios from 'axios';

// ── SELECT CORRECT BACKEND BASE URL ──
// Use VITE_BRANCH to determine dev or main
const BRANCH = import.meta.env.VITE_BRANCH || 'dev';

const BASE_URL =
  BRANCH === 'main'
    ? import.meta.env.VITE_API_URL_MAIN
    : import.meta.env.VITE_API_URL_DEV;

console.log('Using API URL:', BASE_URL); // Remove after testing

// ── CREATE AXIOS INSTANCE ──
const API = axios.create({
  baseURL: BASE_URL, // BASE_URL already includes /api
  headers: { 'Content-Type': 'application/json' },
});

// ── ATTACH JWT TOKEN TO REQUESTS ──
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('ahb_token');
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// ── HANDLE 401 UNAUTHORIZED ──
API.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthRoute =
      err.config?.url?.includes('/auth/login') ||
      err.config?.url?.includes('/auth/register');

    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('ahb_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

/* ─── AUTH ───────────────────────────────────────────────── */
export const signup  = (data) => API.post('/auth/register', data).then(r => r.data);
export const login   = (data) => API.post('/auth/login', data).then(r => r.data);
export const getProfile     = ()     => API.get('/auth/me').then(r => r.data);
export const updateProfile  = (data) => API.put('/auth/me', data).then(r => r.data);
export const changePassword = (data) => API.put('/auth/change-password', data).then(r => r.data);
export const deleteAccount  = (data) => API.delete('/auth/account', { data }).then(r => r.data);

/* ─── ACTIVITIES ─────────────────────────────────────────── */
export const logActivity    = (data) => API.post('/activities', data).then(r => r.data);
export const getActivities  = (type = 'All', range = 'all', search = '') =>
  API.get('/activities', { params: { type, range, ...(search ? { search } : {}) } }).then(r => r.data);
export const updateActivity = (id, data) => API.put(`/activities/${id}`, data).then(r => r.data);
export const deleteActivity = (id) => API.delete(`/activities/${id}`).then(r => r.data);

/* ─── ANALYTICS ──────────────────────────────────────────── */
export const getAnalytics    = (period = 'monthly') => API.get(`/analytics/${period}`).then(r => r.data);
export const getMonthlyTrend = () => API.get('/analytics/trend/monthly').then(r => r.data);
export const getTrend = (period = 'monthly') => {
  const tz = new Date().getTimezoneOffset();
  return API.get(`/analytics/trend/${period}`, { params: { tz } }).then(r => r.data);
};
export const getSummary = () => API.get('/analytics/summary').then(r => r.data);

/* ─── GOALS ──────────────────────────────────────────────── */
export const createGoal      = (data) => API.post('/goals', data).then(r => r.data);
export const getGoals        = ()     => API.get('/goals').then(r => r.data);
export const getGoalProgress = ()     => API.get('/goals/progress').then(r => r.data);
export const deleteGoal      = (id)   => API.delete(`/goals/${id}`).then(r => r.data);

/* ─── ACHIEVEMENTS ───────────────────────────────────────── */
export const getAchievements = () => API.get('/achievements').then(r => r.data);

/* ─── NOTIFICATIONS ──────────────────────────────────────── */
export const getNotifications         = ()   => API.get('/notifications').then(r => r.data);
export const markNotificationRead     = (id) => API.put(`/notifications/${id}/read`).then(r => r.data);
export const markAllNotificationsRead = ()   => API.put('/notifications/mark-all-read').then(r => r.data);
export const dismissNotification      = (id) => API.delete(`/notifications/${id}`).then(r => r.data);

/* ─── ARTICLES ───────────────────────────────────────────── */
export const getArticles = (category) =>
  API.get('/articles', { params: category && category !== 'All' ? { category } : {} }).then(r => r.data);
export const getArticle = (id) => API.get(`/articles/${id}`).then(r => r.data);

export default API;