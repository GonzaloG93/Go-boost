// backend/server.js - VERSIÓN FINAL PARA PRODUCCIÓN (ARQUITECTURA LIMPIA)
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

console.log('🔄 Loading environment variables...');
dotenv.config();

// Importaciones propias limpias
import corsOptions from './middleware/cors.js';
import { setupSocketIO } from './socket/socket.js';
import { socketMiddleware } from './middleware/socketMiddleware.js';

import apiRoutes from './routes/index.js';
import adminRoutes from './routes/admin.js';
import privacyRoutes from './routes/privacyRoutes.js';
import supportRoutes from './routes/support.js';
import sitemapRoutes from './routes/sitemap.js';
import seoRoutes from './routes/seo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ================= MIDDLEWARE BÁSICO Y CORS =================
// Configuración CORS robusta para Express
app.use(cors({
  origin: [
    "https://gonboost.com",
    "https://www.gonboost.com",
    "https://gonboost-frontend.onrender.com",
    "http://localhost:5173",
    "http://localhost:3000",
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Range', 'X-Content-Range']
}));

// Middleware para logging de requests en desarrollo
if (!isProduction) {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path} - Origin: ${req.get('origin')}`);
    next();
  });
}

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Middleware de producción
if (isProduction) {
  app.use(helmet({ 
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false // Desactivar CSP si causa problemas con Socket.IO
  }));
  app.use(compression());
  
  // Rate limiting más permisivo para producción
  const limiter = rateLimit({ 
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 1000, // límite por IP
    message: {
      success: false,
      message: 'Demasiadas solicitudes, intente de nuevo más tarde'
    },
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api/', limiter);
}

// ================= INICIALIZAR SOCKET.IO =================
const io = setupSocketIO(server);

// Inyectamos la instancia en Express para usarla en los controladores
app.use(socketMiddleware(io));

// Middleware adicional para rutas de soporte (namespace específico)
app.use('/api/support', (req, res, next) => {
  if (io) {
    req.ticketNamespace = io.of('/tickets');
  }
  next();
});

// ================= RUTAS =================
// Ruta raíz informativa
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'GonBoost API funcionando correctamente',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      api: '/api',
      docs: '/api/docs'
    }
  });
});

// Health check detallado
app.get('/health', (req, res) => {
  const healthData = {
    success: true,
    status: 'healthy',
    service: 'GonBoost API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    mongoStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    socketIO: !!req.io,
    memory: {
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB'
    }
  };

  if (mongoose.connection.readyState !== 1) {
    healthData.status = 'degraded';
    return res.status(503).json(healthData);
  }

  res.status(200).json(healthData);
});

// Rutas de la aplicación
app.use('/api', supportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', apiRoutes);
app.use('/api/privacy-policy', privacyRoutes);
app.use('/api/seo', seoRoutes);
app.use('/', sitemapRoutes);

// ================= MANEJO DE ERRORES 404 =================
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString()
  });
});

// ================= MANEJO GLOBAL DE ERRORES =================
app.use((err, req, res, next) => {
  console.error('❌ Error no manejado:', err);
  
  // Error de MongoDB
  if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    return res.status(503).json({
      success: false,
      message: 'Error de base de datos',
      error: isProduction ? 'Database error' : err.message
    });
  }

  // Error de validación
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Error de validación',
      errors: Object.values(err.errors).map(e => e.message)
    });
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token inválido o expirado'
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: isProduction ? 'Error interno del servidor' : err.message,
    ...(isProduction ? {} : { stack: err.stack })
  });
});

// ================= MONGODB =================
const connectDB = async () => {
  try {
    const options = {
      dbName: process.env.DB_NAME || 'boost-services',
      maxPoolSize: 10,
      minPoolSize: 2,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      heartbeatFrequencyMS: 10000,
      retryWrites: true,
      w: 'majority'
    };

    mongoose.connection.on('connected', () => {
      console.log('✅ Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ Mongoose disconnected from MongoDB');
      if (isProduction) {
        console.log('🔄 Attempting to reconnect...');
        setTimeout(connectDB, 5000);
      }
    });

    await mongoose.connect(process.env.MONGODB_URI, options);
    console.log('✅ MongoDB connected successfully');
    
    return true;
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error.message);
    if (isProduction) {
      console.log('🔄 Retrying in 10 seconds...');
      setTimeout(connectDB, 10000);
    } else {
      process.exit(1);
    }
    return false;
  }
};

// ================= START SERVER =================
const startServer = async () => {
  try {
    await connectDB();
    
    server.listen(PORT, '0.0.0.0', () => {
      console.log('='.repeat(50));
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🔧 Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 Frontend URL: ${FRONTEND_URL}`);
      console.log(`📡 Socket.IO ready`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log('='.repeat(50));
    });

    // Manejo de errores del servidor HTTP
    server.on('error', (error) => {
      if (error.syscall !== 'listen') throw error;
      
      switch (error.code) {
        case 'EACCES':
          console.error(`❌ Port ${PORT} requires elevated privileges`);
          process.exit(1);
          break;
        case 'EADDRINUSE':
          console.error(`❌ Port ${PORT} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });

  } catch (error) {
    console.error('❌ Critical error starting server:', error);
    process.exit(1);
  }
};

// ================= MANEJO DE SEÑALES DEL SISTEMA =================
// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n📴 ${signal} received. Starting graceful shutdown...`);
  
  try {
    // Cerrar Socket.IO
    if (io) {
      console.log('🔌 Closing Socket.IO connections...');
      io.close();
    }
    
    // Cerrar servidor HTTP
    await new Promise((resolve) => {
      server.close(() => {
        console.log('🚫 HTTP server closed');
        resolve();
      });
    });
    
    // Desconectar MongoDB
    await mongoose.connection.close(false);
    console.log('📦 MongoDB connection closed');
    
    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

// Capturar señales de terminación
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Manejo de errores no capturados
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  if (isProduction) {
    console.log('⚠️ Attempting graceful shutdown after uncaught exception...');
    gracefulShutdown('uncaughtException');
  } else {
    process.exit(1);
  }
});

startServer();

export { app, server, io };