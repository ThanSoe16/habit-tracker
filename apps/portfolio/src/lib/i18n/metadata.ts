import type { Metadata } from 'next';
import { siteConfig } from '../site-config';
import { getTranslator, localizedPath, locales, type Locale } from './index';

export function getPageMetadata(locale: Locale, path = '/'): Metadata {
  const t = getTranslator(locale);
  const guide = path === '/guide';
  const title = t(guide ? 'metadata.guideTitle' : 'metadata.title');
  const description = t(guide ? 'metadata.guideDescription' : 'metadata.description');
  return {
    title,
    description,
    alternates: {
      canonical: localizedPath(locale, path),
      languages: {
        ...Object.fromEntries(locales.map((language) => [language, localizedPath(language, path)])),
        'x-default': localizedPath('en', path),
      },
    },
    openGraph: {
      type: 'website',
      locale: locale === 'my' ? 'my_MM' : 'en_US',
      alternateLocale: locale === 'my' ? 'en_US' : 'my_MM',
      siteName: siteConfig.name,
      title,
      description,
      url: localizedPath(locale, path),
      images: [
        { url: '/brand/cover.webp', width: 1536, height: 1024, alt: t('metadata.coverAlt') },
      ],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['/brand/cover.webp'] },
  };
}
