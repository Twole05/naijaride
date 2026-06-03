// src/store/index.js
import { configureStore, createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as SecureStore from 'expo-secure-store';
import { authAPI, tripAPI, bookingAPI, paymentAPI, routeAPI } from '../services/api';

// ─── Auth Slice ───────────────────────────────────────────────────────────────
export const sendOtp = createAsyncThunk('auth/sendOtp', async (phone, { rejectWithValue }) => {
  try { const { data } = await authAPI.sendOtp(phone); return data; }
  catch (e) { return rejectWithValue(e.response?.data?.message || 'Failed to send OTP'); }
});

export const verifyOtp = createAsyncThunk('auth/verifyOtp', async ({ phone, code }, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.verifyOtp(phone, code);
    await SecureStore.setItemAsync('accessToken', data.data.accessToken);
    await SecureStore.setItemAsync('refreshToken', data.data.refreshToken);
    return data.data;
  } catch (e) { return rejectWithValue(e.response?.data?.message || 'Invalid OTP'); }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  await authAPI.logout().catch(() => {});
  await SecureStore.deleteItemAsync('accessToken');
  await SecureStore.deleteItemAsync('refreshToken');
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, loading: false, error: null, otpSent: false },
  reducers: { clearError: (s) => { s.error = null; } },
  extraReducers: (b) => {
    b.addCase(sendOtp.pending, (s) => { s.loading = true; s.error = null; })
     .addCase(sendOtp.fulfilled, (s) => { s.loading = false; s.otpSent = true; })
     .addCase(sendOtp.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
     .addCase(verifyOtp.pending, (s) => { s.loading = true; s.error = null; })
     .addCase(verifyOtp.fulfilled, (s, a) => { s.loading = false; s.user = a.payload.user; s.otpSent = false; })
     .addCase(verifyOtp.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
     .addCase(logout.fulfilled, (s) => { s.user = null; s.otpSent = false; });
  },
});

// ─── Trips Slice ──────────────────────────────────────────────────────────────
export const searchTrips = createAsyncThunk('trips/search', async (params, { rejectWithValue }) => {
  try { const { data } = await tripAPI.search(params); return data.data; }
  catch (e) { return rejectWithValue(e.response?.data?.message || 'Search failed'); }
});

export const fetchCities = createAsyncThunk('trips/cities', async (_, { rejectWithValue }) => {
  try { const { data } = await routeAPI.getCities(); return data.data; }
  catch (e) { return rejectWithValue(e.response?.data?.message); }
});

const tripsSlice = createSlice({
  name: 'trips',
  initialState: { results: [], cities: [], loading: false, error: null, selectedTrip: null },
  reducers: { selectTrip: (s, a) => { s.selectedTrip = a.payload; } },
  extraReducers: (b) => {
    b.addCase(searchTrips.pending, (s) => { s.loading = true; s.error = null; })
     .addCase(searchTrips.fulfilled, (s, a) => { s.loading = false; s.results = a.payload; })
     .addCase(searchTrips.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
     .addCase(fetchCities.fulfilled, (s, a) => { s.cities = a.payload; });
  },
});

// ─── Booking Slice ────────────────────────────────────────────────────────────
export const createBooking = createAsyncThunk('bookings/create', async ({ tripId, seats }, { rejectWithValue }) => {
  try { const { data } = await bookingAPI.create(tripId, seats); return data.data; }
  catch (e) { return rejectWithValue(e.response?.data?.message || 'Booking failed'); }
});

export const initiatePayment = createAsyncThunk('bookings/pay', async (bookingId, { rejectWithValue }) => {
  try { const { data } = await paymentAPI.initiate(bookingId); return data.data; }
  catch (e) { return rejectWithValue(e.response?.data?.message || 'Payment failed'); }
});

const bookingSlice = createSlice({
  name: 'bookings',
  initialState: { current: null, paymentUrl: null, loading: false, error: null },
  reducers: { clearBooking: (s) => { s.current = null; s.paymentUrl = null; } },
  extraReducers: (b) => {
    b.addCase(createBooking.pending, (s) => { s.loading = true; s.error = null; })
     .addCase(createBooking.fulfilled, (s, a) => { s.loading = false; s.current = a.payload; })
     .addCase(createBooking.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
     .addCase(initiatePayment.pending, (s) => { s.loading = true; })
     .addCase(initiatePayment.fulfilled, (s, a) => { s.loading = false; s.paymentUrl = a.payload.authorizationUrl; })
     .addCase(initiatePayment.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
  },
});

export const { clearError } = authSlice.actions;
export const { selectTrip } = tripsSlice.actions;
export const { clearBooking } = bookingSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    trips: tripsSlice.reducer,
    bookings: bookingSlice.reducer,
  },
});
