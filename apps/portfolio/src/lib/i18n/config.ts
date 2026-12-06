export const locales = ['en', 'my'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
export const localeCookie = 'portfolio-locale';
export const languageNames: Record<Locale, string> = { en: 'English', my: 'မြန်မာ' };

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'my';
}

/** Only site-relative page links belong here; app and asset URLs stay unchanged. */
export function localizedPath(locale: Locale, path = '/'): string {
  const suffix = path === '/' ? '' : /^\/[#?]/.test(path) ? path.slice(1) : path;
  return `/${locale}${suffix}`;
}

export function switchLocalePath(pathname: string, locale: Locale): string {
  const segments = pathname.split('/');
  if (isLocale(segments[1])) segments.splice(1, 1);
  return localizedPath(locale, segments.join('/') || '/');
}
