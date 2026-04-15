import React from 'react';
import { Helmet } from 'react-helmet-async';

/**
 * Componente SEO para manejar meta tags dinámicos
 */
const SEO = ({
  title = 'GonBoost - Professional Boosting Services for Gamers',
  description = 'Improve your rank in Diablo, World of Warcraft, Path of Exile and more with our elite team of professional boosters.',
  canonical = '',
  ogImage = '/images/og/gonboost-og.jpg',
  ogType = 'website',
  schema = null,
  keywords = ['boosting', 'gaming', 'diablo', 'wow', 'poe', 'rank boost', 'professional boosters'],
  robots = 'index, follow',
  noIndex = false
}) => {
  const siteTitle = 'GonBoost';
  const fullTitle = title.includes(siteTitle) ? title : `${title} | ${siteTitle}`;
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://gonboost.com';
  const fullCanonical = canonical ? `${siteUrl}${canonical}` : siteUrl;
  const fullOgImage = ogImage.startsWith('http') ? ogImage : `${siteUrl}${ogImage}`;

  return (
    <Helmet>
      {/* Meta Tags Básicos */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords.join(', ')} />
      <meta name="robots" content={noIndex ? 'noindex, nofollow' : robots} />
      <link rel="canonical" href={fullCanonical} />
      
      {/* Idioma */}
      <html lang="en" />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={fullCanonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={fullOgImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content={siteTitle} />
      <meta property="og:locale" content="en_US" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={fullCanonical} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullOgImage} />
      <meta name="twitter:site" content="@gonboost" />

      {/* Schema.org */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}

      {/* Preconexiones para rendimiento */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
    </Helmet>
  );
};

export default SEO;