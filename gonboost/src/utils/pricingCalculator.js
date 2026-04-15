// backend/utils/pricingCalculator.js - VERSIÓN COMPLETA CORREGIDA

const pricingConfig = {
  basePrices: {
    'leveling': 25, 'powerleveling': 35, 'powerleveling_paragon': 45,
    'variable_leveling': 20, 'achievements': 20, 'currency_farming': 30,
    'gold_farming': 25, 'item_farming': 28, 'bounty_services': 35,
    'monolith_farming': 40, 'boss_killing': 45, 'uber_services': 65,
    'greater_rift': 50, 'dungeon_clearing': 45, 'nightmare_dungeons': 45,
    'mythic_plus': 75, 'raiding': 90, 'build_services': 60,
    'legendary_crafting': 70, 'challenge_completion': 45, 'season_journey': 80,
    'arena': 50, 'pvp_boost': 55, 'battle_cup': 45, 'coaching': 40,
    'custom': 50, 'duo': 45, 'wins': 40, 'placement': 45,

    // Builds Diablo 4
    'builds': 60, 'builds_starter': 30, 'builds_ancestral': 50,
    'builds_mythic': 150, 'builds_tormented': 200,

    // Builds PoE
    'poe_starter_build': 45, 'poe_endgame_build': 120,
    'poe2_starter_build': 50, 'poe2_endgame_build': 130,

    // Custom Build
    'custom_build': 80,

    // Packs Diablo 4
    'd4_starter_pack': 60, 'd4_endgame_pack': 300,

    // Packs Diablo 3
    'd3_starter_pack': 45, 'd3_endgame_pack': 95,

    // Packs Diablo 2
    'd2_starter_pack': 40, 'd2_endgame_pack': 90,

    // Packs Diablo Immortal
    'immortal_starter_pack': 60, 'immortal_endgame_pack': 300,

    // Packs WoW
    'wow_starter_pack': 50, 'wow_endgame_pack': 110,
    'classic_starter_pack': 45, 'classic_endgame_pack': 100,
    'tbc_starter_pack': 349, 'tbc_endgame_pack': 849,

    // Packs Path of Exile
    'poe_starter_pack': 60, 'poe_endgame_pack': 300,
    'poe2_starter_pack': 60, 'poe2_endgame_pack': 300,

    // Packs Dune
    'dune_starter_pack': 50, 'dune_endgame_pack': 120,

    // Packs Last Epoch
    'last_epoch_starter_pack': 45, 'last_epoch_endgame_pack': 100
  },

  // ✅ Precio por nivel según juego
  pricePerLevel: {
    'World of Warcraft Classic': {
      'powerleveling': 1.5,
      'leveling': 1.5,
      'variable_leveling': 8.0
    },
    'World of Warcraft Retail': {
      'powerleveling': 2.0,
      'leveling': 2.0,
      'variable_leveling': 2.5
    },
    'Diablo 4': {
      'powerleveling': 0.8,
      'powerleveling_paragon': 0.5,
      'variable_leveling': 0.15
    },
    'Diablo 3': {
      'powerleveling': 0.5,
      'powerleveling_paragon': 0.15
    },
    'Diablo 2 Resurrected': {
      'powerleveling': 0.8,
      'leveling': 0.8
    },
    'Diablo Immortal': {
      'powerleveling': 0.6,
      'powerleveling_paragon': 0.3
    },
    'Path of Exile': {
      'powerleveling': 0.6,
      'leveling': 0.6
    },
    'Path of Exile 2': {
      'powerleveling': 0.7,
      'leveling': 0.7
    },
    'Last Epoch': {
      'powerleveling': 0.6,
      'leveling': 0.6
    },
    'Dune Awakening': {
      'powerleveling': 0.8,
      'leveling': 0.8
    }
  },

  gameModifiers: {
    'Call of Duty': 1.2, 'Call of Duty: Warzone': 1.3, 'Call of Duty: Modern Warfare': 1.2,
    'Diablo 4': 1.0, 'Diablo 3': 0.9, 'Diablo 2 Resurrected': 0.9,
    'Diablo Immortal': 0.8, 'Dune Awakening': 1.1,
    'Path of Exile': 0.9, 'Path of Exile 2': 1.0,
    'World of Warcraft Retail': 1.4, 'World of Warcraft Classic': 1.3,
    'Last Epoch': 0.8, 'Battlefield 6': 1.2
  },

  modifiers: {
    priority: 1.5, streaming: 1.25, duo_queue: 1.4,
    offpeak: 0.85, specific_build: 1.3, hardcore: 1.6
  },

  volumeDiscounts: [
    { threshold: 5, discount: 0.95 },
    { threshold: 10, discount: 0.90 },
    { threshold: 20, discount: 0.85 }
  ],

  // ✅ RANGOS DE NIVEL PARA LEVELING
  levelRanges: {
    'World of Warcraft Classic': {
      powerleveling: [
        { from: 1, to: 10, price: 15 },
        { from: 11, to: 20, price: 25 },
        { from: 21, to: 30, price: 40 },
        { from: 31, to: 40, price: 60 },
        { from: 41, to: 50, price: 85 },
        { from: 51, to: 60, price: 115 }
      ],
      leveling: [
        { from: 1, to: 10, price: 15 },
        { from: 11, to: 20, price: 25 },
        { from: 21, to: 30, price: 40 },
        { from: 31, to: 40, price: 60 },
        { from: 41, to: 50, price: 85 },
        { from: 51, to: 60, price: 115 }
      ],
      variable_leveling: [
        { from: 58, to: 60, price: 25 },
        { from: 60, to: 62, price: 40 },
        { from: 62, to: 64, price: 60 },
        { from: 64, to: 66, price: 85 },
        { from: 66, to: 68, price: 115 },
        { from: 68, to: 70, price: 150 }
      ]
    },
    'World of Warcraft Retail': {
      powerleveling: [
        { from: 1, to: 20, price: 20 },
        { from: 21, to: 40, price: 40 },
        { from: 41, to: 60, price: 70 },
        { from: 61, to: 70, price: 100 }
      ],
      leveling: [
        { from: 1, to: 20, price: 20 },
        { from: 21, to: 40, price: 40 },
        { from: 41, to: 60, price: 70 },
        { from: 61, to: 70, price: 100 }
      ]
    },
    'Diablo 4': {
      powerleveling: [
        { from: 1, to: 20, price: 12 },
        { from: 21, to: 40, price: 22 },
        { from: 41, to: 60, price: 32 }
      ],
      powerleveling_paragon: [
        { from: 1, to: 50, price: 15 },
        { from: 51, to: 100, price: 30 },
        { from: 101, to: 150, price: 50 },
        { from: 151, to: 200, price: 75 },
        { from: 201, to: 250, price: 105 },
        { from: 251, to: 300, price: 140 }
      ],
      variable_leveling: [
        { from: 1, to: 200, price: 30 },
        { from: 201, to: 400, price: 55 },
        { from: 401, to: 600, price: 80 },
        { from: 601, to: 800, price: 105 },
        { from: 801, to: 1000, price: 130 }
      ]
    },
    'Diablo 3': {
      powerleveling: [
        { from: 1, to: 30, price: 10 },
        { from: 31, to: 60, price: 20 },
        { from: 61, to: 70, price: 15 }
      ],
      powerleveling_paragon: [
        { from: 1, to: 200, price: 25 },
        { from: 201, to: 400, price: 45 },
        { from: 401, to: 600, price: 70 },
        { from: 601, to: 800, price: 100 },
        { from: 801, to: 1000, price: 135 },
        { from: 1001, to: 1200, price: 175 }
      ]
    },
    'Path of Exile': {
      powerleveling: [
        { from: 1, to: 40, price: 20 },
        { from: 41, to: 60, price: 30 },
        { from: 61, to: 80, price: 45 },
        { from: 81, to: 100, price: 65 }
      ]
    },
    'Path of Exile 2': {
      powerleveling: [
        { from: 1, to: 40, price: 25 },
        { from: 41, to: 60, price: 35 },
        { from: 61, to: 80, price: 50 },
        { from: 81, to: 100, price: 70 }
      ]
    },
    'Last Epoch': {
      powerleveling: [
        { from: 1, to: 30, price: 15 },
        { from: 31, to: 60, price: 30 },
        { from: 61, to: 100, price: 50 }
      ]
    },
    'Diablo 2 Resurrected': {
      powerleveling: [
        { from: 1, to: 25, price: 15 },
        { from: 26, to: 50, price: 30 },
        { from: 51, to: 75, price: 50 },
        { from: 76, to: 99, price: 75 }
      ]
    }
  },

  maxLevels: {
    'Diablo 4': { powerleveling: 60, powerleveling_paragon: 300, variable_leveling: 1000 },
    'Diablo 3': { powerleveling: 70, powerleveling_paragon: 20000, variable_leveling: 20000 },
    'Diablo 2 Resurrected': 99,
    'Diablo Immortal': { powerleveling: 60, powerleveling_paragon: 999 },
    'Last Epoch': 100,
    'Path of Exile': 100,
    'Path of Exile 2': 100,
    'World of Warcraft Retail': 80,
    'World of Warcraft Classic': 60,
    'Dune Awakening': 60
  },

  variableLevelingConfig: {
    defaultMin: 1,
    defaultMax: 1000,
    pricePerLevel: 0.12,
    volumeDiscounts: [
      { threshold: 100, discount: 0.95 },
      { threshold: 250, discount: 0.90 },
      { threshold: 500, discount: 0.85 },
      { threshold: 750, discount: 0.80 }
    ]
  }
};

