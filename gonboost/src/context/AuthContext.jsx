// src/context/AuthContext.jsx - VERSIÓN OPTIMIZADA PARA PRODUCCIÓN
import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import axios from '../utils/axiosConfig';

const AuthContext = createContext();

// Variables globales para control
let fetchUserPromise = null;
let isInitialized = false;
let cachedUserData = null;

const isDev = import.meta.env.DEV;

// Función de log condicional
const devLog = (...args) => {
  if (isDev) {
    console.log(...args);
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // Solo en cliente y solo al inicio
    if (typeof window === 'undefined') return null;
    
    try {
      const savedUser = localStorage.getItem('user');
      cachedUserData = savedUser ? JSON.parse(savedUser) : null;
      return cachedUserData;
    } catch (e) {
      localStorage.removeItem('user');
      return null;
    }
  });
  
  const [token, setToken] = useState(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Refs para control
  const mountedRef = useRef(true);
  const abortControllerRef = useRef(null);

  const fetchUser = useCallback(async (force = false) => {
    // Evitar múltiples fetches simultáneos
    if (fetchUserPromise && !force) {
      return fetchUserPromise;
    }

    const currentToken = localStorage.getItem('token');
    
    if (!currentToken) {
      localStorage.removeItem('user');
      cachedUserData = null;
      
      if (mountedRef.current) {
        setToken(null);
        setUser(null);
        setLoading(false);
      }
      return null;
    }

    // Si ya tenemos datos cacheados y no forzamos, usar cache
    if (!force && cachedUserData) {
      if (mountedRef.current) {
        setUser(cachedUserData);
        setToken(currentToken);
        setLoading(false);
      }
      return cachedUserData;
    }

    try {
      // Cancelar request anterior si existe
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();
      
      fetchUserPromise = axios.get('/auth/me', {
        signal: abortControllerRef.current.signal,
        timeout: 10000
      }).then(response => {
        if (response.data.success && response.data.user) {
          const userData = response.data.user;
          
          // Actualizar cache global
          cachedUserData = userData;
          localStorage.setItem('user', JSON.stringify(userData));
          
          if (mountedRef.current) {
            setUser(userData);
            setToken(currentToken);
          }
          
          return userData;
        }
        throw new Error('Invalid user data received');
      }).catch(error => {
        if (error.name === 'CanceledError' || error.name === 'AbortError') {
          return null; // Request cancelado, no hacer nada
        }
        
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          cachedUserData = null;
          
          if (mountedRef.current) {
            setUser(null);
            setToken(null);
            setError('Session expired. Please login again.');
          }
        }
        return null;
      }).finally(() => {
        fetchUserPromise = null;
        abortControllerRef.current = null;
      });

      return fetchUserPromise;
    } catch (error) {
      return null;
    }
  }, []);

  // SOLUCIÓN CRÍTICA: useEffect con dependencias vacías y control de inicialización
  useEffect(() => {
    mountedRef.current = true;
    
    // Solo inicializar UNA VEZ
    if (isInitialized) {
      setLoading(false);
      return;
    }

    const initializeAuth = async () => {
      isInitialized = true;
      
      const currentToken = localStorage.getItem('token');
      
      if (!currentToken) {
        if (mountedRef.current) {
          setLoading(false);
        }
        return;
      }
      
      // Si ya tenemos cache, usar inmediatamente y luego refrescar en background
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          const userData = JSON.parse(savedUser);
          cachedUserData = userData;
          
          if (mountedRef.current) {
            setUser(userData);
            setToken(currentToken);
            setLoading(false);
          }
          
          // Refrescar en background (sin esperar ni bloquear)
          setTimeout(() => {
            if (mountedRef.current) {
              fetchUser(true).catch(() => {});
            }
          }, 100);
          
        } catch (e) {
          // Cache corrupto, fetch fresh
          await fetchUser();
        }
      } else {
        // Sin cache, fetch normal
        await fetchUser();
      }
    };
    
    initializeAuth();
    
    return () => {
      mountedRef.current = false;
      
      // Cancelar request pendiente al desmontar
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []); // DEPENDENCIAS VACÍAS - se ejecuta solo una vez

  // Logs de estado solo en desarrollo
  useEffect(() => {
    if (!isDev) return;
    
    devLog('🔐 AuthContext - Estado:', {
      user: user?.username,
      loading,
      hasToken: !!token,
      isInitialized
    });
  }, [user, loading, token]);

  const login = async (email, password) => {
    try {
      setError(null);
      
      const response = await axios.post('/auth/login', { 
        email, 
        password 
      });
      
      if (response.data.success) {
        const { token, user } = response.data;
        
        // Actualizar cache global
        cachedUserData = user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        if (mountedRef.current) {
          setUser(user);
          setToken(token);
          setError(null);
          setLoading(false);
        }
        
        return { success: true, user };
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || 
                     error.response?.data?.error || 
                     'Error en el inicio de sesión. Verifica tus credenciales.';
      
      if (mountedRef.current) {
        setError(message);
      }
      
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      setError(null);
      
      const response = await axios.post('/auth/register', userData);
      
      if (response.data.success) {
        const { token, user } = response.data;
        
        cachedUserData = user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        if (mountedRef.current) {
          setUser(user);
          setToken(token);
          setError(null);
          setLoading(false);
        }
        
        return { success: true, user };
      } else {
        throw new Error(response.data.message || 'Registration failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || 
                     error.response?.data?.error || 
                     'Error en el registro';
      
      if (mountedRef.current) {
        setError(message);
      }
      
      return { success: false, error: message };
    }
  };

  const logout = useCallback(() => {
    // Limpiar cache global
    cachedUserData = null;
    isInitialized = false;
    
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    if (mountedRef.current) {
      setUser(null);
      setToken(null);
      setError(null);
      setLoading(false);
    }
    
    // Cancelar cualquier request pendiente
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Redirigir sin recargar toda la página si es posible
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, []);

  const clearError = useCallback(() => {
    if (mountedRef.current) {
      setError(null);
    }
  }, []);

  const value = {
    user,
    token,
    login,
    register,
    logout,
    loading,
    error,
    clearError,
    isAuthenticated: !!user && !!token,
    refetchUser: () => fetchUser(true)
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};