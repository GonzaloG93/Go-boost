// backend/server.js - VERSIÓN FINAL PARA PRODUCCIÓN
// ✅ Sitemap integrado
// ✅ Rutas SEO integradas
// ✅ Soporte multilingüe (es, en, pt, ru, de, fr, nl)
// ✅ Listo para desplegar

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import fs from 'fs';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// ================= CONFIGURACIÓN CRÍTICA: DOTENV PRIMERO =================
console.log('🔄 Loading environment variables...');
dotenv.config();

// ✅ VERIFICACIÓN INMEDIATA DE PAYPAL
const PAYPAL_MODE = process.env.PAYPAL_MODE || 'sandbox';
const IS_PRODUCTION_MODE = PAYPAL_MODE === 'live';

console.log('\n🔍 ===== PAYPAL VARIABLES VERIFICATION =====');
console.log('PAYPAL_CLIENT_ID:', process.env.PAYPAL_CLIENT_ID ? '✅ PRESENT' : '❌ MISSING');
console.log('PAYPAL_MODE:', PAYPAL_MODE);

if (IS_PRODUCTION_MODE) {
    console.log('\n🔴🔴🔴 LIVE MODE ACTIVATED - REAL TRANSACTIONS 🔴🔴🔴');
} else {
    console.log('\n🟡 SANDBOX MODE - TEST TRANSACTIONS 🟡');
}

console.log('=====================================\n');

// AHORA importar las rutas (después de dotenv.config())
import apiRoutes from './routes/index.js';
import adminRoutes from './routes/admin.js';
import privacyRoutes from './routes/privacyRoutes.js';
import supportRoutes from './routes/support.js';
import sitemapRoutes from './routes/sitemap.js';      // ✅ SITEMAP
import seoRoutes from './routes/seo.js';              // ✅ SEO ROUTES

// Configuración inicial
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);

// ================= CONFIGURACIÓN =================
const isProduction = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ================= IDIOMAS SOPORTADOS =================
const SUPPORTED_LANGUAGES = ['es', 'en', 'pt', 'ru', 'de', 'fr', 'nl'];
const DEFAULT_LANGUAGE = 'en';

// ================= LISTA DE ORÍGENES PERMITIDOS =================
const allowedOrigins = isProduction 
  ? [
      'https://gonboost.com',
      'https://www.gonboost.com',
      'https://staging.gonboost.com',
      'https://admin.gonboost.com',
      'https://gonboost.onrender.com',
      'https://gonboost-api.onrender.com'
    ]
  : [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      /^http:\/\/192\.168\.\d+\.\d+:\d+$/  // ✅ IPs locales para testing móvil
    ];

// ================= CONFIGURACIÓN CORS (CORREGIDA) =================
const corsOptions = {
  origin: function (origin, callback) {
    // ✅ Permitir SIEMPRE peticiones sin origin (Postman, health checks, etc.)
    if (!origin) {
      return callback(null, true);
    }

    // En producción: solo aceptar los orígenes listados
    if (isProduction) {
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    } else {
      // En desarrollo: permitir IPs locales y cualquier origen si es desarrollo
      const isAllowed = allowedOrigins.some(allowed => {
        if (allowed instanceof RegExp) {
          return allowed.test(origin);
        }
        return allowed === origin;
      });

      if (isAllowed || !origin) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'X-Debug',
    'X-Order-Id',
    'X-User-Id'
  ],
  exposedHeaders: ['Content-Length', 'X-Total-Count'],
  maxAge: 86400,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// ================= MIDDLEWARE DE SEGURIDAD (CSP CORREGIDO) =================
if (isProduction) {
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://www.googletagmanager.com", "https://www.paypal.com", "https://www.google-analytics.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:", "http:"],
        connectSrc: [
          "'self'",
          "https://api-m.sandbox.paypal.com",
          "https://api-m.paypal.com",
          "https://www.google-analytics.com",
          "https://gonboost-api.onrender.com",   // Backend en Render
          "wss://gonboost-api.onrender.com"      // WebSocket seguro
        ],
        frameSrc: ["'self'", "https://www.paypal.com", "https://www.sandbox.paypal.com"]
      }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  }));
  
  app.use(compression());
  
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: {
      success: false,
      error: 'Too many requests from this IP'
    }
  });
  
  app.use('/api/', limiter);
}

// ================= MIDDLEWARE BÁSICO =================
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ================= CONFIGURACIÓN SOCKET.IO (TRANSPORTES CORREGIDOS) =================
const io = new Server(server, {
  cors: {
    origin: isProduction ? allowedOrigins : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  },
  transports: ['polling', 'websocket'],  // Orden óptimo para Render: polling primero
  pingTimeout: 30000,
  pingInterval: 25000
});

