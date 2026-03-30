// src/api/worker.js — Worker profile API calls
import api from './axiosInstance';
export const fetchWorkerProfileAPI = ()     => api.get('/worker');
export const updateWorkerProfileAPI = (data) => api.put('/worker', data);
