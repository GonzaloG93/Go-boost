// server/routes/seo.js - RUTAS ESPECÍFICAS PARA SEO
import express from 'express';
import BoostService from '../models/BoostService.js';

const router = express.Router();

// ✅ ENDPOINT PARA META TAGS DINÁMICOS (SSR)
router.get('/meta/:pageType', async (req, res) => {
  try {
    const { pageType } = req.params;
    const { serviceId, game } = req.query;

    console.log('🔍 Solicitando meta tags para:', pageType, { serviceId, game });

    const baseUrl = process.env.BASE_URL || 'http://localhost:8081';
    const defaultMeta = {
      title: 'GonBoost - Servicios Profesionales de Boosting para Videojuegos',
      description: 'Mejora tu ranking en Valorant, League of Legends y más. Servicios de boosting profesionales, seguros y confiables.',
      keywords: 'boosting, valorant, league of legends, elo boost, ranking, gaming',
      canonical: baseUrl,
      ogImage: `${baseUrl}/images/og-gonboost.jpg`
    };

    let meta = { ...defaultMeta };

    switch (pageType) {
      case 'home':
        meta = {
          ...defaultMeta,
          title: 'GonBoost - Boosting Profesional para Valorant y LoL',
          description: 'Servicios premium de boosting para Valorant, League of Legends. Jugadores profesionales te ayudan a subir de rank seguro y rápido.'
        };
        break;

      case 'valorant':
        meta = {
          title: 'Boosting Valorant - Servicios Profesionales | GonBoost',
          description: 'Mejora tu ranking en Valorant con nuestros servicios de boosting. De Iron a Radiant con jugadores profesionales.',
          keywords: 'boosting valorant, elo boost valorant, subir rank valorant, radiant boost',
          canonical: `${baseUrl}/boosting-valorant`,
          ogImage: `${baseUrl}/images/og-valorant.jpg`
        };
        break;

      case 'lol':
        meta = {
          title: 'Boosting League of Legends - Elo Boost Profesional | GonBoost',
          description: 'Servicios de boosting para League of Legends. Sube de rank con jugadores profesionales y alcanza Challenger.',
          keywords: 'boosting lol, elo boost league of legends, subir rank lol, challenger boost',
          canonical: `${baseUrl}/boosting-lol`,
          ogImage: `${baseUrl}/images/og-lol.jpg`
        };
        break;

      case 'service':
        if (serviceId) {
          try {
            const service = await BoostService.findById(serviceId);
            if (service) {
              meta = {
                title: `${service.name} - GonBoost`,
                description: `${service.description}. Precio: $${service.basePrice}. Tiempo estimado: ${service.estimatedTime}.`,
                keywords: `${service.game.toLowerCase()}, ${service.serviceType.toLowerCase()}, boosting, ${service.game} boost`,
                canonical: `${baseUrl}/servicio/${serviceId}`,
                ogImage: `${baseUrl}/images/og-${service.game.toLowerCase()}.jpg`
              };
            }
          } catch (error) {
            console.error('Error buscando servicio:', error);
          }
        }
        break;

      default:
        break;
    }

    console.log('✅ Meta tags generados:', meta.title);

    res.json({
      success: true,
      meta
    });

  } catch (error) {
    console.error('❌ Error generando meta tags:', error);
    res.status(500).json({
      success: false,
      message: 'Error generando meta tags'
    });
  }
});

// ✅ ENDPOINT PARA SCHEMA.ORG MARKUP (JSON-LD)
router.get('/structured-data/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const baseUrl = process.env.BASE_URL || 'http://localhost:8081';

    console.log('🔍 Solicitando structured data para:', type);

    let structuredData = {};

    switch (type) {
      case 'organization':
        structuredData = {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "GonBoost",
          "description": "Servicios profesionales de boosting para videojuegos",
          "url": baseUrl,
          "logo": `${baseUrl}/images/logo.png`,
          "sameAs": [
            "https://twitter.com/gonboost",
            "https://discord.gg/gonboost"
          ],
          "contactPoint": {
            "@type": "ContactPoint",
            "email": "support@gonboost.com",
            "contactType": "customer service",
            "availableLanguage": ["Spanish", "English"]
          },
          "areaServed": "Worldwide"
        };
        break;

      case 'service':
        structuredData = {
          "@context": "https://schema.org",
          "@type": "Service",
          "name": "Game Boosting Service",
          "description": "Professional video game ranking boosting services",
          "provider": {
            "@type": "Organization",
            "name": "GonBoost"
          },
          "areaServed": "Worldwide",
          "serviceType": "Video game boosting",
          "category": "VideoGameService"
        };
        break;

      case 'website':
        structuredData = {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "GonBoost",
          "url": baseUrl,
          "description": "Professional game boosting services for Valorant, League of Legends and more",
          "potentialAction": {
            "@type": "SearchAction",
            "target": `${baseUrl}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string"
          }
        };
        break;

      default:
        structuredData = {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "GonBoost",
          "url": baseUrl
        };
    }

    console.log('✅ Structured data generado para:', type);

    res.json({
      success: true,
      structuredData
    });

  } catch (error) {
    console.error('❌ Error generando structured data:', error);
    res.status(500).json({
      success: false,
      message: 'Error generando structured data'
    });
  }
});

// ✅ ENDPOINT PARA VERIFICACIÓN DE SEO (ANALYTICS INTERNOS)
router.get('/analytics/internal', async (req, res) => {
  try {
    console.log('📊 Solicitando analytics SEO internos');

    // Estadísticas básicas para SEO
    const totalServices = await BoostService.countDocuments({ available: true });
    const servicesByGame = await BoostService.aggregate([
      { $match: { available: true } },
      { $group: { _id: '$game', count: { $sum: 1 } } }
    ]);

    const seoStats = {
      totalServices,
      servicesByGame,
      indexedPages: [
        '/',
        '/boosting-valorant',
        '/boosting-lol', 
        '/precios',
        '/contacto'
      ],
      lastCrawled: new Date().toISOString(),
      timestamp: new Date().toISOString()
    };

    console.log('✅ Analytics generados:', { totalServices, games: servicesByGame.length });

    res.json({
      success: true,
      seoStats
    });

  } catch (error) {
    console.error('❌ Error generando SEO analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error generando SEO analytics'
    });
  }
});

// ✅ ENDPOINT DE PRUEBA PARA VERIFICAR QUE LAS RUTAS FUNCIONAN
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: '✅ Rutas SEO funcionando correctamente',
    timestamp: new Date().toISOString(),
    availableEndpoints: {
      meta: 'GET /api/seo/meta/:pageType',
      structuredData: 'GET /api/seo/structured-data/:type',
      analytics: 'GET /api/seo/analytics/internal',
      test: 'GET /api/seo/test'
    }
  });
});

export default router;