'use client';

import { Languages } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import {
  getTranslator,
  isLocale,
  languageNames,
  localeCookie,
  locales,
  switchLocalePath,
  type Locale,
} from '@/lib/i18n';

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = getTranslator(locale);

  function changeLanguage(value: string) {
    if (!isLocale(value)) return;
    document.cookie = `${localeCookie}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    router.push(switchLocalePath(pathname, value) + window.location.search + window.location.hash, {
      scroll: false,
    });
  }

  return (
    <label className="language-switcher">
      <Languages size={17} aria-hidden="true" />
      <span className="sr-only">{t('common.language')}</span>
      <select value={locale} onChange={(event) => changeLanguage(event.target.value)}>
        {locales.map((language) => (
          <option value={language} lang={language} key={language}>
            {languageNames[language]}
          </option>
        ))}
      </select>
    </label>
  );
}
