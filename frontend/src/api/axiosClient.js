import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from localStorage if available
axiosClient.interceptors.request.use(
  (config) => {
    const rawToken = localStorage.getItem('attendflow_token');
    if (rawToken && rawToken !== 'null' && rawToken !== 'undefined') {
      const cleanToken = rawToken.startsWith('Bearer ') ? rawToken.substring(7).trim() : rawToken.trim();
      if (cleanToken) {
        if (typeof config.headers?.set === 'function') {
          config.headers.set('Authorization', `Bearer ${cleanToken}`);
        } else {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${cleanToken}`;
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept responses for uniform error extraction & handling 401
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect if already on login page
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('attendflow_token');
        localStorage.removeItem('attendflow_user');
        window.location.href = '/login';
      }
    }
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    const customError = new Error(message);
    customError.response = error.response;
    return Promise.reject(customError);
  }
);

export default axiosClient;
