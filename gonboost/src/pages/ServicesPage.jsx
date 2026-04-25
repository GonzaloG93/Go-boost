import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';
import ServiceCard from '../components/ServiceCard';
import SEO from '../components/SEO/SEO';
import { BreadcrumbSchema } from '../components/SEO/StructuredData';
import { toast } from 'react-toastify';
import { useLocalizedNavigate } from '../hooks/useLocalizedNavigate';
import { 
  GAMES, 
  SERVICE_CATEGORIES 
} from '../config/gamesConfig';

const ServicesPage = () => {
  const { t } = useTranslation();
  const navigate = useLocalizedNavigate();
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedGame, setSelectedGame] = useState(searchParams.get('game') || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await axios.get('/boosts');
        
        // --- LÓGICA DE EXTRACCIÓN ROBUSTA ---
        let rawData = [];
        if (Array.isArray(response.data)) {
          rawData = response.data;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          rawData = response.data.data;
        } else if (response.data?.boosts && Array.isArray(response.data.boosts)) {
          rawData = response.data.boosts;
        }

        const validServices = rawData
          .map(s => {
            const item = s._doc || s; // Maneja si Mongoose devuelve el wrapper _doc
            const id = item._id || item.id;
            return id ? { ...item, _id: id } : null;
          })
          .filter(s => s !== null && s.isActive !== false);

        if (rawData.length > 0 && validServices.length === 0) {
          console.error("⚠️ Estructura de datos incompatible:", rawData[0]);
          toast.error("Error de formato en los datos recibidos");
        }

        setServices(validServices);
      } catch (err) {
        console.error('❌ Error fetching services:', err);
        setError(t('common.error'));
        toast.error(t('common.error'));
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, [t]);

  // Filtrado combinado: Juego + Categoría + Buscador
  const filteredServices = useMemo(() => {
    return services.filter(service => {
      const matchesGame = !selectedGame || service.game === selectedGame;
      const matchesCategory = activeCategory === 'all' || service.category === activeCategory;
      const matchesSearch = !searchTerm || 
        service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        service.description?.toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesGame && matchesCategory && matchesSearch;
    });
  }, [services, selectedGame, activeCategory, searchTerm]);

  if (error) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">{error}</h2>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-blue-600 rounded-lg hover:bg-blue-500"
          >
            {t('common.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      <SEO 
        title={t('services.title')}
        description={t('services.description')}
      />
      <BreadcrumbSchema />

      {/* Header & Filtros */}
      <div className="container mx-auto px-4 pt-24">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            {t('services.title')}
          </h1>
          <p className="text-gray-400 max-w-2xl">
            {t('services.subtitle')}
          </p>
        </div>

        {/* Barra de Búsqueda y Filtros Rápidos */}
        <div className="space-y-6 mb-10">
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder={t('common.search')}
              className="flex-1 bg-gray-900/50 border border-gray-800 rounded-xl px-6 py-3 focus:outline-none focus:border-blue-500 transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            
            <select 
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
              className="bg-gray-900/50 border border-gray-800 rounded-xl px-6 py-3 focus:outline-none focus:border-blue-500"
            >
              <option value="">{t('servicesPage.filters.allGames')}</option>
              {GAMES.map(game => (
                <option key={game} value={game}>{game}</option>
              ))}
            </select>
          </div>

          {/* Categorías (Pills) */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === 'all' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-gray-900 text-gray-400 hover:bg-gray-800'
              }`}
            >
              {t('common.all')}
            </button>
            {Object.entries(SERVICE_CATEGORIES).map(([key, value]) => (
              <button
                key={key}
                onClick={() => setActiveCategory(key)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                  activeCategory === key ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-gray-900 text-gray-400 hover:bg-gray-800'
                }`}
              >
                {t(`categories.${key}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de Servicios */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : (
          <>
            {filteredServices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredServices.map(service => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-gray-900/20 rounded-3xl border border-dashed border-gray-800">
                <p className="text-gray-500 text-lg">{t('common.noResults')}</p>
                <button 
                  onClick={() => { setSelectedGame(''); setSearchTerm(''); setActiveCategory('all'); }}
                  className="mt-4 text-blue-400 hover:underline"
                >
                  {t('common.clearFilters')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ServicesPage;