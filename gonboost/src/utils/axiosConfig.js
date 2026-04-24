// frontend/utils/axiosConfig.js - VERSIÓN CORREGIDA (USAR api.gonboost.com EN PRODUCCIÓN)
import axios from 'axios';

// ✅ URL base de la API: prioriza la variable de entorno VITE_API_URL
const API_URL = import.meta.env.VITE_API_URL || 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://api.gonboost.com');

// ✅ Determinar si estamos en desarrollo
const hostname = window.location.hostname;
const isDev = hostname === 'localhost' || 
              hostname === '127.0.0.1' || 
              /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname);

console.log('🌐 API URL configurada:', API_URL);
console.log('🔧 Modo desarrollo:', isDev);

// Crear una instancia de axios
const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// INTERCEPTOR DE REQUEST
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || 
                  sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (isDev) {
      console.log(`📤 [${config.method?.toUpperCase()}] ${config.baseURL}${config.url}`);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// INTERCEPTOR DE RESPONSE
axiosInstance.interceptors.response.use(
  (response) => {
    if (isDev) {
      console.log(`✅ [${response.status}] ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    const { response, config } = error;
    if (isDev) {
      console.group(`❌ Error en ${config?.url || 'URL desconocida'}`);
      if (error.code === 'ECONNABORTED') {
        console.error(`⏱️ TIMEOUT EXCEDIDO: ${config?.timeout}ms`);
      } else if (response?.status === 404) {
        console.error(`🔍 404 - Ruta no encontrada: ${config?.baseURL}${config?.url}`);
      } else if (response?.status === 401) {
        console.warn('🔒 401 - No autorizado');
      } else if (response?.status === 500) {
        console.error('💥 500 - Error interno del servidor');
      } else if (!response) {
        console.error('🌐 Error de red:', error.message);
      }
      console.groupEnd();
    }
    return Promise.reject(error);
  }
);

// ✅ Función helper para PayPal
export const createPayPalOrder = async (orderData) => {
  try {
    const response = await axiosInstance.post('/payments/paypal/create', orderData, {
      timeout: 45000
    });
    return response.data;
  } catch (error) {
    console.error('Error en PayPal:', error);
    throw error;
  }
};

// ✅ Función helper para verificar salud del backend
export const checkBackendHealth = async () => {
  try {
    const response = await axiosInstance.get('/health', { timeout: 5000 });
    return response.data;
  } catch (error) {
    console.error('Backend no responde:', error.message);
    return { status: 'error', message: 'Backend no disponible' };
  }
};

export default axiosInstance;