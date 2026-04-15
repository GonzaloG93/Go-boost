// backend/socket.js - VERSIÓN FINAL CORREGIDA
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';

// Middleware de autenticación Socket.IO
const socketAuthMiddleware = async (socket, next) => {
  try {
    // Intentar obtener token de múltiples fuentes
    const token = socket.handshake.auth.token || 
                  socket.handshake.query.token ||
                  socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      console.log('❌ Socket connection attempt without token');
      return next(new Error('Authentication error: No token provided'));
    }

    console.log('🔑 Verificando token socket...');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('✅ Token verificado para usuario:', decoded.id);
    
    const user = await User.findById(decoded.id).select('username role isActive email');
    
    if (!user) {
      console.log('❌ Socket connection - usuario no encontrado');
      return next(new Error('Authentication error: User not found'));
    }
    
    if (!user.isActive) {
      console.log('❌ Socket connection - usuario inactivo');
      return next(new Error('Authentication error: User is inactive'));
    }

    // Adjuntar información del usuario al socket
    socket.userId = user._id.toString();
    socket.username = user.username;
    socket.userRole = user.role;
    socket.userEmail = user.email;
    
    console.log(`✅ Socket autenticado: ${user.username} (${user.role}) - ID: ${socket.id}`);
    next();
  } catch (error) {
    console.error('❌ Error de autenticación socket:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      return next(new Error('Authentication error: Token expired'));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new Error('Authentication error: Invalid token'));
    }
    
    next(new Error(`Authentication error: ${error.message}`));
  }
};

export const setupSocketIO = (server) => {
  const io = new Server(server, {
    cors: {
      origin: ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"],
      methods: ["GET", "POST"],
      credentials: true,
      allowedHeaders: ["Authorization", "Content-Type"]
    },
    transports: ['polling', 'websocket'],
    pingTimeout: 60000,
    pingInterval: 25000,
    connectTimeout: 45000,
    allowEIO3: true,
    path: '/socket.io/'
  });

  // Middleware de autenticación global
  io.use(socketAuthMiddleware);

  // Manejador principal de conexiones
  io.on('connection', (socket) => {
    console.log(`🔗 Nueva conexión socket: ${socket.username} (${socket.id})`);

    // Unirse a salas según el rol
    socket.join(`user:${socket.userId}`);
    socket.join('global');
    
    if (socket.userRole === 'admin') {
      socket.join('admin');
      console.log(`👑 Admin ${socket.username} unido a sala admin`);
    } else {
      socket.join('customers');
      console.log(`👤 Customer ${socket.username} unido a sala customers`);
    }

    // Confirmación de conexión
    socket.emit('connected', {
      userId: socket.userId,
      username: socket.username,
      role: socket.userRole,
      socketId: socket.id,
      timestamp: new Date().toISOString()
    });

    // Autenticación manual (para compatibilidad)
    socket.on('authenticate', (data) => {
      console.log(`🔐 Autenticación manual para ${socket.username}:`, data);
      socket.emit('authenticated', {
        success: true,
        userId: socket.userId,
        username: socket.username,
        role: socket.userRole,
        socketId: socket.id
      });
    });

    // Unirse a sala de tickets del usuario
    socket.on('join_user_tickets', () => {
      socket.join(`tickets:${socket.userId}`);
      console.log(`🎫 ${socket.username} unido a sala de tickets`);
      socket.emit('tickets_subscribed', {
        success: true,
        userId: socket.userId,
        room: `tickets:${socket.userId}`
      });
    });

    // Unirse a sala de admin tickets
    socket.on('join_admin_tickets', () => {
      if (socket.userRole === 'admin') {
        socket.join('admin_tickets');
        console.log(`👑 Admin ${socket.username} unido a sala admin_tickets`);
      }
    });

    // Unirse a ticket específico
    socket.on('join_ticket', (ticketId) => {
      socket.join(`ticket:${ticketId}`);
      console.log(`🎫 ${socket.username} unido a ticket: ${ticketId}`);
    });

    socket.on('leave_ticket', (ticketId) => {
      socket.leave(`ticket:${ticketId}`);
      console.log(`🚪 ${socket.username} salió de ticket: ${ticketId}`);
    });

    // Respuesta de customer a ticket
    socket.on('customer_ticket_reply', async (data) => {
      try {
        console.log(`📨 Respuesta de ${socket.username} para ticket ${data.ticketId}`);
        
        io.to('admin').to(`ticket:${data.ticketId}`).emit('admin_replied', {
          ticketId: data.ticketId,
          message: data.message,
          customerId: data.customerId,
          customerName: socket.username,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error manejando reply:', error);
        socket.emit('error', { message: 'Error al enviar respuesta' });
      }
    });

    // Notificación de ticket creado
    socket.on('customer_ticket_created', (data) => {
      console.log(`🆕 Nuevo ticket creado por ${socket.username}`);
      
      io.to('admin').emit('ticket_created', {
        ...data,
        customerName: socket.username,
        customerId: socket.userId,
        timestamp: new Date().toISOString()
      });
    });

    // Unirse a sala de órdenes
    socket.on('join_user_orders', (userId) => {
      const room = `orders:${userId || socket.userId}`;
      socket.join(room);
      console.log(`📦 ${socket.username} unido a órdenes: ${room}`);
    });

    socket.on('join_order', (orderId) => {
      socket.join(`order:${orderId}`);
      console.log(`📦 ${socket.username} unido a orden: ${orderId}`);
    });

    // Actualización de estado de orden
    socket.on('order_status_update', (data) => {
      console.log(`📊 Orden ${data.orderId} actualizada a ${data.newStatus}`);
      
      io.to(`order:${data.orderId}`).emit('order_updated', {
        orderId: data.orderId,
        newStatus: data.newStatus,
        updatedBy: socket.username,
        timestamp: new Date().toISOString()
      });
    });

    // Indicadores de escritura
    socket.on('customer_typing', (data) => {
      socket.to(`ticket:${data.ticketId}`).emit('customer_typing', {
        ticketId: data.ticketId,
        isTyping: data.isTyping,
        username: socket.username,
        userId: socket.userId
      });
    });

    // Heartbeat
    socket.on('ping', (cb) => {
      if (typeof cb === 'function') {
        cb({
          pong: true,
          timestamp: new Date().toISOString()
        });
      }
    });

    // Desconexión
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket desconectado: ${socket.username} - ${reason}`);
      
      if (socket.userRole === 'customer') {
        io.to('admin').emit('customer_disconnected', {
          userId: socket.userId,
          username: socket.username,
          timestamp: new Date().toISOString()
        });
      }
    });

    // Errores
    socket.on('error', (error) => {
      console.error(`❌ Error en socket de ${socket.username}:`, error);
    });
  });

  // Cargar módulos adicionales si existen
  try {
    import('./socket/adminSync.js').then(module => {
      if (module.setupAdminSyncSocket) {
        module.setupAdminSyncSocket(io);
        console.log('✅ Módulo adminSync cargado');
      }
    }).catch(err => console.log('ℹ️ Módulo adminSync no disponible'));
    
    import('./socket/notifications.js').then(module => {
      if (module.setupNotificationSocket) {
        module.setupNotificationSocket(io);
        console.log('✅ Módulo notifications cargado');
      }
    }).catch(err => console.log('ℹ️ Módulo notifications no disponible'));
  } catch (error) {
    console.log('ℹ️ Algunos módulos socket no están disponibles');
  }

  console.log('✅ Configuración Socket.IO completada');
  return io;
};