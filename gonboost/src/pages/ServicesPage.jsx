<<<<<<< HEAD
// src/pages/ServicesPage.jsx - VERSIÓN CON NAVEGACIÓN LOCALIZADA Y EXTRACCIÓN ROBUSTA
=======
// src/pages/ServicesPage.jsx - VERSIÓN CON EXTRACCIÓN ROBUSTA Y VALIDACIÓN ESTRICTA DE IDs
>>>>>>> 54ff333 (fix: corrección de IDs base64 y validación estricta de servicios)
import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';
import ServiceCard from '../components/ServiceCard';
import SEO from '../components/SEO/SEO';
import { BreadcrumbSchema } from '../components/SEO/StructuredData';
import { toast } from 'react-toastify';
import { generateServiceSlug } from '../utils/urlHelpers';
import { useLocalizedNavigate } from '../hooks/useLocalizedNavigate';
import LocalizedLink from '../components/LocalizedLink';
import { 
  GAMES, 
  GAME_SPECIFIC_SERVICES, 
  ALL_SERVICE_TYPES, 
  SERVICE_CATEGORIES,
  formatServiceType,
  getServiceTypesForGame,
  categorizeService
} from '../config/gamesConfig';

const ServicesPage = () => {
  const { t } = useTranslation();
  const navigate = useLocalizedNavigate();
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [displayCount, setDisplayCount] = useState(9);

  const gameFromUrl = searchParams.get('game');
  const typeFromUrl = searchParams.get('type');

  const breadcrumbSchema = BreadcrumbSchema({
    items: [
      { name: t('serviceDetail.breadcrumb.home'), url: 'https://gonboost.com' },
      { name: t('serviceDetail.breadcrumb.services'), url: 'https://gonboost.com/services' }
    ]
  });

  const games = GAMES;
  const allServiceTypes = ALL_SERVICE_TYPES;
  const serviceCategories = SERVICE_CATEGORIES;

  useEffect(() => {
    if (gameFromUrl) setSelectedGame(gameFromUrl);
    if (typeFromUrl) setSelectedType(typeFromUrl);
  }, [gameFromUrl, typeFromUrl]);

  const getFilteredServiceTypes = () => {
    if (!selectedGame) return allServiceTypes;
    return getServiceTypesForGame(selectedGame);
  };

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await axios.get('/boosts');
<<<<<<< HEAD
        console.log('Response data:', response.data); // 👈 Para depurar

        // ✅ Extracción robusta (soporta cualquier estructura)
        let servicesData;
        if (Array.isArray(response.data)) {
          servicesData = response.data;
        } else if (Array.isArray(response.data?.data)) {
          servicesData = response.data.data;
        } else if (Array.isArray(response.data?.services)) {
          servicesData = response.data.services;
        } else {
          servicesData = [];
        }

        // Filtramos y aseguramos que todos tengan _id
        const availableServices = servicesData
          .filter(service => service.available !== false && service.isActive !== false)
          .map(service => ({
            ...service,
            _id: service._id || service.id || btoa(service.name + service.serviceType).substring(0, 24)
          }));

        console.log('Services with _id:', availableServices); // 👈 Verificar en consola
=======
        console.log('📦 DATOS CRUDOS DEL BACKEND:', response.data); // 👈 Revisa esto en la consola F12

        // ✅ Extracción robusta mejorada (Acepta más estructuras de backend)
        let rawData = response.data;
        let servicesData = [];

        // Identificar dónde está el array principal
        if (Array.isArray(rawData)) {
          servicesData = rawData;
        } else if (rawData?.data && Array.isArray(rawData.data)) {
          servicesData = rawData.data;
        } else if (rawData?.services && Array.isArray(rawData.services)) {
          servicesData = rawData.services;
        } else if (rawData?.boosts && Array.isArray(rawData.boosts)) {
          servicesData = rawData.boosts;
        }

        // Si los datos vienen agrupados por juego (ej. [{game: "WoW", boosts: [...]}]), aplanarlos
        if (servicesData.length > 0 && servicesData[0].boosts && Array.isArray(servicesData[0].boosts)) {
           servicesData = servicesData.flatMap(group => group.boosts);
        }

        // ✅ Validación estricta: Filtramos inactivos y EXIGIMOS un _id real
        const availableServices = servicesData
          .filter(service => service.available !== false && service.isActive !== false)
          .map(service => {
            const realId = service._id || service.id;
            
            if (!realId) {
               console.error('🚨 SERVICIO IGNORADO (No tiene _id válido):', service);
               return null; // Lo marcamos como nulo para eliminarlo en el siguiente paso
            }
            
            return {
              ...service,
              _id: realId // Forzamos que se llame _id para el resto de la app
            };
          })
          .filter(service => service !== null); // 👈 Descartamos los nulos

        console.log('✅ Servicios validados y listos para la UI:', availableServices);

        if (availableServices.length === 0 && servicesData.length > 0) {
            toast.warn('Se recibieron datos del servidor, pero ninguno tenía un ID válido.');
        }
>>>>>>> 54ff333 (fix: corrección de IDs base64 y validación estricta de servicios)

        setServices(availableServices);
        setFilteredServices(availableServices);
      } catch (error) {
        console.error('❌ Error loading services:', error);
        
        let errorMessage = t('common.error');
        if (error.code === 'ECONNREFUSED' || error.message === 'Network Error') {
          errorMessage = t('errors.network.message');
        } else if (error.response?.status === 404) {
          errorMessage = t('errors.notFound');
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        }
        
        setError(errorMessage);
        toast.error(errorMessage);
        setServices([]);
        setFilteredServices([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchServices();
  }, [t]);

  const displayedServices = useMemo(() => {
    let filtered = services;
    
    if (selectedGame) {
      filtered = filtered.filter(service => service.game === selectedGame);
    }
    
    if (selectedType) {
      filtered = filtered.filter(service => service.serviceType === selectedType);
    }
    
    if (activeCategory !== 'all') {
      filtered = filtered.filter(service => 
        categorizeService(service.serviceType) === activeCategory
      );
    }
    
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(service => 
        service.name?.toLowerCase().includes(term) ||
        service.description?.toLowerCase().includes(term) ||
        service.game?.toLowerCase().includes(term) ||
        formatServiceType(service.serviceType)?.toLowerCase().includes(term)
      );
    }
    
    return filtered;
  }, [services, selectedGame, selectedType, activeCategory, searchTerm]);

  const visibleServices = displayedServices.slice(0, displayCount);
  const hasMore = displayedServices.length > visibleServices.length;

  useEffect(() => {
    setSelectedType('');
  }, [selectedGame]);

  useEffect(() => {
    setDisplayCount(9);
  }, [selectedGame, selectedType, activeCategory, searchTerm]);

  const handleOrderNow = (service) => {
    if (!service._id) {
      toast.error(t('common.error'));
      return;
    }
    const serviceSlug = generateServiceSlug(service);
    navigate(`/service/${serviceSlug}`, { 
      state: { 
        service: service,
        fixedPrice: service.basePrice || service.price
      } 
    });
  };

  const clearAllFilters = () => {
    setSelectedGame('');
    setSelectedType('');
    setActiveCategory('all');
    setSearchTerm('');
  };

  const filterStats = useMemo(() => {
    return {
      total: services.length,
      filtered: displayedServices.length,
      hasActiveFilters: selectedGame || selectedType || activeCategory !== 'all' || searchTerm
    };
  }, [services, displayedServices, selectedGame, selectedType, activeCategory, searchTerm]);

  const seoTitle = selectedGame 
    ? t('seo.services.titleWithGame', { game: selectedGame, defaultValue: `Boosting Services for ${selectedGame} - GonBoost` })
    : t('seo.services.title', { defaultValue: 'Boosting Services for Gaming - GonBoost' });
    
  const seoDescription = selectedGame 
    ? t('seo.services.descriptionWithGame', { game: selectedGame, defaultValue: `Professional boosting services for ${selectedGame}. Boost your character with verified boosters.` })
    : t('seo.services.description', { defaultValue: 'Professional boosting services for Diablo, PoE, WoW and more. Boost your character with verified boosters.' });

  return (
    <>
      <SEO 
        title={seoTitle}
        description={seoDescription}
        canonical="/services"
        schema={breadcrumbSchema}
      />
      
      <div className="scroll-smooth min-h-screen">
        {/* Hero Section */}
        <section className="min-h-[50vh] md:min-h-[60vh] relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 pt-16">
          <div className="absolute inset-0 bg-black/40"></div>
          <div className="relative z-10 text-center text-white px-4 max-w-5xl">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-black mb-4 md:mb-6">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                {t('servicesPage.hero.line1')}
              </span>
              <br />
              <span className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent">
                {t('servicesPage.hero.line2')}
              </span>
            </h1>
            <p className="text-lg md:text-xl lg:text-2xl text-gray-300 mb-6 md:mb-8 max-w-3xl mx-auto">
              {t('servicesPage.hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => document.getElementById('services-grid').scrollIntoView({ behavior: 'smooth' })}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-2xl font-bold text-base md:text-lg transition-all duration-300 transform hover:scale-105"
              >
                {t('servicesPage.hero.browseButton')}
              </button>
              <LocalizedLink
                to="/support"
                className="border-2 border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-white px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-2xl font-bold text-base md:text-lg transition-all duration-300"
              >
                {t('servicesPage.hero.customButton')}
              </LocalizedLink>
            </div>
            
            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce hidden md:block">
              <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </div>
          </div>
        </section>

        {error && (
          <section className="py-6 bg-red-900/20 border-b border-red-500/30">
            <div className="container mx-auto px-4 text-center">
              <div className="bg-red-900/30 border border-red-500/50 rounded-2xl p-6 max-w-2xl mx-auto">
                <div className="text-red-300 text-lg mb-2">⚠️ {t('common.error')}</div>
                <p className="text-red-200">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-4 bg-red-600 hover:bg-red-500 text-white px-6 py-2 rounded-lg font-semibold transition-all"
                >
                  {t('common.retry')}
                </button>
              </div>
            </div>
          </section>
        )}

        <section id="services-grid" className="py-12 lg:py-20 relative bg-gradient-to-b from-slate-900 via-blue-900 to-slate-900">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="container mx-auto px-4 relative z-10">
            
            <div className="backdrop-blur-md bg-white/5 rounded-2xl lg:rounded-3xl p-4 lg:p-6 mb-8 max-w-6xl mx-auto border border-white/10">
              
              <div className="relative mb-4">
                <svg className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder={t('servicesPage.filters.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-4 pl-12 pr-12 bg-gray-800/80 backdrop-blur-sm border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                <button
                  onClick={() => setSelectedGame('')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                    !selectedGame 
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-cyan-500/30' 
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                  }`}
                >
                  <span>🎮</span> {t('servicesPage.filters.allGames')}
                </button>

                {games.slice(0, 5).map(game => (
                  <button
                    key={game}
                    onClick={() => setSelectedGame(selectedGame === game ? '' : game)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedGame === game
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-cyan-500/30'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                    }`}
                  >
                    {game}
                  </button>
                ))}
                
                {games.length > 5 && (
                  <select
                    value={selectedGame}
                    onChange={(e) => setSelectedGame(e.target.value)}
                    className="bg-gray-800 text-gray-300 text-sm rounded-full px-4 py-2 border border-gray-700 hover:border-cyan-400 focus:ring-cyan-500 focus:outline-none"
                  >
                    <option value="">{t('servicesPage.filters.moreGames')}</option>
                    {games.slice(5).map(game => (
                      <option key={game} value={game}>{game}</option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setActiveCategory('all');
                    setSelectedType('');
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1 ${
                    activeCategory === 'all'
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-cyan-500/30'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                  }`}
                >
                  <span>📋</span> {t('servicesPage.categories.all')}
                </button>

                {serviceCategories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => {
                      setActiveCategory(activeCategory === category.id ? 'all' : category.id);
                      setSelectedType('');
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1 ${
                      activeCategory === category.id
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                    }`}
                  >
                    <span>{category.icon}</span>
                    <span>{t(`servicesPage.categories.${category.id}`, { defaultValue: category.name })}</span>
                  </button>
                ))}

                {(selectedGame || activeCategory !== 'all') && getFilteredServiceTypes().length > 0 && (
                  <div className="relative md:ml-auto">
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="appearance-none bg-gray-800 text-gray-300 text-sm rounded-full pl-4 pr-10 py-2 border border-gray-700 hover:border-cyan-400 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                    >
                      <option value="">
                        {selectedGame 
                          ? t('servicesPage.filters.allFor', { game: selectedGame }) + ' ' + t('servicesPage.filters.types')
                          : t('servicesPage.filters.allServiceTypes')}
                      </option>
                      {getFilteredServiceTypes().map(type => (
                        <option key={type} value={type}>
                          {formatServiceType(type)}
                        </option>
                      ))}
                    </select>
                    <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-between items-center text-sm border-t border-gray-700/50 pt-3">
                <span className="text-gray-400">
                  {t('servicesPage.filters.showing')} <span className="text-cyan-300 font-bold">{filterStats.filtered}</span> {t('servicesPage.filters.of')} {filterStats.total} {t('servicesPage.filters.services')}
                </span>
                {filterStats.hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors flex items-center gap-1"
                  >
                    <span>{t('servicesPage.filters.clearFilters')}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            <div className="text-center mb-6 lg:mb-8">
              <div className="inline-flex items-center bg-gradient-to-r from-blue-500/20 to-cyan-500/20 px-5 py-2 rounded-full border border-cyan-400/30">
                <span className="text-cyan-300 font-bold text-lg mr-2">
                  {visibleServices.length}
                </span>
                <span className="text-white text-sm">
                  {visibleServices.length === 1 
                    ? t('servicesPage.filters.serviceAvailable') 
                    : t('servicesPage.filters.servicesAvailable')}
                  {selectedGame && ` ${t('servicesPage.filters.for')} ${selectedGame}`}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <LoadingSpinner size="large" text={t('common.loading')} />
              </div>
            ) : (
              <>
                {visibleServices.length > 0 ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                      {visibleServices.map((service, index) => (
<<<<<<< HEAD
                        <ServiceCard key={service._id || service.id || index} service={service} />
=======
                        <ServiceCard key={service._id} service={service} />
>>>>>>> 54ff333 (fix: corrección de IDs base64 y validación estricta de servicios)
                      ))}
                    </div>

                    {hasMore && (
                      <div className="text-center mt-8 lg:mt-12">
                        <button
                          onClick={() => setDisplayCount(prev => prev + 9)}
                          className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 border border-gray-700 hover:border-cyan-400"
                        >
                          {t('servicesPage.filters.loadMore')} ({displayedServices.length - visibleServices.length} {t('servicesPage.filters.remaining')})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-16 backdrop-blur-md bg-white/5 rounded-3xl border border-white/10 max-w-2xl mx-auto">
                    <div className="text-6xl mb-6">🔍</div>
                    <h3 className="text-2xl font-bold text-white mb-4">
                      {t('servicesPage.noServicesFound')}
                    </h3>
                    <p className="text-gray-400 mb-8 max-w-md mx-auto px-4">
                      {services.length === 0 
                        ? t('servicesPage.noServicesAvailable')
                        : t('servicesPage.noMatchFilters')}
                    </p>
                    <button
                      onClick={clearAllFilters}
                      className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-8 py-3 rounded-xl font-bold transition-all duration-300"
                    >
                      {t('servicesPage.filters.clearFilters')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <section className="py-12 lg:py-16 relative bg-gradient-to-t from-slate-900 via-blue-900 to-slate-900">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="container mx-auto px-4 text-center relative z-10">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-white mb-4 lg:mb-6">
              {t('servicesPage.customNeedsTitle1')}{' '}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                {t('servicesPage.customNeedsTitle2')}
              </span>
            </h2>
            <p className="text-gray-300 text-base lg:text-lg mb-6 lg:mb-8 max-w-2xl mx-auto">
              {t('servicesPage.customNeedsDescription')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <LocalizedLink
                to="/"
                className="bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700 text-white px-6 lg:px-8 py-3 rounded-xl font-bold transition-all duration-300 border border-gray-600"
              >
                ← {t('servicesPage.backToHome')}
              </LocalizedLink>
              <LocalizedLink
                to="/support"
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-6 lg:px-8 py-3 rounded-xl font-bold transition-all duration-300 transform hover:scale-105"
              >
                📞 {t('servicesPage.customService')}
              </LocalizedLink>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default ServicesPage;