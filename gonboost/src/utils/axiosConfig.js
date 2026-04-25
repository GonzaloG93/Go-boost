// frontend/utils/axiosConfig.js - CORREGIDO

import axios from 'axios';

// ✅ CORRECTO - Solo la URL base, SIN /api al final
const API_URL = import.meta.env.VITE_API_URL || 'https://api.gonboost.com';

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Solo un interceptor para el Token
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Interceptor de respuesta para depuración
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error("❌ Error de API:", {
        status: error.response?.status,
        url: error.config?.url,
        method: error.config?.method,
        baseURL: error.config?.baseURL,
        fullURL: `${error.config?.baseURL}${error.config?.url}`
      });
    } else {
      console.error("❌ Error de conexión:", error.message);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;