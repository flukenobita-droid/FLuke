import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/me', data),
  getUsers: () => API.get('/auth/users'),
};

export const projectAPI = {
  getProjects: () => API.get('/projects'),
  getProject: (id) => API.get(`/projects/${id}`),
  createProject: (data) => API.post('/projects', data),
  updateProject: (id, data) => API.put(`/projects/${id}`, data),
};

export const poAPI = {
  getPOs: (params) => API.get('/purchase-orders', { params }),
  getPO: (id) => API.get(`/purchase-orders/${id}`),
  createPO: (data) => API.post('/purchase-orders', data),
  updatePO: (id, data) => API.put(`/purchase-orders/${id}`, data),
  signPO: (id, data) => API.post(`/purchase-orders/${id}/sign`, data),
};

export const milestoneAPI = {
  getMilestones: (params) => API.get('/milestones', { params }),
  getMilestone: (id) => API.get(`/milestones/${id}`),
  createMilestone: (data) => API.post('/milestones', data),
  updateMilestone: (id, data) => API.put(`/milestones/${id}`, data),
  submitForInspection: (id) => API.post(`/milestones/${id}/submit`),
  reviewMilestone: (id, data) => API.post(`/milestones/${id}/review`, data),
};

export const paymentAPI = {
  getPayments: (params) => API.get('/payments', { params }),
  getPayment: (id) => API.get(`/payments/${id}`),
  requestPayment: (data) => API.post('/payments/request', data),
  approvePayment: (id) => API.post(`/payments/${id}/approve`),
  processPayment: (id, data) => API.post(`/payments/${id}/process`, data),
  getSummary: (params) => API.get('/payments/summary', { params }),
};

export const boqAPI = {
  getItems: (params) => API.get('/boq/items', { params }),
  createItem: (data) => API.post('/boq/items', data),
  updateItem: (id, data) => API.put(`/boq/items/${id}`, data),
  deleteItem: (id) => API.delete(`/boq/items/${id}`),
  getDrawings: (params) => API.get('/boq/drawings', { params }),
  uploadDrawing: (data) => API.post('/boq/drawings', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const workAPI = {
  getProgress: (params) => API.get('/work/progress', { params }),
  submitProgress: (data) => API.post('/work/progress', data),
  verifyProgress: (id, data) => API.post(`/work/progress/${id}/verify`, data),
  getInspections: (params) => API.get('/work/inspections', { params }),
  createInspection: (data) => API.post('/work/inspections', data),
  completeInspection: (id, data) => API.post(`/work/inspections/${id}/complete`, data),
};

export const dashboardAPI = {
  getStats: () => API.get('/dashboard'),
  getReports: (params) => API.get('/reports', { params }),
  getAuditTrail: (params) => API.get('/audit', { params }),
};

export const messageAPI = {
  getMessages: (params) => API.get('/messages', { params }),
  sendMessage: (data) => API.post('/messages', data),
  markAsRead: (projectId) => API.put(`/messages/${projectId}/read`),
};

export const notificationAPI = {
  getNotifications: () => API.get('/notifications'),
  markRead: (id) => API.put(`/notifications/${id}/read`),
  markAllRead: () => API.put('/notifications/read-all'),
};

export const subscriptionAPI = {
  getPlans: () => API.get('/subscription/plans'),
  getMySubscription: () => API.get('/subscription/my-subscription'),
  getStatus: () => API.get('/subscription/status'),
  checkFeature: (feature) => API.get(`/subscription/check-feature?feature=${feature}`),
  subscribe: (data) => API.post('/subscription/subscribe', data),
  cancel: () => API.post('/subscription/cancel'),
  getPayments: () => API.get('/subscription/payments'),
};

export default API;
