// frontend/utils/axiosConfig.js - VERSIÓN COMPLETA CORREGIDA
import axios from 'axios';

// ✅ FUNCIÓN PARA DETECTAR LA URL CORRECTA DEL BACKEND
const getApiUrl = () => {
  const hostname = window.location.hostname;
  
  // Si hay una variable de entorno definida, usarla (prioridad máxima)
  if (import.meta?.env?.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // Si es localhost, usamos localhost para el backend también
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }
  
  // ✅ Si es una IP local (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  // Usar la misma IP pero puerto 5000 para el backend
  if (/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname)) {
    return `http://${hostname}:5000/api`;
  }
  
  // Producción
  return 'https://gonboost.com/api';
};

const API_URL = getApiUrl();

// ✅ Determinar si estamos en desarrollo (CORREGIDO)
const hostname = window.location.hostname;
const isDev = hostname === 'localhost' || 
              hostname === '127.0.0.1' || 
              /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname);

console.log('🌐 API URL configurada:', API_URL);
console.log('🔧 Modo desarrollo:', isDev);

// Crear una instancia de axios
const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 segundos para operaciones como PayPal
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Importante para cookies/sesiones
});

// INTERCEPTOR DE REQUEST
axiosInstance.interceptors.request.use(
  (config) => {
    // Obtener token de múltiples fuentes
    const token = localStorage.getItem('token') || 
                  sessionStorage.getItem('token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Logging en desarrollo
    if (isDev) {
      console.log(`📤 [${config.method?.toUpperCase()}] ${config.baseURL}${config.url}`);
      console.log(`⏱️ Timeout: ${config.timeout}ms`);
      console.log(`🔑 Token presente: ${!!token}`);
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// INTERCEPTOR DE RESPONSE
axiosInstance.interceptors.response.use(
  (response) => {
    if (isDev) {
      console.log(`✅ [${response.status}] ${response.config.url} (${response.config.timeout}ms timeout)`);
    }
    return response;
  },
  (error) => {
    const { response, config } = error;
    
    // Siempre mostrar errores en desarrollo
    if (isDev) {
      console.group(`❌ Error en ${config?.url || 'URL desconocida'}`);
      
      if (error.code === 'ECONNABORTED') {
        console.error(`⏱️ TIMEOUT EXCEDIDO: ${config?.timeout}ms`);
        console.error('💡 La operación tomó demasiado tiempo');
        console.error('💡 Para PayPal, puede ser necesario aumentar el timeout');
      }
      else if (response?.status === 404) {
        console.error(`🔍 404 - Ruta no encontrada: ${config?.baseURL}${config?.url}`);
        console.error('💡 Verifica que la ruta exista en el backend');
        
        // Sugerencia específica para PayPal
        if (config?.url?.includes('/paypal')) {
          console.error('💡 Para PayPal, asegúrate que:');
          console.error('   1. El backend tenga routes/payments.js');
          console.error('   2. La ruta esté registrada como: router.post("/paypal/create", ...)');
          console.error('   3. El backend se haya reiniciado');
        }
      } 
      else if (response?.status === 401) {
        console.warn('🔒 401 - No autorizado');
        console.warn('💡 Token puede estar expirado o inválido');
        
        // Solo redirigir si no estamos en login
        if (!window.location.pathname.includes('/login')) {
          setTimeout(() => {
            window.location.href = '/login?session=expired';
          }, 1500);
        }
      }
      else if (response?.status === 500) {
        console.error('💥 500 - Error interno del servidor');
        console.error('💡 Revisa los logs del backend');
      }
      else if (!response) {
        console.error('🌐 Error de red:', error.message);
        console.error('💡 Verifica:');
        console.error(`   1. Backend corriendo en: ${config?.baseURL}`);
        console.error('   2. Firewall no bloquea el puerto');
        console.error(`   3. Comando: curl ${config?.baseURL}/health`);
      }
      
      console.groupEnd();
    }

    return Promise.reject(error);
  }
);

// ✅ Función helper para crear órdenes de PayPal con timeout extendido
export const createPayPalOrder = async (orderData) => {
  try {
    const response = await axiosInstance.post('/payments/paypal/create', orderData, {
      timeout: 45000 // 45 segundos específicamente para PayPal
    });
    return response.data;
  } catch (error) {
    console.error('Error en PayPal:', error);
    throw error;
  }
};

// ✅ Función helper para verificar el estado del backend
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