class PricingCalculator {
  constructor() {
    this.config = pricingConfig;
    this.serviceNames = this._initServiceNames();
    this.modifierNames = this._initModifierNames();
    this.quantityUnits = this._initQuantityUnits();
  }

  // ✅ MÉTODO PRINCIPAL DE CÁLCULO
  calculatePrice(serviceType, serviceDetails = {}, game, options = {}) {
    console.log('🔍 PricingCalculator:', { serviceType, game, currentLevel: serviceDetails.currentLevel, desiredLevel: serviceDetails.desiredLevel });

    // Si tiene basePrice definido, usarlo
    if (serviceDetails.basePrice !== undefined && serviceDetails.basePrice !== null && serviceDetails.basePrice > 0) {
      return this._calculateWithBasePrice(serviceType, serviceDetails, game, options);
    }

    // Packs y bundles - precio fijo
    if (serviceType?.includes('_pack') || serviceType?.startsWith('bundle_')) {
      const packPrice = this.config.basePrices[serviceType] || serviceDetails.basePrice || 60;
      serviceDetails.basePrice = packPrice;
      return this._calculateWithBasePrice(serviceType, serviceDetails, game, options);
    }

    // Builds - precio fijo
    if (serviceType?.includes('build') || serviceType === 'runewords' || serviceType === 'build_services' || serviceType === 'custom_build') {
      const buildPrice = this.config.basePrices[serviceType] || serviceDetails.basePrice || 60;
      serviceDetails.basePrice = buildPrice;
      return this._calculateWithBasePrice(serviceType, serviceDetails, game, options);
    }

    // Servicios de leveling - cálculo por niveles
    if (this._isLevelingService(serviceType)) {
      return this._calculateLevelingPrice(serviceType, serviceDetails, game, options);
    }

    // Precio del catálogo
    const catalogPrice = this.config.basePrices[serviceType];
    if (catalogPrice && catalogPrice > 0) {
      serviceDetails.basePrice = catalogPrice;
      return this._calculateWithBasePrice(serviceType, serviceDetails, game, options);
    }

    // Fallback
    return this._calculateDefaultPrice(serviceType, serviceDetails, game, options);
  }

