import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Componente para Google Analytics 4
 */
const Analytics = () => {
  const location = useLocation();
  const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_ID || 'G-XXXXXXXXXX';
  const GTM_ID = import.meta.env.VITE_GTM_ID || 'GTM-XXXXXXX';

  useEffect(() => {
    // Enviar pageview a GA4
    if (window.gtag) {
      window.gtag('config', GA_MEASUREMENT_ID, {
        page_title: document.title,
        page_location: window.location.href,
        page_path: location.pathname
      });
    }
    
    // Enviar a GTM
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'pageview',
        page: {
          title: document.title,
          url: window.location.href,
          path: location.pathname
        }
      });
    }
  }, [location, GA_MEASUREMENT_ID]);

  const gaScript = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${GA_MEASUREMENT_ID}', {
      send_page_view: true,
      cookie_flags: 'SameSite=None;Secure'
    });
  `;

  return (
    <>
      {/* Google Analytics 4 */}
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}></script>
      <script dangerouslySetInnerHTML={{ __html: gaScript }} />
      
      {/* Google Tag Manager */}
      <script dangerouslySetInnerHTML={{
        __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${GTM_ID}');`
      }} />
      
      {/* GTM noscript fallback */}
      <noscript>
        <iframe 
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0" 
          width="0" 
          style={{ display: 'none', visibility: 'hidden' }}
        />
      </noscript>
    </>
  );
};

export default Analytics;