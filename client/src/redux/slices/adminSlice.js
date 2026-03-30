// src/redux/slices/adminSlice.js — Admin State

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchStatsAPI, fetchFraudQueueAPI } from '../../api/admin';

export const fetchAdminStats = createAsyncThunk('admin/fetchStats', async (_, { rejectWithValue }) => {
  try { const { data } = await fetchStatsAPI(); return data.stats; }
  catch (err) { return rejectWithValue(err.response?.data?.message); }
});

export const fetchFraudQueue = createAsyncThunk('admin/fetchFraudQueue', async (_, { rejectWithValue }) => {
  try { const { data } = await fetchFraudQueueAPI(); return data.workers; }
  catch (err) { return rejectWithValue(err.response?.data?.message); }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState: { stats: null, fraudQueue: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminStats.fulfilled,  (state, { payload }) => { state.stats      = payload; })
      .addCase(fetchFraudQueue.fulfilled,  (state, { payload }) => { state.fraudQueue = payload; })
      .addCase(fetchAdminStats.pending,    (state)              => { state.loading = true; })
      .addCase(fetchAdminStats.rejected,   (state, { payload }) => { state.loading = false; state.error = payload; });
  },
});

export default adminSlice.reducer;