  _calculateLevelingPrice(serviceType, serviceDetails, game, options) {
    const currentLevel = serviceDetails.currentLevel || 1;
    const desiredLevel = serviceDetails.desiredLevel || 10;
    
    if (currentLevel >= desiredLevel) {
      return this.config.basePrices[serviceType] || 35;
    }

    const levelsToGain = desiredLevel - currentLevel;
    const basePrice = serviceDetails.basePrice || this.config.basePrices[serviceType] || 35;
    const gamePricePerLevel = this.config.pricePerLevel[game] || {};
    const pricePerLevel = gamePricePerLevel[serviceType] || this.config.variableLevelingConfig.pricePerLevel || 1.0;
    
    let totalPrice = basePrice + (levelsToGain * pricePerLevel);

    console.log(`📊 Leveling calculation:`, { currentLevel, desiredLevel, levelsToGain, basePrice, pricePerLevel, totalPrice });

    const gameModifier = this.config.gameModifiers[game] || 1.0;
    totalPrice *= gameModifier;
    totalPrice = this._applyModifiers(totalPrice, options);

    return Math.max(15, Math.round(totalPrice));
  }

  _calculateWithBasePrice(serviceType, serviceDetails, game, options) {
    let finalPrice = serviceDetails.basePrice;
    const quantity = serviceDetails.quantity || 1;

    if (quantity > 1) {
      finalPrice = serviceDetails.basePrice * quantity;
      for (let i = this.config.volumeDiscounts.length - 1; i >= 0; i--) {
        const discount = this.config.volumeDiscounts[i];
        if (quantity >= discount.threshold) {
          finalPrice *= discount.discount;
          break;
        }
      }
    }

    const isFixedPriceService = serviceType?.includes('_pack') || 
                                serviceType?.includes('build') || 
                                serviceType === 'custom_build';

    if (!isFixedPriceService) {
      const gameModifier = this.config.gameModifiers[game] || 1.0;
      if (gameModifier !== 1.0) {
        finalPrice *= gameModifier;
      }
    }

    finalPrice = this._applyModifiers(finalPrice, options);
    return Math.max(15, Math.round(finalPrice));
  }

