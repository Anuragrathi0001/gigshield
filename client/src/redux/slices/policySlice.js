// src/redux/slices/policySlice.js — Policy State

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchMyPoliciesAPI, fetchTiersAPI } from '../../api/policy';

export const fetchTiers = createAsyncThunk('policy/fetchTiers', async (_, { rejectWithValue }) => {
  try { const { data } = await fetchTiersAPI(); return data.tiers; }
  catch (err) { return rejectWithValue(err.response?.data?.message); }
});

export const fetchMyPolicies = createAsyncThunk('policy/fetchMyPolicies', async (_, { rejectWithValue }) => {
  try { const { data } = await fetchMyPoliciesAPI(); return data.policies; }
  catch (err) { return rejectWithValue(err.response?.data?.message); }
});

const policySlice = createSlice({
  name: 'policy',
  initialState: { tiers: [], policies: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTiers.fulfilled,       (state, { payload }) => { state.tiers    = payload; })
      .addCase(fetchMyPolicies.pending,    (state)              => { state.loading   = true; })
      .addCase(fetchMyPolicies.fulfilled,  (state, { payload }) => { state.loading   = false; state.policies = payload; })
      .addCase(fetchMyPolicies.rejected,   (state, { payload }) => { state.loading   = false; state.error = payload; });
  },
});

export default policySlice.reducer;
