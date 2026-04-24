// frontend/utils/axiosConfig.js - VERSIÓN FINAL PARA PRODUCCIÓN
import axios from 'axios';

// ✅ URL base de la API: incluye el prefijo /api que espera el backend
const API_URL = import.meta.env.VITE_API_URL || 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://api.gonboost.com/api');  // <-- ahora incluye /api

// ✅ Modo desarrollo
const hostname = window.location.hostname;
const isDev = hostname === 'localhost' || 
              hostname === '127.0.0.1' || 
              /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname);

console.log('🌐 API URL configurada:', API_URL);
console.log('🔧 Modo desarrollo:', isDev);

// Instancia principal
const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Interceptor de request
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    if (isDev) console.log(`📤 [${config.method?.toUpperCase()}] ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de respuesta
axiosInstance.interceptors.response.use(
  (response) => {
    if (isDev) console.log(`✅ [${response.status}] ${response.config.url}`);
    return response;
  },
  (error) => {
    const { response, config } = error;
    if (isDev) {
      console.group(`❌ Error en ${config?.url || 'URL desconocida'}`);
      if (error.code === 'ECONNABORTED') console.error(`⏱️ TIMEOUT: ${config?.timeout}ms`);
      else if (response?.status === 404) console.error(`🔍 404: ${config?.baseURL}${config?.url}`);
      else if (response?.status === 401) console.warn('🔒 401 - No autorizado');
      else if (response?.status === 500) console.error('💥 500 - Error interno');
      else if (!response) console.error('🌐 Error de red:', error.message);
      console.groupEnd();
    }
    return Promise.reject(error);
  }
);

// Helper PayPal
export const createPayPalOrder = async (orderData) => {
  const response = await axiosInstance.post('/payments/paypal/create', orderData, { timeout: 45000 });
  return response.data;
};

// Helper health check (sin el prefijo /api)
export const checkBackendHealth = async () => {
  try {
    const response = await axios.get('https://api.gonboost.com/health', { timeout: 5000 });
    return response.data;
  } catch (error) {
    console.error('Backend no responde:', error.message);
    return { status: 'error', message: 'Backend no disponible' };
  }
};

export default axiosInstance;