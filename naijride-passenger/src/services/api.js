// src/services/api.js
import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({ baseURL: BASE, timeout: 15000 });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('accessToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(r => r, async err => {
  const orig = err.config;
  if (err.response?.status === 401 && !orig._retry) {
    orig._retry = true;
    try {
      const refresh = localStorage.getItem('refreshToken');
      const { data } = await axios.post(`${BASE}/auth/refresh`, { refreshToken: refresh });
      localStorage.setItem('accessToken', data.data.accessToken);
      orig.headers.Authorization = `Bearer ${data.data.accessToken}`;
      return api(orig);
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
  }
  return Promise.reject(err);
});

export const authAPI = {
  sendOtp:   phone       => api.post('/auth/send-otp', { phone }),
  verifyOtp: (phone, code) => api.post('/auth/verify-otp', { phone, code }),
  logout:    ()          => api.post('/auth/logout'),
};

export const userAPI = {
  getMe:      ()     => api.get('/users/me'),
  updateMe:   data   => api.put('/users/me', data),
  myBookings: (page=1) => api.get(`/users/me/bookings?page=${page}&limit=20`),
};

export const tripAPI = {
  search:  params => api.get('/trips/search', { params }),
  getById: id     => api.get(`/trips/${id}`),
};

export const bookingAPI = {
  create:  (tripId, seatNumbers) => api.post('/bookings', { tripId, seatNumbers }),
  getById: id => api.get(`/bookings/${id}`),
  cancel:  id => api.delete(`/bookings/${id}`),
};

export const paymentAPI = {
  initiate: bookingId => api.post('/payments/initiate', { bookingId }),
  verify:   reference => api.get(`/payments/verify/${reference}`),
};

export const trackingAPI = {
  getLocation: tripId => api.get(`/tracking/${tripId}/location`),
};

export const routeAPI = {
  getCities: () => api.get('/routes/cities'),
  getRoutes: () => api.get('/routes'),
};

export default api;
