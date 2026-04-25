// frontend/utils/axiosConfig.js - VERSIÓN FINAL CORREGIDA

import axios from 'axios';

// URL base de la API (sin /api al final)
const API_URL = import.meta.env.VITE_API_URL || 'https://api.gonboost.com';

// Crear instancia de axios con /api incluido en la base
const axiosInstance = axios.create({
  baseURL: `${API_URL}/api`,  // ← Esto agrega /api automáticamente a todas las llamadas
  timeout: 30000,
  headers: { 
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  withCredentials: true,
});

// Interceptor para agregar el Token JWT
axiosInstance.interceptors.request.use(
  (config) => {
    // Obtener token del localStorage
    const token = localStorage.getItem('token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log en desarrollo para depurar
    if (import.meta.env.DEV) {
      console.log(`📤 ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Error en request interceptor:', error);
    return Promise.reject(error);
  }
);

// Interceptor de respuesta para manejo de errores
axiosInstance.interceptors.response.use(
  (response) => {
    // Log en desarrollo
    if (import.meta.env.DEV) {
      console.log(`📥 ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    // Manejo detallado de errores
    if (error.response) {
      // El servidor respondió con un código de error
      const { status, data } = error.response;
      
      console.error('❌ Error de API:', {
        status,
        url: error.config?.url,
        method: error.config?.method?.toUpperCase(),
        baseURL: error.config?.baseURL,
        fullURL: `${error.config?.baseURL}${error.config?.url}`,
        message: data?.message || 'Sin mensaje de error'
      });

      // Manejo específico según código de estado
      switch (status) {
        case 401:
          // Token expirado o inválido
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          // Redirigir al login si no está ya en esa página
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          break;
        
        case 403:
          console.warn('⚠️ Acceso no autorizado');
          break;
        
        case 404:
          console.warn('⚠️ Recurso no encontrado:', error.config?.url);
          break;
        
        case 429:
          console.warn('⚠️ Demasiadas solicitudes - Rate limit alcanzado');
          break;
        
        case 500:
          console.error('🔥 Error interno del servidor');
          break;
        
        default:
          console.error(`❌ Error ${status}:`, data?.message);
      }
    } else if (error.request) {
      // La solicitud se hizo pero no hubo respuesta
      console.error('❌ Error de conexión - Sin respuesta del servidor:', {
        url: error.config?.url,
        method: error.config?.method?.toUpperCase()
      });
    } else {
      // Error en la configuración de la solicitud
      console.error('❌ Error de configuración:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Función helper para verificar conectividad
export const checkApiConnection = async () => {
  try {
    const response = await axiosInstance.get('/health');
    return {
      connected: true,
      data: response.data
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message
    };
  }
};

// Función helper para obtener headers de autenticación
export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default axiosInstance;