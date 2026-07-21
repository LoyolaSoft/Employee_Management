import axios from 'axios';
import { store } from '@/store';
import { setCredentials, logOut } from '@/store/authSlice';

const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5120';
const api = axios.create({
  baseURL: `${apiBaseURL}/api`,
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Refresh
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (token) {
      prom.resolve(token);
    } else {
      prom.reject(error);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 and not already retrying
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        store.dispatch(logOut());
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${apiBaseURL}/api/auth/refresh-token`, {
          refreshToken,
        });

        const { accessToken, refreshToken: newRefreshToken, email, firstName, lastName, role, permissions, menuItems } = response.data;

        // Save new credentials in Redux and localStorage
        store.dispatch(
          setCredentials({
            token: accessToken,
            refreshToken: newRefreshToken,
            user: { email, firstName, lastName, role, permissions, menuItems },
          })
        );

        processQueue(null, accessToken);
        isRefreshing = false;

        // Retry original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        store.dispatch(logOut());
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const logFrontendError = async (errorData: any) => {
  try {
    await api.post('/logs/error', errorData);
  } catch (err) {
    console.error('Failed to log frontend error to server', err);
  }
};

export default api;
