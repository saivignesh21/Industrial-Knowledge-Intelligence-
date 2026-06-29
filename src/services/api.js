import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: BASE })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Auth
export const authAPI = {
  demoLogin: () => api.post('/api/auth/demo-login'),
  login: (username, password) => api.post('/api/auth/login', { username, password }),
  register: (data) => api.post('/api/auth/register', data),
}

// Dashboard
export const dashboardAPI = {
  overview: () => api.get('/api/dashboard/overview'),
  activity: () => api.get('/api/dashboard/activity-feed'),
}

// Documents
export const documentsAPI = {
  list: (params) => api.get('/api/documents/', { params }),
  upload: (formData, onProgress) =>
    api.post('/api/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
    }),
  get: (id) => api.get(`/api/documents/${id}`),
  delete: (id) => api.delete(`/api/documents/${id}`),
  stats: () => api.get('/api/documents/stats/summary'),
}

// Query / Copilot
export const queryAPI = {
  ask: (payload) => api.post('/api/query/ask', payload),
  maintenance: (equipment_id, issue_description) =>
    api.post('/api/query/maintenance', { equipment_id, issue_description }),
  compliance: (regulation, topic) =>
    api.post('/api/query/compliance', { regulation, topic }),
  history: () => api.get('/api/query/history'),
  suggestions: () => api.get('/api/query/suggestions'),
}

// Maintenance
export const maintenanceAPI = {
  list: (params) => api.get('/api/maintenance/records', { params }),
  create: (data) => api.post('/api/maintenance/records', data),
  health: () => api.get('/api/maintenance/equipment-health'),
  alerts: () => api.get('/api/maintenance/predictive-alerts'),
  rca: (id) => api.get(`/api/maintenance/rca/${id}`),
}

// Compliance
export const complianceAPI = {
  list: (params) => api.get('/api/compliance/items', { params }),
  create: (data) => api.post('/api/compliance/items', data),
  dashboard: () => api.get('/api/compliance/dashboard'),
  auditPackage: (regulation) => api.get('/api/compliance/audit-package', { params: { regulation } }),
}

// Knowledge Graph
export const graphAPI = {
  visualization: () => api.get('/api/graph/visualization'),
  equipment: (tag) => api.get(`/api/graph/equipment/${tag}`),
  stats: () => api.get('/api/graph/stats'),
}

export default api
