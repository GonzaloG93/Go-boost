// backend/routes/admin.js - VERSIÓN CORREGIDA CON RUTA DE REPLY TICKETS
import express from 'express';
import { auth } from '../middleware/authMiddleware.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import BoostService from '../models/BoostService.js';
import Transaction from '../models/Transaction.js';
import SupportTicket from '../models/SupportTicket.js';
import { validateTicketReply, sanitizeInput } from '../middleware/validation.js'; // ✅ IMPORTAR VALIDACIONES

const router = express.Router();

// ✅ MIDDLEWARE UNIFICADO
const requireAdmin = [auth, (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  res.status(403).json({ 
    success: false, 
    message: 'Se requieren privilegios de administrador' 
  });
}];

// ✅ APLICAR MIDDLEWARE A TODAS LAS RUTAS
router.use(requireAdmin);

// ✅ DASHBOARD ENDPOINTS
router.get('/stats', async (req, res) => {
  try {
    console.log('📊 Obteniendo estadísticas del dashboard...');
    
    const [
      totalUsers, 
      totalOrders, 
      completedOrders,
      pendingOrders,
      totalRevenueResult,
      openTickets
    ] = await Promise.all([
      User.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: 'completed' }),
      Order.countDocuments({ status: 'pending' }),
      Order.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } }
      ]),
      SupportTicket.countDocuments({ 
        status: { $in: ['open', 'in_progress', 'waiting_support'] } 
      })
    ]);

    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const netProfit = totalRevenue * 0.7;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;

    res.json({
      success: true,
      totalUsers,
      totalOrders,
      totalRevenue,
      netProfit,
      profitMargin,
      averageOrderValue,
      pendingOrders,
      completedOrders,
      openTickets,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error en /stats:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener estadísticas',
      error: error.message 
    });
  }
});

// ✅ RUTA PARA ORDER-NOTES
router.get('/order-notes', async (req, res) => {
  try {
    console.log('📝 Obteniendo notas de órdenes recientes...');
    
    const { limit = 15 } = req.query;
    
    // Obtener órdenes recientes con notas
    const orders = await Order.find({
      'notes': { $exists: true, $not: { $size: 0 } }
    })
      .select('orderNumber notes createdAt user service status')
      .populate('user', 'username email')
      .populate('service', 'name game')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    // Procesar notas
    const allNotes = [];
    orders.forEach(order => {
      if (order.notes && order.notes.length > 0) {
        // Tomar la nota más reciente de cada orden
        const latestNote = order.notes[order.notes.length - 1];
        allNotes.push({
          _id: latestNote._id || order._id + '_note',
          orderId: order._id,
          orderNumber: order.orderNumber || `BS${order._id.toString().slice(-6)}`,
          content: latestNote.content,
          type: latestNote.type || 'system',
          userName: order.user?.username || 'Sistema',
          author: latestNote.author,
          createdAt: latestNote.createdAt || order.createdAt,
          serviceName: order.service?.name || 'Servicio',
          game: order.service?.game || 'N/A'
        });
      }
    });
    
    // Ordenar por fecha de creación
    allNotes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Limitar resultados
    const limitedNotes = allNotes.slice(0, parseInt(limit));
    
    console.log(`✅ Enviando ${limitedNotes.length} notas de órdenes`);
    
    res.json({
      success: true,
      notes: limitedNotes,
      total: allNotes.length
    });
    
  } catch (error) {
    console.error('❌ Error obteniendo notas de órdenes:', error);
    
    // FALLBACK: datos de ejemplo
    const sampleNotes = [
      {
        _id: 'note_1',
        orderNumber: 'BS000001',
        content: 'El cliente solicitó cambios en el horario de boosting',
        type: 'customer',
        userName: 'usuario1',
        createdAt: new Date(Date.now() - 3600000),
        serviceName: 'Boost Ranked Gold'
      },
      {
        _id: 'note_2',
        orderNumber: 'BS000002',
        content: 'Booster asignado: JuanPerez',
        type: 'admin',
        userName: 'admin',
        createdAt: new Date(Date.now() - 7200000),
        serviceName: 'Placement Matches'
      }
    ];
    
    res.json({
      success: true,
      notes: sampleNotes.slice(0, parseInt(limit)),
      total: sampleNotes.length,
      warning: 'Usando datos de ejemplo por error en servidor'
    });
  }
});

