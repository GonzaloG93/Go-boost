// src/i18n/index.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslations from './translations/en.json';
import esTranslations from './translations/es.json';
import ptTranslations from './translations/pt.json';
import ruTranslations from './translations/ru.json';

// Configuración SEO
export const seoConfig = {
  en: { htmlLang: 'en', hreflang: 'en-US', country: 'US' },
  es: { htmlLang: 'es', hreflang: 'es-ES', country: 'ES' },
  pt: { htmlLang: 'pt', hreflang: 'pt-BR', country: 'BR' },
  ru: { htmlLang: 'ru', hreflang: 'ru-RU', country: 'RU' }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      es: { translation: esTranslations },
      pt: { translation: ptTranslations },
      ru: { translation: ruTranslations }
    },
    lng: 'es', // Idioma por defecto
    fallbackLng: 'en',
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    },
    interpolation: {
      escapeValue: false
    }
  });

// Actualizar HTML lang
i18n.on('languageChanged', (lng) => {
  const config = seoConfig[lng] || seoConfig.es;
  document.documentElement.lang = config.htmlLang;
});

export default i18n;