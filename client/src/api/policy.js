// src/api/policy.js — Policy API calls
import api from './axiosInstance';
export const fetchTiersAPI      = ()     => api.get('/policy/tiers');
export const fetchMyPoliciesAPI = ()     => api.get('/policy/my');
export const purchasePolicyAPI  = (data) => api.post('/policy/purchase', data);