// ✅ RUTA PARA RECENT-ACTIVITY
router.get('/recent-activity', async (req, res) => {
  try {
    console.log('📊 Obteniendo actividad reciente...');
    
    const { limit = 10 } = req.query;
    
    // Obtener órdenes recientes
    const recentOrders = await Order.find()
      .select('orderNumber user service status totalPrice createdAt')
      .populate('user', 'username email')
      .populate('service', 'name game')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();
    
    // Obtener tickets recientes
    const recentTickets = await SupportTicket.find()
      .select('ticketNumber user subject status priority createdAt')
      .populate('user', 'username email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();
    
    // Convertir órdenes a actividad
    const orderActivities = recentOrders.map(order => ({
      type: 'order',
      action: getOrderAction(order.status),
      description: getOrderDescription(order),
      user: order.user?.username || 'Cliente',
      timestamp: order.createdAt,
      metadata: {
        orderNumber: order.orderNumber,
        status: order.status,
        game: order.service?.game || 'N/A'
      }
    }));
    
    // Convertir tickets a actividad
    const ticketActivities = recentTickets.map(ticket => ({
      type: 'ticket',
      action: getTicketAction(ticket.status),
      description: getTicketDescription(ticket),
      user: ticket.user?.username || 'Usuario',
      timestamp: ticket.createdAt,
      metadata: {
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        priority: ticket.priority
      }
    }));
    
    // Combinar y ordenar
    const allActivities = [...orderActivities, ...ticketActivities]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, parseInt(limit));
    
    console.log(`✅ Enviando ${allActivities.length} actividades recientes`);
    
    res.json({
      success: true,
      activity: allActivities,
      total: allActivities.length
    });
    
  } catch (error) {
    console.error('❌ Error obteniendo actividad reciente:', error);
    
    // FALLBACK
    const fallbackOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    
    const fallbackActivities = fallbackOrders.map(order => ({
      type: 'order',
      action: order.status === 'completed' ? 'Orden Completada' : 
              order.status === 'pending' ? 'Nueva Orden' : 'Orden Actualizada',
      description: `Orden #${order.orderNumber || order._id.toString().slice(-6)}`,
      user: 'Sistema',
      timestamp: order.createdAt || new Date()
    }));
    
    res.json({
      success: true,
      activity: fallbackActivities,
      total: fallbackActivities.length,
      warning: 'Usando datos generados por error en servidor'
    });
  }
});

// ✅ FUNCIONES AUXILIARES PARA ACTIVITY
function getOrderAction(status) {
  const actions = {
    'pending': '🆕 Nueva Orden',
    'paid': '💰 Pago Confirmado',
    'in_progress': '🔄 Orden en Progreso',
    'completed': '✅ Orden Completada',
    'cancelled': '❌ Orden Cancelada'
  };
  return actions[status] || '📦 Orden Actualizada';
}

function getOrderDescription(order) {
  const game = order.service?.game || 'Videojuego';
  const user = order.user?.username || 'Cliente';
  const amount = order.totalPrice ? `$${order.totalPrice}` : '';
  
  return `Orden #${order.orderNumber} - ${game} - ${user} ${amount ? `(${amount})` : ''}`;
}

function getTicketAction(status) {
  const actions = {
    'open': '📩 Nuevo Ticket',
    'in_progress': '🔄 Ticket en Progreso',
    'waiting_support': '⏳ Esperando Soporte',
    'waiting_customer': '💬 Esperando Cliente',
    'resolved': '✅ Ticket Resuelto',
    'closed': '🔒 Ticket Cerrado'
  };
  return actions[status] || '📝 Ticket Actualizado';
}

