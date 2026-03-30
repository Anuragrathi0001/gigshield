import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  currentPolicy: null,
  policies: [],
  quote: null,
  loading: false,
};

const policySlice = createSlice({
  name: 'policy',
  initialState,
  reducers: {
    setCurrentPolicy: (state, action) => {
      state.currentPolicy = action.payload;
    },
    setPolicies: (state, action) => {
      state.policies = action.payload;
    },
    setQuote: (state, action) => {
      state.quote = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
  },
});

export const { setCurrentPolicy, setPolicies, setQuote, setLoading } = policySlice.actions;
export default policySlice.reducer;
