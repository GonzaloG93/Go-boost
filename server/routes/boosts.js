// backend/routes/boosts.js - VERSIÓN COMPLETA CORREGIDA (SIN ERROR 500)
// ✅ Soporta IDs parciales y slugs en GET /:id sin errores
import express from 'express';
import BoostService from '../models/BoostService.js';
import { auth, adminAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================
// CONFIGURACIÓN DE JUEGOS (Sincronizada con frontend)
// ============================================
const GAMES = [
  'Diablo 2 Resurrected',
  'Diablo 3',
  'Diablo 4',
  'Diablo Immortal',
  'World of Warcraft Retail',
  'World of Warcraft Classic',
  'Path of Exile',
  'Path of Exile 2',
  'Dune Awakening',
  'Last Epoch'
];

const GAME_SPECIFIC_SERVICES = {
  'Diablo 2 Resurrected': [
    'powerleveling', 'leveling', 'builds', 'build_services', 'runewords',
    'd2_starter_pack', 'd2_endgame_pack', 'boss_killing', 'dungeon_clearing', 'uber_services',
    'custom_build'
  ],
  'Diablo 3': [
    'powerleveling', 'paragon_leveling', 'leveling', 'builds', 'build_services',
    'd3_starter_pack', 'd3_endgame_pack', 'boss_killing', 'dungeon_clearing',
    'greater_rift', 'uber_services', 'bounty_services',
    'custom_build'
  ],
  'Diablo 4': [
    'powerleveling', 'paragon_leveling', 'leveling', 'builds', 'builds_starter',
    'builds_ancestral', 'builds_mythic', 'builds_tormented', 'build_services',
    'd4_starter_pack', 'd4_endgame_pack', 'the_pit_artificer', 'uber_services',
    'dungeon_runs', 'nightmare_dungeons', 'boss_killing',
    'custom_build'
  ],
  'Diablo Immortal': [
    'powerleveling', 'paragon_leveling', 'leveling', 'builds', 'build_services',
    'immortal_starter_pack', 'immortal_endgame_pack', 'boss_killing', 'dungeon_clearing', 'uber_services',
    'custom_build'
  ],
  'World of Warcraft Retail': [
    'powerleveling', 'leveling', 'mythic_plus', 'raiding', 'pvp_boost', 'arena',
    'placement', 'wins', 'gold_farming', 'builds', 'build_services',
    'wow_starter_pack', 'wow_endgame_pack', 'coaching',
    'custom_build'
  ],
  'World of Warcraft Classic': [
    'powerleveling', 'leveling', 'gold_farming', 'builds', 'build_services',
    'classic_starter_pack', 'classic_endgame_pack', 'raiding',
    'custom_build',
    'tbc_starter_pack',
    'tbc_endgame_pack'
  ],
  'Path of Exile': [
    'poe_starter_pack', 'poe_endgame_pack', 'builds', 'poe_starter_build',
    'poe_endgame_build', 'build_services', 'powerleveling', 'leveling',
    'currency_farming', 'boss_killing', 'uber_services', 'coaching',
    'custom_build'
  ],
  'Path of Exile 2': [
    'poe2_starter_pack', 'poe2_endgame_pack', 'builds', 'poe2_starter_build',
    'poe2_endgame_build', 'build_services', 'powerleveling', 'leveling',
    'currency_farming', 'boss_killing', 'uber_services', 'coaching',
    'custom_build'
  ],
  'Dune Awakening': [
    'powerleveling', 'leveling', 'builds', 'build_services', 'dune_starter_pack',
    'dune_endgame_pack', 'resource_farming', 'achievements', 'coaching',
    'custom_build'
  ],
  'Last Epoch': [
    'powerleveling', 'leveling', 'builds', 'build_services', 'last_epoch_starter_pack',
    'last_epoch_endgame_pack', 'monolith_farming', 'legendary_crafting',
    'dungeon_clearing', 'boss_killing', 'coaching',
    'custom_build'
  ]
};

// Tipos de servicio universales (válidos para todos los juegos)
const UNIVERSAL_SERVICE_TYPES = ['variable_leveling', 'coaching'];

// ============================================
// ENDPOINTS PÚBLICOS
// ============================================

/**
 * GET /api/boosts/games
 * Obtiene la lista de juegos y servicios disponibles
 */
router.get('/games', async (req, res) => {
  try {
    res.json({
      success: true,
      games: GAMES,
      gameSpecificServices: GAME_SPECIFIC_SERVICES
    });
  } catch (error) {
    console.error('❌ Error en /games:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/boosts
 * Obtiene todos los servicios disponibles (público)
 * Query params opcionales: game, serviceType, category, limit
 */
router.get('/', async (req, res) => {
  try {
    console.log('🎯 GET /api/boosts - Query:', req.query);
    
    const { game, serviceType, category, available, limit } = req.query;
    let filter = { available: true, isActive: true };
    
    if (game) filter.game = game;
    if (serviceType) filter.serviceType = serviceType;
    if (category) filter.category = category;
    if (available !== undefined) filter.available = available === 'true';
    
    console.log('🎯 Filtro aplicado:', filter);
    
    let query = BoostService.find(filter).sort({ createdAt: -1 });
    
    if (limit) {
      query = query.limit(parseInt(limit));
    }
    
    const services = await query;
    console.log(`✅ Encontrados ${services.length} servicios`);
    
    const servicesWithPrice = services.map(service => {
      const serviceObj = service.toObject();
      if (service.basePrice !== undefined) {
        serviceObj.price = service.basePrice;
      }
      return serviceObj;
    });
    
    res.json(servicesWithPrice);
  } catch (error) {
    console.error('❌ ERROR en GET /api/boosts:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching services',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * GET /api/boosts/:id
 * Obtiene un servicio específico por ID (público)
 * ✅ CORREGIDO: Soporta IDs parciales y slugs sin errores 500
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('🔍 Buscando servicio con ID/slug:', id);
    
    let service = null;
    
    // 1. Intentar por ID completo de MongoDB (24 caracteres hexadecimales)
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      try {
        service = await BoostService.findById(id);
        if (service) {
          console.log('✅ Encontrado por ID completo');
        }
      } catch (err) {
        console.log('Error en búsqueda por ID completo:', err.message);
      }
    }
    
    // 2. Si no se encuentra, buscar por sufijo del ID (últimos 6 caracteres)
    if (!service) {
      const parts = id.split('-');
      const searchId = parts[parts.length - 1];
      
      if (searchId.length >= 6) {
        console.log('🔄 Buscando por ID parcial:', searchId);
        
        try {
          // Obtener todos los servicios y filtrar manualmente (evita errores de CastError)
          const allServices = await BoostService.find({});
          service = allServices.find(s => s._id.toString().endsWith(searchId));
          
          if (service) {
            console.log('✅ Encontrado por ID parcial');
          }
        } catch (err) {
          console.error('Error en búsqueda por ID parcial:', err.message);
        }
      }
    }
    
    // 3. Si aún no se encuentra, buscar por nombre
    if (!service) {
      const searchName = id.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      console.log('🔄 Buscando por nombre:', searchName);
      
      try {
        const nameParts = searchName.split(' ').slice(0, 4).join(' ');
        service = await BoostService.findOne({
          name: { $regex: nameParts, $options: 'i' }
        });
        
        if (service) {
          console.log('✅ Encontrado por nombre');
        }
      } catch (err) {
        console.error('Error en búsqueda por nombre:', err.message);
      }
    }
    
    if (!service) {
      console.log('❌ Servicio no encontrado');
      return res.status(404).json({ 
        success: false,
        message: 'Service not found' 
      });
    }
    
    console.log('✅ Servicio encontrado:', service.name);
    
    const serviceObj = service.toObject();
    if (service.basePrice !== undefined) {
      serviceObj.price = service.basePrice;
    }
    
    res.json({
      success: true,
      ...serviceObj
    });
  } catch (error) {
    console.error('❌ ERROR en GET /boosts/:id:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching service',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ============================================
// ENDPOINTS DEBUG (SIN AUTENTICACIÓN)
// ============================================

/**
 * GET /api/boosts/debug/all
 * Endpoint de debug para ver todos los servicios (sin autenticación)
 */
router.get('/debug/all', async (req, res) => {
  try {
    console.log('🔍 DEBUG: GET /debug/all');
    
    const allServices = await BoostService.find({}).sort({ createdAt: -1 });
    const availableServices = await BoostService.find({ available: true });
    
    console.log('📊 RESULTADOS DEBUG:');
    console.log(`   - Total en BD: ${allServices.length}`);
    console.log(`   - Disponibles: ${availableServices.length}`);
    
    const servicesWithPrice = allServices.map(service => {
      const serviceObj = service.toObject();
      if (service.basePrice !== undefined) {
        serviceObj.price = service.basePrice;
      }
      return serviceObj;
    });
    
    res.json({
      success: true,
      totalInDatabase: allServices.length,
      availableCount: availableServices.length,
      allServices: servicesWithPrice,
      availableServices: availableServices.map(s => {
        const obj = s.toObject();
        if (s.basePrice !== undefined) obj.price = s.basePrice;
        return obj;
      })
    });
  } catch (error) {
    console.error('❌ ERROR en debug endpoint:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================
// ENDPOINTS ADMIN (REQUIEREN AUTENTICACIÓN)
// ============================================

/**
 * GET /api/boosts/admin/all
 * Obtiene todos los servicios (admin)
 */
router.get('/admin/all', adminAuth, async (req, res) => {
  try {
    console.log('🔐 ADMIN: GET /admin/all');
    const services = await BoostService.find({}).sort({ createdAt: -1 });
    
    const servicesWithPrice = services.map(service => {
      const serviceObj = service.toObject();
      if (service.basePrice !== undefined) {
        serviceObj.price = service.basePrice;
      }
      return serviceObj;
    });
    
    res.json({
      success: true,
      allServices: servicesWithPrice,
      total: services.length
    });
  } catch (error) {
    console.error('❌ ERROR en admin endpoint:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * POST /api/boosts
 * Crea un nuevo servicio (admin)
 */
router.post('/', adminAuth, async (req, res) => {
  try {
    console.log('🆕 ADMIN: POST / - Creando servicio');
    console.log('📦 Body recibido:', JSON.stringify(req.body, null, 2));
    
    const { game, serviceType, name, description, estimatedTime, price, basePrice, available, isActive, features, variables, category } = req.body;
    
    // Validar que el juego existe
    if (!GAMES.includes(game)) {
      return res.status(400).json({
        success: false,
        message: `Invalid game. Must be one of: ${GAMES.join(', ')}`
      });
    }
    
    // Validar que el tipo de servicio es válido para el juego
    const validServiceTypes = GAME_SPECIFIC_SERVICES[game] || [];
    const isValidType = validServiceTypes.includes(serviceType) || 
                        UNIVERSAL_SERVICE_TYPES.includes(serviceType);
    
    if (!isValidType) {
      console.log('❌ Tipo de servicio inválido:', serviceType);
      console.log('📋 Tipos válidos para', game, ':', validServiceTypes);
      
      return res.status(400).json({
        success: false,
        message: `Invalid service type "${serviceType}" for ${game}.`,
        validTypes: validServiceTypes
      });
    }
    
    // Preparar datos para guardar
    const serviceData = {
      name: name?.trim() || `${game} - ${serviceType}`,
      description: description?.trim() || 'Professional boosting service',
      game: game,
      serviceType: serviceType,
      category: category || 'other',
      estimatedTime: estimatedTime?.trim() || '2-3 días',
      available: available !== undefined ? available : true,
      isActive: isActive !== undefined ? isActive : true,
      features: features || [
        'Booster profesional', 
        'Soporte 24/7', 
        'Pago seguro',
        'Seguimiento en vivo'
      ],
      variables: variables || {}
    };
    
    // Manejar precio
    const isVariableLeveling = serviceType === 'variable_leveling';
    const noPriceRequired = isVariableLeveling;
    
    if (!noPriceRequired) {
      const priceValue = price || basePrice;
      if (!priceValue || priceValue <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Price is required for this service type'
        });
      }
      serviceData.basePrice = Number(priceValue);
    } else if (price || basePrice) {
      serviceData.basePrice = Number(price || basePrice);
    }
    
    console.log('📦 Datos a guardar:', JSON.stringify(serviceData, null, 2));
    
    const service = new BoostService(serviceData);
    await service.save();
    
    console.log('✅ Servicio creado:', service._id, '-', service.name);
    
    const responseObj = service.toObject();
    if (service.basePrice !== undefined) {
      responseObj.price = service.basePrice;
    }
    
    // Emitir evento de socket si está disponible
    if (req.io) {
      req.io.emit('service_created_broadcast', responseObj);
    }
    
    res.status(201).json({
      success: true,
      ...responseObj
    });
  } catch (error) {
    console.error('❌ ERROR creando servicio:', error);
    
    // Manejar errores de validación de Mongoose
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors
      });
    }
    
    // Manejar error de duplicado
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate key error',
        field: Object.keys(error.keyPattern)[0]
      });
    }
    
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

/**
 * PUT /api/boosts/:id
 * Actualiza un servicio existente (admin)
 */
router.put('/:id', adminAuth, async (req, res) => {
  try {
    console.log('✏️ ADMIN: PUT /:id - ID:', req.params.id);
    console.log('📦 Body recibido:', JSON.stringify(req.body, null, 2));
    
    const updateData = { ...req.body };
    
    // No permitir actualizar ciertos campos
    delete updateData._id;
    delete updateData.__v;
    delete updateData.createdAt;
    
    // Convertir price a basePrice si existe
    if (updateData.price !== undefined) {
      updateData.basePrice = Number(updateData.price);
      delete updateData.price;
    }
    
    // Convertir status a available/isActive
    if (updateData.status !== undefined) {
      updateData.available = updateData.status === 'active';
      updateData.isActive = updateData.status === 'active';
      delete updateData.status;
    }
    
    console.log('📦 Datos para actualizar (limpios):', JSON.stringify(updateData, null, 2));
    
    const service = await BoostService.findByIdAndUpdate(
      req.params.id,
      updateData,
      { 
        new: true, 
        runValidators: true,
        context: 'query'
      }
    );

    if (!service) {
      return res.status(404).json({ 
        success: false,
        message: 'Service not found' 
      });
    }

    console.log('✅ Servicio actualizado:', service._id, '-', service.name);
    
    const responseObj = service.toObject();
    if (service.basePrice !== undefined) {
      responseObj.price = service.basePrice;
    }
    
    // Emitir evento de socket si está disponible
    if (req.io) {
      req.io.emit('service_updated_broadcast', responseObj);
    }
    
    res.json({
      success: true,
      ...responseObj
    });
  } catch (error) {
    console.error('❌ ERROR actualizando servicio:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors
      });
    }
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID'
      });
    }
    
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

/**
 * DELETE /api/boosts/:id
 * Elimina un servicio (admin)
 */
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    console.log('🗑️ ADMIN: DELETE /:id - ID:', req.params.id);
    
    const service = await BoostService.findByIdAndDelete(req.params.id);

    if (!service) {
      return res.status(404).json({ 
        success: false,
        message: 'Service not found' 
      });
    }

    console.log('✅ Servicio eliminado:', service._id, '-', service.name);
    
    // Emitir evento de socket si está disponible
    if (req.io) {
      req.io.emit('service_deleted_broadcast', { serviceId: req.params.id });
    }
    
    res.json({ 
      success: true,
      message: 'Service deleted successfully',
      deletedId: req.params.id
    });
  } catch (error) {
    console.error('❌ ERROR eliminando servicio:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID'
      });
    }
    
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

export default router;