  _calculateDefaultPrice(serviceType, serviceDetails, game, options) {
    const basePrice = serviceDetails.basePrice || this.config.basePrices[serviceType] || 35;
    let finalPrice = basePrice;
    const gameModifier = this.config.gameModifiers[game] || 1.0;
    finalPrice *= gameModifier;
    finalPrice = this._applyModifiers(finalPrice, options);
    return Math.max(15, Math.round(finalPrice));
  }

  getPriceBreakdown(serviceType, serviceDetails = {}, game, options = {}) {
    console.log('📊 Getting breakdown for:', { serviceType, game });

    if (serviceType?.includes('_pack') || serviceType?.includes('build') || serviceType === 'custom_build') {
      return this._getFixedPriceBreakdown(serviceType, serviceDetails, game, options);
    }

    if (this._isLevelingService(serviceType)) {
      return this._getLevelingBreakdown(serviceType, serviceDetails, game, options);
    }

    if (this._supportsQuantity(serviceType)) {
      return this._getQuantityBreakdown(serviceType, serviceDetails, game, options);
    }

    return this._getDefaultBreakdown(serviceType, serviceDetails, game, options);
  }

  _getLevelingBreakdown(serviceType, serviceDetails, game, options) {
    const breakdown = [];
    const currentLevel = serviceDetails.currentLevel || 1;
    const desiredLevel = serviceDetails.desiredLevel || 10;
    const levelsToGain = Math.max(0, desiredLevel - currentLevel);
    
    const basePrice = serviceDetails.basePrice || this.config.basePrices[serviceType] || 35;
    const gamePricePerLevel = this.config.pricePerLevel[game] || {};
    const pricePerLevel = gamePricePerLevel[serviceType] || 1.0;
    
    const levelCost = levelsToGain * pricePerLevel;
    let totalPrice = basePrice + levelCost;

    breakdown.push({
      item: `Base Service (${this.serviceNames[serviceType] || serviceType})`,
      amount: basePrice
    });

    if (levelsToGain > 0) {
      breakdown.push({
        item: `${levelsToGain} levels ($${pricePerLevel}/level)`,
        amount: Math.round(levelCost)
      });
    }

    const gameModifier = this.config.gameModifiers[game] || 1.0;
    if (gameModifier !== 1.0) {
      const modifierAmount = totalPrice * (gameModifier - 1);
      breakdown.push({
        item: `${game} modifier`,
        amount: Math.round(modifierAmount)
      });
      totalPrice *= gameModifier;
    }

    totalPrice = this._applyModifiers(totalPrice, options);
    totalPrice = Math.max(15, Math.round(totalPrice));

    breakdown.push({
      item: 'TOTAL',
      amount: totalPrice,
      isTotal: true
    });

    return breakdown;
  }

