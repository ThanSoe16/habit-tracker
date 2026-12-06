import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Check, Expand } from 'lucide-react';
import { getProductModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { FeatureCatalog } from './feature-catalog';
import './feature-stories.css';

export function FeatureStories({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const productModules = getProductModules(locale);

  return (
    <section
      className="section-shell features-section"
      id="features"
      aria-labelledby="features-title"
    >
      <div className="section-intro">
        <div>
          <p className="eyebrow">{t('feature-stories.fiveModulesBuiltAroundYourEveryday')}</p>
          <h2 id="features-title">
            {t('feature-stories.aLittleMoreBalance')}
            <br />
            <em>{t('feature-stories.inEveryPartOfLife')}</em>
          </h2>
        </div>
        <p>{t('feature-stories.habitsWorkoutMoodStatBudgetAndGoalsFiveConnected')}</p>
      </div>
      <div className="module-showcases">
        {productModules.map((module, index) => (
          <article
            className={`module-showcase module-${module.id}`}
            id={`module-${module.id}`}
            key={module.id}
          >
            <div className="module-story-copy">
              <div className="module-topline">
                <Image src={module.icon} alt="" width={64} height={64} />
                <div>
                  <span className="module-number">
                    {t('common.moduleNumber', { number: String(index + 1).padStart(2, '0') })}
                  </span>
                  <h3>{module.name}</h3>
                </div>
              </div>
              <p className="module-headline">{module.headline}</p>
              <p className="module-description">{module.description}</p>
              <ul className="module-capabilities">
                {module.features.map((feature, featureIndex) => (
                  <li key={feature}>
                    <Check size={17} />
                    <div>
                      <h4>{feature}</h4>
                      <p>{module.details[featureIndex]}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="module-story-actions">
                <a className="text-button" href={new URL(module.path, siteConfig.appUrl).href}>
                  {t('common.exploreModule', { name: module.name })}
                  <ArrowUpRight size={18} />
                </a>
                <Link
                  className="module-guide-link"
                  href={localizedPath(locale, `/guide#guide-${module.id}`)}
                >
                  <BookOpen size={16} />
                  {t('feature-stories.readTheGuide')}
                </Link>
              </div>
            </div>
            <figure className={`module-photo-panel photo-${module.photo.format}`}>
              <a
                className="module-photo-link"
                href={module.photo.src}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={t('common.viewPhoto', { name: module.name })}
              >
                <Image
                  src={module.photo.src}
                  alt={module.photo.alt}
                  width={module.photo.width}
                  height={module.photo.height}
                  sizes="(max-width: 650px) 80vw, (max-width: 1000px) 40vw, 340px"
                />
                <span className="photo-expand">
                  <Expand size={14} />
                  {t('feature-stories.viewPhoto')}
                </span>
              </a>
              <figcaption>{module.photo.caption}</figcaption>
            </figure>
          </article>
        ))}
      </div>
      <FeatureCatalog locale={locale} />
    </section>
  );
}
