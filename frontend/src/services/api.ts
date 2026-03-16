import axios, { AxiosInstance, AxiosError } from 'axios';
import { toast } from 'react-toastify';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const message = (error.response?.data as any)?.message || 'An error occurred';
    
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      toast.error('Session expired. Please login again.');
    } else if (error.response?.status === 403) {
      toast.error('Access denied');
    } else if ((error.response?.status ?? 0) >= 500) {
      toast.error('Server error. Please try again later.');
    } else {
      toast.error(message);
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { username: string; email: string; phone: string; password: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  
  getProfile: () =>
    api.get('/auth/profile'),
  
  updateProfile: (data: { email?: string; phone?: string }) =>
    api.put('/auth/profile', data),
  
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/change-password', data),
  
  logout: () =>
    api.post('/auth/logout'),
};

// User API
export const userAPI = {
  getBalance: () =>
    api.get('/user/balance'),
  
  getTransactions: (params?: { page?: number; limit?: number; type?: string }) =>
    api.get('/user/transactions', { params }),
  
  getBets: (params?: { page?: number; limit?: number }) =>
    api.get('/user/bets', { params }),
  
  getGameHistory: () =>
    api.get('/user/game-history'),
  
  verifyGame: (roundId: string) =>
    api.get(`/user/verify-game/${roundId}`),
  
  getLeaderboard: () =>
    api.get('/user/leaderboard'),
};

// Payment API
export const paymentAPI = {
  initiateDeposit: (data: { phoneNumber: string; amount: number }) =>
    api.post('/payments/deposit', data),
  
  checkDepositStatus: (checkoutRequestID: string) =>
    api.get(`/payments/deposit/status/${checkoutRequestID}`),
  
  initiateWithdrawal: (data: { phoneNumber: string; amount: number }) =>
    api.post('/payments/withdrawal', data),
  
  getPaymentHistory: (params?: { page?: number; limit?: number }) =>
    api.get('/payments/history', { params }),
};

// Admin API
export const adminAPI = {
  getDashboardStats: () =>
    api.get('/admin/dashboard'),
  
  getUsers: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    api.get('/admin/users', { params }),
  
  getUser: (userId: number) =>
    api.get(`/admin/users/${userId}`),
  
  addBalance: (userId: number, data: { amount: number; reason?: string }) =>
    api.post(`/admin/users/${userId}/balance`, data),
  
  toggleUserStatus: (userId: number) =>
    api.put(`/admin/users/${userId}/toggle-status`),
  
  getRounds: (params?: { page?: number; limit?: number }) =>
    api.get('/admin/rounds', { params }),
  
  getRound: (roundId: string) =>
    api.get(`/admin/rounds/${roundId}`),
  
  getSettings: () =>
    api.get('/admin/settings'),
  
  updateSettings: (data: Partial<Record<string, string>>) =>
    api.put('/admin/settings', data),
  
  getAdminLogs: (params?: { page?: number; limit?: number }) =>
    api.get('/admin/logs', { params }),
  
  getTransactions: (params?: { page?: number; limit?: number; type?: string }) =>
    api.get('/admin/transactions', { params }),
};

export default api;
