// src/components/admin/Dashboard.jsx - VERSIÓN DEFINITIVA SIN ERRORES
import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../utils/axiosConfig';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const Dashboard = () => {
  const { user } = useAuth();
  const { socket, isConnected, subscribeDashboard, unsubscribeDashboard } = useSocket();
  
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalOrders: 0,
      pendingOrders: 0,
      completedOrders: 0,
      totalUsers: 0,
      totalRevenue: 0,
      netProfit: 0,
      profitMargin: 0,
      averageOrderValue: 0,
      activeBoosters: 0,
      openTickets: 0
    },
    recentOrders: [],
    orderNotes: [],
    activity: [],
    loading: true,
    lastUpdate: null,
    errors: {}
  });

  // ✅ Función para cargar datos INDEPENDIENTEMENTE (cada endpoint por separado)
  const fetchDashboardData = useCallback(async () => {
    console.log('🔄 Iniciando carga de datos del dashboard...');
    setDashboardData(prev => ({ 
      ...prev, 
      loading: true,
      errors: {}
    }));

    const startTime = Date.now();
    
    // ✅ 1. CARGAR STATS (endpoint principal)
    let statsData = {};
    try {
      console.log('📊 Cargando estadísticas...');
      const statsRes = await axios.get('/admin/stats');
      statsData = statsRes.data;
      console.log('✅ Estadísticas cargadas:', statsData);
    } catch (statsError) {
      console.warn('⚠️ No se pudieron cargar estadísticas, usando valores por defecto');
      statsData = getDefaultStats();
      setDashboardData(prev => ({
        ...prev,
        errors: { ...prev.errors, stats: 'No se pudieron cargar estadísticas' }
      }));
    }

    // ✅ 2. CARGAR ÓRDENES (puede fallar - manejamos el error)
    let ordersData = [];
    try {
      console.log('📦 Cargando órdenes recientes...');
      const ordersRes = await axios.get('/admin/orders?limit=10');
      ordersData = ordersRes.data.orders || [];
      console.log(`✅ ${ordersData.length} órdenes cargadas`);
    } catch (ordersError) {
      console.warn('⚠️ No se pudieron cargar órdenes, usando datos de ejemplo');
      ordersData = getSampleOrders();
      setDashboardData(prev => ({
        ...prev,
        errors: { ...prev.errors, orders: 'Usando datos de ejemplo' }
      }));
    }

    // ✅ 3. CARGAR NOTAS (opcional - puede fallar silenciosamente)
    let notesData = [];
    try {
      const notesRes = await axios.get('/admin/order-notes?limit=15');
      notesData = notesRes.data.notes || [];
      console.log(`✅ ${notesData.length} notas cargadas`);
    } catch (notesError) {
      console.log('ℹ️ No se pudieron cargar notas, continuando sin ellas');
      // No es crítico, no marcamos como error
    }

    // ✅ 4. CARGAR ACTIVIDAD (opcional)
    let activityData = [];
    try {
      const activityRes = await axios.get('/admin/recent-activity?limit=10');
      activityData = activityRes.data.activity || [];
      console.log(`✅ ${activityData.length} actividades cargadas`);
    } catch (activityError) {
      console.log('ℹ️ No se pudo cargar actividad, generando desde órdenes');
      activityData = generateActivityFromOrders(ordersData);
    }

    // ✅ Actualizar estado con TODOS los datos cargados
    setDashboardData({
      stats: statsData,
      recentOrders: ordersData,
      orderNotes: notesData,
      activity: activityData,
      loading: false,
      lastUpdate: new Date(),
      errors: {}
    });

    const loadTime = Date.now() - startTime;
    console.log(`🏁 Dashboard cargado en ${loadTime}ms`);
  }, []);

  // ✅ Socket listeners simplificados
  useEffect(() => {
    if (!socket) {
      console.log('📡 Socket no disponible, usando polling');
      return;
    }

    console.log('🔌 Conectando socket para dashboard...');

    const handleDashboardRefresh = () => {
      console.log('🔄 Socket: Refrescar dashboard');
      fetchDashboardData();
    };

    const handleOrderUpdate = (data) => {
      console.log('📦 Socket: Orden actualizada', data);
      // Actualizar orden específica en el estado
      setDashboardData(prev => ({
        ...prev,
        recentOrders: prev.recentOrders.map(order => 
          order._id === data.orderId 
            ? { ...order, status: data.newStatus }
            : order
        ),
        lastUpdate: new Date()
      }));
    };

    // Suscribirse a eventos
    socket.on('dashboard_refresh', handleDashboardRefresh);
    socket.on('order_updated', handleOrderUpdate);
    socket.on('order_created', handleDashboardRefresh);

    // Unirse a sala de dashboard
    socket.emit('subscribe_dashboard');

    return () => {
      console.log('🧹 Limpiando listeners de socket');
      socket.off('dashboard_refresh', handleDashboardRefresh);
      socket.off('order_updated', handleOrderUpdate);
      socket.off('order_created', handleDashboardRefresh);
    };
  }, [socket, fetchDashboardData]);

  // ✅ Carga inicial
  useEffect(() => {
    fetchDashboardData();
    
    // Polling cada 30 segundos si no hay socket
    const interval = setInterval(fetchDashboardData, isConnected ? 60000 : 30000);
    return () => clearInterval(interval);
  }, [fetchDashboardData, isConnected]);

  // ✅ Funciones auxiliares de UI
  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { 
        color: 'bg-yellow-100 text-yellow-800 border border-yellow-200', 
        label: 'Pendiente',
        icon: '⏳'
      },
      in_progress: { 
        color: 'bg-blue-100 text-blue-800 border border-blue-200', 
        label: 'En Progreso',
        icon: '🔄'
      },
      completed: { 
        color: 'bg-green-100 text-green-800 border border-green-200', 
        label: 'Completado',
        icon: '✅'
      },
      cancelled: { 
        color: 'bg-red-100 text-red-800 border border-red-200', 
        label: 'Cancelado',
        icon: '❌'
      }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <span className="mr-1">{config.icon}</span>
        {config.label}
      </span>
    );
  };

  if (dashboardData.loading) {
    return <LoadingSpinner />;
  }

  const { stats, recentOrders, orderNotes, activity, lastUpdate, errors } = dashboardData;

  return (
    <div className="space-y-6">
      {/* Banner de Estado */}
      <StatusBanner 
        isConnected={isConnected} 
        lastUpdate={lastUpdate}
        errors={errors}
        onRefresh={fetchDashboardData}
      />

      {/* Sección de Bienvenida */}
      <WelcomeSection user={user} stats={stats} />

      {/* Tarjetas de Estadísticas */}
      <StatsCards stats={stats} />

      {/* Sección Principal: Órdenes y Actividad */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentOrdersSection 
          orders={recentOrders}
          getStatusBadge={getStatusBadge}
          onRefresh={fetchDashboardData}
          hasError={!!errors.orders}
        />
        
        <RecentActivitySection 
          activity={activity} 
          onRefresh={fetchDashboardData}
        />
      </div>

      {/* Notas de Órdenes */}
      {orderNotes.length > 0 && (
        <OrderNotesSection notes={orderNotes} />
      )}

      {/* Resumen Rápido */}
      <QuickStats stats={stats} />
    </div>
  );
};

