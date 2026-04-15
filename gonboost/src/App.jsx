// App.jsx - VERSIÓN ACTUALIZADA CON RUTA /service/:serviceId
import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SEO from './components/SEO/SEO';
import Analytics from './components/SEO/Analytics';

// Importar páginas principales
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

// Lazy load para páginas menos críticas
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail')); // ✅ NUEVA RUTA
const Order = lazy(() => import('./pages/Order'));
const Checkout = lazy(() => import('./pages/Checkout'));
const PaymentCancel = lazy(() => import('./pages/PaymentCancel'));
const PayPalSuccess = lazy(() => import('./pages/PayPalSuccess'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const BoosterDashboard = lazy(() => import('./pages/BoosterDashboard'));
const SupportChat = lazy(() => import('./pages/SupportChat'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const OrderDetails = lazy(() => import('./pages/OrderDetails'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));

// Importar componentes de admin
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./components/admin/Dashboard'));
const OrdersManagement = lazy(() => import('./components/admin/OrdersManagement'));
const OrderDetail = lazy(() => import('./components/admin/OrderDetail'));
const UsersManagement = lazy(() => import('./components/admin/UsersManagement'));
const ServicesManagement = lazy(() => import('./components/admin/ServicesManagement'));
const TicketsManagement = lazy(() => import('./components/admin/TicketsManagement'));

// Importar componentes
import ErrorBoundary from './components/ErrorBoundary';
import TawkToWidget from './components/TawkToWidget';
import './App.css';

// Configuración optimizada de QueryClient
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: import.meta.env.PROD,
      refetchOnMount: false,
      refetchOnReconnect: true
    },
  },
});

// Componente de loading optimizado
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
      <p className="mt-4 text-gray-600">Loading...</p>
    </div>
  </div>
);

// Componentes de ruta protegida
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  return user && user.role === 'admin' ? children : <Navigate to="/" />;
};

const AuthenticatedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  return user ? children : <Navigate to="/login" />;
};

const CustomerRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  return user && user.role === 'customer' ? children : <Navigate to="/" />;
};

const BoosterRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  return user && user.role === 'booster' ? children : <Navigate to="/" />;
};

// Componente principal de la aplicación
function AppContent() {
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('🚀 Application in mode:', import.meta.env.MODE);
    }
  }, []);

  return (
    <div className="App">
      <Analytics />
      <SEO 
        title="GonBoost - Professional Boosting Services for Gamers"
        description="Improve your rank in Diablo, World of Warcraft and more with our elite team of professional boosters."
        robots="index, follow"
        canonical={window.location.origin}
      />
      
      <Navbar />
      <main className="relative min-h-[calc(100vh-4rem)]" role="main">
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* PUBLIC ROUTES */}
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/service/:serviceId" element={<ServiceDetail />} /> {/* ✅ NUEVA RUTA */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            
            {/* PAYMENT ROUTES */}
            <Route path="/order/:serviceId" element={
              <AuthenticatedRoute><Order /></AuthenticatedRoute>
            } />
            <Route path="/checkout/:orderId" element={
              <AuthenticatedRoute><Checkout /></AuthenticatedRoute>
            } />
            <Route path="/payment/cancel" element={<PaymentCancel />} />
            <Route path="/paypal/success" element={<PayPalSuccess />} />
            
            {/* ORDER DETAILS ROUTE */}
            <Route path="/orders/:orderId" element={
              <AuthenticatedRoute><OrderDetails /></AuthenticatedRoute>
            } />
            
            {/* SUPPORT ROUTE */}
            <Route path="/support" element={
              <AuthenticatedRoute><SupportChat /></AuthenticatedRoute>
            } />
            
            {/* MY ORDERS - Accesible para usuarios autenticados (no admin) */}
            <Route path="/my-orders" element={
              <AuthenticatedRoute><MyOrders /></AuthenticatedRoute>
            } />
            
            {/* CUSTOMER ROUTES */}
            <Route path="/dashboard" element={
              <CustomerRoute><Dashboard /></CustomerRoute>
            } />
            
            {/* BOOSTER ROUTES */}
            <Route path="/booster/dashboard" element={
              <BoosterRoute><BoosterDashboard /></BoosterRoute>
            } />
            
            {/* ADMIN ROUTES */}
            <Route 
              path="/admin/*" 
              element={
                <AdminRoute>
                  <AdminLayout>
                    <Suspense fallback={<div className="p-6"><LoadingSpinner /></div>}>
                      <Routes>
                        <Route index element={<AdminDashboard />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="orders" element={<OrdersManagement />} />
                        <Route path="orders/:orderId" element={<OrderDetail />} />
                        <Route path="users" element={<UsersManagement />} />
                        <Route path="services" element={<ServicesManagement />} />
                        <Route path="tickets" element={<TicketsManagement />} />
                        <Route path="payments" element={
                          <div className="p-6">
                            <h1 className="text-2xl font-bold">Payments Management</h1>
                            <p className="mt-2 text-gray-600">Coming soon...</p>
                          </div>
                        } />
                        <Route path="*" element={<Navigate to="/admin" replace />} />
                      </Routes>
                    </Suspense>
                  </AdminLayout>
                </AdminRoute>
              } 
            />
            
            {/* 404 ROUTE */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <TawkToWidget />
      
      <ToastContainer 
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
        toastClassName="!font-sans"
      />
    </div>
  );
}

// Componente 404
const NotFoundPage = () => (
  <>
    <SEO 
      title="Page Not Found - 404 Error"
      description="The page you are looking for does not exist on GonBoost."
      robots="noindex, follow"
    />
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50 pt-20">
      <div className="text-center max-w-md mx-auto p-8">
        <div className="text-6xl mb-4">😕</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Page Not Found</h1>
        <p className="text-gray-600 mb-8 text-lg">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="space-y-4">
          <button
            onClick={() => window.history.back()}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-all"
          >
            ← Go Back
          </button>
          <button
            onClick={() => window.location.href = '/'}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-all"
          >
            🏠 Go Home
          </button>
        </div>
      </div>
    </div>
  </>
);

// Componente principal App
function App() {
  return (
    <HelmetProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <SocketProvider>
              <AppContent />
            </SocketProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </HelmetProvider>
  );
}

export default App;