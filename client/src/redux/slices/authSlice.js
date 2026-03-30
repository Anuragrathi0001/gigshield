// src/redux/slices/authSlice.js — Authentication State

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loginAPI, registerAPI } from '../../api/auth';

/** loginUser — Async thunk for worker login */
export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await loginAPI(credentials);
    localStorage.setItem('gigshield_token', data.token);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

/** registerUser — Async thunk for worker registration */
export const registerUser = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
  try {
    const { data } = await registerAPI(userData);
    localStorage.setItem('gigshield_token', data.token);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: localStorage.getItem('gigshield_token') || null,
    user: null,
    loading: false,
    error: null,
  },
  reducers: {
    /** logout — Clears auth state and token from storage */
    logout: (state) => {
      state.token = null;
      state.user  = null;
      localStorage.removeItem('gigshield_token');
    },
    setUser: (state, action) => { state.user = action.payload; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending,    (state) => { state.loading = true; state.error = null; })
      .addCase(loginUser.fulfilled,  (state, { payload }) => { state.loading = false; state.token = payload.token; state.user = payload.user; })
      .addCase(loginUser.rejected,   (state, { payload }) => { state.loading = false; state.error = payload; })
      .addCase(registerUser.pending,   (state) => { state.loading = true; state.error = null; })
      .addCase(registerUser.fulfilled, (state, { payload }) => { state.loading = false; state.token = payload.token; state.user = payload.user; })
      .addCase(registerUser.rejected,  (state, { payload }) => { state.loading = false; state.error = payload; });
  },
});

export const { logout, setUser } = authSlice.actions;
export default authSlice.reducer;
