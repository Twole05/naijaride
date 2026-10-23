// src/store/authSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../services/api';

export const sendOtp = createAsyncThunk('auth/sendOtp', async (phone, { rejectWithValue }) => {
  try { await authAPI.sendOtp(phone); return phone; }
  catch (e) { return rejectWithValue(e.response?.data?.message || 'Failed to send OTP'); }
});

export const verifyOtp = createAsyncThunk('auth/verifyOtp', async ({ phone, code }, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.verifyOtp(phone, code);
    localStorage.setItem('accessToken', data.data.accessToken);
    localStorage.setItem('refreshToken', data.data.refreshToken);
    return data.data.user;
  } catch (e) { return rejectWithValue(e.response?.data?.message || 'Invalid OTP'); }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  await authAPI.logout().catch(() => {});
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
});

const storedUser = (() => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
})();

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: storedUser, loading: false, error: null, otpSent: false, otpPhone: '' },
  reducers: {
    clearError: s => { s.error = null; },
    setUser:    (s, a) => { s.user = a.payload; localStorage.setItem('user', JSON.stringify(a.payload)); },
  },
  extraReducers: b => {
    b.addCase(sendOtp.pending,    s     => { s.loading = true;  s.error = null; })
     .addCase(sendOtp.fulfilled,  (s,a) => { s.loading = false; s.otpSent = true; s.otpPhone = a.payload; })
     .addCase(sendOtp.rejected,   (s,a) => { s.loading = false; s.error = a.payload; })
     .addCase(verifyOtp.pending,  s     => { s.loading = true;  s.error = null; })
     .addCase(verifyOtp.fulfilled,(s,a) => { s.loading = false; s.user = a.payload; s.otpSent = false; localStorage.setItem('user', JSON.stringify(a.payload)); })
     .addCase(verifyOtp.rejected, (s,a) => { s.loading = false; s.error = a.payload; })
     .addCase(logout.fulfilled,   s     => { s.user = null; localStorage.removeItem('user'); });
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