  _getFixedPriceBreakdown(serviceType, serviceDetails, game, options) {
    const breakdown = [];
    const basePrice = serviceDetails.basePrice || this.config.basePrices[serviceType] || 60;
    
    breakdown.push({
      item: this.serviceNames[serviceType] || serviceType,
      amount: basePrice
    });
    
    breakdown.push({
      item: 'TOTAL',
      amount: basePrice,
      isTotal: true
    });
    
    return breakdown;
  }

  _getQuantityBreakdown(serviceType, serviceDetails, game, options) {
    const breakdown = [];
    const quantity = serviceDetails.quantity || 1;
    const pricePerUnit = serviceDetails.basePrice || this.config.basePrices[serviceType] || 35;
    let totalPrice = pricePerUnit * quantity;

    breakdown.push({
      item: `${this.serviceNames[serviceType] || serviceType} × ${quantity}`,
      amount: totalPrice
    });

    for (let i = this.config.volumeDiscounts.length - 1; i >= 0; i--) {
      if (quantity >= this.config.volumeDiscounts[i].threshold) {
        const discountPercent = Math.round((1 - this.config.volumeDiscounts[i].discount) * 100);
        const discountAmount = totalPrice * (1 - this.config.volumeDiscounts[i].discount);
        breakdown.push({
          item: `Volume discount (${discountPercent}%)`,
          amount: -Math.round(discountAmount)
        });
        totalPrice = Math.round(totalPrice * this.config.volumeDiscounts[i].discount);
        break;
      }
    }

    breakdown.push({
      item: 'TOTAL',
      amount: totalPrice,
      isTotal: true
    });

    return breakdown;
  }

  _getDefaultBreakdown(serviceType, serviceDetails, game, options) {
    const breakdown = [];
    const basePrice = serviceDetails.basePrice || this.config.basePrices[serviceType] || 35;
    
    breakdown.push({
      item: this.serviceNames[serviceType] || serviceType,
      amount: basePrice
    });
    
    breakdown.push({
      item: 'TOTAL',
      amount: basePrice,
      isTotal: true
    });
    
    return breakdown;
  }

  _applyModifiers(basePrice, options = {}) {
    let finalPrice = basePrice;
    Object.keys(options).forEach(option => {
      if (options[option] && this.config.modifiers[option]) {
        finalPrice *= this.config.modifiers[option];
      }
    });
    return Math.round(finalPrice);
  }

  _supportsQuantity(serviceType) {
    return ['wins', 'placement', 'arena', 'boss_killing', 'currency_farming', 
            'item_farming', 'greater_rift', 'dungeon_clearing', 'bounty_services', 
            'monolith_farming', 'coaching', 'uber_services', 'mythic_plus', 
            'raiding', 'nightmare_dungeons'].includes(serviceType);
  }

  _isLevelingService(serviceType) {
    return ['leveling', 'powerleveling', 'powerleveling_paragon', 'variable_leveling'].includes(serviceType);
  }

