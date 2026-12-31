import axios from 'axios'

const TOKEN_KEY = 'medcare_hms_token'

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function extractErrorMessage(err, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  return err?.response?.data?.message || err?.message || fallback
}

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
}

export const publicApi = {
  specialties: () => apiClient.get('/public/specialties').then((r) => r.data),
  doctors: (params) => apiClient.get('/public/doctors', { params }).then((r) => r.data),
  doctor: (id) => apiClient.get(`/public/doctors/${id}`).then((r) => r.data),
  doctorSlots: (id, date) =>
    apiClient.get(`/public/doctors/${id}/slots`, { params: { date } }).then((r) => r.data),
}

export const appointmentApi = {
  create: (payload) => apiClient.post('/appointments', payload).then((r) => r.data),
  list: (params) => apiClient.get('/appointments', { params }).then((r) => r.data),
  cancel: (id) => apiClient.patch(`/appointments/${id}/cancel`).then((r) => r.data),
  confirm: (id) => apiClient.patch(`/appointments/${id}/confirm`).then((r) => r.data),
  complete: (id) => apiClient.patch(`/appointments/${id}/complete`).then((r) => r.data),
}

export const recordApi = {
  create: (payload) => apiClient.post('/records', payload).then((r) => r.data),
  list: () => apiClient.get('/records').then((r) => r.data),
  getByAppointment: (appointmentId) =>
    apiClient.get(`/records/appointment/${appointmentId}`).then((r) => r.data),
}

export const adminApi = {
  dashboard: () => apiClient.get('/admin/dashboard').then((r) => r.data),
  users: () => apiClient.get('/admin/users').then((r) => r.data),
  toggleUserActive: (id) => apiClient.patch(`/admin/users/${id}/toggle-active`).then((r) => r.data),
  createDoctor: (payload) => apiClient.post('/admin/doctors', payload).then((r) => r.data),
  auditLogs: () => apiClient.get('/admin/audit-logs').then((r) => r.data),
}
