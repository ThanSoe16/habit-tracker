import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { getProductModules } from '@/lib/product-modules';
import './user-guide.css';

export function GuideTeaser({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const productModules = getProductModules(locale);

  return (
    <section className="shell guide-teaser" aria-labelledby="guide-teaser-title">
      <span className="guide-book">
        <BookOpen size={30} />
      </span>
      <div>
        <p className="eyebrow">{t('guide-teaser.aLittleGuidanceGoesALongWay')}</p>
        <h2 id="guide-teaser-title">
          {t('guide-teaser.yourFirstSteps')}
          <em>{t('guide-teaser.explained')}</em>
        </h2>
        <p>{t('guide-teaser.aPracticalGuideToAllFiveModulesFromYour')}</p>
        <nav aria-label={t('guide-teaser.moduleUserGuides')}>
          {productModules.map((module) => (
            <Link key={module.id} href={localizedPath(locale, `/guide#guide-${module.id}`)}>
              {module.name}
            </Link>
          ))}
        </nav>
      </div>
      <Link className="button button-green" href={localizedPath(locale, '/guide')}>
        {t('guide-teaser.openUserGuide')}
        <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}
