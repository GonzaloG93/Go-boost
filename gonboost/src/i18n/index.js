// src/i18n/index.js - VERSIÓN FINAL CORREGIDA
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Importar traducciones (carga síncrona)
import enTranslations from './translations/en.json';
import esTranslations from './translations/es.json';
import ptTranslations from './translations/pt.json';
import ruTranslations from './translations/ru.json';
import deTranslations from './translations/de.json';
import frTranslations from './translations/fr.json';
import nlTranslations from './translations/nl.json';

// Configuración SEO por idioma
export const seoConfig = {
  en: { htmlLang: 'en', hreflang: 'en', country: 'US', urlPrefix: '' },
  es: { htmlLang: 'es', hreflang: 'es', country: 'ES', urlPrefix: '/es' },
  de: { htmlLang: 'de', hreflang: 'de', country: 'DE', urlPrefix: '/de' },
  fr: { htmlLang: 'fr', hreflang: 'fr', country: 'FR', urlPrefix: '/fr' },
  nl: { htmlLang: 'nl', hreflang: 'nl', country: 'NL', urlPrefix: '/nl' },
  pt: { htmlLang: 'pt', hreflang: 'pt', country: 'BR', urlPrefix: '/pt' },
  ru: { htmlLang: 'ru', hreflang: 'ru', country: 'RU', urlPrefix: '/ru' }
};

// Idiomas soportados
export const SUPPORTED_LANGUAGES = ['en', 'es', 'de', 'fr', 'nl', 'pt', 'ru'];
export const DEFAULT_LANGUAGE = 'en';

// Nombres de idiomas para mostrar
export const languageNames = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
  nl: 'Nederlands',
  pt: 'Português',
  ru: 'Русский'
};

// Banderas para cada idioma
export const languageFlags = {
  en: '🇺🇸',
  es: '🇪🇸',
  de: '🇩🇪',
  fr: '🇫🇷',
  nl: '🇳🇱',
  pt: '🇧🇷',
  ru: '🇷🇺'
};

// Inicializar i18n
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      es: { translation: esTranslations },
      de: { translation: deTranslations },
      fr: { translation: frTranslations },
      nl: { translation: nlTranslations },
      pt: { translation: ptTranslations },
      ru: { translation: ruTranslations }
    },
    lng: DEFAULT_LANGUAGE,
    fallbackLng: 'en',
    debug: import.meta.env.DEV,
    defaultNS: 'translation',
    ns: ['translation'],
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'preferredLanguage',
    },
    interpolation: {
      escapeValue: false
    },
    react: {
      useSuspense: false,
      bindI18n: 'languageChanged loaded',
    }
  });

// Listener para depuración
i18n.on('languageChanged', (lng) => {
  console.log(`🌐 Idioma cambiado a: ${lng} (${languageNames[lng]})`);
  console.log(`📦 Recursos para ${lng} cargados:`, i18n.hasResourceBundle(lng, 'translation'));
  document.documentElement.lang = seoConfig[lng]?.htmlLang || lng;
  localStorage.setItem('preferredLanguage', lng);
});

// Precargar todos los idiomas (opcional, pero útil)
export const preloadLanguages = async () => {
  const promises = SUPPORTED_LANGUAGES.map(lang => {
    if (!i18n.hasResourceBundle(lang, 'translation')) {
      return i18n.loadNamespaces(lang);
    }
    return Promise.resolve();
  });
  await Promise.all(promises);
  console.log('✅ Todos los idiomas precargados');
};

// Función helper para obtener la URL con el idioma correcto
export const getLocalizedUrl = (path, targetLang) => {
  if (!path) return '/';
  if (targetLang === 'en') {
    return path.replace(/^\/(es|de|fr|nl|pt|ru)(\/|$)/, '/');
  }
  const pathWithoutLang = path.replace(/^\/(es|en|de|fr|nl|pt|ru)(\/|$)/, '/');
  return `/${targetLang}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
};

// Función helper para obtener el idioma actual de la URL
export const getLanguageFromUrl = (pathname) => {
  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];
  return (firstSegment && SUPPORTED_LANGUAGES.includes(firstSegment)) ? firstSegment : 'en';
};

// Función para generar etiquetas hreflang
export const generateHreflangTags = (currentPath, baseUrl = 'https://gonboost.com') => {
  const tags = [];
  SUPPORTED_LANGUAGES.forEach(lang => {
    const url = lang === 'en'
      ? `${baseUrl}${currentPath.replace(/^\/(es|de|fr|nl|pt|ru)(\/|$)/, '/')}`
      : `${baseUrl}/${lang}${currentPath.replace(/^\/(es|en|de|fr|nl|pt|ru)(\/|$)/, '/')}`;
    tags.push({ lang, url: url.replace(/\/+/g, '/').replace(/\/$/, '') || `${baseUrl}/` });
  });
  const defaultUrl = `${baseUrl}${currentPath.replace(/^\/(es|de|fr|nl|pt|ru)(\/|$)/, '/')}`;
  tags.push({ lang: 'x-default', url: defaultUrl.replace(/\/+/g, '/').replace(/\/$/, '') || `${baseUrl}/` });
  return tags;
};

export default i18n;