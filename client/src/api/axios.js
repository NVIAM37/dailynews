import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  withCredentials: true,
});


// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dailynews-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global response error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    // Only force-logout on a real 401 from the server (invalid/expired token)
    // Do NOT logout on network errors (backend offline) — that would clear a valid session
    if (status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/admin/login' && currentPath !== '/') {
        localStorage.removeItem('dailynews-token');
        localStorage.removeItem('dailynews-admin');
        localStorage.removeItem('dailynews-user-type');
        // Let the components handle the redirect or state reset based on token removal.
        // Or if they are in admin dashboard, send to admin login
        if (currentPath.startsWith('/admin')) {
          window.location.href = '/admin/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
