'use client';

import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { siteConfig } from '@/lib/site-config';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const links = [
    { href: '/#features', label: t('common.features') },
    { href: '/#how-it-works', label: t('common.howItWorks') },
    { href: '/guide', label: t('common.userGuide') },
    { href: '/#faq', label: t('common.faqs') },
    { href: '/#contact', label: t('common.contactUs') },
  ];

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        document.getElementById('navigation-toggle')?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link
          href={localizedPath(locale)}
          className="brand-link"
          aria-label={t('site-header.habitTrackerHome')}
          onClick={() => setMenuOpen(false)}
        >
          <Brand />
        </Link>
        <nav className="desktop-navigation" aria-label={t('site-header.mainNavigation')}>
          {links.map((link) => (
            <Link key={link.href} href={localizedPath(locale, link.href)}>
              {link.label}
            </Link>
          ))}
        </nav>
        <a className="button button-dark header-cta" href={siteConfig.appUrl}>
          {t('site-header.startTracking')}
        </a>
        <LanguageSwitcher locale={locale} />
        <button
          id="navigation-toggle"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? t('site-header.closeNavigation') : t('site-header.openNavigation')}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="mobile-navigation shell"
          aria-label={t('site-header.mobileNavigation')}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={localizedPath(locale, link.href)}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <a href={siteConfig.appUrl}>{t('site-header.startTracking')}</a>
        </nav>
      )}
    </header>
  );
}
