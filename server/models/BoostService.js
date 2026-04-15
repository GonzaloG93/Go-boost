// backend/models/BoostService.js - VERSIÓN COMPLETA CON WOW TBC PACKS

import mongoose from 'mongoose';

const boostServiceSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'El nombre es requerido'],
    trim: true,
    minlength: [3, 'El nombre debe tener al menos 3 caracteres']
  },
  description: { 
    type: String, 
    required: [true, 'La descripción es requerida'],
    trim: true,
    minlength: [10, 'La descripción debe tener al menos 10 caracteres']
  },
  basePrice: { 
    type: Number, 
    required: false,
    min: [0, 'El precio no puede ser negativo'],
    default: 0
  },
  available: { type: Boolean, default: true },
  game: { type: String, required: [true, 'El juego es requerido'], trim: true },
  serviceType: { type: String, required: [true, 'El tipo de servicio es requerido'], trim: true },

  levelingConfig: {
    minLevel: { type: Number, default: 1 },
    maxLevel: { type: Number, default: 1000 },
    pricePerLevel: { type: Number, default: 0.12 },
    basePrice: { type: Number, default: 20 },
    volumeDiscounts: [{ threshold: { type: Number }, discount: { type: Number } }],
    predefinedRanges: [{ from: { type: Number }, to: { type: Number }, price: { type: Number }, label: { type: String } }]
  },

  buildConfig: {
    tier: { type: String, enum: ['starter', 'ancestral', 'mythic', 'tormented', 'endgame', 'standard', 'custom', 'silver', 'platinum'] },
    includesTormented: { type: Boolean, default: false },
    features: [{ name: { type: String }, description: { type: String }, included: { type: Boolean, default: true } }],
    requirements: [{ type: String }],
    estimatedCompletion: { type: String },
    class: { type: String },
    buildType: { type: String }
  },

  bundleConfig: {
    services: [{
      serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'BoostService' },
      serviceType: { type: String },
      name: { type: String },
      quantity: { type: Number, default: 1 },
      basePrice: { type: Number }
    }],
    discountPercent: { type: Number, default: 20 },
    originalTotal: { type: Number },
    finalPrice: { type: Number },
    features: [{ type: String }],
    estimatedTotalTime: { type: String },
    // ✅ Opciones para WoW TBC Packs
    availableFactions: [{ type: String }],
    availableProfessions: [{ type: String }],
    professionCount: { type: Number, default: 1 }
  },

  franchise: {
    type: String,
    enum: ['Diablo', 'Path of Exile', 'World of Warcraft', 'Call of Duty', 'Dune', 'Last Epoch', 'Battlefield', 'Other'],
    default: 'Other'
  },

  category: {
    type: String,
    enum: ['leveling', 'builds', 'bundles', 'content', 'pvp', 'farming', 'coaching', 'competitive', 'other'],
    default: 'other'
  },

  estimatedTime: { type: String, required: false, default: '2-3 días', trim: true },

  features: {
    type: [String],
    default: ['Booster profesional', 'Soporte 24/7', 'Pago seguro', 'Seguimiento en vivo']
  },

  requirements: { type: [String], default: [] },

  variables: {
    hasHours: { type: Boolean, default: false },
    hasWins: { type: Boolean, default: false },
    hasMatches: { type: Boolean, default: false },
    hasLevels: { type: Boolean, default: false },
    hasFocusAreas: { type: Boolean, default: false },
    hasBuildSelection: { type: Boolean, default: false },
    hasBundleSelection: { type: Boolean, default: false },
    // ✅ NUEVOS CAMPOS PARA WOW TBC
    hasFactionSelection: { type: Boolean, default: false },
    hasProfessionSelection: { type: Boolean, default: false },
    availableModifiers: [{
      type: String,
      enum: ['priority', 'streaming', 'duo_queue', 'specific_build', 'hardcore', 'offpeak']
    }]
  },

  popularity: { type: Number, default: 0, min: 0 },
  completionRate: { type: Number, default: 95, min: 0, max: 100 },
  isActive: { type: Boolean, default: true }
}, { 
  timestamps: true,
  collection: 'boostservices'
});

// Índices
boostServiceSchema.index({ game: 1, serviceType: 1 });
boostServiceSchema.index({ available: 1, isActive: 1 });
boostServiceSchema.index({ category: 1 });
boostServiceSchema.index({ franchise: 1 });

// Métodos de instancia
boostServiceSchema.methods.getFormattedPrice = function() {
  if (this.serviceType?.startsWith('bundle_') || this.serviceType?.includes('_pack')) {
    if (this.bundleConfig?.finalPrice) {
      return `$${this.bundleConfig.finalPrice} (${this.bundleConfig.discountPercent}% off)`;
    }
    return `$${this.basePrice || 60}`;
  }
  if (this.serviceType === 'variable_leveling') {
    return `Desde $${this.levelingConfig?.basePrice || 20}`;
  }
  if (this.serviceType?.includes('build') || this.serviceType === 'custom_build') {
    return `$${this.basePrice} - Build Completo`;
  }
  return `$${this.basePrice || 0}`;
};

