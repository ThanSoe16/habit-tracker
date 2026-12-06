import Link from 'next/link';
import { Github } from 'lucide-react';
import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import { siteConfig } from '@/lib/site-config';
import { Brand } from './brand';

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  return (
    <footer className="shell site-footer">
      <div className="footer-top">
        <div>
          <a className="brand-link" href="#main" aria-label={t('landing-page.habitTrackerHome')}>
            <Brand />
          </a>
          <p>{t('landing-page.aLittleProgressABetterEveryDay')}</p>
        </div>
        <nav aria-label={t('landing-page.footerNavigation')}>
          <a href="#features">{t('landing-page.features')}</a>
          <a href="#demo">{t('landing-page.tryTheDemo')}</a>
          <Link href={localizedPath(locale, '/guide')}>{t('landing-page.userGuide')}</Link>
          <a href="#contact">{t('landing-page.contactUs')}</a>
          <a href={siteConfig.sourceUrl} target="_blank" rel="noreferrer noopener">
            <Github size={16} />
            GitHub<span className="sr-only">{t('landing-page.opensInANewTab')}</span>
          </a>
          <a href={siteConfig.appUrl}>{t('landing-page.openTheApp')}</a>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Habit Tracker</span>
        <span>{t('landing-page.builtForRealLifeOneSmallStepAtA')}</span>
        <a href="#main">{t('landing-page.backToTop')}</a>
      </div>
    </footer>
  );
}
