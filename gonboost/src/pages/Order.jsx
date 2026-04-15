// frontend/src/pages/Order.jsx - VERSIÓN FINAL OPTIMIZADA PARA MÓVIL
// ✅ Interfaz del enlace gimiberuja.javascript
// ✅ Sistema de upgrades para builds de Diablo 4 (Starter → Tormented)
// ✅ SIN add-ons (Priority, Streaming, etc.)
// ✅ Precio en Service Summary derecho
// ✅ Colores azules - Sin rangos predefinidos
// ✅ Optimizado para móvil (inputmode, type email, botón sticky)

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import { useAuth } from '../context/AuthContext';
import usePricing from '../hooks/usePricing';
import CustomNavbar from '../components/CustomNavbar';
import { formatServiceType } from '../config/gamesConfig';

// ✅ CONFIGURACIÓN DE BUILDS DE DIABLO 4
const DIABLO_4_BUILDS = {
  'builds_starter': {
    id: 'builds_starter',
    name: 'Starter Build',
    price: 30,
    nextUpgrade: 'builds_ancestral',
    upgradePrice: 20,
    description: 'Perfect for beginners starting their journey',
    tier: 'starter',
    features: [
      'Build Capability: Up to Pit Tier 10 Clear',
      '75 Paragon Level',
      'x1 Glyph Level 25',
      '750 GS Legendary Gear',
      'Basic Aspects',
      'Useful Affixes Tempered on every possible Item',
      'Masterworking 10/25',
      'Flawless Gems for Weapons and Armour',
      'x2 Runewords'
    ]
  },
  'builds_ancestral': {
    id: 'builds_ancestral',
    name: 'Ancestral Build',
    price: 50,
    nextUpgrade: 'builds_mythic',
    upgradePrice: 100,
    description: 'Advanced build for experienced players',
    tier: 'ancestral',
    features: [
      'Build Capability: Up to Pit Tier 55 Clear',
      '150 Paragon Level',
      'x5 Glyphs Level 46',
      '800 GS Legendary Gear with 1/4 Greater Affix',
      'High Roll Aspects',
      'Useful Affixes Tempered on every possible Item',
      'Unique items with 1/4 Greater Affix',
      'Masterworking 20/25',
      'Royal Gems for Weapons and Armour',
      'x2 Runewords'
    ]
  },
  'builds_mythic': {
    id: 'builds_mythic',
    name: 'Mythic Build',
    price: 150,
    nextUpgrade: 'builds_tormented',
    upgradePrice: 50,
    description: 'Elite build for end-game content',
    tier: 'mythic',
    features: [
      'Build Capability: Up to Pit Tier 90 Clear',
      '200 Paragon Level',
      'x5 Glyphs Level 80',
      '800 GS Legendary Gear with 2/4 Greater Affixes',
      'High Roll Aspects',
      'Affixes Tempered on every possible Item',
      'Unique items with 2/4 Greater Affixes',
      'Mythic items with 1/4 Greater Affix',
      'Masterworking 25/25',
      'Grand Gems for Weapons and Armour',
      'x2 Runewords'
    ]
  },
  'builds_tormented': {
    id: 'builds_tormented',
    name: 'Tormented Build',
    price: 200,
    nextUpgrade: null,
    upgradePrice: 0,
    description: 'Ultimate build for Tormented bosses',
    tier: 'tormented',
    features: [
      'Build Capability: Up to Pit Tier 100 Clear',
      '250 Paragon Level',
      'x5 Glyphs Level 100',
      '800 GS Legendary Gear with 3/4 Greater Affixes',
      'Max Roll Aspects',
      'Affixes Tempered on every possible Item',
      'Unique items with 3/4 Greater Affixes',
      'Mythic items with 2/4 Greater Affixes',
      'Masterworking 25/25',
      'Grand Gems for Weapons and Armour',
      'x2 Runewords'
    ]
  }
};

