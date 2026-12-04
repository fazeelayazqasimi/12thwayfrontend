import axios from 'axios';
import { getErrorMessage } from './api';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const platformApi = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

platformApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('erp_platform_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

platformApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('erp_platform_token');
      window.dispatchEvent(new Event('erp:platform-unauthorized'));
    }
    return Promise.reject(error);
  }
);

export { getErrorMessage };