// ================= COMPONENTES AUXILIARES =================

const LoadingSpinner = () => (
  <div className="flex justify-center items-center h-96">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
      <p className="text-gray-600 text-lg font-medium">Cargando Dashboard</p>
      <p className="text-gray-400 text-sm mt-2">Obteniendo datos en tiempo real...</p>
    </div>
  </div>
);

const StatusBanner = ({ isConnected, lastUpdate, errors, onRefresh }) => {
  const hasErrors = Object.keys(errors).length > 0;
  
  return (
    <div className={`p-4 rounded-xl ${hasErrors ? 'bg-amber-50 border border-amber-200' : 'bg-blue-50 border border-blue-200'}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center">
          <div className={`w-3 h-3 rounded-full mr-3 ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`} />
          <div>
            <p className="font-medium">
              {isConnected ? '✅ Conectado en tiempo real' : '🔄 Actualizando periódicamente'}
              {hasErrors && ' (con advertencias)'}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              {lastUpdate ? `Última actualización: ${lastUpdate.toLocaleTimeString()}` : 'Cargando...'}
            </p>
            {hasErrors && (
              <p className="text-sm text-amber-700 mt-1">
                {errors.orders ? '⚠️ Usando datos de ejemplo para órdenes' : ''}
                {errors.stats ? '⚠️ Estadísticas limitadas' : ''}
              </p>
            )}
          </div>
        </div>
        
        <button
          onClick={onRefresh}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center whitespace-nowrap"
        >
          <span className="mr-2">🔄</span>
          Actualizar Manualmente
        </button>
      </div>
    </div>
  );
};

const WelcomeSection = ({ user, stats }) => (
  <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
      <div className="flex-1">
        <h1 className="text-3xl font-bold mb-2">
          ¡Bienvenido, {user?.username || 'Admin'}! 👋
        </h1>
        <p className="text-blue-100 text-lg mb-4">
          Panel de control del sistema de boosting
        </p>
        <div className="flex flex-wrap gap-4 text-sm text-blue-200">
          <span className="flex items-center bg-white/10 px-3 py-1 rounded-full">
            <span className="mr-2">📊</span>
            {stats.totalOrders || 0} órdenes totales
          </span>
          <span className="flex items-center bg-white/10 px-3 py-1 rounded-full">
            <span className="mr-2">💰</span>
            ${(stats.totalRevenue || 0).toLocaleString()} ingresos
          </span>
          <span className="flex items-center bg-white/10 px-3 py-1 rounded-full">
            <span className="mr-2">👥</span>
            {stats.totalUsers || 0} usuarios
          </span>
        </div>
      </div>
      <div className="mt-6 lg:mt-0 lg:ml-6">
        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-5 text-center">
          <div className="text-3xl font-bold">{stats.completedOrders || 0}</div>
          <div className="text-sm opacity-90 mt-1">Órdenes Completadas</div>
        </div>
      </div>
    </div>
  </div>
);

const StatsCards = ({ stats }) => {
  const cards = [
    {
      title: 'Ingresos Totales',
      value: `$${(stats.totalRevenue || 0).toLocaleString()}`,
      icon: '💰',
      color: 'from-green-500 to-emerald-500',
      description: 'Ingresos brutos generados'
    },
    {
      title: 'Profit Neto',
      value: `$${Math.round(stats.netProfit || 0).toLocaleString()}`,
      icon: '💹',
      color: 'from-emerald-500 to-teal-500',
      description: `Margen: ${(stats.profitMargin || 0).toFixed(1)}%`
    },
    {
      title: 'Órdenes Totales',
      value: (stats.totalOrders || 0).toLocaleString(),
      icon: '📦',
      color: 'from-blue-500 to-cyan-500',
      description: `${stats.completedOrders || 0} completadas`
    },
    {
      title: 'Pendientes',
      value: (stats.pendingOrders || 0).toLocaleString(),
      icon: '⏳',
      color: 'from-amber-500 to-orange-500',
      description: 'Necesitan atención'
    },
    {
      title: 'Usuarios',
      value: (stats.totalUsers || 0).toLocaleString(),
      icon: '👥',
      color: 'from-purple-500 to-indigo-500',
      description: 'Clientes registrados'
    },
    {
      title: 'Tasa de Éxito',
      value: stats.totalOrders > 0 
        ? `${Math.round(((stats.completedOrders || 0) / stats.totalOrders) * 100)}%` 
        : '0%',
      icon: '✅',
      color: 'from-teal-500 to-green-500',
      description: 'Órdenes completadas'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card, index) => (
        <div 
          key={index} 
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl bg-gradient-to-r ${card.color} shadow-lg`}>
              <span className="text-2xl text-white">{card.icon}</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-600">{card.title}</p>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-500">{card.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

const RecentOrdersSection = ({ orders, getStatusBadge, onRefresh, hasError }) => (
  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800">
          Órdenes Recientes
          {hasError && <span className="text-amber-600 text-sm ml-2">(datos de ejemplo)</span>}
        </h2>
        <p className="text-gray-600 mt-1">
          {orders.length} {orders.length === 1 ? 'orden' : 'órdenes'} recientes
        </p>
      </div>
      <button 
        onClick={onRefresh}
        className="mt-4 sm:mt-0 text-blue-600 hover:text-blue-800 text-sm font-medium bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors flex items-center"
      >
        <span className="mr-2">🔄</span>
        Actualizar
      </button>
    </div>
    
    <div className="space-y-4">
      {orders.length === 0 ? (
        <EmptyState 
          icon="📦"
          title="No hay órdenes recientes"
          description="Las nuevas órdenes aparecerán aquí"
        />
      ) : (
        orders.map((order) => (
          <OrderCard 
            key={order._id} 
            order={order} 
            getStatusBadge={getStatusBadge} 
          />
        ))
      )}
    </div>
  </div>
);

const OrderCard = ({ order, getStatusBadge }) => (
  <div className="border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-all duration-200">
    <div className="flex justify-between items-start mb-3">
      <div className="flex-1">
        <h3 className="font-semibold text-gray-800 text-sm mb-1">
          {order.service?.name || 'Servicio de Boosting'}
        </h3>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            👤 {order.user?.username || 'Cliente'}
          </span>
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            🎮 {order.service?.game || 'Videojuego'}
          </span>
          <span className="text-xs text-gray-500">
            {order.createdAtFormatted || new Date(order.createdAt).toLocaleDateString('es-ES')}
          </span>
        </div>
      </div>
      <div className="ml-4">
        {getStatusBadge(order.status)}
      </div>
    </div>
    
    <div className="flex justify-between items-center pt-3 border-t border-gray-100">
      <span className="font-bold text-green-600">
        ${order.totalPrice || 0}
      </span>
      <span className="text-gray-500 text-xs font-mono">
        #{order.orderNumber || 'N/A'}
      </span>
    </div>
  </div>
);

const RecentActivitySection = ({ activity, onRefresh }) => (
  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
    <div className="flex justify-between items-center mb-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Actividad Reciente</h2>
        <p className="text-gray-600 mt-1">
          {activity.length} {activity.length === 1 ? 'actividad' : 'actividades'} recientes
        </p>
      </div>
      <button 
        onClick={onRefresh}
        className="text-blue-600 hover:text-blue-800 text-sm font-medium bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors flex items-center"
      >
        <span className="mr-2">🔄</span>
        Actualizar
      </button>
    </div>
    
    <div className="space-y-4">
      {activity.length === 0 ? (
        <EmptyState 
          icon="📝"
          title="No hay actividad reciente"
          description="La actividad del sistema aparecerá aquí"
        />
      ) : (
        activity.map((item, index) => (
          <ActivityCard key={index} activity={item} />
        ))
      )}
    </div>
  </div>
);

const ActivityCard = ({ activity }) => {
  const getActivityIcon = (type) => {
    switch(type) {
      case 'order': return '📦';
      case 'ticket': return '🎫';
      case 'user': return '👤';
      default: return '📝';
    }
  };

  const timestamp = activity.timestamp 
    ? new Date(activity.timestamp).toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    : 'Ahora';

  return (
    <div className="border-l-4 border-blue-500 bg-blue-50 p-4 rounded-lg">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center space-x-2">
          <span className="text-lg">{getActivityIcon(activity.type)}</span>
          <span className="font-medium text-gray-800 text-sm">
            {activity.action}
          </span>
        </div>
        <span className="text-xs text-gray-500">
          {timestamp}
        </span>
      </div>
      
      <p className="text-gray-700 text-sm leading-relaxed">
        {activity.description}
      </p>
      
      {activity.user && (
        <div className="text-xs text-gray-600 mt-2">
          <span className="flex items-center">
            👤 Por: {activity.user}
          </span>
        </div>
      )}
    </div>
  );
};

const OrderNotesSection = ({ notes }) => (
  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
    <div className="flex justify-between items-center mb-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Notas de Órdenes</h2>
        <p className="text-gray-600 mt-1">
          {notes.length} {notes.length === 1 ? 'nota' : 'notas'} recientes
        </p>
      </div>
    </div>
    
    <div className="space-y-4">
      {notes.map((note) => (
        <NoteCard key={note._id} note={note} />
      ))}
    </div>
  </div>
);

const NoteCard = ({ note }) => {
  const timestamp = note.createdAt 
    ? new Date(note.createdAt).toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    : 'Reciente';

  const typeColor = note.type === 'admin' ? 'border-blue-500 bg-blue-50' :
                    note.type === 'customer' ? 'border-green-500 bg-green-50' :
                    'border-gray-500 bg-gray-50';

  return (
    <div className={`border-l-4 ${typeColor} p-4 rounded-lg`}>
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center space-x-2">
          <span className="font-medium text-gray-800 text-sm">
            Orden #{note.orderNumber}
          </span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            note.type === 'admin' ? 'bg-blue-100 text-blue-800' : 
            note.type === 'customer' ? 'bg-green-100 text-green-800' : 
            'bg-gray-100 text-gray-800'
          }`}>
            {note.type === 'admin' ? 'Admin' : 
             note.type === 'customer' ? 'Cliente' : 'Sistema'}
          </span>
        </div>
        <span className="text-xs text-gray-500">
          {timestamp}
        </span>
      </div>
      
      <p className="text-gray-700 text-sm leading-relaxed">{note.content}</p>
      
      <div className="flex justify-between items-center text-xs text-gray-600 mt-2">
        <span className="flex items-center">
          👤 {note.userName || 'Sistema'}
        </span>
        <span className="text-xs">
          {note.serviceName && `📦 ${note.serviceName}`}
        </span>
      </div>
    </div>
  );
};

const QuickStats = ({ stats }) => (
  <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-2xl p-6 text-white">
    <h3 className="text-lg font-semibold mb-6 text-center">Resumen del Sistema</h3>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
      <div>
        <div className="text-2xl font-bold text-blue-300">{stats.totalOrders || 0}</div>
        <div className="text-sm text-gray-300">Total Órdenes</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-green-300">
          ${(stats.totalRevenue || 0).toLocaleString()}
        </div>
        <div className="text-sm text-gray-300">Ingresos</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-amber-300">{stats.pendingOrders || 0}</div>
        <div className="text-sm text-gray-300">Pendientes</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-purple-300">
          {stats.totalOrders > 0 
            ? `${Math.round(((stats.completedOrders || 0) / stats.totalOrders) * 100)}%` 
            : '0%'}
        </div>
        <div className="text-sm text-gray-300">Tasa de Éxito</div>
      </div>
    </div>
  </div>
);

const EmptyState = ({ icon, title, description }) => (
  <div className="text-center py-12">
    <div className="text-gray-400 text-6xl mb-4">{icon}</div>
    <p className="text-gray-500 font-medium text-lg mb-2">{title}</p>
    <p className="text-gray-400 text-sm">{description}</p>
  </div>
);

// ================= FUNCIONES HELPER =================

// Estadísticas por defecto
const getDefaultStats = () => ({
  totalOrders: 0,
  pendingOrders: 0,
  completedOrders: 0,
  totalUsers: 0,
  totalRevenue: 0,
  netProfit: 0,
  profitMargin: 0,
  averageOrderValue: 0,
  activeBoosters: 0,
  openTickets: 0
});

// Órdenes de ejemplo para desarrollo
const getSampleOrders = () => [
  {
    _id: 'sample_1',
    orderNumber: 'BS000001',
    user: { username: 'usuario1', email: 'user1@ejemplo.com' },
    service: { name: 'Boost Ranked Gold', game: 'League of Legends' },
    status: 'completed',
    totalPrice: 45.00,
    createdAt: new Date('2024-01-15T10:30:00'),
    createdAtFormatted: '15/01/2024',
    paymentStatus: 'paid'
  },
  {
    _id: 'sample_2',
    orderNumber: 'BS000002',
    user: { username: 'usuario2', email: 'user2@ejemplo.com' },
    service: { name: 'Placement Matches', game: 'Valorant' },
    status: 'in_progress',
    totalPrice: 30.00,
    createdAt: new Date('2024-01-16T14:20:00'),
    createdAtFormatted: '16/01/2024',
    paymentStatus: 'pending'
  },
  {
    _id: 'sample_3',
    orderNumber: 'BS000003',
    user: { username: 'usuario3', email: 'user3@ejemplo.com' },
    service: { name: 'Power Leveling', game: 'Diablo 4' },
    status: 'pending',
    totalPrice: 25.00,
    createdAt: new Date('2024-01-17T09:15:00'),
    createdAtFormatted: '17/01/2024',
    paymentStatus: 'pending'
  }
];

// Generar actividad desde órdenes
const generateActivityFromOrders = (orders) => {
  return orders.slice(0, 5).map(order => ({
    type: 'order',
    action: order.status === 'completed' ? '✅ Orden Completada' : 
            order.status === 'pending' ? '🆕 Nueva Orden' : 
            order.status === 'in_progress' ? '🔄 Orden en Progreso' : '📦 Orden Actualizada',
    description: `Orden #${order.orderNumber} - ${order.service?.name || 'Servicio'}`,
    user: order.user?.username || 'Cliente',
    timestamp: order.createdAt || new Date(),
    metadata: { status: order.status }
  }));
};

export default Dashboard;