// ✅ CONFIGURACIÓN DE WOW TBC CLASSIC PACKS
const WOW_TBC_PACKS = {
  'tbc_starter_pack': {
    name: 'TBC Starter Pack - Silver',
    price: 349,
    description: 'Level 60-70 boost with ground mount, profession, and Dual Spec.',
    features: [
      '(58)60-70 Leveling',
      '100% Ground Riding Skill and Mount',
      '1 Profession of Your Choice',
      'Dual Specialization Unlocked',
      'All Flightpaths Unlocked'
    ],
    availableProfessions: ['Alchemy', 'Blacksmithing', 'Leatherworking', 'Tailoring', 'Enchanting', 'Engineering', 'Jewelcrafting'],
    availableFactions: ['Aldor', 'Scryers'],
    professionCount: 1,
    color: 'from-blue-500 to-cyan-500',
    icon: '🥈'
  },
  'tbc_endgame_pack': {
    name: 'TBC End Game Pack - Platinum',
    price: 849,
    description: 'Complete raid-ready package with epic flying, max professions, and BiS gear.',
    features: [
      '(58)60-70 Leveling',
      '100% Ground Riding and 280% Epic Flying Skill + Mount',
      '2 Main Professions + First Aid + Fishing + Cooking',
      'Dual Specialization Unlocked',
      'All Flightpaths Unlocked',
      'All Heroic Dungeon Attunements',
      'Best-in-Slot Pre-Raid Gear (115+ Item Level)'
    ],
    availableProfessions: ['Alchemy', 'Blacksmithing', 'Leatherworking', 'Tailoring', 'Enchanting', 'Engineering', 'Jewelcrafting'],
    availableFactions: ['Aldor', 'Scryers'],
    professionCount: 2,
    color: 'from-indigo-500 to-purple-500',
    icon: '💎'
  }
};

// ✅ CONFIGURACIÓN DE DESCRIPCIONES PARA OTROS BUILDS/PACKS
const BUILD_DESCRIPTIONS = {
  'poe_starter_build': {
    name: 'Starter Build (PoE)',
    description: 'Perfect for beginners in Path of Exile',
    features: ['Leveling build optimized for campaign', 'Basic mapping capable', 'All required unique items']
  },
  'poe_endgame_build': {
    name: 'Endgame Build (PoE)',
    description: 'End-game ready build for high-tier content',
    features: ['T16 map clearing capability', 'Boss killing optimized', 'High-end unique items']
  },
  'd2_starter_pack': {
    name: 'Starter Pack (D2)',
    description: 'Get started in Diablo 2',
    features: ['Leveling build guide', 'Basic runewords', 'Essential unique items']
  },
  'd4_starter_pack': {
    name: 'Starter Pack (D4)',
    description: 'Complete starter package for Diablo 4',
    features: ['Full leveling from 1-60', 'Starter Build Setup', 'Basic gear optimization']
  },
  'd4_endgame_pack': {
    name: 'Endgame Pack (D4)',
    description: 'Ultimate endgame package for Diablo 4',
    features: ['Tormented Build Setup', 'Paragon 300', 'All Glyphs level 100']
  }
};

