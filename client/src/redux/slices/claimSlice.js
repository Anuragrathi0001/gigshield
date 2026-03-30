// src/redux/slices/claimSlice.js — Claim/Payout State

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchMyPayoutsAPI } from '../../api/claim';

export const fetchMyPayouts = createAsyncThunk('claim/fetchMyPayouts', async (_, { rejectWithValue }) => {
  try { const { data } = await fetchMyPayoutsAPI(); return data.claims; }
  catch (err) { return rejectWithValue(err.response?.data?.message); }
});

const claimSlice = createSlice({
  name: 'claim',
  initialState: { claims: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyPayouts.pending,   (state)              => { state.loading = true; })
      .addCase(fetchMyPayouts.fulfilled, (state, { payload }) => { state.loading = false; state.claims = payload; })
      .addCase(fetchMyPayouts.rejected,  (state, { payload }) => { state.loading = false; state.error = payload; });
  },
});

export default claimSlice.reducer;
