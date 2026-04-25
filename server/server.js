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
import { setupSocketIO } from './socket.js';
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
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

if (isProduction) {
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(compression());
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 });
  app.use('/api/', limiter);
}

// ================= INICIALIZAR SOCKET.IO =================
// Delegamos toda la creación y lógica al archivo socket.js
const io = setupSocketIO(server);

// Inyectamos la instancia en Express para usarla en los controladores
app.use(socketMiddleware(io));

// ================= RUTAS =================
app.use('/api', supportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', apiRoutes);
app.use('/api/privacy-policy', privacyRoutes);
app.use('/api/seo', seoRoutes);
app.use('/', sitemapRoutes);

// ================= MONGODB =================
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.DB_NAME || 'boost-services'
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error.message);
    if (isProduction) setTimeout(connectDB, 10000);
    else process.exit(1);
  }
};

// ================= START SERVER =================
const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    });
  } catch (error) {
    console.error('❌ Critical error starting server:', error);
    process.exit(1);
  }
};

startServer();