import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  claims: [],
  currentClaim: null,
  loading: false,
};

const claimSlice = createSlice({
  name: 'claim',
  initialState,
  reducers: {
    setClaims: (state, action) => {
      state.claims = action.payload;
    },
    setCurrentClaim: (state, action) => {
      state.currentClaim = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
  },
});

export const { setClaims, setCurrentClaim, setLoading } = claimSlice.actions;
export default claimSlice.reducer;
