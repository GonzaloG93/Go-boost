// backend/routes/sitemap.js
import express from 'express';
import BoostService from '../models/BoostService.js';

const router = express.Router();

// ✅ Función helper para generar slug (igual que en frontend)
const generateSlug = (service) => {
  if (!service) return '';
  const name = service.name || '';
  const slug = name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
  return `${slug}-${service._id.slice(-6)}`;
};

router.get('/sitemap.xml', async (req, res) => {
  try {
    const services = await BoostService.find({ available: true, isActive: true });
    const baseUrl = process.env.FRONTEND_URL || 'https://gonboost.com';
    
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
    xml += '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';
    
    // Páginas estáticas
    const staticPages = [
      { url: '/', priority: '1.0', changefreq: 'daily' },
      { url: '/services', priority: '0.9', changefreq: 'daily' },
      { url: '/login', priority: '0.5', changefreq: 'monthly' },
      { url: '/register', priority: '0.5', changefreq: 'monthly' },
      { url: '/support', priority: '0.7', changefreq: 'weekly' },
      { url: '/terms', priority: '0.3', changefreq: 'yearly' },
      { url: '/privacy', priority: '0.3', changefreq: 'yearly' },
    ];
    
    staticPages.forEach(page => {
      xml += `  <url>\n`;
      xml += `    <loc>${baseUrl}${page.url}</loc>\n`;
      xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
      xml += `    <priority>${page.priority}</priority>\n`;
      xml += `  </url>\n`;
    });
    
    // Servicios dinámicos
    services.forEach(service => {
      const slug = generateSlug(service);
      const lastmod = service.updatedAt?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0];
      
      xml += `  <url>\n`;
      xml += `    <loc>${baseUrl}/service/${slug}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.9</priority>\n`;
      xml += `  </url>\n`;
    });
    
    xml += '</urlset>';
    
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('❌ Error generando sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

export default router;