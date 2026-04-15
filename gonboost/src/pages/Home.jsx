// src/pages/Home.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';
import SEO from '../components/SEO/SEO';
import { WebSiteSchema } from '../components/SEO/StructuredData';
import LazyImage from '../components/SEO/LazyImage';
import { GAMES, GAME_SPECIFIC_SERVICES, formatServiceType } from '../config/gamesConfig';

const Home = () => {
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedFranchise, setSelectedFranchise] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFeature, setActiveFeature] = useState(0);
  const navigate = useNavigate();
  
  const hasFetchedRef = useRef(false);
  const mountedRef = useRef(true);

  const homeSchema = WebSiteSchema();
  const isDev = import.meta.env.DEV;

  // Franchise grouping
  const franchises = {
    'diablo': {
      name: 'Diablo Universe',
      color: 'bg-gradient-to-r from-red-600 to-orange-600',
      borderColor: 'border-red-500',
      hoverColor: 'hover:bg-red-500/20',
      games: ['Diablo 2 Resurrected', 'Diablo 3', 'Diablo 4', 'Diablo Immortal']
    },
    'warcraft': {
      name: 'Warcraft Universe',
      color: 'bg-gradient-to-r from-blue-600 to-cyan-600',
      borderColor: 'border-blue-500',
      hoverColor: 'hover:bg-blue-500/20',
      games: ['World of Warcraft', 'World of Warcraft Classic', 'World of Warcraft Retail']
    },
    'standalone': {
      name: 'Premium Titles',
      color: 'bg-gradient-to-r from-purple-600 to-pink-600',
      borderColor: 'border-purple-500',
      hoverColor: 'hover:bg-purple-500/20',
      games: ['Path of Exile', 'Path of Exile 2', 'Dune Awakening', 'Last Epoch']
    }
  };

  // Usar GAMES desde el config central
  const allGames = GAMES;

  const gameImages = {
    'Diablo 2 Resurrected': '/images/games/diablo-2-resurrected.png',
    'Diablo 3': '/images/games/diablo-3.png',
    'Diablo 4': '/images/games/diablo-4.png',
    'Diablo Immortal': '/images/games/diablo-immortal.png',
    'World of Warcraft': '/images/games/world-of-warcraft.png',
    'World of Warcraft Retail': '/images/games/world-of-warcraft.png',
    'World of Warcraft Classic': '/images/games/wow-classic.png',
    'Path of Exile': '/images/games/path-of-exile.png',
    'Path of Exile 2': '/images/games/path-of-exile-2.png',
    'Dune Awakening': '/images/games/dune-awakening.png',
    'Last Epoch': '/images/games/last-epoch.png'
  };

  const serviceTypes = ['ranked', 'placement', 'coaching', 'wins', 'arena', 'duo', 'powerleveling', 'build_services'];

  const eliteFeatures = [
    {
      icon: '👑',
      title: 'Go&boost Boosters',
      description: 'We only work with the best, hand-picked boosters who have proven their skills and reliability through thousands of successful orders.'
    },
    {
      icon: '🛡️',
      title: 'Total Privacy',
      description: 'Your connection and data are always encrypted and safe.Completely anonymous and secure process'
    },
    {
      icon: '⚡',
      title: 'Express Service',
      description: 'We complete your order in record time, no bots, no cheats. Only real pro players boosting your account.'
    },
    {
      icon: '💎',
      title: 'Premium Experience',
      description: 'Dedicated support and real-time updates, Not satisfied? We offer a full refund, no questions asked.'
    }
  ];

  const getGameFontClass = (gameName) => {
    const fontClasses = {
      'Diablo 2 Resurrected': 'font-diablo tracking-wider',
      'Diablo 3': 'font-diablo tracking-wider',
      'Diablo 4': 'font-diablo tracking-wider',
      'Diablo Immortal': 'font-diablo tracking-wider',
      'World of Warcraft': 'font-warcraft tracking-wide',
      'World of Warcraft Retail': 'font-warcraft tracking-wide',
      'World of Warcraft Classic': 'font-warcraft tracking-wide',
      'Path of Exile': 'font-poe tracking-wider',
      'Path of Exile 2': 'font-poe tracking-wider',
      'Dune Awakening': 'font-dune uppercase font-bold',
      'Last Epoch': 'font-last-epoch font-semibold'
    };
    return fontClasses[gameName] || 'font-bold';
  };

  const getGameFranchise = (gameName) => {
    for (const [franchiseKey, franchise] of Object.entries(franchises)) {
      if (franchise.games.includes(gameName)) {
        return franchiseKey;
      }
    }
    return 'standalone';
  };

  const handleGameClick = (gameName) => {
    const franchise = getGameFranchise(gameName);
    setSelectedFranchise(franchise);
    setSelectedGame(gameName);
    
    setTimeout(() => {
      const servicesSection = document.getElementById('services');
      if (servicesSection) {
        servicesSection.scrollIntoView({ 
          behavior: 'smooth',
          block: 'start'
        });
      }
    }, 100);
  };

  const handleFranchiseClick = (franchiseKey) => {
    setSelectedFranchise(franchiseKey);
    setSelectedGame('');
    
    setTimeout(() => {
      const servicesSection = document.getElementById('services');
      if (servicesSection) {
        servicesSection.scrollIntoView({ 
          behavior: 'smooth',
          block: 'start'
        });
      }
    }, 100);
  };

  const clearFilters = () => {
    setSelectedFranchise('');
    setSelectedGame('');
    setSelectedType('');
  };

  const fetchServicesData = async () => {
    if (hasFetchedRef.current) {
      setLoading(false);
      return;
    }

    try {
      hasFetchedRef.current = true;
      setError(null);
      setLoading(true);
      
      const response = await axios.get('/boosts');
      const availableServices = response.data.filter(service => service.available !== false);
      
      setServices(availableServices);
      setFilteredServices(availableServices);
    } catch (error) {
      console.error('❌ Error loading services:', error);
      
      let errorMessage = 'Error loading services';
      
      if (error.code === 'ECONNREFUSED' || error.message === 'Network Error') {
        errorMessage = 'Server is not available. Please make sure the backend is running.';
      } else if (error.response?.status) {
        errorMessage = `Server error: ${error.response.status}`;
      }
      
      setError(errorMessage);
      setServices([]);
      setFilteredServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    fetchServicesData();
    
    return () => {
      mountedRef.current = false;
      hasFetchedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let filtered = services;
    
    if (selectedFranchise && selectedFranchise !== 'standalone') {
      const franchiseGames = franchises[selectedFranchise]?.games || [];
      filtered = filtered.filter(service => franchiseGames.includes(service.game));
    } else if (selectedGame) {
      filtered = filtered.filter(service => service.game === selectedGame);
    }
    
    if (selectedType) {
      filtered = filtered.filter(service => service.serviceType === selectedType);
    }
    
    setFilteredServices(filtered);
  }, [selectedGame, selectedFranchise, selectedType, services]);

  const getFranchiseData = (franchiseKey) => {
    return franchises[franchiseKey] || franchises.standalone;
  };

  return (
    <>
      <SEO 
        title="GonBoost - Professional Boosting Services for Gamers"
        description="Boost your rank in Diablo, WoW, PoE and more with our elite team of professional boosters. Fast, secure and reliable service. +10,000 orders completed."
        keywords={['boosting', 'diablo', 'world of warcraft', 'wow classic', 'path of exile', 'rank boost', 'gaming services']}
        schema={homeSchema}
      />
      
      <div className="scroll-smooth">
        {/* Hero Section */}
        <section 
          id="hero"
          className="min-h-screen relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 pt-16"
          aria-labelledby="hero-title"
        >
          <div className="absolute inset-0">
            <div className="absolute inset-0 bg-black opacity-60"></div>
            <div className="absolute top-1/4 left-1/4 w-64 h-64 lg:w-96 lg:h-96 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full filter blur-3xl opacity-20 animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-64 h-64 lg:w-96 lg:h-96 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full filter blur-3xl opacity-20 animate-pulse delay-1000"></div>
          </div>

          <div className="container mx-auto px-4 text-center relative z-10">
            <div className="flex flex-col items-center justify-center mb-4 lg:mb-6">
              <span className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black leading-tight bg-gradient-to-r from-white via-yellow-200 to-cyan-200 bg-clip-text text-transparent">
                UNLOCK YOUR
              </span>
              
              <img 
                src="/images/logo-background.png" 
                alt="GonBoost Logo" 
                className="w-32 md:w-40 lg:w-48 xl:w-56 my-4 md:my-5 lg:my-6 opacity-80 filter drop-shadow-[0_0_40px_#00ffff]"
              />
              
              <span className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-black bg-gradient-to-r from-white via-yellow-200 to-cyan-200 bg-clip-text text-transparent">
                TRUE POTENTIAL
              </span>
            </div>

            <p className="text-base md:text-lg lg:text-xl text-gray-300 mb-8 lg:mb-12 max-w-2xl lg:max-w-3xl mx-auto leading-relaxed font-light px-4">
              Transform your <span className="text-yellow-300 font-semibold">gaming </span>
              experience with our premium boosting service.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 lg:gap-6 justify-center items-center px-4">
              <a
                href="#games"
                className="w-full sm:w-auto group relative bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 text-gray-900 px-6 py-3 lg:px-8 lg:py-4 xl:px-12 xl:py-5 rounded-xl lg:rounded-2xl font-bold lg:font-black text-base lg:text-lg transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-yellow-500/25"
              >
                <span className="relative z-10">GAMES WE SUPPORT</span>
                <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent opacity-20 rounded-xl lg:rounded-2xl group-hover:opacity-30 transition-opacity"></div>
              </a>
              
              <a
                href="#features"
                className="w-full sm:w-auto border-2 border-cyan-400 hover:bg-cyan-400/10 text-cyan-300 hover:text-cyan-200 px-4 py-3 lg:px-6 lg:py-4 xl:px-10 xl:py-5 rounded-xl lg:rounded-2xl font-semibold lg:font-bold text-base lg:text-lg transition-all duration-300 backdrop-blur-sm"
              >
                LEARN MORE
              </a>
            </div>
          </div>
        </section>
        
        {/* Features Section */}
        <section id="features" className="py-20 lg:py-28 bg-gradient-to-b from-gray-900 to-gray-800 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-40 left-20 w-72 h-72 bg-cyan-500 rounded-full filter blur-3xl"></div>
            <div className="absolute bottom-40 right-20 w-72 h-72 bg-purple-500 rounded-full filter blur-3xl"></div>
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-16 lg:mb-20">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-black mb-4">
                <span className="bg-gradient-to-r from-yellow-400 to-cyan-400 bg-clip-text text-transparent">
                  WHY CHOOSE GONBOOST
                </span>
              </h2>
              <p className="text-gray-300 text-lg lg:text-xl font-light">
                Differences that define the premium experience
              </p>
              <div className="w-24 h-1 bg-gradient-to-r from-yellow-400 to-cyan-400 mx-auto mt-6 rounded-full"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 max-w-6xl mx-auto">
              {eliteFeatures.map((feature, index) => (
                <div 
                  key={index}
                  className="group bg-white/5 backdrop-blur-sm rounded-2xl p-6 lg:p-8 border border-white/10 hover:border-cyan-400/50 transition-all duration-500 hover:transform hover:-translate-y-2"
                >
                  <h3 className="text-xl lg:text-2xl font-bold text-white mb-3">{feature.title}</h3>
                  <p className="text-gray-400 text-sm lg:text-base leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-center mt-16">
              <p className="text-gray-400 text-sm max-w-2xl mx-auto italic">
                "More than just a boosting service. Behind every order is a commitment to excellence, security, and 
                customer satisfaction. We understand the passion and dedication of gamers, and we're
                committed to helping you achieve the gaming experience you deserve."
              </p>
            </div>
          </div>
        </section>

        {/* Games Section */}
        <section 
          id="games"
          className="py-16 lg:py-24 relative bg-gradient-to-br from-gray-900 to-blue-900"
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 lg:mb-16">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-white mb-4 lg:mb-6">
                PREMIUM <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">GAMES</span>
              </h2>
              <div className="w-20 lg:w-24 h-1 bg-gradient-to-r from-purple-400 to-pink-500 mx-auto mb-4 lg:mb-6"></div>
              <p className="text-base lg:text-lg xl:text-xl text-gray-300 max-w-xl lg:max-w-2xl mx-auto font-light px-4">
                Explore our exclusive franchises and titles
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 lg:gap-4 mb-8 lg:mb-12">
              <button
                onClick={clearFilters}
                className={`px-4 lg:px-6 py-2 lg:py-3 rounded-xl font-bold text-sm lg:text-base transition-all duration-300 transform hover:scale-105 ${
                  !selectedFranchise 
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-2xl shadow-cyan-500/25' 
                    : 'bg-white/10 text-white/80 hover:bg-white/20 backdrop-blur-sm'
                }`}
              >
                🎮 All Games
              </button>
              
              {Object.entries(franchises)
                .filter(([key]) => key === 'diablo' || key === 'warcraft')
                .map(([key, franchise]) => (
                  <button
                    key={key}
                    onClick={() => handleFranchiseClick(key)}
                    className={`px-4 lg:px-6 py-2 lg:py-3 rounded-xl font-bold text-sm lg:text-base transition-all duration-300 transform hover:scale-105 backdrop-blur-sm border ${
                      selectedFranchise === key
                        ? `${franchise.color} text-white shadow-2xl border-transparent`
                        : `bg-white/5 text-white/80 hover:bg-white/10 ${franchise.borderColor}`
                    }`}
                  >
                    {franchise.name}
                  </button>
                ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6 max-w-7xl mx-auto">
              {allGames.map((game) => {
                const imageUrl = gameImages[game] || '/images/games/default.png';
                const fontClass = getGameFontClass(game);
                const franchiseKey = getGameFranchise(game);
                const franchiseData = getFranchiseData(franchiseKey);
                const isSelected = selectedGame === game || selectedFranchise === franchiseKey;

                return (
                  <div
                    key={game}
                    className={`group relative aspect-[3/4] rounded-xl lg:rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 ${
                      isSelected 
                        ? 'transform -translate-y-2 shadow-2xl scale-105 z-10' 
                        : 'hover:transform hover:-translate-y-2 hover:shadow-2xl'
                    }`}
                    onClick={() => handleGameClick(game)}
                  >
                    <div className="absolute inset-0 w-full h-full">
                      <LazyImage
                        src={imageUrl}
                        alt={`${game} boosting services`}
                        className="w-full h-full"
                        objectFit="cover"
                      />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent opacity-90 group-hover:opacity-70 transition-opacity duration-300"></div>
                    
                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
                      franchiseData.hoverColor || 'bg-cyan-500/20'
                    }`}></div>
                    
                    {isSelected && (
                      <div className="absolute top-2 right-2 z-20">
                        <div className="bg-gradient-to-r from-green-400 to-cyan-500 text-white text-xs px-2 py-1 rounded-full font-bold shadow-lg">
                          SELECTED
                        </div>
                      </div>
                    )}
                    
                    <div className="absolute bottom-0 left-0 right-0 p-3 lg:p-4 text-center z-10">
                      <h3 className={`text-white text-sm lg:text-base mb-1 ${fontClass} drop-shadow-lg`}>
                        {game}
                      </h3>
                    </div>
                    
                    <div className={`absolute inset-0 border-2 rounded-xl lg:rounded-2xl transition-all duration-300 ${
                      isSelected 
                        ? `${franchiseData.borderColor || 'border-cyan-400'} border-2`
                        : 'border-transparent group-hover:border-cyan-400/50'
                    }`}></div>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-12 lg:mt-16">
              <p className="text-gray-400 text-lg lg:text-xl max-w-2xl mx-auto">
                Click on any game to explore its exclusive boosting services
              </p>
              <Link
                to="/services"
                className="inline-flex items-center mt-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-6 lg:px-8 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-bold transition-all duration-300 transform hover:scale-105 text-base lg:text-lg"
              >
                VIEW ALL GAMES & SERVICES
              </Link>
            </div>
          </div>
        </section>

        {/* Services Preview Section */}
        <section id="services" className="py-16 lg:py-24 relative bg-gradient-to-br from-blue-900 to-purple-900">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 lg:mb-16">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-white mb-4 lg:mb-6">
                {selectedFranchise || selectedGame ? (
                  <>
                    <span className="bg-gradient-to-r from-orange-400 to-red-500 bg-clip-text text-transparent">
                      {selectedFranchise ? getFranchiseData(selectedFranchise).name : selectedGame}
                    </span>
                    {' '}SERVICES
                  </>
                ) : (
                  <>
                    FEATURED <span className="bg-gradient-to-r from-orange-400 to-red-500 bg-clip-text text-transparent">SERVICES</span>
                  </>
                )}
              </h2>
              
              <div className="w-20 lg:w-24 h-1 bg-gradient-to-r from-yellow-400 to-orange-500 mx-auto mb-4 lg:mb-6"></div>
              
              <p className="text-base lg:text-lg xl:text-xl text-gray-300 max-w-xl lg:max-w-2xl mx-auto font-light px-4">
                {selectedFranchise 
                  ? `Explore all ${getFranchiseData(selectedFranchise).name} boosting services`
                  : selectedGame
                  ? `Premium boosting services for ${selectedGame}`
                  : 'A glimpse of our premium offerings'
                }
              </p>

              {(selectedFranchise || selectedGame) && (
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  {selectedFranchise && (
                    <div className={`${getFranchiseData(selectedFranchise).color} text-white px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2`}>
                      🎮 {getFranchiseData(selectedFranchise).name}
                      <button 
                        onClick={() => setSelectedFranchise('')}
                        className="hover:text-red-200 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  
                  {selectedGame && (
                    <div className="bg-gradient-to-r from-purple-500 to-pink-600 text-white px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2">
                      🕹️ {selectedGame}
                      <button 
                        onClick={() => setSelectedGame('')}
                        className="hover:text-red-200 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  
                  <button
                    onClick={clearFilters}
                    className="bg-white/10 hover:bg-white/20 text-white/80 hover:text-white px-4 py-2 rounded-full text-sm font-bold transition-all duration-300"
                  >
                    Clear All
                  </button>
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center py-8 lg:py-12">
                <LoadingSpinner size="large" text="Loading premium services..." />
              </div>
            ) : error ? (
              <div className="text-center py-8 lg:py-12 backdrop-blur-md bg-white/5 rounded-2xl lg:rounded-3xl border border-white/10 max-w-2xl mx-auto mb-8">
                <div className="text-4xl lg:text-6xl mb-4 lg:mb-6">⚠️</div>
                <h3 className="text-xl lg:text-2xl xl:text-3xl font-bold text-white mb-3 lg:mb-4">
                  SERVICES TEMPORARILY UNAVAILABLE
                </h3>
                <p className="text-gray-400 text-sm lg:text-base mb-6 lg:mb-8 max-w-md mx-auto px-4">
                  We're having trouble connecting to our services. Please try again later or contact support.
                </p>
                <button
                  onClick={() => {
                    hasFetchedRef.current = false;
                    setLoading(true);
                    setError(null);
                    fetchServicesData();
                  }}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-6 lg:px-8 py-2 lg:py-3 rounded-lg lg:rounded-xl font-bold transition-all duration-300 transform hover:scale-105"
                >
                  TRY AGAIN
                </button>
              </div>
            ) : filteredServices.length === 0 ? (
              <div className="text-center py-8 lg:py-12 backdrop-blur-md bg-white/5 rounded-2xl lg:rounded-3xl border border-white/10 max-w-2xl mx-auto mb-8">
                <div className="text-4xl lg:text-6xl mb-4 lg:mb-6">🔍</div>
                <h3 className="text-xl lg:text-2xl xl:text-3xl font-bold text-white mb-3 lg:mb-4">
                  NO SERVICES FOUND
                </h3>
                <p className="text-gray-400 text-sm lg:text-base mb-6 lg:mb-8 max-w-md mx-auto px-4">
                  {services.length === 0 
                    ? 'No services available at the moment. Please try again later.' 
                    : 'Try different filters to discover our exclusive offerings'
                  }
                </p>
                <button
                  onClick={clearFilters}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-6 lg:px-8 py-2 lg:py-3 rounded-lg lg:rounded-xl font-bold transition-all duration-300 transform hover:scale-105"
                >
                  VIEW ALL SERVICES
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  {filteredServices
                    .slice(0, 9)
                    .map(service => {
                      const franchiseKey = getGameFranchise(service.game);
                      const franchiseData = getFranchiseData(franchiseKey);
                      
                      return (
                        <div 
                          key={service._id} 
                          className="group relative bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl lg:rounded-2xl p-4 lg:p-6 border border-gray-700 hover:border-cyan-400 transition-all duration-500 hover:transform hover:-translate-y-2 hover:shadow-xl hover:shadow-cyan-500/20"
                        >
                          {franchiseData && (
                            <div className={`absolute -top-2 -left-2 ${franchiseData.color} text-white text-xs px-3 py-1 rounded-full font-bold z-10 shadow-lg`}>
                              {franchiseData.name}
                            </div>
                          )}
                          
                          <div className="mb-4 pt-2">
                            <h3 className="text-lg lg:text-xl font-bold text-white">
                              {service.game}
                            </h3>
                            <p className="text-cyan-400 text-sm font-semibold">
                              {formatServiceType(service.serviceType)}
                            </p>
                          </div>

                          <div className="space-y-3">
                            <h4 className="text-white font-semibold text-lg">
                              {service.name}
                            </h4>
                            
                            <p className="text-gray-300 text-sm line-clamp-2">
                              {service.description}
                            </p>

                            <div className="flex justify-between items-center pt-2">
                              <div className="text-2xl font-black text-white font-mono tracking-tight">
                                ${service.price || service.basePrice}
                              </div>
                              <div className="text-cyan-300 text-sm font-medium">
                                {service.estimatedTime}
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                if (service._id) {
                                  navigate(`/order/${service._id}`);
                                }
                              }}
                              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-center py-3 px-4 rounded-lg font-bold transition-all duration-300 transform hover:scale-105 mt-4 relative z-30"
                            >
                              ORDER NOW
                            </button>
                          </div>

                          <div 
                            className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 rounded-xl lg:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                          ></div>
                        </div>
                      );
                    })}
                </div>

                <div className="text-center">
                  <Link
                    to="/services"
                    className="inline-flex items-center bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-8 lg:px-12 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-bold transition-all duration-300 transform hover:scale-105 text-lg lg:text-xl"
                  >
                    VIEW ALL SERVICES →
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
};

export default Home;