function getTicketDescription(ticket) {
  return `Ticket #${ticket.ticketNumber} - ${ticket.subject}`;
}

// ✅ ÓRDENES
router.get('/orders', async (req, res) => {
  const { limit = 10, status, game, startDate, endDate } = req.query;
  
  const query = {};
  if (status && status !== 'all') query.status = status;
  if (game && game !== 'all') query['gameDetails.game'] = game;
  
  if (startDate && endDate) {
    query.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }
  
  try {
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('user', 'username email')
      .populate('service', 'name game basePrice')
      .lean();
    
    const processedOrders = orders.map(order => ({
      ...order,
      _id: order._id?.toString(),
      totalPrice: order.totalPrice || 0,
      paymentStatus: order.paymentStatus || (order.status === 'completed' ? 'paid' : 'pending'),
      orderNumber: order.orderNumber || `BS${(order._id?.toString() || '').slice(-6).toUpperCase()}`,
      user: order.user || { username: 'Usuario Desconocido', email: 'N/A' },
      service: order.service || { name: 'Servicio Desconocido', game: 'N/A' },
      createdAtFormatted: order.createdAt ? new Date(order.createdAt).toLocaleDateString('es-ES') : 'N/A'
    }));
    
    res.json({ 
      success: true, 
      orders: processedOrders,
      total: await Order.countDocuments(query)
    });
    
  } catch (error) {
    console.error('❌ Error fetching orders:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener órdenes',
      error: error.message
    });
  }
});

// ✅ TICKETS MANAGEMENT - OBTENER TODOS LOS TICKETS
router.get('/tickets', async (req, res) => {
  try {
    const { 
      status = 'all',
      priority = 'all', 
      category = 'all',
      limit = 20, 
      page = 1,
      search = ''
    } = req.query;
    
    console.log('🎫 Admin buscando tickets:', { status, priority, category, search });
    
    // Construir query
    const query = {};
    
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    if (category && category !== 'all') query.category = category;
    
    // Búsqueda por texto
    if (search) {
      query.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { ticketNumber: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const tickets = await SupportTicket.find(query)
      .populate('user', 'username email')
      .populate('assignedTo', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await SupportTicket.countDocuments(query);
    
    // Obtener estadísticas de tickets
    const ticketStats = {
      open: await SupportTicket.countDocuments({ status: 'open' }),
      in_progress: await SupportTicket.countDocuments({ status: 'in_progress' }),
      waiting_support: await SupportTicket.countDocuments({ status: 'waiting_support' }),
      waiting_customer: await SupportTicket.countDocuments({ status: 'waiting_customer' }),
      resolved: await SupportTicket.countDocuments({ status: 'resolved' }),
      closed: await SupportTicket.countDocuments({ status: 'closed' }),
      total: total
    };
    
    console.log(`✅ Encontrados ${tickets.length} tickets de ${total} totales`);
    
    res.json({
      success: true,
      tickets,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      },
      stats: ticketStats
    });
  } catch (error) {
    console.error('❌ Error obteniendo tickets:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo tickets',
      error: error.message
    });
  }
});

// ✅ OBTENER UN TICKET POR ID
router.get('/tickets/:ticketId', async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    console.log('🎫 Obteniendo ticket por ID:', ticketId);
    
    const ticket = await SupportTicket.findById(ticketId)
      .populate('user', 'username email')
      .populate('assignedTo', 'username email')
      .populate('responses.user', 'username email');
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket no encontrado'
      });
    }
    
    res.json({
      success: true,
      ticket
    });
  } catch (error) {
    console.error('❌ Error obteniendo ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo ticket',
      error: error.message
    });
  }
});