// ================= MIDDLEWARE DE AUTENTICACIÓN SOCKET.IO =================
const authenticateSocket = (socket, next) => {
  try {
    const userData = socket.handshake.auth.userData || {};
    
    if (userData.userId) {
      socket.userId = userData.userId;
      socket.username = userData.username || 'User';
      socket.userRole = userData.role || 'user';
      socket.authenticated = true;
    } else {
      socket.userId = `anon_${socket.id}`;
      socket.username = 'Guest';
      socket.userRole = 'guest';
      socket.authenticated = false;
    }
    
    next();
  } catch (error) {
    next(new Error('Authentication failed'));
  }
};

io.use(authenticateSocket);

// ================= EVENTOS SOCKET.IO (order_paid CORREGIDO) =================
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id} (${socket.username})`);
  
  if (socket.authenticated) {
    socket.join(`user_${socket.userId}`);
    socket.join(`notifications_${socket.userId}`);
    socket.join(`user_tickets_${socket.userId}`);
    socket.join(`user_orders_${socket.userId}`);
    
    if (socket.userRole === 'admin') {
      socket.join('admin_room');
      socket.join('admin_tickets');
      socket.join('admin_notifications');
      console.log(`👑 Admin connected: ${socket.username}`);
    }
  }
  
  socket.on('authenticate', (userData) => {
    if (userData?.userId) {
      socket.userId = userData.userId;
      socket.username = userData.username || 'User';
      socket.userRole = userData.role || 'user';
      socket.authenticated = true;
      
      socket.join(`user_${socket.userId}`);
      socket.join(`notifications_${socket.userId}`);
      socket.join(`user_tickets_${socket.userId}`);
      socket.join(`user_orders_${socket.userId}`);
      
      if (socket.userRole === 'admin') {
        socket.join('admin_room');
        socket.join('admin_tickets');
        socket.join('admin_notifications');
        console.log(`👑 Admin authenticated: ${socket.username}`);
      }
      
      console.log(`✅ Socket authenticated: ${socket.userId}`);
    }
  });
  
  socket.on('join_order', ({ orderId }) => {
    if (orderId && socket.authenticated) {
      socket.join(`order_${orderId}`);
    }
  });
  
  socket.on('leave_order', ({ orderId }) => {
    if (orderId) {
      socket.leave(`order_${orderId}`);
    }
  });
  
  socket.on('send_order_message', (data) => {
    const { orderId, message, sender } = data;
    if (orderId && message && sender) {
      io.to(`order_${orderId}`).emit('new_order_message', {
        orderId, message, sender, timestamp: new Date().toISOString()
      });
    }
  });
  
  // ✅ Corrección: solo notificar a la sala de la orden y a los admins
  socket.on('order_paid', (data) => {
    const { orderId, orderNumber } = data;
    if (orderId) {
      io.to(`order_${orderId}`).emit('order_paid', { orderId, orderNumber });
      io.to('admin_room').emit('order_paid', { orderId, orderNumber });
    }
  });
  
  socket.on('order_updated', (data) => {
    const { orderId, updates, newStatus } = data;
    io.to(`order_${orderId}`).emit('order_updated', { orderId, updates, newStatus });
  });
  
  socket.on('join_ticket', (ticketId) => {
    if (ticketId && socket.authenticated) {
      socket.join(`ticket_${ticketId}`);
    }
  });
  
  socket.on('leave_ticket', (ticketId) => {
    if (ticketId) {
      socket.leave(`ticket_${ticketId}`);
    }
  });
  
  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// ================= INYECTAR IO EN RUTAS =================
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ================= CONEXIÓN MONGODB =================
const connectDB = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;
    
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI not configured in .env');
    }
    
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(MONGODB_URI, {
      dbName: process.env.DB_NAME || 'boost-services',
      maxPoolSize: 10,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000
    });
    
    console.log('✅ MongoDB connected successfully');
    
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB error:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB disconnected, attempting to reconnect...');
      setTimeout(connectDB, 5000);
    });
    
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error.message);
    
    if (isProduction) {
      console.log('🔄 Retrying connection in 10 seconds...');
      setTimeout(connectDB, 10000);
    } else {
      console.error('❌ Fatal MongoDB error. Check your connection.');
      process.exit(1);
    }
  }
};

// ================= HEALTH CHECK =================
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    services: {
      mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      socketio: 'active'
    },
    config: {
      paypal: {
        configured: !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
        mode: PAYPAL_MODE,
        isLive: IS_PRODUCTION_MODE
      },
      frontend: FRONTEND_URL,
      languages: SUPPORTED_LANGUAGES
    }
  });
});

app.get('/status', (req, res) => {
  res.json({
    online: true,
    serverTime: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.get('/api/paypal/config', (req, res) => {
  const config = {
    mode: PAYPAL_MODE,
    isLive: IS_PRODUCTION_MODE,
    hasClientId: !!process.env.PAYPAL_CLIENT_ID,
    hasClientSecret: !!process.env.PAYPAL_CLIENT_SECRET,
    clientIdPrefix: process.env.PAYPAL_CLIENT_ID?.substring(0, 10) + '...',
    environment: process.env.NODE_ENV || 'development',
    apiUrl: IS_PRODUCTION_MODE ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'
  };
  
  res.json({
    success: true,
    config,
    warning: IS_PRODUCTION_MODE ? '⚠️ LIVE MODE ACTIVE - REAL TRANSACTIONS' : '🟡 SANDBOX MODE - TEST TRANSACTIONS'
  });
});

// ================= RUTAS PRINCIPALES =================
app.use('/api', supportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', apiRoutes);
app.use('/api/privacy-policy', privacyRoutes);
app.use('/api/seo', seoRoutes);        // ✅ SEO ROUTES (meta tags, structured data)
app.use('/', sitemapRoutes);           // ✅ SITEMAP (en la raíz: /sitemap.xml)

// ================= ROBOTS.TXT DINÁMICO =================
app.get('/robots.txt', (req, res) => {
  const baseUrl = FRONTEND_URL;
  const robotsTxt = `User-agent: *
