// src/api/admin.js — Admin API calls
import api from './axiosInstance';
export const fetchStatsAPI      = () => api.get('/admin/stats');
export const fetchFraudQueueAPI = () => api.get('/admin/fraud-queue');
export const fetchAuditLogsAPI  = () => api.get('/admin/audit-logs');
