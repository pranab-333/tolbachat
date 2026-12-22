import axios from 'axios';
import toast from 'react-hot-toast';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
api.interceptors.request.use((config) => {
  const s = JSON.parse(localStorage.getItem('session') || 'null');
  if (s) config.headers.Authorization = `Bearer ${s.token}`;
  return config;
});
api.interceptors.response.use((r) => r, (e) => {
  toast.error(e.response?.data?.message || 'Cannot reach the server');
  if (e.response?.status === 401 && localStorage.getItem('session')) {
    localStorage.removeItem('session');
    location.assign('/login');
  }
  return Promise.reject(e);
});
export default api;