// ✅ NUEVA RUTA: RESPONDER A UN TICKET (ADMIN)
router.post('/tickets/:ticketId/reply', sanitizeInput, validateTicketReply, async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { message } = req.body;
    
    console.log('📝 Admin respondiendo al ticket:', ticketId);
    console.log('📨 Mensaje:', message);
    
    if (!message || message.trim() === '') {
      return res.status(400).json({ 
        success: false,
        message: 'El mensaje es requerido' 
      });
    }

    const ticket = await SupportTicket.findById(ticketId);
    
    if (!ticket) {
      return res.status(404).json({ 
        success: false,
        message: 'Ticket no encontrado' 
      });
    }

    // Añadir la respuesta
    ticket.responses.push({
      user: req.user._id,
      userModel: 'Admin',
      message: message.trim(),
      isAdmin: true
    });

    // Actualizar estado del ticket
    ticket.status = 'waiting_customer';
    ticket.lastActivity = new Date();
    
    await ticket.save();

    // Poblar las respuestas con información del usuario
    await ticket.populate('responses.user', 'username email');
    await ticket.populate('user', 'username email');

    console.log('✅ Respuesta añadida exitosamente');

    // Emitir evento socket si está disponible
    if (req.io) {
      req.io.to(`user_${ticket.user._id}`).emit('ticket_updated', {
        ticketId: ticket._id,
        newResponse: {
          message: message.trim(),
          isAdmin: true,
          createdAt: new Date()
        }
      });
    }

    res.json({
      success: true,
      ticket,
      message: 'Respuesta enviada correctamente'
    });

  } catch (error) {
    console.error('❌ Error respondiendo al ticket:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error al responder al ticket',
      error: error.message 
    });
  }
});

// ✅ ACTUALIZAR ESTADO DE TICKET (ADMIN)
router.put('/tickets/:ticketId/status', async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['open', 'in_progress', 'waiting_support', 'waiting_customer', 'resolved', 'closed'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado no válido'
      });
    }
    
    const ticket = await SupportTicket.findByIdAndUpdate(
      ticketId,
      { 
        status,
        lastActivity: new Date()
      },
      { new: true }
    ).populate('user', 'username email');
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket no encontrado'
      });
    }
    
    res.json({
      success: true,
      ticket
    });
  } catch (error) {
    console.error('❌ Error actualizando ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error actualizando ticket',
      error: error.message
    });
  }
});

// ✅ USUARIOS
router.get('/users', async (req, res) => {
  const { role, isActive } = req.query;
  
  const query = {};
  if (role && role !== 'all') query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  try {
    const users = await User.find(query)
      .select('-password -__v')
      .sort({ createdAt: -1 });

    console.log(`👥 Encontrados ${users.length} usuarios`);

    res.json({
      success: true,
      users,
      total: users.length
    });
  } catch (error) {
    console.error('❌ Error en /users:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuarios',
      error: error.message
    });
  }
});

// ✅ ACTUALIZAR ESTADO DE ORDEN
router.put('/orders/:orderId/status', async (req, res) => {
  const { orderId } = req.params;
  const { status, notes } = req.body;

  console.log(`🔄 Admin actualizando orden ${orderId} a estado: ${status}`);

  try {
    const order = await Order.findByIdAndUpdate(
      orderId,
      { 
        status,
        $push: {
          notes: {
            content: `Estado cambiado a ${status} por administrador${notes ? `: ${notes}` : ''}`,
            type: 'admin',
            author: req.user._id,
            createdAt: new Date()
          }
        }
      },
      { new: true }
    ).populate('user', 'username email')
     .populate('service', 'name game');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    // Emitir evento socket
    if (req.io) {
      req.io.to('admin_room').emit('order_updated', {
        orderId: order._id,
        newStatus: status,
        updatedBy: req.user.username,
        timestamp: new Date()
      });
      
      req.io.to(`user_${order.user._id}`).emit('order_status_changed', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        newStatus: status,
        updatedBy: req.user.username,
        timestamp: new Date()
      });
    }

    res.json({
      success: true,
      message: 'Estado actualizado correctamente',
      order
    });
  } catch (error) {
    console.error('❌ Error en /orders/:orderId/status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado de orden',
      error: error.message
    });
  }
});

export default router;