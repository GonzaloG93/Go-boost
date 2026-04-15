// frontend/src/components/admin/ServicesManagement.jsx - VERSIÓN CON CUSTOM_BUILD

import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../utils/axiosConfig';
import { useSocket } from '../../context/SocketContext';
import { toast } from 'react-toastify';
import { 
  GAMES, GAME_SPECIFIC_SERVICES, ALL_SERVICE_TYPES, 
  formatServiceType, categorizeService, SERVICE_CATEGORIES, getServiceTypesForGame 
} from '../../config/gamesConfig';

const ServicesManagement = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ game: '', category: '', serviceType: '' });
  
  const { socket, isConnected, isInitialized } = useSocket();

  const games = GAMES;
  const allServiceTypes = ALL_SERVICE_TYPES;

  const serviceCategories = [
    { value: 'all', label: 'Todos', icon: '🔍' },
    ...SERVICE_CATEGORIES.filter(cat => cat.id !== 'all').map(cat => ({
      value: cat.id, label: cat.name, icon: cat.icon
    }))
  ];

  const getFilteredServiceTypes = (game) => {
    if (!game) return allServiceTypes;
    return getServiceTypesForGame(game);
  };

  const getServiceTypeOptions = (game) => {
    const filteredTypes = getFilteredServiceTypes(game);
    return filteredTypes.map(type => ({ value: type, label: formatServiceType(type) }));
  };

  // ✅ PRECIOS POR DEFECTO - INCLUYE CUSTOM_BUILD
  const getDefaultPriceForType = (serviceType) => {
    const defaults = {
      'builds_starter': 30, 'builds_ancestral': 50, 'builds_mythic': 150, 'builds_tormented': 200,
      'custom_build': 80,  // ✅ AGREGADO
      'd4_starter_pack': 60, 'd4_endgame_pack': 300,
      'd3_starter_pack': 45, 'd3_endgame_pack': 95,
      'd2_starter_pack': 40, 'd2_endgame_pack': 90,
      'immortal_starter_pack': 60, 'immortal_endgame_pack': 300,
      'wow_starter_pack': 50, 'wow_endgame_pack': 110,
      'classic_starter_pack': 45, 'classic_endgame_pack': 100,
      'poe_starter_pack': 60, 'poe_endgame_pack': 300,
      'poe2_starter_pack': 60, 'poe2_endgame_pack': 300,
      'dune_starter_pack': 50, 'dune_endgame_pack': 120,
      'last_epoch_starter_pack': 45, 'last_epoch_endgame_pack': 100,
      'poe_starter_build': 45, 'poe_endgame_build': 120,
      'poe2_starter_build': 50, 'poe2_endgame_build': 130,
      'builds': 60, 'powerleveling': 35, 'leveling': 25, 'coaching': 40,
      'boss_killing': 45, 'uber_services': 65, 'mythic_plus': 75, 'raiding': 90,
      'currency_farming': 30, 'gold_farming': 25, 'item_farming': 28,
      'pvp_boost': 55, 'arena': 50, 'placement': 45, 'wins': 40
    };
    return defaults[serviceType] || 35;
  };

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get('/boosts/debug/all');
      setServices(response.data.allServices || []);
    } catch (error) {
      console.error('❌ Error fetching services:', error);
      setError('Error al cargar servicios: ' + (error.response?.data?.message || error.message));
      toast.error('Error al cargar servicios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  useEffect(() => {
    if (!socket || !isInitialized) return;
    const handleServiceUpdated = (data) => {
      setServices(prev => prev.map(service => service._id === data.serviceId || service._id === data._id ? { ...service, ...data } : service));
      toast.info('Servicio actualizado');
    };
    const handleServiceCreated = (data) => {
      setServices(prev => [data, ...prev]);
      toast.success('Servicio creado');
    };
    const handleServiceDeleted = (data) => {
      setServices(prev => prev.filter(service => service._id !== data.serviceId));
      toast.warning('Servicio eliminado');
    };
    socket.on('service_updated_broadcast', handleServiceUpdated);
    socket.on('service_created_broadcast', handleServiceCreated);
    socket.on('service_deleted_broadcast', handleServiceDeleted);
    if (isConnected) socket.emit('subscribe_services');
    return () => {
      socket.off('service_updated_broadcast', handleServiceUpdated);
      socket.off('service_created_broadcast', handleServiceCreated);
      socket.off('service_deleted_broadcast', handleServiceDeleted);
      if (isConnected) socket.emit('unsubscribe_services');
    };
  }, [socket, isConnected, isInitialized]);

  const filteredServices = services.filter(service => {
    if (filters.game && service.game !== filters.game) return false;
    if (filters.category && filters.category !== 'all') {
      const serviceCategory = service.category || categorizeService(service.serviceType);
      if (serviceCategory !== filters.category) return false;
    }
    if (filters.serviceType && service.serviceType !== filters.serviceType) return false;
    return true;
  });

  const handleSaveService = async (serviceData) => {
    try {
      setSaving(true);
      setError(null);
      
      const isVariableLeveling = serviceData.serviceType === 'variable_leveling';
      const noPriceRequired = isVariableLeveling;
      const autoCategory = categorizeService(serviceData.serviceType);
      
      const backendData = {
        name: serviceData.name?.trim() || '',
        description: serviceData.description?.trim() || '',
        game: serviceData.game,
        serviceType: serviceData.serviceType,
        category: autoCategory,
        estimatedTime: serviceData.estimatedTime?.trim() || '2-3 días',
        available: serviceData.status === 'active',
        isActive: serviceData.status === 'active',
        features: Array.isArray(serviceData.features) ? serviceData.features : ['Booster profesional', 'Soporte 24/7', 'Pago seguro', 'Seguimiento en vivo'],
        variables: {
          hasHours: serviceData.serviceType === 'coaching',
          hasWins: serviceData.serviceType === 'wins',
          hasMatches: ['placement', 'arena'].includes(serviceData.serviceType),
          hasLevels: ['leveling', 'powerleveling', 'variable_leveling', 'paragon_leveling'].includes(serviceData.serviceType),
          hasFocusAreas: serviceData.serviceType === 'coaching',
          hasBuildSelection: serviceData.serviceType?.includes('build') || serviceData.serviceType?.includes('_pack') || serviceData.serviceType === 'custom_build',
          hasBundleSelection: serviceData.serviceType?.startsWith('bundle_')
        }
      };

      if (!noPriceRequired) {
        const priceValue = parseFloat(serviceData.price);
        if (!serviceData.price || isNaN(priceValue) || priceValue <= 0) {
          const defaultPrice = getDefaultPriceForType(serviceData.serviceType);
          backendData.basePrice = defaultPrice;
          console.log(`💰 Asignando precio por defecto para ${serviceData.serviceType}: $${defaultPrice}`);
        } else {
          backendData.basePrice = priceValue;
        }
      }

      if (editingService) {
        const updateData = { ...backendData };
        delete updateData._id; delete updateData.createdAt; delete updateData.updatedAt; delete updateData.__v;
        await axios.put(`/boosts/${editingService._id}`, updateData);
        toast.success('Servicio actualizado correctamente');
      } else {
        await axios.post('/boosts', backendData);
        toast.success('Servicio creado correctamente');
      }

      await fetchServices();
      setShowCreateModal(false);
      setEditingService(null);
      
    } catch (error) {
      console.error('❌ Error saving service:', error);
      let errorMessage = error.response?.data?.message || error.message;
      setError(`Error al guardar servicio: ${errorMessage}`);
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (serviceId, currentAvailable) => {
    try {
      const newAvailable = !currentAvailable;
      await axios.put(`/boosts/${serviceId}`, { available: newAvailable, isActive: newAvailable });
      setServices(prev => prev.map(service => service._id === serviceId ? { ...service, available: newAvailable, isActive: newAvailable } : service));
      toast.success(`Servicio ${newAvailable ? 'activado' : 'desactivado'}`);
    } catch (error) {
      console.error('❌ Error updating service status:', error);
      toast.error('Error al cambiar el estado del servicio');
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('¿Estás seguro de eliminar este servicio?')) return;
    try {
      await axios.delete(`/boosts/${serviceId}`);
      setServices(prev => prev.filter(service => service._id !== serviceId));
      toast.success('Servicio eliminado');
    } catch (error) {
      console.error('❌ Error deleting service:', error);
      toast.error('Error al eliminar el servicio');
    }
  };

  const getStatusBadge = (available) => (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
      {available ? '✅ Activo' : '⏸️ Inactivo'}
    </span>
  );

  const getCategoryBadge = (category) => {
    const categoryMap = {
      leveling: { color: 'bg-green-100 text-green-800', label: 'Leveling', icon: '📈' },
      builds: { color: 'bg-purple-100 text-purple-800', label: 'Builds', icon: '⚙️' },
      bundles: { color: 'bg-indigo-100 text-indigo-800', label: 'Bundles', icon: '📦' },
      content: { color: 'bg-blue-100 text-blue-800', label: 'PvE Content', icon: '🏆' },
      pvp: { color: 'bg-red-100 text-red-800', label: 'PvP', icon: '⚔️' },
      farming: { color: 'bg-yellow-100 text-yellow-800', label: 'Farming', icon: '💰' },
      coaching: { color: 'bg-orange-100 text-orange-800', label: 'Coaching', icon: '👨‍🏫' },
      competitive: { color: 'bg-amber-100 text-amber-800', label: 'Competitivo', icon: '🎮' }
    };
    const config = categoryMap[category] || { color: 'bg-gray-100 text-gray-800', label: category || 'Otro', icon: '🔧' };
    return <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>{config.icon} {config.label}</span>;
  };

  const getServicePrice = (service) => service.basePrice || service.price || 0;

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;

  return (
    <div className="p-6">
      <div className={`flex items-center justify-between mb-6 p-4 rounded-lg ${!isInitialized ? 'bg-blue-50' : isConnected ? 'bg-green-50' : 'bg-yellow-50'}`}>
        <div className="flex items-center">
          <div className={`w-3 h-3 rounded-full mr-3 ${!isInitialized ? 'bg-blue-500' : isConnected ? 'bg-green-500' : 'bg-yellow-500'}`} />
          <span className="text-sm font-medium">{!isInitialized ? 'Conectando...' : isConnected ? '🟢 Sincronización activa' : '🟡 Modo offline'}</span>
        </div>
        <span className="text-xs bg-white px-3 py-1 rounded-full border">{services.length} servicios</span>
      </div>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Gestión de Servicios</h1>
          <p className="text-gray-600 mt-2">Administra todos los servicios de boosting</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium flex items-center">
          <span className="text-xl mr-2">+</span> Nuevo Servicio
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border"><p className="text-sm text-gray-600">Total</p><p className="text-2xl font-bold">{services.length}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-6 border"><p className="text-sm text-gray-600">Activos</p><p className="text-2xl font-bold">{services.filter(s => s.available).length}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-6 border"><p className="text-sm text-gray-600">Packs</p><p className="text-2xl font-bold">{services.filter(s => s.serviceType?.includes('_pack')).length}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-6 border"><p className="text-sm text-gray-600">Builds</p><p className="text-2xl font-bold">{services.filter(s => s.serviceType?.includes('build') || s.serviceType === 'custom_build').length}</p></div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Filtrar Servicios</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select value={filters.game} onChange={(e) => setFilters({ ...filters, game: e.target.value, serviceType: '' })} className="border rounded-lg px-4 py-3">
            <option value="">Todos los juegos</option>
            {games.map(game => <option key={game} value={game}>{game}</option>)}
          </select>
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="border rounded-lg px-4 py-3">
            {serviceCategories.map(cat => <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>)}
          </select>
          <select value={filters.serviceType} onChange={(e) => setFilters({ ...filters, serviceType: e.target.value })} className="border rounded-lg px-4 py-3" disabled={!filters.game}>
            <option value={filters.game ? "Todos los servicios" : "Selecciona un juego"}>{filters.game ? "Todos los servicios" : "Selecciona un juego primero"}</option>
            {filters.game && getServiceTypeOptions(filters.game).map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredServices.map(service => (
          <div key={service._id} className="bg-white rounded-xl shadow-sm border overflow-hidden hover:shadow-lg">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold truncate">{service.name}</h3>
                {getServicePrice(service) > 0 && <span className="text-2xl font-bold text-blue-600">${getServicePrice(service)}</span>}
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {getStatusBadge(service.available)}
                {getCategoryBadge(service.category || categorizeService(service.serviceType))}
                {service.serviceType?.includes('_pack') && <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs">📦 Pack</span>}
                {service.serviceType === 'custom_build' && <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">🎨 Custom</span>}
              </div>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{service.description || 'Sin descripción'}</p>
              <div className="space-y-2 text-sm mb-4">
                <p className="flex"><span className="text-gray-500 w-20">Juego:</span><span className="font-medium">{service.game}</span></p>
                <p className="flex"><span className="text-gray-500 w-20">Tipo:</span><span>{formatServiceType(service.serviceType)}</span></p>
              </div>
              <div className="flex justify-between pt-4 border-t">
                <button onClick={() => setEditingService(service)} className="text-blue-600 hover:text-blue-800 text-sm">✏️ Editar</button>
                <button onClick={() => handleToggleStatus(service._id, service.available)} className={`text-sm ${service.available ? 'text-red-600' : 'text-green-600'}`}>
                  {service.available ? '⏸️ Desactivar' : '▶️ Activar'}
                </button>
                <button onClick={() => handleDeleteService(service._id)} className="text-red-600 hover:text-red-800 text-sm">🗑️ Eliminar</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(showCreateModal || editingService) && (
        <ServiceModal 
          service={editingService} onSave={handleSaveService} 
          onClose={() => { setShowCreateModal(false); setEditingService(null); }} 
          loading={saving} games={games} 
          getServiceTypeOptions={getServiceTypeOptions} formatServiceType={formatServiceType}
          getDefaultPriceForType={getDefaultPriceForType}
        />
      )}
    </div>
  );
};

const ServiceModal = ({ service, onSave, onClose, loading, games, getServiceTypeOptions, formatServiceType, getDefaultPriceForType }) => {
  const [formData, setFormData] = useState({
    name: service?.name || '', description: service?.description || '',
    price: service?.basePrice || service?.price || '', estimatedTime: service?.estimatedTime || '2-3 días',
    game: service?.game || '', serviceType: service?.serviceType || '',
    status: service?.available ? 'active' : 'inactive'
  });
  const [errors, setErrors] = useState({});
  const [descriptionLength, setDescriptionLength] = useState(formData.description.length);

  useEffect(() => {
    if (formData.serviceType && !service) {
      const suggestedPrice = getDefaultPriceForType(formData.serviceType);
      if (suggestedPrice > 0 && (!formData.price || formData.price === '')) {
        setFormData(prev => ({ ...prev, price: suggestedPrice }));
      }
    }
  }, [formData.serviceType, service, getDefaultPriceForType]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    const noPriceRequired = formData.serviceType === 'variable_leveling';
    if (!formData.name.trim()) newErrors.name = 'Nombre requerido';
    if (!formData.description.trim() || formData.description.length < 10) newErrors.description = 'Descripción mínima 10 caracteres';
    if (!noPriceRequired) {
      const priceValue = parseFloat(formData.price);
      if (!formData.price || isNaN(priceValue) || priceValue <= 0) newErrors.price = 'Precio válido requerido';
    }
    if (!formData.estimatedTime.trim()) newErrors.estimatedTime = 'Tiempo estimado requerido';
    if (!formData.game) newErrors.game = 'Selecciona un juego';
    if (!formData.serviceType) newErrors.serviceType = 'Selecciona un tipo de servicio';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    onSave(formData);
  };

  const availableServiceTypes = formData.game ? getServiceTypeOptions(formData.game) : [];
  const isPriceRequired = formData.serviceType !== 'variable_leveling';
  const suggestedPrice = getDefaultPriceForType(formData.serviceType);

  const getPriceHelpText = () => {
    if (formData.serviceType === 'variable_leveling') return 'El precio se calculará dinámicamente según niveles';
    if (formData.serviceType?.includes('_pack')) {
      if (formData.serviceType?.includes('endgame')) return 'Precio sugerido: $300 para Endgame Pack';
      return 'Precio sugerido: $60 para Starter Pack';
    }
    if (formData.serviceType === 'custom_build') return 'Precio configurable para build personalizada';
    if (formData.serviceType?.includes('build')) return 'Precio de la build';
    return 'Precio fijo del servicio';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold">{service ? 'Editar Servicio' : 'Crear Nuevo Servicio'}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl" disabled={loading}>×</button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombre <span className="text-red-500">*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className={`w-full border rounded-lg px-4 py-2 ${errors.name ? 'border-red-300' : 'border-gray-300'}`} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Juego <span className="text-red-500">*</span></label>
                <select value={formData.game} onChange={(e) => setFormData({...formData, game: e.target.value, serviceType: ''})} className={`w-full border rounded-lg px-4 py-2 ${errors.game ? 'border-red-300' : 'border-gray-300'}`}>
                  <option value="">Seleccionar juego</option>
                  {games.map(game => <option key={game} value={game}>{game}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descripción <span className="text-red-500">*</span></label>
              <textarea value={formData.description} onChange={(e) => { setFormData({...formData, description: e.target.value}); setDescriptionLength(e.target.value.length); }} rows="4" className={`w-full border rounded-lg px-4 py-2 ${errors.description ? 'border-red-300' : 'border-gray-300'}`} />
              <p className={`text-xs mt-1 ${descriptionLength < 10 ? 'text-red-500' : 'text-green-500'}`}>{descriptionLength}/500</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{isPriceRequired ? <span>Precio ($) <span className="text-red-500">*</span></span> : 'Precio (opcional)'}</label>
                <input type="number" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} className={`w-full border rounded-lg px-4 py-2 ${errors.price ? 'border-red-300' : 'border-gray-300'}`} min="0" step="0.01" />
                <p className="text-xs text-gray-500 mt-1">{getPriceHelpText()}{suggestedPrice > 0 && !formData.price && <span className="block text-blue-600">Sugerido: ${suggestedPrice}</span>}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tiempo <span className="text-red-500">*</span></label>
                <input type="text" value={formData.estimatedTime} onChange={(e) => setFormData({...formData, estimatedTime: e.target.value})} className={`w-full border rounded-lg px-4 py-2 ${errors.estimatedTime ? 'border-red-300' : 'border-gray-300'}`} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estado</label>
                <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full border rounded-lg px-4 py-2">
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tipo de Servicio <span className="text-red-500">*</span></label>
              <select value={formData.serviceType} onChange={(e) => setFormData({...formData, serviceType: e.target.value})} className={`w-full border rounded-lg px-4 py-2 ${errors.serviceType ? 'border-red-300' : 'border-gray-300'}`} disabled={!formData.game}>
                <option value="">{formData.game ? 'Selecciona tipo' : 'Primero selecciona un juego'}</option>
                {availableServiceTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
            </div>
            <div className="flex justify-end space-x-3 pt-5 border-t">
              <button type="button" onClick={onClose} className="px-6 py-2 text-gray-600" disabled={loading}>Cancelar</button>
              <button type="submit" disabled={loading || !formData.game || !formData.serviceType || descriptionLength < 10} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50">
                {loading ? 'Guardando...' : (service ? 'Actualizar' : 'Crear Servicio')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ServicesManagement;