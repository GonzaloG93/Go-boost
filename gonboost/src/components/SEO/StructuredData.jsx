import React from 'react';

export const OrganizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  'name': 'GonBoost',
  'url': 'https://gonboost.com',
  'logo': 'https://gonboost.com/images/logo.png',
  'description': 'Professional boosting services for gamers. Improve your rank in Diablo, WoW, PoE and more.',
  'address': {
    '@type': 'PostalAddress',
    'addressCountry': 'US'
  },
  'contactPoint': {
    '@type': 'ContactPoint',
    'contactType': 'customer service',
    'email': 'gonboosting@gonboost.com',
    'availableLanguage': ['English', 'Spanish']
  },
  'sameAs': [
    'https://discord.gg/gonboost',
    'https://facebook.com/gonboost'
  ]
});

export const WebSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  'name': 'GonBoost',
  'url': 'https://gonboost.com',
  'potentialAction': {
    '@type': 'SearchAction',
    'target': {
      '@type': 'EntryPoint',
      'urlTemplate': 'https://gonboost.com/services?search={search_term_string}'
    },
    'query-input': 'required name=search_term_string'
  }
});

export const ServiceSchema = ({ service, slug }) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  'name': service.name,
  'description': service.description,
  'provider': {
    '@type': 'Organization',
    'name': 'GonBoost',
    'url': 'https://gonboost.com'
  },
  'areaServed': 'Worldwide',
  'serviceType': `${service.game} Boosting`,
  'category': service.game,
  'url': `https://gonboost.com/service/${slug}`,
  'image': service.image || 'https://gonboost.com/images/default-service.jpg',
  'offers': {
    '@type': 'Offer',
    'price': service.basePrice || service.price,
    'priceCurrency': 'USD',
    'availability': 'https://schema.org/InStock',
    'url': `https://gonboost.com/service/${slug}`
  },
  'aggregateRating': {
    '@type': 'AggregateRating',
    'ratingValue': '4.9',
    'reviewCount': '52000'
  }
});

export const BreadcrumbSchema = ({ items }) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  'itemListElement': items.map((item, index) => ({
    '@type': 'ListItem',
    'position': index + 1,
    'name': item.name,
    'item': item.url
  }))
});

export const FAQSchema = ({ questions }) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  'mainEntity': questions.map(q => ({
    '@type': 'Question',
    'name': q.question,
    'acceptedAnswer': {
      '@type': 'Answer',
      'text': q.answer
    }
  }))
});

const StructuredData = ({ data }) => {
  return (
    <script type="application/ld+json">
      {JSON.stringify(data)}
    </script>
  );
};

export default StructuredData;