boostServiceSchema.methods.isAvailable = function() {
  return this.available && this.isActive;
};

// Middleware pre-validate
boostServiceSchema.pre('validate', function(next) {
  if (!this.estimatedTime || this.estimatedTime.trim() === '') {
    this.estimatedTime = '2-3 días';
  }

  const isVariableLeveling = this.serviceType === 'variable_leveling';
  const requiresPrice = !isVariableLeveling;

  if (requiresPrice) {
    if (this.isNew && (this.basePrice === undefined || this.basePrice === null || this.basePrice <= 0)) {
      const defaultPrices = {
        // Builds Diablo 4
        'builds_starter': 30,
        'builds_ancestral': 50,
        'builds_mythic': 150,
        'builds_tormented': 200,

        // ✅ CUSTOM BUILD
        'custom_build': 80,

        // Packs Diablo 4
        'd4_starter_pack': 60,
        'd4_endgame_pack': 300,

        // Packs Diablo 3
        'd3_starter_pack': 45,
        'd3_endgame_pack': 95,

        // Packs Diablo 2
        'd2_starter_pack': 40,
        'd2_endgame_pack': 90,

        // Packs Diablo Immortal
        'immortal_starter_pack': 60,
        'immortal_endgame_pack': 300,

        // Packs WoW
        'wow_starter_pack': 50,
        'wow_endgame_pack': 110,
        'classic_starter_pack': 45,
        'classic_endgame_pack': 100,
        
        // ✅ NUEVOS PACKS WOW TBC
        'tbc_starter_pack': 349,
        'tbc_endgame_pack': 849,

        // Packs PoE
        'poe_starter_pack': 60,
        'poe_endgame_pack': 300,
        'poe2_starter_pack': 60,
        'poe2_endgame_pack': 300,

        // Packs Dune
        'dune_starter_pack': 50,
        'dune_endgame_pack': 120,

        // Packs Last Epoch
        'last_epoch_starter_pack': 45,
        'last_epoch_endgame_pack': 100,

        // Builds PoE
        'poe_starter_build': 45,
        'poe_endgame_build': 120,
        'poe2_starter_build': 50,
        'poe2_endgame_build': 130,

        // Otros
        'builds': 60,
        'powerleveling': 35,
        'leveling': 25,
        'coaching': 40,
        'boss_killing': 45,
        'uber_services': 65,
        'mythic_plus': 75,
        'raiding': 90,
        'currency_farming': 30,
        'gold_farming': 25,
        'item_farming': 28,
        'pvp_boost': 55,
        'arena': 50,
        'placement': 45,
        'wins': 40
      };

      if (defaultPrices[this.serviceType]) {
        this.basePrice = defaultPrices[this.serviceType];
        console.log(`💰 Precio por defecto asignado para ${this.serviceType}: $${this.basePrice}`);
      } else {
        this.invalidate('basePrice', `Debes especificar un precio para ${this.serviceType}`);
      }
    }
  }

  if (!this.name || this.name.trim().length < 3) {
    this.invalidate('name', 'El nombre debe tener al menos 3 caracteres');
  }

  if (!this.description || this.description.trim().length < 10) {
    this.invalidate('description', 'La descripción debe tener al menos 10 caracteres');
  }

  const validGames = [
    'Diablo 2 Resurrected', 'Diablo 3', 'Diablo 4', 'Diablo Immortal',
    'World of Warcraft Retail', 'World of Warcraft Classic',
    'Path of Exile', 'Path of Exile 2', 'Dune Awakening', 'Last Epoch'
  ];

  if (this.game && !validGames.includes(this.game)) {
    const gameMap = {
      'Diablo 2': 'Diablo 2 Resurrected', 'D2': 'Diablo 2 Resurrected',
      'D3': 'Diablo 3', 'D4': 'Diablo 4', 'Immortal': 'Diablo Immortal',
      'WoW': 'World of Warcraft Retail', 'World of Warcraft': 'World of Warcraft Retail',
      'Retail': 'World of Warcraft Retail', 'WoW Classic': 'World of Warcraft Classic',
      'Classic': 'World of Warcraft Classic', 'PoE': 'Path of Exile',
      'PoE 2': 'Path of Exile 2', 'PoE2': 'Path of Exile 2',
      'Dune': 'Dune Awakening', 'LE': 'Last Epoch'
    };
    if (gameMap[this.game]) this.game = gameMap[this.game];
  }

  next();
});

