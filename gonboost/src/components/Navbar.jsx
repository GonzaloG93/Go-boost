// frontend/src/components/Navbar.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = ({ theme = 'light' }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ✅ Ocultar completamente el Navbar en rutas de admin
  if (location.pathname.startsWith('/admin')) {
    return null; // No renderiza nada
  }

  const isDarkTheme = theme === 'dark';

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleMobileMenu = () => {
    console.log('🔄 Mobile menu toggled:', !isMobileMenuOpen);
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeAllMenus = () => {
    console.log('📱 Closing all menus');
    setIsMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  // Función específica para manejar clicks en links móviles
  const handleMobileLinkClick = () => {
    console.log('📱 Mobile link clicked, closing menu');
    closeAllMenus();
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 ${
      isDarkTheme 
        ? 'bg-white shadow-md border-b border-gray-200' 
        : 'bg-transparent backdrop-blur-md border-b border-white/20'
    }`}>
      <div className="container mx-auto px-4">
        {/* Desktop - 3 columnas */}
        <div className="hidden lg:grid grid-cols-3 items-center py-4">
          {/* Columna 1: Logo y nombre (izquierda) */}
          <div className="flex justify-start items-center">
            <Link to="/" className="flex items-center group" onClick={closeAllMenus}>
              <img 
                src="/images/logo-1.png" 
                alt="Gonboost" 
                className="h-16 w-auto group-hover:opacity-90 transition-opacity"
              />
            </Link>
          </div>
          
          {/* Columna 2: Links de navegación (centro) */}
          <div className="flex justify-center items-center space-x-8">
            <Link 
              to="/" 
              className={`${
                isDarkTheme
                  ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  : 'text-white/95 hover:text-white hover:bg-white/10'
              } font-medium transition-colors duration-200 px-4 py-2 rounded-lg`}
              onClick={closeAllMenus}
            >
              Home
            </Link>
            
            {/* ✅ Link a Services Page */}
            <Link 
              to="/services" 
              className={`${
                isDarkTheme
                  ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  : 'text-white/95 hover:text-white hover:bg-white/10'
              } font-medium transition-colors duration-200 px-4 py-2 rounded-lg`}
              onClick={closeAllMenus}
            >
              Services
            </Link>
            
            {/* SOLO MOSTRAR "My Orders" si NO es admin */}
            {user && user.role !== 'admin' && (
              <Link 
                to="/my-orders" 
                className={`${
                  isDarkTheme
                    ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                    : 'text-white/95 hover:text-white hover:bg-white/10'
                } font-medium transition-colors duration-200 px-4 py-2 rounded-lg`}
                onClick={closeAllMenus}
              >
                My Orders
              </Link>
            )}
            
            <Link 
              to="/support" 
              className={`${
                isDarkTheme
                  ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  : 'text-white/95 hover:text-white hover:bg-white/10'
              } font-medium transition-colors duration-200 px-4 py-2 rounded-lg`}
              onClick={closeAllMenus}
            >
              Support
            </Link>
          </div>

          {/* Columna 3: Notificaciones y usuario (derecha) */}
          <div className="flex justify-end items-center space-x-4">
            {user ? (
              <>
                {/* Notifications */}
                <NotificationBell theme={theme} />
                
                {/* User Menu */}
                <div className="relative">
                  <button 
                    onClick={toggleMenu}
                    className={`flex items-center space-x-3 ${
                      isDarkTheme
                        ? 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                        : 'bg-white/10 hover:bg-white/20 border border-white/20 text-white/95'
                    } px-4 py-2 rounded-lg transition-all duration-200`}
                    aria-haspopup="true" 
                    aria-expanded={isMenuOpen}
                  >
                    <div className="w-8 h-8 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center shadow-md">
                      <span className="text-white text-sm font-medium">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className={`font-medium ${
                      isDarkTheme ? 'text-gray-800' : 'text-white/95'
                    }`}>
                      {user.username}
                    </span>
                    <svg 
                      className={`w-4 h-4 transition-transform ${isMenuOpen ? 'rotate-180' : ''} ${
                        isDarkTheme ? 'text-gray-600' : 'text-white/70'
                      }`} 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {/* Dropdown Menu */}
                  {isMenuOpen && (
                    <div 
                      className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-md rounded-lg shadow-xl border border-gray-200 z-50 py-2"
                    >
                      <div className="px-3 py-2 text-xs text-gray-500 uppercase tracking-wider">
                        Account
                      </div>
                      
                      {/* SOLO MOSTRAR Dashboard si NO es admin */}
                      {user.role !== 'admin' && (
                        <Link
                          to="/dashboard"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors mx-2 rounded"
                          role="menuitem"
                          onClick={closeAllMenus}
                        >
                          📊 Dashboard
                        </Link>
                      )}
                      
                      {user.role === 'booster' && (
                        <Link
                          to="/booster/dashboard"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors mx-2 rounded"
                          role="menuitem"
                          onClick={closeAllMenus}
                        >
                          ⚡ Booster Panel
                        </Link>
                      )}
                      {user.role === 'admin' && (
                        <Link
                          to="/admin/dashboard"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors mx-2 rounded"
                          role="menuitem"
                          onClick={closeAllMenus}
                        >
                          🔧 Admin Panel
                        </Link>
                      )}
                      
                      <hr className="my-2 border-gray-200" />
                      <button
                        onClick={handleLogout}
                        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors mx-2 rounded"
                        role="menuitem"
                      >
                        🚪 Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className={`${
                    isDarkTheme
                      ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                      : 'text-white/95 hover:text-white hover:bg-white/10'
                  } font-medium transition-colors duration-200 px-4 py-2 rounded-lg`}
                  onClick={closeAllMenus}
                >
                  Sign In
                </Link>
                {/* Botón Register con color persuasivo */}
                <Link
                  to="/register"
                  className="relative overflow-hidden group bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 hover:from-yellow-600 hover:via-orange-600 hover:to-yellow-600 text-white px-6 py-3 rounded-lg font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 hover:shadow-yellow-500/30"
                  onClick={closeAllMenus}
                >
                  {/* Efecto de brillo */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                  
                  {/* Texto del botón */}
                  <span className="relative flex items-center justify-center">
                    Register Now
                  </span>
                  
                  {/* Tooltip sutil */}
                  <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                    <div className="bg-black/80 text-white text-xs py-1 px-3 rounded-lg whitespace-nowrap">
                      Start your journey today!
                    </div>
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-black/80"></div>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile - Hamburguer menu */}
        <div className="lg:hidden flex justify-between items-center py-3">
          {/* Logo con ruta absoluta */}
          <Link to="/" className="flex items-center space-x-2" onClick={closeAllMenus}>
            <img 
              src="/images/logo-1.png" 
              alt="Gonboost" 
              className="h-10 w-auto group-hover:opacity-90 transition-opacity"
            />
          </Link>

          {/* Hamburguer button */}
          <button
            onClick={toggleMobileMenu}
            className={`p-2 rounded-lg transition-all duration-200 ${
              isDarkTheme
                ? 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            }`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className={`lg:hidden ${
            isDarkTheme
              ? 'bg-white shadow-lg border border-gray-200'
              : 'bg-slate-800/95 backdrop-blur-md border border-slate-700/50'
          } rounded-lg mt-2 mb-4 py-4 relative z-50`}>
            {/* Navigation Links */}
            <div className="space-y-2 px-4">
              <Link 
                to="/" 
                className={`block font-medium py-3 px-4 rounded-lg transition-colors duration-200 ${
                  isDarkTheme
                    ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                    : 'text-white/95 hover:text-white hover:bg-white/10'
                }`}
                onClick={handleMobileLinkClick}
              >
                Home
              </Link>
              
              {/* ✅ Link a Services Page en Mobile */}
              <Link 
                to="/services" 
                className={`block font-medium py-3 px-4 rounded-lg transition-colors duration-200 ${
                  isDarkTheme
                    ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                    : 'text-white/95 hover:text-white hover:bg-white/10'
                }`}
                onClick={handleMobileLinkClick}
              >
                Services
              </Link>
              
              {/* SOLO MOSTRAR "My Orders" si NO es admin */}
              {user && user.role !== 'admin' && (
                <Link 
                  to="/my-orders" 
                  className={`block font-medium py-3 px-4 rounded-lg transition-colors duration-200 ${
                    isDarkTheme
                      ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                      : 'text-white/95 hover:text-white hover:bg-white/10'
                  }`}
                  onClick={handleMobileLinkClick}
                >
                  My Orders
                </Link>
              )}
              
              <Link 
                to="/support" 
                className={`block font-medium py-3 px-4 rounded-lg transition-colors duration-200 ${
                  isDarkTheme
                    ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                    : 'text-white/95 hover:text-white hover:bg-white/10'
                }`}
                onClick={handleMobileLinkClick}
              >
                Support
              </Link>
            </div>

            {/* User Section */}
            <div className={`border-t ${
              isDarkTheme ? 'border-gray-200' : 'border-slate-700/50'
            } mt-4 pt-4 px-4`}>
              {user ? (
                <>
                  {/* User Info */}
                  <div className={`flex items-center space-x-3 mb-4 p-3 rounded-lg ${
                    isDarkTheme ? 'bg-gray-50' : 'bg-white/5'
                  }`}>
                    <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center shadow-md">
                      <span className="text-white font-medium">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className={isDarkTheme ? "text-gray-900 font-medium" : "text-white font-medium"}>
                        {user.username}
                      </div>
                      <div className={isDarkTheme ? "text-gray-500 text-sm" : "text-slate-400 text-sm"}>
                        {user.role}
                      </div>
                    </div>
                  </div>

                  {/* Notification Bell */}
                  <div className="flex justify-center mb-4">
                    <NotificationBell theme={theme} />
                  </div>

                  {/* User Menu */}
                  <div className="space-y-2">
                    {/* SOLO MOSTRAR Dashboard si NO es admin */}
                    {user.role !== 'admin' && (
                      <Link
                        to="/dashboard"
                        className={`block py-2 px-4 rounded transition-colors ${
                          isDarkTheme
                            ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                            : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                        }`}
                        onClick={handleMobileLinkClick}
                      >
                        📊 Dashboard
                      </Link>
                    )}
                    
                    {user.role === 'booster' && (
                      <Link
                        to="/booster/dashboard"
                        className={`block py-2 px-4 rounded transition-colors ${
                          isDarkTheme
                            ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                            : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                        }`}
                        onClick={handleMobileLinkClick}
                      >
                        ⚡ Booster Panel
                      </Link>
                    )}
                    {user.role === 'admin' && (
                      <Link
                        to="/admin/dashboard"
                        className={`block py-2 px-4 rounded transition-colors ${
                          isDarkTheme
                            ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                            : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                        }`}
                        onClick={handleMobileLinkClick}
                      >
                        🔧 Admin Panel
                      </Link>
                    )}
                    
                    <hr className={`my-2 ${
                      isDarkTheme ? 'border-gray-200' : 'border-slate-700/50'
                    }`} />
                    <button
                      onClick={handleLogout}
                      className={`block w-full text-left py-2 px-4 rounded transition-colors ${
                        isDarkTheme
                          ? 'text-red-600 hover:bg-red-50 hover:text-red-700'
                          : 'text-red-400 hover:bg-red-500/10 hover:text-red-300'
                      }`}
                    >
                      🚪 Sign Out
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <Link
                    to="/login"
                    className={`block text-center font-medium py-3 px-4 rounded-lg transition-colors duration-200 border ${
                      isDarkTheme
                        ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-100 border-gray-300'
                        : 'text-white/95 hover:text-white hover:bg-white/10 border-white/20'
                    }`}
                    onClick={handleMobileLinkClick}
                  >
                    Sign In
                  </Link>
                  {/* Botón Register móvil con color persuasivo */}
                  <Link
                    to="/register"
                    className="relative overflow-hidden group block text-center bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 hover:from-yellow-600 hover:via-orange-600 hover:to-yellow-600 text-white py-3 px-4 rounded-lg font-bold transition-all duration-300 shadow-lg"
                    onClick={handleMobileLinkClick}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    <span className="relative flex items-center justify-center">
                      <span className="mr-2">⚡</span>
                      GET BOOSTED NOW
                      <span className="ml-2">🚀</span>
                    </span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Overlay SOLO para el dropdown de usuario */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeAllMenus}
          aria-hidden="true"
        ></div>
      )}
    </nav>
  );
};

export default Navbar;