  // ✅ MÉTODO CORREGIDO - getPriceRanges
  getPriceRanges(game, serviceType) {
    const gameRanges = this.config.levelRanges?.[game];
    if (!gameRanges) return [];
    return gameRanges[serviceType] || [];
  }

  getPricePerLevel(game, serviceType) {
    const gamePrices = this.config.pricePerLevel[game] || {};
    return gamePrices[serviceType] || 1.0;
  }

  getMaxLevel(game, serviceType) {
    const gameMax = this.config.maxLevels[game];
    if (!gameMax) return 100;
    if (typeof gameMax === 'object') return gameMax[serviceType] || 100;
    return gameMax;
  }

  supportsQuantity(serviceType) { 
    return this._supportsQuantity(serviceType); 
  }
  
  isLevelingService(serviceType) { 
    return this._isLevelingService(serviceType); 
  }

  getServicePrice(serviceType, serviceDetails = {}) {
    if (serviceDetails.basePrice && serviceDetails.basePrice > 0) return serviceDetails.basePrice;
    return this.config.basePrices[serviceType] || 35;
  }

  formatServiceName(serviceType) {
    const customNames = {
      'powerleveling': 'Power Leveling',
      'powerleveling_paragon': 'Paragon Power Leveling',
      'variable_leveling': 'Variable Leveling',
      'leveling': 'Level Boost',
      'builds_starter': 'Starter Build',
      'builds_ancestral': 'Ancestral Build',
      'builds_mythic': 'Mythic Build',
      'builds_tormented': 'Tormented Build',
      'd4_starter_pack': 'Starter Pack (D4)',
      'd4_endgame_pack': 'Endgame Pack (D4)',
      'poe_starter_pack': 'Starter Pack (PoE)',
      'poe_endgame_pack': 'Endgame Pack (PoE)',
      'poe2_starter_pack': 'Starter Pack (PoE 2)',
      'poe2_endgame_pack': 'Endgame Pack (PoE 2)',
      'tbc_starter_pack': 'TBC Starter Pack - Silver',
      'tbc_endgame_pack': 'TBC End Game Pack - Platinum',
      'custom_build': 'Custom Build'
    };
    return customNames[serviceType] || this.serviceNames[serviceType] || serviceType;
  }

  formatModifierName(modifier) { 
    return this.modifierNames[modifier] || modifier; 
  }
  
  getQuantityUnit(serviceType) { 
    return this.quantityUnits[serviceType] || 'units'; 
  }

  _initServiceNames() {
    return {
      'leveling': 'Leveling Service',
      'powerleveling': 'Power Leveling',
      'powerleveling_paragon': 'Paragon Power Leveling',
      'variable_leveling': 'Variable Leveling',
      'builds_starter': 'Starter Build',
      'builds_ancestral': 'Ancestral Build',
      'builds_mythic': 'Mythic Build',
      'builds_tormented': 'Tormented Build',
      'd4_starter_pack': 'Starter Pack (D4)',
      'd4_endgame_pack': 'Endgame Pack (D4)',
      'tbc_starter_pack': 'TBC Starter Pack - Silver',
      'tbc_endgame_pack': 'TBC End Game Pack - Platinum',
      'custom_build': 'Custom Build Service'
    };
  }

  _initModifierNames() {
    return {
      'priority': 'Priority Service',
      'streaming': 'Live Streaming',
      'duo_queue': 'Duo Service',
      'offpeak': 'Off-Peak Hours',
      'specific_build': 'Specific Build',
      'hardcore': 'Hardcore Mode'
    };
  }

  _initQuantityUnits() {
    return {
      'wins': 'wins',
      'placement': 'matches',
      'arena': 'matches',
      'boss_killing': 'bosses',
      'currency_farming': 'units',
      'item_farming': 'items',
      'greater_rift': 'rifts',
      'dungeon_clearing': 'dungeons',
      'bounty_services': 'contracts',
      'monolith_farming': 'runs',
      'coaching': 'hours'
    };
  }
}

const pricingCalculator = new PricingCalculator();
export default pricingCalculator;