const Order = () => {
  const { serviceId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { 
    getMaxLevel,
    isLevelingService,
    getPricePerLevel
  } = usePricing();

  const hasFetchedRef = useRef(false);

  // ✅ ESTADOS
  const initialPrice = location.state?.fixedPrice || 0;
  const [currentPrice, setCurrentPrice] = useState(initialPrice);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentBreakdown, setCurrentBreakdown] = useState([]);
  const [maxLevel, setMaxLevel] = useState(100);
  const [pricePerLevel, setPricePerLevelState] = useState(1.5);

  // ✅ Estado para builds de Diablo 4
  const [selectedBuilds, setSelectedBuilds] = useState({
    starter: false,
    ancestral: false,
    mythic: false,
    tormented: false
  });
  const [buildSpecifications, setBuildSpecifications] = useState('');

  const [formData, setFormData] = useState({
    accountName: '',
    password: '',
    gameUsername: '',
    server: '',
    notes: '',
    quantity: 1,
    currentLevel: 1,
    desiredLevel: 10,
    faction: 'Aldor',
    profession: 'Alchemy',
    secondProfession: 'Blacksmithing'
  });

  // ✅ FUNCIONES DETECTORAS
  const isLeveling = useCallback(() => {
    if (!service) return false;
    return isLevelingService(service.serviceType);
  }, [service, isLevelingService]);

  const isWowTbcPack = useCallback(() => {
    if (!service) return false;
    return service.serviceType === 'tbc_starter_pack' || service.serviceType === 'tbc_endgame_pack';
  }, [service]);

  const isDiablo4Build = useCallback(() => {
    if (!service) return false;
    return service.serviceType && service.serviceType.startsWith('builds_');
  }, [service]);

  const isOtherBuild = useCallback(() => {
    if (!service) return false;
    return service.serviceType && (
      service.serviceType.includes('poe') || 
      service.serviceType.includes('d2_') ||
      service.serviceType === 'custom_build'
    );
  }, [service]);

  const supportsQuantity = useCallback(() => {
    if (!service) return false;
    return ['boss_killing', 'mythic_plus', 'wins', 'coaching', 'dungeon_clearing', 'currency_farming', 'uber_services'].includes(service.serviceType);
  }, [service]);

  // ✅ Handler para checkboxes de builds de Diablo 4
  const handleBuildCheckbox = (buildKey, checked) => {
    if (!service || !isDiablo4Build()) return;

    const baseBuildKey = service.serviceType;
    const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
    const baseIndex = buildTiers.indexOf(baseBuildKey);
    const clickedIndex = buildTiers.indexOf(buildKey);

    if (clickedIndex < baseIndex && !checked) return;

    if (checked && clickedIndex > baseIndex) {
      for (let i = baseIndex + 1; i < clickedIndex; i++) {
        if (!selectedBuilds[buildTiers[i]]) {
          alert(`You must select ${DIABLO_4_BUILDS[buildTiers[i]].name} first`);
          return;
        }
      }
    }

    setSelectedBuilds(prev => {
      const newState = { ...prev, [buildKey]: checked };
      if (!checked) {
        for (let i = clickedIndex + 1; i < buildTiers.length; i++) {
          newState[buildTiers[i]] = false;
        }
      }
      return newState;
    });
  };

  // ✅ Calcular precio para builds de Diablo 4
  const calculateBuildPrice = useCallback(() => {
    if (!service || !isDiablo4Build()) return currentPrice;

    const baseBuildKey = service.serviceType;
    const baseBuildConfig = DIABLO_4_BUILDS[baseBuildKey];
    if (!baseBuildConfig) return currentPrice;

    const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
    const selectedTiers = buildTiers.filter(tier => selectedBuilds[tier]);

    if (selectedTiers.length === 0) {
      return baseBuildConfig.price;
    }

    const finalBuildKey = selectedTiers[selectedTiers.length - 1];
    const finalBuildConfig = DIABLO_4_BUILDS[finalBuildKey];
    return finalBuildConfig.price;
  }, [service, selectedBuilds, currentPrice, isDiablo4Build]);

  // ✅ Calcular precio para leveling
  const calculateLevelingPrice = useCallback(() => {
    if (!service) return currentPrice;

    const current = formData.currentLevel || 1;
    const desired = formData.desiredLevel || 10;
    
    if (current >= desired) return service.basePrice || 35;

    const levels = desired - current;
    const basePrice = service.basePrice || 35;
    
    let total = basePrice + (levels * pricePerLevel);
    
    const gameModifiers = {
      'World of Warcraft Classic': 1.3,
      'World of Warcraft Retail': 1.4,
      'Diablo 4': 1.0,
      'Diablo 3': 0.9,
      'Path of Exile': 0.9
    };
    
    const modifier = gameModifiers[service.game] || 1.0;
    total = total * modifier;
    
    return Math.round(total);
  }, [service, formData.currentLevel, formData.desiredLevel, pricePerLevel, currentPrice]);

  // ✅ Actualizar precio cuando cambian selecciones
  useEffect(() => {
    if (!service) return;
    
    let newPrice = currentPrice;
    
    if (isDiablo4Build()) {
      newPrice = calculateBuildPrice();
    } else if (isLeveling()) {
      newPrice = calculateLevelingPrice();
    }
    
    setCurrentPrice(newPrice);
    
    // Construir breakdown
    const breakdown = [];
    
    if (isDiablo4Build()) {
      const baseBuildKey = service.serviceType;
      const baseBuildConfig = DIABLO_4_BUILDS[baseBuildKey];
      const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
      const baseIndex = buildTiers.indexOf(baseBuildKey);
      const selectedTiers = buildTiers.filter(tier => selectedBuilds[tier]);
      
      breakdown.push({ item: baseBuildConfig.name, amount: baseBuildConfig.price });
      
      buildTiers.forEach((tier, index) => {
        if (index > baseIndex && selectedBuilds[tier]) {
          const upgradeConfig = DIABLO_4_BUILDS[tier];
          const previousTier = buildTiers[index - 1];
          const previousPrice = DIABLO_4_BUILDS[previousTier].price;
          const upgradeAmount = upgradeConfig.price - previousPrice;
          breakdown.push({ item: `Upgrade to ${upgradeConfig.name}`, amount: upgradeAmount });
        }
      });
    } else if (isLeveling()) {
      breakdown.push({ item: 'Base Service', amount: service.basePrice || 35 });
      const levels = formData.desiredLevel - formData.currentLevel;
      if (levels > 0) {
        breakdown.push({ item: `${levels} additional levels ($${pricePerLevel}/level)`, amount: levels * pricePerLevel });
      }
    } else {
      breakdown.push({ item: formatServiceType(service.serviceType), amount: newPrice });
    }
    
    breakdown.push({ item: 'TOTAL', amount: newPrice, isTotal: true });
    setCurrentBreakdown(breakdown);
    
  }, [service, selectedBuilds, formData.currentLevel, formData.desiredLevel, pricePerLevel, calculateBuildPrice, calculateLevelingPrice, isDiablo4Build, isLeveling, currentPrice]);

  // ✅ CARGAR SERVICIO
  const fetchService = useCallback(async () => {
    if (hasFetchedRef.current || !user || !serviceId) return;
    hasFetchedRef.current = true;

    try {
      const response = await axios.get(`/boosts/${serviceId}`);
      const serviceData = response.data;
      setService(serviceData);

      const maxLvl = getMaxLevel(serviceData.game, serviceData.serviceType);
      setMaxLevel(maxLvl || 100);

      const ppl = getPricePerLevel(serviceData.game, serviceData.serviceType);
      setPricePerLevelState(ppl || 1.5);

      let finalPrice = initialPrice;
      if (!finalPrice) {
        if (serviceData.serviceType === 'tbc_starter_pack') {
          finalPrice = WOW_TBC_PACKS.tbc_starter_pack.price;
        } else if (serviceData.serviceType === 'tbc_endgame_pack') {
          finalPrice = WOW_TBC_PACKS.tbc_endgame_pack.price;
        } else if (isDiablo4Build()) {
          finalPrice = DIABLO_4_BUILDS[serviceData.serviceType]?.price || 30;
        } else {
          finalPrice = serviceData.basePrice || 35;
        }
      }
      setCurrentPrice(finalPrice);

      // Inicializar builds de Diablo 4
      if (serviceData.serviceType && serviceData.serviceType.startsWith('builds_')) {
        const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
        const currentIndex = buildTiers.indexOf(serviceData.serviceType);
        const initialSelectedBuilds = {};
        buildTiers.forEach((tier, index) => {
          initialSelectedBuilds[tier] = index <= currentIndex;
        });
        setSelectedBuilds(initialSelectedBuilds);
      }

      const defaultDesired = Math.min(10, Math.floor((maxLvl || 100) / 10));
      setFormData(prev => ({
        ...prev,
        currentLevel: 1,
        desiredLevel: defaultDesired
      }));

      setCurrentBreakdown([
        { item: formatServiceType(serviceData.serviceType), amount: finalPrice },
        { item: 'TOTAL', amount: finalPrice, isTotal: true }
      ]);
    } catch (error) {
      console.error('Error:', error);
      alert('Error loading service');
    } finally {
      setLoading(false);
    }
  }, [serviceId, user, initialPrice, getMaxLevel, getPricePerLevel]);

  useEffect(() => {
    if (!user) navigate('/login');
    else fetchService();
  }, [user, navigate, fetchService]);

  // ✅ HANDLERS
  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    
    if (name === 'currentLevel' || name === 'desiredLevel') {
      processedValue = Math.max(1, Math.min(maxLevel, parseInt(value) || 1));
      
      if (name === 'currentLevel' && processedValue >= formData.desiredLevel) {
        setFormData(prev => ({
          ...prev,
          currentLevel: processedValue,
          desiredLevel: Math.min(maxLevel, processedValue + 1)
        }));
        return;
      }
      if (name === 'desiredLevel' && processedValue <= formData.currentLevel) {
        setFormData(prev => ({
          ...prev,
          currentLevel: Math.max(1, processedValue - 1),
          desiredLevel: processedValue
        }));
        return;
      }
    }
    
    setFormData(prev => ({ ...prev, [name]: processedValue }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let buildDetails = {};
      if (isDiablo4Build()) {
        const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
        const selectedTiers = buildTiers.filter(tier => selectedBuilds[tier]);
        const finalBuildKey = selectedTiers.length > 0 ? selectedTiers[selectedTiers.length - 1] : service.serviceType;
        buildDetails = {
          buildType: service.serviceType,
          selectedUpgrades: selectedTiers.filter(t => t !== service.serviceType).map(t => DIABLO_4_BUILDS[t].name),
          finalBuild: DIABLO_4_BUILDS[finalBuildKey].name,
          buildSpecifications
        };
      }

      const orderData = {
        service: serviceId,
        gameDetails: { 
          game: service.game, 
          serviceType: service.serviceType, 
          ...formData,
          ...buildDetails,
          customerNotes: formData.notes 
        },
        totalPrice: Math.round(currentPrice),
        priceBreakdown: currentBreakdown
      };
      const response = await axios.post('/orders', orderData);
      navigate(`/checkout/${response.data.order._id}`);
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ RENDERIZAR BUILDS DE DIABLO 4
  const renderDiablo4BuildOptions = () => {
    const baseBuildKey = service.serviceType;
    const baseBuildConfig = DIABLO_4_BUILDS[baseBuildKey];
    const buildTiers = ['builds_starter', 'builds_ancestral', 'builds_mythic', 'builds_tormented'];
    const baseIndex = buildTiers.indexOf(baseBuildKey);
    const selectedTiers = buildTiers.filter(tier => selectedBuilds[tier]);
    const finalBuildKey = selectedTiers.length > 0 ? selectedTiers[selectedTiers.length - 1] : baseBuildKey;
    const finalBuildConfig = DIABLO_4_BUILDS[finalBuildKey];

    return (
      <div className="space-y-5">
        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-4 md:p-6 border border-purple-200 shadow-lg">
          <h3 className="text-xl font-bold text-purple-900 mb-5 flex items-center">
            <span className="mr-2 text-2xl">⚙️</span>
            Build Configuration - Select Your Upgrades
          </h3>

          {/* Base Build */}
          <div className="p-4 md:p-5 bg-white rounded-xl border-2 border-purple-300 shadow-md mb-4">
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <input type="checkbox" checked={true} disabled={true} className="h-5 w-5 text-purple-600 rounded" />
              </div>
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                  <h4 className="text-xl font-bold text-purple-900">{baseBuildConfig.name} (Base)</h4>
                  <span className="text-2xl font-black text-blue-600">${baseBuildConfig.price}</span>
                </div>
                <p className="text-gray-600 text-sm mb-2">{baseBuildConfig.description}</p>
                <div>
                  <h5 className="font-semibold text-gray-700 text-sm mb-2">Includes:</h5>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {baseBuildConfig.features.map((feature, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start">
                        <span className="text-green-500 mr-2 flex-shrink-0">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Upgrades */}
          {buildTiers.map((buildKey, index) => {
            if (index <= baseIndex) return null;
            const buildConfig = DIABLO_4_BUILDS[buildKey];
            const previousTier = buildTiers[index - 1];
            const previousPrice = DIABLO_4_BUILDS[previousTier].price;
            const upgradeAmount = buildConfig.price - previousPrice;
            const isSelected = selectedBuilds[buildKey];
            const isDisabled = !selectedBuilds[previousTier];

            return (
              <div key={buildKey} className={`p-4 md:p-5 rounded-xl border-2 transition-all mb-4 ${
                isSelected ? 'border-purple-500 bg-purple-50 shadow-md' : 
                isDisabled ? 'border-gray-200 bg-gray-50 opacity-60' : 
                'border-gray-200 bg-white hover:border-purple-300'
              }`}>
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    <input type="checkbox" checked={isSelected} disabled={isDisabled} 
                      onChange={(e) => handleBuildCheckbox(buildKey, e.target.checked)}
                      className={`h-5 w-5 rounded text-purple-600 ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                      <div>
                        <h4 className="text-lg font-bold text-gray-800">{buildConfig.name}</h4>
                        <p className="text-xs text-gray-500">Upgrade from {DIABLO_4_BUILDS[previousTier].name}</p>
                      </div>
                      <div className="sm:text-right">
                        <span className="text-xl font-bold text-blue-600">+${upgradeAmount}</span>
                        <p className="text-xs text-gray-400">Total: ${buildConfig.price}</p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="mt-3 pt-2 border-t border-purple-200">
                        <h5 className="font-semibold text-purple-800 text-sm mb-2">All features:</h5>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {buildConfig.features.map((feature, i) => (
                            <li key={i} className="text-sm text-purple-700 flex items-start">
                              <span className="text-purple-500 mr-2 flex-shrink-0">✓</span>
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Selection Summary */}
          {selectedTiers.length > baseIndex + 1 && (
            <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
              <h5 className="font-semibold text-green-800 mb-2">Your Build Selection:</h5>
              <div className="flex flex-wrap gap-2 mb-3">
                {selectedTiers.map((tier, idx) => (
                  <span key={tier} className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {idx > baseIndex ? '⬆️' : '✅'} {DIABLO_4_BUILDS[tier].name}
                  </span>
                ))}
              </div>
              <p className="text-sm text-green-700 font-semibold">
                Final Build: <strong>{finalBuildConfig.name}</strong> - ${finalBuildConfig.price}
              </p>
            </div>
          )}

          {/* Build Specifications */}
          <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Build Specifications</label>
            <textarea value={buildSpecifications} onChange={(e) => setBuildSpecifications(e.target.value)}
              rows="4" className="w-full p-3 border rounded-lg resize-none"
              placeholder="Describe the specific build you want (class, skills, playstyle, etc.)..." />
            <p className="text-xs text-blue-600 mt-2">💡 Be specific about your requirements</p>
          </div>
        </div>
      </div>
    );
  };

  // ✅ RENDERIZAR OTROS BUILDS (PoE, D2, etc.)
  const renderOtherBuildOptions = () => {
    const buildConfig = BUILD_DESCRIPTIONS[service.serviceType] || {
      name: formatServiceType(service.serviceType),
      description: service.description || 'Build service',
      features: service.features || []
    };

    return (
      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-4 md:p-6 border border-purple-200 shadow-lg">
        <h3 className="text-xl font-bold text-purple-900 mb-4 flex items-center">
          <span className="mr-2 text-2xl">⚙️</span>
          {buildConfig.name} Configuration
        </h3>
        <div className="bg-white rounded-xl p-4 md:p-5 border border-purple-200">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-2">
            <h4 className="text-xl font-bold text-purple-900">{buildConfig.name}</h4>
            <span className="text-2xl font-black text-blue-600">${currentPrice}</span>
          </div>
          <p className="text-gray-600 mb-3">{buildConfig.description}</p>
          <div>
            <h5 className="font-semibold text-gray-700 mb-2">Includes:</h5>
            <ul className="space-y-1">
              {buildConfig.features.map((feature, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start">
                  <span className="text-green-500 mr-2 flex-shrink-0">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Build Specifications</label>
          <textarea value={buildSpecifications} onChange={(e) => setBuildSpecifications(e.target.value)}
            rows="4" className="w-full p-3 border rounded-lg resize-none"
            placeholder="Specify class, ascendancy, main skill, budget, etc." />
        </div>
      </div>
    );
  };

  // ✅ RENDERIZAR TBC PACKS
  const renderTbcPackOptions = () => {
    const packConfig = WOW_TBC_PACKS[service.serviceType];
    if (!packConfig) return null;

    return (
      <div className="space-y-5">
        <div className={`bg-gradient-to-r ${packConfig.color} rounded-2xl p-4 md:p-6 text-white shadow-lg`}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl md:text-4xl">{packConfig.icon}</span>
            <h2 className="text-xl md:text-2xl font-bold">{packConfig.name}</h2>
          </div>
          <p className="text-white/90 text-sm md:text-base">{packConfig.description}</p>
          <div className="mt-4 text-2xl md:text-3xl font-black">${packConfig.price}</div>
        </div>

        <div className="bg-white rounded-xl p-4 md:p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-2xl">⚔️</span> Choose Your Faction
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {packConfig.availableFactions.map(faction => (
              <button key={faction} type="button" onClick={() => setFormData(prev => ({ ...prev, faction }))}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  formData.faction === faction ? 'border-amber-500 bg-amber-50 shadow-md' : 'border-gray-200 bg-gray-50 hover:border-amber-300 hover:bg-white'
                }`}>
                <span className="font-semibold text-gray-800 block">{faction}</span>
                <span className="text-xs text-gray-500">{faction === 'Aldor' ? 'Physical DPS, Tanks' : 'Casters, Healers'}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 md:p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-2xl">🔧</span> Choose Your Profession{packConfig.professionCount > 1 ? 's' : ''}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Primary Profession</label>
              <select name="profession" value={formData.profession} onChange={handleChange}
                className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500">
                {packConfig.availableProfessions.map(prof => <option key={prof} value={prof}>{prof}</option>)}
              </select>
            </div>
            {packConfig.professionCount > 1 && (
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Secondary Profession</label>
                <select name="secondProfession" value={formData.secondProfession} onChange={handleChange}
                  className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500">
                  {packConfig.availableProfessions.filter(prof => prof !== formData.profession).map(prof => <option key={prof} value={prof}>{prof}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 md:p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-2xl">✨</span> What's Included
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {packConfig.features.map((feature, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-500 mt-1 flex-shrink-0">✓</span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  // ✅ RENDERIZAR LEVELING
  const renderLevelingOptions = () => {
    const levelsToGain = formData.desiredLevel - formData.currentLevel;
    
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4 md:p-6 border border-blue-200 shadow-lg">
        <h3 className="text-xl font-bold text-blue-900 mb-5 flex items-center">
          <span className="mr-2 text-2xl">📈</span>
          Level Selection
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Current Level</label>
            <input 
              type="number" 
              name="currentLevel" 
              value={formData.currentLevel} 
              onChange={handleChange}
              inputMode="numeric"
              pattern="[0-9]*"
              min="1" 
              max={maxLevel - 1} 
              className="w-full p-4 border rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-lg" 
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Desired Level</label>
            <input 
              type="number" 
              name="desiredLevel" 
              value={formData.desiredLevel} 
              onChange={handleChange}
              inputMode="numeric"
              pattern="[0-9]*"
              min={formData.currentLevel + 1} 
              max={maxLevel} 
              className="w-full p-4 border rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-lg" 
            />
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="p-4 bg-white rounded-xl border border-blue-200">
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Levels to gain:</span>
              <span className="text-xl font-bold text-blue-600">{levelsToGain > 0 ? levelsToGain : 0} levels</span>
            </div>
          </div>
          <div className="p-4 bg-white rounded-xl border border-blue-200">
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Price per level:</span>
              <span className="text-lg font-semibold text-gray-800">${pricePerLevel}</span>
            </div>
          </div>
          <div className="p-4 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-xl border border-blue-300">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <span className="text-gray-800 font-bold">Calculated Price:</span>
              <span className="text-2xl font-black text-blue-700">${currentPrice}</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Base (${service?.basePrice || 35}) + {levelsToGain} levels × ${pricePerLevel}
            </p>
          </div>
        </div>
      </div>
    );
  };

  // ✅ RENDERIZAR CAMPOS SEGÚN TIPO DE SERVICIO
  const renderServiceFields = () => {
    if (!service) return null;

    if (isWowTbcPack()) return renderTbcPackOptions();
    if (isDiablo4Build()) return renderDiablo4BuildOptions();
    if (isOtherBuild()) return renderOtherBuildOptions();
    if (isLeveling()) return renderLevelingOptions();

    if (supportsQuantity()) {
      return (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4 md:p-6 border border-blue-200 shadow-lg">
          <h3 className="text-xl font-bold text-blue-900 mb-5 flex items-center">
            <span className="mr-2 text-2xl">🔢</span>
            Service Configuration
          </h3>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Quantity</label>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                name="quantity" 
                value={formData.quantity} 
                onChange={handleChange}
                min="1" 
                max="50" 
                className="w-full h-2 bg-blue-200 rounded-lg accent-blue-600" 
              />
              <span className="text-2xl font-bold text-blue-600 min-w-12 text-center">{formData.quantity}</span>
            </div>
            <p className="text-sm text-gray-600 mt-3">{formData.quantity} units selected</p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4 md:p-6 border border-blue-200 shadow-lg">
        <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center">
          <span className="mr-2 text-2xl">📋</span>
          Service Details
        </h3>
        <div className="bg-white rounded-xl p-4 md:p-5 border border-gray-100">
          {service.description ? (
            <p className="text-gray-700 text-base leading-relaxed">{service.description}</p>
          ) : (
            <p className="text-gray-500 italic">No description available.</p>
          )}
        </div>
        {service.features && service.features.length > 0 && (
          <div className="mt-5">
            <h4 className="font-semibold text-gray-800 mb-3">What's Included:</h4>
            <ul className="space-y-2">
              {service.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="text-blue-500 mt-1 flex-shrink-0">✓</span>
                  <span>{typeof feature === 'string' ? feature : feature.name || feature.description}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 p-4 bg-blue-100 rounded-xl border border-blue-200">
          <div className="flex justify-between items-center">
            <span className="text-gray-800 font-bold">Fixed Price:</span>
            <span className="text-3xl font-black text-blue-700">${currentPrice}</span>
          </div>
        </div>
      </div>
    );
  };

  // ✅ LOADING
  if (loading) {
    return (
      <>
        <CustomNavbar />
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 pt-24 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Loading your service...</p>
          </div>
        </div>
      </>
    );
  }

  if (!service) {
    return (
      <>
        <CustomNavbar />
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 pt-24 flex items-center justify-center">
          <div className="text-center max-w-md mx-auto p-8">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Service Not Found</h2>
            <button onClick={() => navigate('/services')}
              className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all">
              Browse Services
            </button>
          </div>
        </div>
      </>
    );
  }

  const packConfig = isWowTbcPack() ? WOW_TBC_PACKS[service.serviceType] : null;

  // ✅ RENDER PRINCIPAL
  return (
    <>
      <CustomNavbar />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 pt-20 pb-12">
        <div className="container mx-auto px-4 max-w-6xl">
          
          <div className="mb-4">
            <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm transition-colors">
              <span>←</span> Back to Services
            </button>
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{packConfig?.icon || '🎮'}</span>
              <h1 className="text-3xl md:text-4xl font-black text-gray-900">
                {service.name || formatServiceType(service.serviceType)}
              </h1>
            </div>
            <div className="flex items-center gap-4 mb-3">
              <p className="text-gray-600">{service.game}</p>
              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {formatServiceType(service.serviceType)}
              </span>
            </div>
            {service.description && (
              <div className="mt-3 p-5 bg-white rounded-xl border border-gray-200 shadow-sm">
                <p className="text-gray-700 text-base leading-relaxed">{service.description}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <div className="lg:col-span-2">
              {renderServiceFields()}
            </div>

            <div className="lg:col-span-1 space-y-6">
              
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden lg:sticky lg:top-24">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5 text-white">
                  <p className="text-sm font-medium text-white/80 mb-1">Total Amount</p>
                  <div className="text-4xl font-black">${currentPrice}</div>
                </div>

                <div className="p-6">
                  <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span>📋</span> Your Configuration
                  </h3>
                  
                  {isWowTbcPack() && (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="text-gray-600">Faction:</span>
                        <span className="font-medium text-amber-600">{formData.faction}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="text-gray-600">Primary Profession:</span>
                        <span className="font-medium text-blue-600">{formData.profession}</span>
                      </div>
                      {packConfig?.professionCount > 1 && (
                        <div className="flex justify-between py-2">
                          <span className="text-gray-600">Secondary Profession:</span>
                          <span className="font-medium text-blue-600">{formData.secondProfession}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {isLeveling() && (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="text-gray-600">Current Level:</span>
                        <span className="font-medium">{formData.currentLevel}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="text-gray-600">Desired Level:</span>
                        <span className="font-medium">{formData.desiredLevel}</span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-gray-700 font-medium">Levels to Gain:</span>
                        <span className="font-bold text-blue-600">{formData.desiredLevel - formData.currentLevel}</span>
                      </div>
                    </div>
                  )}

                  {supportsQuantity() && !isLeveling() && (
                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-gray-600">Quantity:</span>
                      <span className="font-medium">{formData.quantity} units</span>
                    </div>
                  )}

                  {!isWowTbcPack() && !isLeveling() && !supportsQuantity() && !isDiablo4Build() && !isOtherBuild() && (
                    <p className="text-gray-500 text-sm text-center py-2">Fixed price service</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="p-6">
                  <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span>🔐</span> Account Information
                  </h3>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <input 
                        type="email" 
                        name="accountName" 
                        placeholder="Account Name / Email *" 
                        value={formData.accountName} 
                        onChange={handleChange} 
                        required 
                        inputMode="email"
                        autoCapitalize="off"
                        autoCorrect="off"
                        className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" 
                      />
                    </div>
                    <div>
                      <input 
                        type="password" 
                        name="password" 
                        placeholder="Temporary Password *" 
                        value={formData.password} 
                        onChange={handleChange} 
                        required 
                        className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" 
                      />
                      <p className="text-xs text-gray-500 mt-1">Change after service completion</p>
                    </div>
                    <div>
                      <input 
                        type="text" 
                        name="gameUsername" 
                        placeholder="In-Game Username *" 
                        value={formData.gameUsername} 
                        onChange={handleChange} 
                        required 
                        className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" 
                      />
                    </div>
                    <div>
                      <input 
                        type="text" 
                        name="server" 
                        placeholder="Server / Region *" 
                        value={formData.server} 
                        onChange={handleChange} 
                        required 
                        className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        📝 Additional Notes
                      </label>
                      <textarea
                        name="notes"
                        placeholder="Tell us any specific requirements..."
                        value={formData.notes}
                        onChange={handleChange}
                        rows="3"
                        className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none"
                      />
                    </div>

                    <button type="submit" disabled={submitting}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed">
                      {submitting ? 'Processing...' : `Proceed to Payment • $${currentPrice}`}
                    </button>
                    <p className="text-xs text-center text-gray-500">By placing this order, you agree to our Terms of Service.</p>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Order;