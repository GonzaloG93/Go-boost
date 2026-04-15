// components/admin/StatsCards.jsx - VERSIÓN MEJORADA CON PROFIT
import React from 'react';

const StatsCards = ({ stats }) => {
  // Calcular métricas financieras
  const netProfit = stats.netProfit || (stats.totalRevenue * 0.7);
  const profitMargin = stats.profitMargin || (stats.totalRevenue > 0 ? (netProfit / stats.totalRevenue) * 100 : 0);
  const completionRate = stats.totalOrders > 0 ? Math.round((stats.completedOrders / stats.totalOrders) * 100) : 0;

  const cards = [
    {
      title: 'Ingresos Totales',
      value: `$${(stats.totalRevenue || 0).toLocaleString()}`,
      icon: '💰',
      color: 'bg-gradient-to-r from-green-500 to-emerald-500',
      description: 'Ingresos brutos generados',
      trend: '+12%',
      format: 'currency'
    },
    {
      title: 'Profit Neto',
      value: `$${netProfit.toFixed(0)}`,
      icon: '💹',
      color: 'bg-gradient-to-r from-emerald-500 to-teal-500',
      description: `Margen: ${profitMargin.toFixed(1)}%`,
      trend: '+8%',
      format: 'currency'
    },
    {
      title: 'Órdenes Totales',
      value: (stats.totalOrders || 0).toLocaleString(),
      icon: '📦',
      color: 'bg-gradient-to-r from-blue-500 to-cyan-500',
      description: `${stats.completedOrders || 0} completadas`,
      trend: '+5%',
      format: 'number'
    },
    {
      title: 'Órdenes Pendientes',
      value: (stats.pendingOrders || 0).toLocaleString(),
      icon: '⏳',
      color: 'bg-gradient-to-r from-amber-500 to-orange-500',
      description: 'Necesitan atención',
      trend: '-2%',
      format: 'number'
    },
    {
      title: 'Usuarios Totales',
      value: (stats.totalUsers || 0).toLocaleString(),
      icon: '👥',
      color: 'bg-gradient-to-r from-purple-500 to-indigo-500',
      description: 'Clientes registrados',
      trend: '+15%',
      format: 'number'
    },
    {
      title: 'Tasa de Completación',
      value: `${completionRate}%`,
      icon: '✅',
      color: 'bg-gradient-to-r from-teal-500 to-green-500',
      description: 'Éxito en órdenes',
      trend: '+2%',
      format: 'percentage'
    }
  ];

  const getTrendColor = (trend) => {
    if (trend.startsWith('+')) return 'text-green-600 bg-green-100';
    if (trend.startsWith('-')) return 'text-red-600 bg-red-100';
    return 'text-gray-600 bg-gray-100';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
      {cards.map((card, index) => (
        <div 
          key={index} 
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl ${card.color} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
              <span className="text-2xl text-white">{card.icon}</span>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getTrendColor(card.trend)}`}>
              {card.trend}
            </span>
          </div>
          
          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
              {card.title}
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {card.value}
            </p>
            <p className="text-xs text-gray-500">
              {card.description}
            </p>
          </div>

          {/* Progress bar for completion rate */}
          {card.format === 'percentage' && (
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-teal-500 to-green-500 h-2 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${completionRate}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Mini chart for financial metrics */}
          {(card.format === 'currency' && card.title.includes('Profit')) && (
            <div className="mt-3 flex items-center space-x-1">
              {[30, 45, 60, 75, 90, 85, 70].map((height, i) => (
                <div
                  key={i}
                  className="w-1 bg-gradient-to-t from-emerald-400 to-emerald-600 rounded-t"
                  style={{ height: `${height}%` }}
                ></div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default StatsCards;