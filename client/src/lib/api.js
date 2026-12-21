import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Authorization Bearer token from localStorage('agroguide-auth')
api.interceptors.request.use(
  (config) => {
    try {
      const authData = localStorage.getItem('agroguide-auth');
      if (authData) {
        const parsed = JSON.parse(authData);
        const token = parsed?.state?.token;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (error) {
      console.error('Failed to read auth token from localStorage:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: on 401 error, clear localStorage and redirect to /login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('agroguide-auth');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const logoutUser = () => api.post('/auth/logout');

// Dashboard endpoints
export const getStates = () => api.get('/dashboard/states');
export const getStateData = (state) =>
  api.get(`/dashboard/${encodeURIComponent(state)}`);
export const getStateCropStats = (state, metric = 'All') =>
  api.get(`/dashboard/${encodeURIComponent(state)}/crop-stats`, {
    params: metric && metric !== 'All' ? { metric } : {},
  });

// AI Chat endpoints
export const askAI = (data) => api.post('/chat', data);
export const getChatHistory = () => api.get('/chat/history');
export const clearChatHistory = () => api.delete('/chat/history');

// Crop Vision Scanner endpoint
export const scanCrop = (formData) =>
  api.post('/vision/scan', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

// Widget endpoints
export const getWeather = (district) =>
  api.get(`/widgets/weather?district=${encodeURIComponent(district)}`);
export const getMandiPrices = () => api.get('/widgets/mandi');
export const getNearbyFarmland = (lat, lon) =>
  api.get('/widgets/farmland', { params: { lat, lon }, timeout: 50000 });
export const getNearbyCrops = (district, state) =>
  api.get('/map/nearby-crops', { params: { district, state } });

export default api;
