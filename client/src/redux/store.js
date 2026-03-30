import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import policyReducer from './policySlice';
import claimReducer from './claimSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    policy: policyReducer,
    claim: claimReducer,
  },
});

export default store;
