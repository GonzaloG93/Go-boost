import React, { useState, useRef, useEffect } from 'react';

/**
 * Componente para lazy loading de imágenes optimizado para SEO
 */
const LazyImage = ({
  src,
  alt,
  width,
  height,
  className = '',
  placeholder = null,
  objectFit = 'cover',
  priority = false, // ✅ Para imágenes críticas (LCP)
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);

  const svgPlaceholder = `data:image/svg+xml;base64,${btoa(`
    <svg width="${width || 400}" height="${height || 300}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#374151" />
          <stop offset="100%" stop-color="#1f2937" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#grad)"/>
      <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="14" fill="#9ca3af" text-anchor="middle" dy=".3em">Loading...</text>
    </svg>
  `)}`;

  useEffect(() => {
    const currentRef = imgRef.current;
    if (!currentRef || priority) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.unobserve(currentRef);
        }
      },
      { rootMargin: '200px', threshold: 0.01 }
    );

    observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [priority]);

  const handleLoad = () => setIsLoaded(true);
  const handleError = () => {
    console.error(`Error loading image: ${src}`);
    setHasError(true);
    setIsLoaded(true);
  };

  const imageSource = hasError ? svgPlaceholder : (isInView ? src : svgPlaceholder);

  return (
    <div 
      ref={imgRef} 
      className={`lazy-image-container ${className} relative overflow-hidden bg-gray-800`}
    >
      <img
        src={imageSource}
        alt={alt}
        width={width}
        height={height}
        className={`w-full h-full transition-all duration-500 ${
          isLoaded && !hasError ? 'opacity-100 scale-100' : 'opacity-70 scale-105'
        } ${objectFit === 'cover' ? 'object-cover' : 'object-contain'}`}
        onLoad={handleLoad}
        onError={handleError}
        loading={priority ? 'eager' : 'lazy'}
        fetchpriority={priority ? 'high' : 'auto'}
        {...props}
      />
      
      {!isLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-700 to-gray-900 animate-pulse flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </div>
  );
};

export default LazyImage;