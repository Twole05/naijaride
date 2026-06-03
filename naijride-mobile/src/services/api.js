// src/services/api.js
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

// Attach access token to every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = await SecureStore.getItemAsync('refreshToken');
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken: refresh });
        await SecureStore.setItemAsync('accessToken', data.data.accessToken);
        original.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(original);
      } catch {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
  sendOtp: (phone) => api.post('/auth/send-otp', { phone }),
  verifyOtp: (phone, code) => api.post('/auth/verify-otp', { phone, code }),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  logout: () => api.post('/auth/logout'),
};

// ─── User ────────────────────────────────────────────────────────────────────
export const userAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
  myBookings: (page = 1) => api.get(`/users/me/bookings?page=${page}`),
};

// ─── Trips ───────────────────────────────────────────────────────────────────
export const tripAPI = {
  search: (params) => api.get('/trips/search', { params }),
  getById: (id) => api.get(`/trips/${id}`),
};

// ─── Bookings ────────────────────────────────────────────────────────────────
export const bookingAPI = {
  create: (tripId, seatNumbers) => api.post('/bookings', { tripId, seatNumbers }),
  getById: (id) => api.get(`/bookings/${id}`),
  cancel: (id) => api.delete(`/bookings/${id}`),
};

// ─── Payments ────────────────────────────────────────────────────────────────
export const paymentAPI = {
  initiate: (bookingId) => api.post('/payments/initiate', { bookingId }),
  verify: (reference) => api.get(`/payments/verify/${reference}`),
};

// ─── Tracking ────────────────────────────────────────────────────────────────
export const trackingAPI = {
  getLocation: (tripId) => api.get(`/tracking/${tripId}/location`),
  pushLocation: (tripId, data) => api.put(`/tracking/${tripId}/location`, data),
};

// ─── Routes ──────────────────────────────────────────────────────────────────
export const routeAPI = {
  getCities: () => api.get('/routes/cities'),
  getRoutes: () => api.get('/routes'),
};

// ─── Operator ────────────────────────────────────────────────────────────────
export const operatorAPI = {
  onboard: (data) => api.post('/operators/onboard', data),
  getMe: () => api.get('/operators/me'),
  dashboard: () => api.get('/operators/dashboard'),
  getFleet: () => api.get('/operators/fleet'),
  addBus: (data) => api.post('/operators/fleet', data),
  updateBus: (id, data) => api.patch(`/operators/fleet/${id}`, data),
  getDrivers: () => api.get('/operators/drivers'),
  addDriver: (data) => api.post('/operators/drivers', data),
  getTrips: (params) => api.get('/trips', { params }),
  createTrip: (data) => api.post('/trips', data),
  updateTripStatus: (id, status) => api.patch(`/trips/${id}/status`, { status }),
  getTripPassengers: (tripId) => api.get(`/bookings/trips/${tripId}/passengers`),
};

export default api;