Allow: /
Allow: /services
Allow: /service/*
Allow: /es/
Allow: /es/services
Allow: /es/service/*
Allow: /en/
Allow: /en/services
Allow: /en/service/*
Allow: /pt/
Allow: /pt/services
Allow: /pt/service/*
Allow: /ru/
Allow: /ru/services
Allow: /ru/service/*
Allow: /de/
Allow: /de/services
Allow: /de/service/*
Allow: /fr/
Allow: /fr/services
Allow: /fr/service/*
Allow: /nl/
Allow: /nl/services
Allow: /nl/service/*
Disallow: /admin
Disallow: /order/
Disallow: /checkout/
Disallow: /dashboard
Disallow: /my-orders
Sitemap: ${baseUrl}/sitemap.xml

User-agent: Googlebot
Allow: /
Allow: /services
Allow: /service/*
Allow: /es/
Allow: /pt/
Allow: /ru/
Allow: /de/
Allow: /fr/
Allow: /nl/
Sitemap: ${baseUrl}/sitemap.xml

User-agent: Bingbot
Allow: /
Allow: /services
Allow: /service/*
Allow: /es/
Allow: /pt/
Allow: /ru/
Allow: /de/
Allow: /fr/
Allow: /nl/
Sitemap: ${baseUrl}/sitemap.xml
`;
  res.header('Content-Type', 'text/plain');
  res.send(robotsTxt);
});

// ================= MANEJO DE ERRORES =================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

app.use((error, req, res, next) => {
  console.error('❌ Server error:', error.message);
  console.error('Stack:', error.stack);
  
  res.status(error.statusCode || 500).json({
    success: false,
    message: isProduction ? 'Internal server error' : error.message,
    ...(isProduction ? {} : { stack: error.stack })
  });
});

// ================= INICIAR SERVIDOR =================
const startServer = async () => {
  try {
    await connectDB();
    
    server.listen(PORT, '0.0.0.0', () => {
      const modeEmoji = IS_PRODUCTION_MODE ? '🔴' : '🟡';
      const modeText = IS_PRODUCTION_MODE ? 'LIVE (PRODUCTION)' : 'SANDBOX';
      
      console.log(`
╔══════════════════════════════════════════╗
║         🚀 SERVER STARTED                 ║
╠══════════════════════════════════════════╣
║  Port:      ${PORT.toString().padEnd(20)} ║
║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(20)} ║
║  MongoDB:   ${mongoose.connection.readyState === 1 ? '✅ Connected'.padEnd(18) : '❌ Disconnected'.padEnd(16)} ║
║  Socket.io: ✅ Active                      ║
║  PayPal:    ${modeEmoji} ${modeText.padEnd(19)} ║
║  Sitemap:   ✅ /sitemap.xml                ║
║  SEO APIs:  ✅ /api/seo/*                  ║
║  Languages: es,en,pt,ru,de,fr,nl          ║
║  Frontend:  ${FRONTEND_URL.padEnd(20)} ║
╚══════════════════════════════════════════╝
      `);
    });
    
  } catch (error) {
    console.error('❌ Critical error starting server:', error);
    process.exit(1);
  }
};

// ================= GRACEFUL SHUTDOWN =================
const gracefulShutdown = async () => {
  console.log('\n🔄 Received termination signal. Closing server...');
  
  try {
    server.close(async () => {
      console.log('✅ HTTP server closed');
      await mongoose.connection.close();
      console.log('✅ MongoDB connection closed');
      console.log('👋 Server terminated successfully');
      process.exit(0);
    });
    
    setTimeout(() => {
      console.error('❌ Graceful shutdown timeout');
      process.exit(1);
    }, 10000);
    
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  gracefulShutdown();
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled promise rejection:', reason);
});

// Iniciar servidor
startServer();

export { app, server, io };