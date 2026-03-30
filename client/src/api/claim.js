// src/api/claim.js — Claim/Payout API calls
import api from './axiosInstance';
export const fetchMyPayoutsAPI = ()   => api.get('/claim/my');
export const fetchPayoutByIdAPI = (id) => api.get(`/claim/${id}`);