// Middleware pre-save
boostServiceSchema.pre('save', function(next) {
  if (this.isModified('serviceType') || !this.category) {
    const categoryMap = {
      'powerleveling': 'leveling', 'paragon_leveling': 'leveling',
      'leveling': 'leveling', 'variable_leveling': 'leveling', 'achievements': 'leveling',
      'builds': 'builds', 'builds_starter': 'builds', 'builds_ancestral': 'builds',
      'builds_mythic': 'builds', 'builds_tormented': 'builds',
      'poe_starter_build': 'builds', 'poe_endgame_build': 'builds',
      'poe2_starter_build': 'builds', 'poe2_endgame_build': 'builds',
      'build_services': 'builds', 'runewords': 'builds',
      'custom_build': 'builds',
      'd2_starter_pack': 'bundles', 'd2_endgame_pack': 'bundles',
      'd3_starter_pack': 'bundles', 'd3_endgame_pack': 'bundles',
      'd4_starter_pack': 'bundles', 'd4_endgame_pack': 'bundles',
      'immortal_starter_pack': 'bundles', 'immortal_endgame_pack': 'bundles',
      'wow_starter_pack': 'bundles', 'wow_endgame_pack': 'bundles',
      'classic_starter_pack': 'bundles', 'classic_endgame_pack': 'bundles',
      // ✅ NUEVOS PACKS TBC
      'tbc_starter_pack': 'bundles', 'tbc_endgame_pack': 'bundles',
      'poe_starter_pack': 'bundles', 'poe_endgame_pack': 'bundles',
      'poe2_starter_pack': 'bundles', 'poe2_endgame_pack': 'bundles',
      'dune_starter_pack': 'bundles', 'dune_endgame_pack': 'bundles',
      'last_epoch_starter_pack': 'bundles', 'last_epoch_endgame_pack': 'bundles',
      'boss_killing': 'content', 'dungeon_clearing': 'content', 'nightmare_dungeons': 'content',
      'uber_services': 'content', 'mythic_plus': 'content', 'raiding': 'content',
      'greater_rift': 'content', 'monolith_farming': 'content',
      'pvp_boost': 'pvp', 'placement': 'competitive', 'wins': 'competitive', 'arena': 'competitive',
      'currency_farming': 'farming', 'gold_farming': 'farming', 'item_farming': 'farming',
      'coaching': 'coaching'
    };
    this.category = categoryMap[this.serviceType] || 'other';
  }

  // ✅ Configurar variables para packs TBC
  if (this.serviceType === 'tbc_starter_pack' || this.serviceType === 'tbc_endgame_pack') {
    if (!this.variables) this.variables = {};
    this.variables.hasBundleSelection = true;
    this.variables.hasFactionSelection = true;
    this.variables.hasProfessionSelection = true;
    
    if (!this.bundleConfig) this.bundleConfig = {};
    this.bundleConfig.availableFactions = ['Aldor', 'Scryers'];
    this.bundleConfig.availableProfessions = [
      'Alchemy', 'Blacksmithing', 'Leatherworking', 
      'Tailoring', 'Enchanting', 'Engineering', 'Jewelcrafting'
    ];
    this.bundleConfig.professionCount = this.serviceType === 'tbc_starter_pack' ? 1 : 2;
  }

  if (this.serviceType === 'variable_leveling' && !this.levelingConfig) {
    this.levelingConfig = {
      minLevel: 1, maxLevel: 1000, pricePerLevel: 0.12, basePrice: 20,
      volumeDiscounts: [
        { threshold: 100, discount: 0.95 }, { threshold: 250, discount: 0.90 },
        { threshold: 500, discount: 0.85 }, { threshold: 750, discount: 0.80 }
      ]
    };
  }

  if (this.serviceType?.includes('build') || this.serviceType === 'custom_build') {
    if (!this.variables) this.variables = {};
    this.variables.hasBuildSelection = true;
  }

  if (this.serviceType?.includes('_pack')) {
    if (!this.variables) this.variables = {};
    this.variables.hasBundleSelection = true;
    this.category = 'bundles';
  }

  if (this.isModified('game') && this.game) {
    const franchiseMap = {
      'Diablo 4': 'Diablo', 'Diablo 3': 'Diablo', 'Diablo 2 Resurrected': 'Diablo',
      'Diablo Immortal': 'Diablo', 'Path of Exile': 'Path of Exile', 'Path of Exile 2': 'Path of Exile',
      'World of Warcraft Retail': 'World of Warcraft', 'World of Warcraft Classic': 'World of Warcraft',
      'Last Epoch': 'Last Epoch', 'Dune Awakening': 'Dune'
    };
    this.franchise = franchiseMap[this.game] || 'Other';
  }

  if (!this.features || this.features.length === 0) {
    this.features = ['Booster profesional', 'Soporte 24/7', 'Pago seguro', 'Seguimiento en vivo'];
  }

  next();
});

// Middleware pre-findOneAndUpdate
boostServiceSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  if (update.estimatedTime === '' || update.estimatedTime === null || update.estimatedTime === undefined) {
    update.estimatedTime = '2-3 días';
  }
  if (update.status !== undefined) {
    update.available = update.status === 'active';
    update.isActive = update.status === 'active';
    delete update.status;
  }
  if (update.price !== undefined) {
    update.basePrice = Number(update.price);
    delete update.price;
  }
  if (update.features && !Array.isArray(update.features)) {
    update.features = [update.features];
  }
  this.setUpdate(update);
  next();
});

const BoostService = mongoose.model('BoostService', boostServiceSchema);
export default BoostService;