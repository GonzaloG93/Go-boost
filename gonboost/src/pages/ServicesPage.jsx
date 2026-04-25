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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [displayCount, setDisplayCount] = useState(9);

  const gameFromUrl = searchParams.get('game');
  const typeFromUrl = searchParams.get('type');

  useEffect(() => {
    if (gameFromUrl) setSelectedGame(gameFromUrl);
    if (typeFromUrl) setSelectedType(typeFromUrl);
  }, [gameFromUrl, typeFromUrl]);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await axios.get('/boosts');
        console.log('📦 DATOS RECIBIDOS DEL BACKEND:', response.data);

        // Extracción robusta de datos (maneja diferentes formatos de respuesta)
        let servicesData = [];
        if (Array.isArray(response.data)) {
          servicesData = response.data;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          servicesData = response.data.data;
        } else if (response.data?.services && Array.isArray(response.data.services)) {
          servicesData = response.data.services;
        } else if (response.data?.boosts && Array.isArray(response.data.boosts)) {
          servicesData = response.data.boosts;
        }

        // Validación y normalización de IDs
        const availableServices = servicesData
          .filter(s => s.available !== false && s.isActive !== false)
          .map(s => {
            const realId = s._id || s.id;
            if (!realId) return null;
            return { ...s, _id: realId };
          })
          .filter(s => s !== null);

        if (availableServices.length === 0 && servicesData.length > 0) {
          toast.warn(t('Se recibieron datos, pero no se encontraron IDs válidos.'));
        }

        setServices(availableServices);
      } catch (err) {
        console.error('❌ Error al cargar servicios:', err);
        setError(t('common.error'));
        toast.error(t('common.error'));
      } finally {
        setLoading(false);
      }
    };
    
    fetchServices();
  }, [t]);

  // Lógica de filtrado
  const filteredServices = useMemo(() => {
    let result = services;
    
    if (selectedGame) {
      result = result.filter(s => s.game === selectedGame);
    }
    
    if (selectedType) {
      result = result.filter(s => s.serviceType === selectedType);
    }
    
    if (activeCategory !== 'all') {
      result = result.filter(s => categorizeService(s.serviceType) === activeCategory);
    }
    
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(s => 
        s.name?.toLowerCase().includes(term) || 
        s.game?.toLowerCase().includes(term)
      );
    }
    
    return result;
  }, [services, selectedGame, selectedType, activeCategory, searchTerm]);

  const visibleServices = filteredServices.slice(0, displayCount);

  return (
    <>
      <SEO title={t('seo.services.title')} description={t('seo.services.description')} />
      
      <div className="min-h-screen bg-slate-900 text-white pt-20">
        <div className="container mx-auto px-4">
          <header className="text-center mb-12">
            <h1 className="text-4xl md:text-6xl font-black mb-4">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                {t('servicesPage.hero.line1')}
              </span>
            </h1>
            <p className="text-gray-400 max-w-2xl mx-auto">
              {t('servicesPage.hero.subtitle')}
            </p>
          </header>

          {/* Buscador y Filtros */}
          <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 mb-8 border border-white/10">
            <input
              type="text"
              placeholder={t('servicesPage.filters.searchPlaceholder')}
              className="w-full p-4 bg-gray-800 rounded-xl mb-4 border border-gray-700"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={() => setSelectedGame('')}
                className={`px-4 py-2 rounded-full text-sm ${!selectedGame ? 'bg-blue-600' : 'bg-gray-800'}`}
              >
                {t('servicesPage.filters.allGames')}
              </button>
              {GAMES.map(game => (
                <button 
                  key={game}
                  onClick={() => setSelectedGame(game)}
                  className={`px-4 py-2 rounded-full text-sm ${selectedGame === game ? 'bg-blue-600' : 'bg-gray-800'}`}
                >
                  {game}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><LoadingSpinner /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleServices.map(service => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          )}

          {!loading && visibleServices.length === 0 && (
            <div className="text-center py-20 text-gray-500">
              <p className="text-xl">{t('servicesPage.noServicesFound')}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ServicesPage;