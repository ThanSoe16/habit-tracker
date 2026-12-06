import { getTranslator, type Locale } from '@/lib/i18n';
import { Check, ChevronDown, CirclePlay, Leaf, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { getProductModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { getLandingContent } from './landing-content';
import { SiteFooter } from './site-footer';
import { FeatureStories } from './feature-stories';
import { ProductDemo } from './product-demo';
import { ProductCover } from './product-cover';
import { SiteHeader } from './site-header';
import { GuideTeaser } from './guide-teaser';
import { ContactSection } from './contact-section';

export function LandingPage({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const productModules = getProductModules(locale);
  const { steps, faqs } = getLandingContent(locale);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('landing-page.skipToContent')}
      </a>
      <SiteHeader locale={locale} />
      <main id="main">
        <section className="shell hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span>
                <Leaf size={14} />
              </span>
              {t('landing-page.aLittleProgressEveryDay')}
            </p>
            <h1 id="hero-title">
              {t('landing-page.smallSteps')}
              <br />
              <em>{t('landing-page.betterDays')}</em>
            </h1>
            <p className="hero-description">
              {t('landing-page.buildHabitsFindYourBalance')}
              <br />
              {t('landing-page.makeRoomForTheLifeYouWantToLive')}
            </p>
            <p className="hero-detail">
              {t('landing-page.habitsWorkoutsMoodBudgetsAndGoalsTogetherInOne')}
            </p>
            <div className="hero-actions">
              <a className="button button-green" href={siteConfig.appUrl}>
                {t('landing-page.startTracking')}
                <Check size={17} />
              </a>
              <a className="text-button" href="#demo">
                <CirclePlay size={20} />
                {t('landing-page.tryTheDemo')}
              </a>
            </div>
            <p className="hero-footnote">
              <Check size={14} />
              {t('landing-page.yourPaceYourPrioritiesYourProgress')}
            </p>
            <div className="hero-doodle" aria-hidden="true">
              <span>
                {t('landing-page.progress')}
                <br />
                {t('landing-page.notPerfection')}
              </span>
              <svg viewBox="0 0 110 40">
                <path d="M3 22 Q40 47 100 8 M87 8 L101 7 L98 22" />
              </svg>
            </div>
          </div>
          <ProductCover locale={locale} />
        </section>
        <nav
          className="shell product-pillars"
          aria-label={t('landing-page.exploreTheFiveMainModules')}
        >
          {productModules.map((module) => (
            <a href={`#module-${module.id}`} key={module.id}>
              <Image src={module.icon} alt="" width={36} height={36} />
              {module.name}
            </a>
          ))}
        </nav>
        <FeatureStories locale={locale} />
        <section className="shell preview-section" aria-labelledby="preview-title">
          <div className="preview-intro">
            <p className="eyebrow">{t('landing-page.aSmallTasteOfEverydayProgress')}</p>
            <h2 id="preview-title">
              {t('landing-page.giveALittleProgress')}
              <br />
              <em>{t('landing-page.aTry')}</em>
            </h2>
            <p>{t('landing-page.checkOffAHabitLogAStepTowardA')}</p>
            <a className="text-button" href={siteConfig.appUrl}>
              {t('landing-page.readyForYourOwnRoutine')}
              <Check size={17} />
            </a>
          </div>
          <ProductDemo locale={locale} />
        </section>
        <section
          className="section-shell process-section"
          id="how-it-works"
          aria-labelledby="process-title"
        >
          <div className="centered-intro">
            <p className="eyebrow">{t('landing-page.lessOverthinkingMoreDoing')}</p>
            <h2 id="process-title">
              {t('landing-page.yourNextChapterStarts')}
              <br />
              {t('landing-page.with')}
              <em>{t('landing-page.oneSmallThing')}</em>
            </h2>
            <p>{t('landing-page.noPerfectRoutineRequiredJustAPlaceToBegin')}</p>
          </div>
          <ol className="process-grid">
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <span className="process-icon">
                  <Icon size={24} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <GuideTeaser locale={locale} />
        <section className="section-shell faq-section" id="faq" aria-labelledby="faq-title">
          <div className="faq-intro">
            <p className="eyebrow">{t('landing-page.aLittleMoreClarity')}</p>
            <h2 id="faq-title">
              {t('landing-page.goodQuestions')}
              <br />
              <em>{t('landing-page.simpleAnswers')}</em>
            </h2>
            <p>{t('landing-page.gettingStartedShouldFeelEasy')}</p>
            <span className="faq-flower" aria-hidden="true">
              ✳
            </span>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <ChevronDown size={19} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <ContactSection locale={locale} />
        <section className="shell final-cta" aria-labelledby="cta-title">
          <div className="cta-art" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className="cta-kicker">
            <Sparkles size={16} />
            {t('landing-page.aFreshStartIsAlwaysAGoodIdea')}
          </span>
          <h2 id="cta-title">
            {t('landing-page.aBetterEveryday')}
            <br />
            {t('landing-page.startsWith')}
            <em>{t('landing-page.you')}</em>
          </h2>
          <p>
            {t('landing-page.youDonTNeedToChangeEverything')}
            <br />
            {t('landing-page.justTakeTheFirstSmallStep')}
          </p>
          <a className="button button-white" href={siteConfig.appUrl}>
            {t('landing-page.letSBuildAGoodHabit')}
            <Check size={17} />
          </a>
          <span className="cta-note">{t('landing-page.oneDayAtATimeYouVeGotThis')}</span>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
