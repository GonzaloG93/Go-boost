// backend/socket.js - VERSIÓN FINAL CORREGIDA
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import { allowedOrigins } from './middleware/cors.js'; // Importamos los orígenes centralizados

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || 
                  socket.handshake.query.token ||
                  socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) return next(new Error('Authentication error: No token provided'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.id).select('username role isActive email');
    
    if (!user || !user.isActive) {
      return next(new Error('Authentication error: User not found or inactive'));
    }

    socket.userId = user._id.toString();
    socket.username = user.username;
    socket.userRole = user.role;
    socket.userEmail = user.email;
    socket.authenticated = true;
    
    next();
  } catch (error) {
    next(new Error(`Authentication error: ${error.message}`));
  }
};

export const setupSocketIO = (server) => {
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins, // Usamos la lista de cors.js
      methods: ["GET", "POST", "PUT", "DELETE"],
      credentials: true,
      allowedHeaders: ["Authorization", "Content-Type"]
    },
    transports: ['websocket', 'polling'], // Priorizamos websocket
    pingTimeout: 60000,
    pingInterval: 25000,
    allowEIO3: true,
    path: '/socket.io/'
  });

  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    console.log(`🔗 Nueva conexión socket: ${socket.username} (${socket.id})`);

    socket.join(`user:${socket.userId}`);
    socket.join('global');
    
    if (socket.userRole === 'admin') {
      socket.join('admin');
      socket.join('admin_room');
      socket.join('admin_tickets');
      socket.join('admin_notifications');
    } else {
      socket.join('customers');
    }

    socket.emit('connected', {
      userId: socket.userId,
      username: socket.username,
      role: socket.userRole,
      socketId: socket.id,
      timestamp: new Date().toISOString()
    });

    socket.on('join_order', (orderId) => {
      socket.join(`order_${orderId}`);
    });

    socket.on('leave_order', (orderId) => {
      socket.leave(`order_${orderId}`);
    });

    socket.on('order_paid', (data) => {
      const { orderId, orderNumber } = data;
      if (orderId) {
        io.to(`order_${orderId}`).emit('order_paid', { orderId, orderNumber });
        io.to('admin_room').emit('order_paid', { orderId, orderNumber });
      }
    });

    socket.on('join_ticket', (ticketId) => {
      socket.join(`ticket_${ticketId}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket desconectado: ${socket.username} - ${reason}`);
    });
  });

  // Carga dinámica de módulos adicionales
  import('./socket/adminSync.js').then(module => {
    if (module.setupAdminSyncSocket) module.setupAdminSyncSocket(io);
  }).catch(() => console.log('ℹ️ Módulo adminSync no disponible o no requerido'));

  console.log('✅ Configuración Socket.IO completada exitosamente');
  return io;
};