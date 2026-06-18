// src/utils/axios.js
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Axios instance with credentials enabled for cookie-based auth
const api = axios.create({
  baseURL: BASE_URL, // BASE_URL already includes /api
  withCredentials: true, // Send cookies with requests
});

// Request interceptor - send token in Authorization header for mobile/cross-site compatibility
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Cookies are also automatically sent when withCredentials is true
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 Token Expired/Invalid
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response, config } = error;

    if (response && response.status === 401) {
      console.warn(`🔒 Auth Failure (401) on: ${config.url}`);

      // Token is invalid or expired
      localStorage.clear();

      // Only redirect if not already on login page to avoid loops
      const isLoginPage = window.location.pathname.includes('/login');
      if (!isLoginPage) {
        console.log('🔄 Redirecting to login due to 401');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;