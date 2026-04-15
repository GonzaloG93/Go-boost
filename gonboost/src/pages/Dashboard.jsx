// frontend/pages/Dashboard.jsx - VERSIÓN CORREGIDA (Link a /orders/:id)
import React, { useState, useEffect, useCallback } from 'react';
import axios from '../utils/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import Navbar from '../components/Navbar';

const Dashboard = () => {
  const { user } = useAuth();
  const { socket, isConnected, onOrderCreated, onOrderUpdated } = useSocket();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalOrders: 0,
    completedOrders: 0,
    totalSpent: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingRealData, setUsingRealData] = useState(false);
  const [realTimeUpdate, setRealTimeUpdate] = useState(null);

  // ✅ Función para formatear método de pago
  const formatPaymentMethod = (method) => {
    if (!method) return '-';
    const methods = {
      'paypal': 'PayPal',
      'binance': 'Binance Pay',
      'stripe': 'Stripe',
      'nowpayments': 'Crypto',
      'wallet': 'Wallet',
      'transfer': 'Transfer',
      'cash': 'Cash',
      'manual': 'Manual'
    };
    return methods[method.toLowerCase()] || method;
  };

  // ✅ Función para cargar datos reales - URLS CORREGIDAS
  const fetchRealData = useCallback(async () => {
    try {
      setError('');
      setLoading(true);
      console.log('🔄 Intentando cargar datos reales...');

      let statsData = { totalOrders: 0, completedOrders: 0, totalSpent: 0 };
      let ordersData = [];
      let hasRealData = false;

      // ✅ CORREGIDO: Cambiado de '/api/users/stats' a '/users/stats'
      try {
        const statsResponse = await axios.get('/users/stats'); // ✅ SIN doble /api/
        console.log('✅ Stats reales:', statsResponse.data);
        
        if (statsResponse.data.success) {
          // Manejar diferentes formatos de respuesta
          if (statsResponse.data.data) {
            statsData = {
              totalOrders: statsResponse.data.data.totalOrders || 0,
              completedOrders: statsResponse.data.data.completedOrders || 0,
              totalSpent: statsResponse.data.data.totalSpent || 0
            };
          } else if (statsResponse.data.stats) {
            statsData = {
              totalOrders: statsResponse.data.stats.totalOrders || 0,
              completedOrders: statsResponse.data.stats.completedOrders || 0,
              totalSpent: statsResponse.data.stats.totalAmount || 0
            };
          }
          hasRealData = true;
        }
      } catch (statsError) {
        console.log('❌ No se pudieron cargar stats:', statsError.message);
      }

      // ✅ CORREGIDO: Cambiado de '/api/orders/my-orders' a '/orders/my-orders'
      try {
        const ordersResponse = await axios.get('/orders/my-orders'); // ✅ SIN doble /api/
        console.log('✅ Órdenes reales:', ordersResponse.data);
        
        // Manejar diferentes formatos de respuesta
        if (ordersResponse.data.success && ordersResponse.data.orders) {
          ordersData = ordersResponse.data.orders;
        } else if (Array.isArray(ordersResponse.data)) {
          ordersData = ordersResponse.data;
        } else if (ordersResponse.data.orders && Array.isArray(ordersResponse.data.orders)) {
          ordersData = ordersResponse.data.orders;
        }
        
        if (ordersData.length > 0) {
          hasRealData = true;
          
          // Si no hay stats, calcular de las órdenes
          if (statsData.totalOrders === 0) {
            statsData = {
              totalOrders: ordersData.length,
              completedOrders: ordersData.filter(order => order.status === 'completed').length,
              totalSpent: ordersData.reduce((sum, order) => sum + (order.totalPrice || 0), 0)
            };
          }
        }
      } catch (ordersError) {
        console.log('❌ No se pudieron cargar órdenes:', ordersError.message);
      }

      if (hasRealData) {
        console.log('✅ Usando datos reales');
        setUsingRealData(true);
        setStats(statsData);
        setRecentOrders(ordersData.slice(0, 5));
      } else {
        console.log('📋 Usando datos de demostración');
        setUsingRealData(false);
        loadDemoData();
      }

    } catch (error) {
      console.error('❌ Error cargando datos reales:', error);
      setUsingRealData(false);
      loadDemoData();
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ SOCKET INTEGRATION - Actualizaciones en tiempo real
  useEffect(() => {
    if (!socket || !isConnected) return;

    console.log('📡 Dashboard escuchando eventos WebSocket');

    const handleOrderUpdate = (data) => {
      console.log('🔄 Actualización en tiempo real recibida en dashboard:', data);
      
      const orderId = data.orderId || data.order?._id;
      const orderNumber = data.orderNumber || data.order?.orderNumber;
      
      setRealTimeUpdate({
        message: `Orden ${orderNumber || '#' + (orderId?.slice(-8) || 'N/A')} actualizada: ${getStatusLabel(data.newStatus || data.status)}`,
        timestamp: new Date()
      });

      // Actualizar stats si la orden se completó
      if (data.newStatus === 'completed' || data.status === 'completed') {
        setStats(prev => ({
          ...prev,
          completedOrders: prev.completedOrders + 1
        }));
      }

      // Actualizar lista de órdenes recientes
      setRecentOrders(prev => 
        prev.map(order => 
          (order._id === orderId || order.orderNumber === orderNumber)
            ? { ...order, status: data.newStatus || data.status }
            : order
        )
      );

      setTimeout(() => setRealTimeUpdate(null), 5000);
    };

    const handleNewOrder = (data) => {
      console.log('🆕 Nueva orden recibida en dashboard:', data);
      
      const newOrder = data.order || data;
      
      setRealTimeUpdate({
        message: `¡Orden ${newOrder.orderNumber || 'nueva'} creada!`,
        timestamp: new Date()
      });
      
      // Actualizar stats
      setStats(prev => ({
        totalOrders: prev.totalOrders + 1,
        completedOrders: prev.completedOrders,
        totalSpent: prev.totalSpent + (newOrder.totalPrice || 0)
      }));
      
      // Añadir a órdenes recientes
      if (newOrder) {
        setRecentOrders(prev => {
          const orderToAdd = {
            _id: newOrder._id || `temp_${Date.now()}`,
            orderNumber: newOrder.orderNumber || `BS${Date.now().toString().slice(-6)}`,
            service: newOrder.service || { name: 'Nuevo Servicio' },
            totalPrice: newOrder.totalPrice || 0,
            status: newOrder.status || 'pending',
            paymentMethod: newOrder.paymentMethod || 'pending',
            createdAt: new Date()
          };
          return [orderToAdd, ...prev.slice(0, 4)];
        });
      }

      setTimeout(() => setRealTimeUpdate(null), 5000);
    };

    // Suscribirse a eventos usando las funciones del contexto
    const cleanupOrderUpdate = onOrderUpdated(handleOrderUpdate);
    const cleanupOrderCreated = onOrderCreated(handleNewOrder);

    return () => {
      cleanupOrderUpdate();
      cleanupOrderCreated();
    };
  }, [socket, isConnected, onOrderUpdated, onOrderCreated]);

  const getStatusLabel = (status) => {
    const statusMap = {
      pending: 'Pendiente',
      paid: 'Pagado',
      pending_verification: 'Verificando Pago',
      in_progress: 'En Progreso',
      completed: 'Completado',
      cancelled: 'Cancelado',
      awaiting_payment_confirmation: 'Esperando Confirmación'
    };
    return statusMap[status] || status;
  };

  const loadDemoData = () => {
    const demoOrders = [
      {
        _id: '1',
        orderNumber: 'BS000001',
        service: { name: 'Boost a Diamante', game: 'Valorant' },
        totalPrice: 50,
        status: 'completed',
        paymentMethod: 'paypal',
        createdAt: new Date()
      },
      {
        _id: '2', 
        orderNumber: 'BS000002',
        service: { name: 'Coaching Personalizado', game: 'League of Legends' },
        totalPrice: 30,
        status: 'in_progress',
        paymentMethod: 'binance',
        createdAt: new Date(Date.now() - 86400000)
      },
      {
        _id: '3',
        orderNumber: 'BS000003',
        service: { name: 'Rank Boosting', game: 'Overwatch 2' },
        totalPrice: 75,
        status: 'pending',
        paymentMethod: 'paypal',
        createdAt: new Date(Date.now() - 172800000)
      }
    ];

    const demoStats = {
      totalOrders: 3,
      completedOrders: 1,
      totalSpent: 155
    };
    
    setStats(demoStats);
    setRecentOrders(demoOrders);
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchRealData();
  }, [user, navigate, fetchRealData]);

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-800' },
      paid: { label: 'Pagado', color: 'bg-blue-100 text-blue-800' },
      pending_verification: { label: 'Verificando', color: 'bg-orange-100 text-orange-800' },
      in_progress: { label: 'En Progreso', color: 'bg-indigo-100 text-indigo-800' },
      completed: { label: 'Completado', color: 'bg-green-100 text-green-800' },
      cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-800' },
      awaiting_payment_confirmation: { label: 'Esperando Pago', color: 'bg-orange-100 text-orange-800' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  if (loading) {
    return <LoadingSpinner text="Cargando dashboard..." />;
  }

  return (
    <>
      <Navbar theme="dark" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 pt-20">
        <div className="container mx-auto px-4 py-8">
          
          {/* Notificación de Actualización en Tiempo Real */}
          {realTimeUpdate && (
            <div className="mb-6 animate-pulse">
              <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-3 h-3 bg-white rounded-full animate-ping mr-3"></div>
                    </div>
                    <div>
                      <p className="font-medium">
                        {realTimeUpdate.message}
                      </p>
                      <p className="text-sm opacity-90">
                        {realTimeUpdate.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setRealTimeUpdate(null)}
                    className="text-white hover:text-gray-200 text-xl"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Banner de Estado */}
          {!usingRealData && (
            <div className="bg-gradient-to-r from-yellow-400 to-orange-400 rounded-xl p-4 mb-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-white">
                      Modo Demostración
                    </h3>
                    <p className="text-white text-sm opacity-90">
                      Mostrando datos de ejemplo {isConnected ? '(Socket activo ✓)' : '(Conectando...)'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={fetchRealData}
                  className="bg-white hover:bg-gray-100 text-orange-600 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Intentar Conexión Real
                </button>
              </div>
            </div>
          )}

          {usingRealData && (
            <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl p-4 mb-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707-9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-white">
                      Datos en Tiempo Real
                    </h3>
                    <p className="text-white text-sm opacity-90">
                      {isConnected 
                        ? 'Conectado al servidor en tiempo real ✓' 
                        : 'Conectando con el servidor...'}
                    </p>
                  </div>
                </div>
                {isConnected && (
                  <div className="flex items-center text-white text-sm">
                    <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div>
                    Conectado
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Header */}
          <div className="mb-10 text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              ¡Hola, <span className="text-blue-600">{user?.username}</span>! 👋
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Bienvenido a tu panel de control. Aquí puedes ver tus estadísticas y órdenes recientes.
            </p>
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 max-w-2xl mx-auto">
                <p className="text-red-700">{error}</p>
              </div>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
                <div className="ml-6 flex-1">
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Total de Órdenes</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{stats.totalOrders}</p>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500">Todas tus órdenes realizadas</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-6 flex-1">
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Completadas</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{stats.completedOrders}</p>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500">Órdenes finalizadas exitosamente</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                </div>
                <div className="ml-6 flex-1">
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Total Invertido</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{formatPrice(stats.totalSpent)}</p>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500">Inversión total en servicios</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 mb-12">
            <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Órdenes Recientes</h2>
                  <p className="text-gray-600 mt-1">Tus últimas órdenes realizadas</p>
                </div>
                <div className="flex items-center space-x-4">
                  {isConnected && (
                    <span className="flex items-center text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                      En tiempo real
                    </span>
                  )}
                  <Link
                    to="/my-orders"
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center shadow-md hover:shadow-lg"
                  >
                    Ver todas las órdenes
                    <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
            
            {recentOrders.length === 0 ? (
              <div className="px-8 py-16 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-6">
                  <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No hay órdenes recientes</h3>
                <p className="text-gray-500 mb-6">Todavía no has realizado ninguna orden</p>
                <Link
                  to="/services"
                  className="inline-flex items-center bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3" />
                  </svg>
                  Explorar Servicios Disponibles
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Orden
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Servicio
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Método
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Precio
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Estado
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Fecha
                      </th>
                      <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-gray-50 transition-colors duration-150">
                        <td className="px-8 py-4">
                          <div className="text-sm font-semibold text-gray-900">
                            {order.orderNumber}
                          </div>
                          <div className="text-xs text-gray-500 font-mono mt-1">
                            ID: {order._id?.slice(-8)}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {order.service?.name || 'Servicio'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {order.service?.game || order.gameDetails?.game || 'Juego'}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          <span className="text-sm text-gray-600">
                            {formatPaymentMethod(order.paymentMethod)}
                          </span>
                        </td>
                        <td className="px-8 py-4">
                          <div className="text-lg font-bold text-green-600">
                            {formatPrice(order.totalPrice)}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          {getStatusBadge(order.status)}
                        </td>
                        <td className="px-8 py-4 text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                          <div className="text-xs text-gray-400 mt-1">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          {/* ✅ CORREGIDO: Link a /orders/:id (plural) */}
                          <Link
                            to={`/orders/${order._id}`}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
                          >
                            Ver detalles
                            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
              <div className="flex items-start mb-6">
                <div className="flex-shrink-0 bg-white/20 p-3 rounded-xl">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold mb-2">¿Necesitas ayuda?</h3>
                  <p className="text-blue-100 opacity-90">
                    Nuestro equipo de soporte está disponible 24/7 para ayudarte con cualquier pregunta o problema.
                  </p>
                </div>
              </div>
              <Link
                to="/support"
                className="inline-flex items-center bg-white text-blue-600 hover:bg-blue-50 px-6 py-3 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Contactar Soporte
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </Link>
            </div>
            
            <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-8 text-white shadow-xl">
              <div className="flex items-start mb-6">
                <div className="flex-shrink-0 bg-white/20 p-3 rounded-xl">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold mb-2">¿Listo para más?</h3>
                  <p className="text-green-100 opacity-90">
                    Descubre nuestros servicios premium y lleva tu experiencia de juego al siguiente nivel.
                  </p>
                </div>
              </div>
              <Link
                to="/services"
                className="inline-flex items-center bg-white text-green-600 hover:bg-green-50 px-6 py-3 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Explorar Servicios
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-gray-200 text-center">
            <p className="text-gray-500 text-sm">
              Última actualización: {new Date().toLocaleString('es-ES')}
              {isConnected && ' • Conexión en tiempo real activa'}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;