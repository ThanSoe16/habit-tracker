import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, CircleCheck, Lightbulb, Wifi } from 'lucide-react';
import { getProductModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { getUserGuides } from '@/lib/user-guide';
import { SiteHeader } from './site-header';
import { Brand } from './brand';
import './user-guide.css';

export function UserGuidePage({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const userGuides = getUserGuides(locale);
  const productModules = getProductModules(locale);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('user-guide-page.skipToGuide')}
      </a>
      <SiteHeader locale={locale} />
      <main id="main" className="shell guide-page">
        <header className="guide-hero">
          <Link className="text-button" href={localizedPath(locale)}>
            <ArrowLeft size={16} />
            {t('user-guide-page.backToHabitTracker')}
          </Link>
          <p className="eyebrow">
            <BookOpen size={14} />
            {t('user-guide-page.theHabitTrackerUserGuide')}
          </p>
          <h1>
            {t('user-guide-page.aLittleHelp')}
            <br />
            <em>{t('user-guide-page.aConfidentStart')}</em>
          </h1>
          <p>{t('user-guide-page.learnYourWayAroundHabitsWorkoutMoodStatBudget')}</p>
        </header>
        <div className="guide-layout">
          <aside className="guide-toc">
            <p>{t('user-guide-page.inThisGuide')}</p>
            <nav aria-label={t('user-guide-page.userGuideContents')}>
              <a href="#guide-start">{t('user-guide-page.gettingStarted')}</a>
              {productModules.map((module) => (
                <a key={module.id} href={`#guide-${module.id}`}>
                  <Image src={module.icon} alt="" width={26} height={26} />
                  {module.name}
                </a>
              ))}
              <a href="#guide-sync">{t('user-guide-page.savingSwitchingDevices')}</a>
            </nav>
          </aside>
          <div className="guide-content">
            <section className="guide-start" id="guide-start" aria-labelledby="guide-start-title">
              <p className="eyebrow">{t('user-guide-page.startHere')}</p>
              <h2 id="guide-start-title">
                {t('user-guide-page.oneAccount')}
                <em>{t('user-guide-page.fivePlacesToBegin')}</em>
              </h2>
              <ol>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>{t('user-guide-page.openTheAppAndSignIn')}</strong>
                    {t('user-guide-page.useTheSameAccountOnEachDeviceToAccess')}
                  </span>
                </li>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>{t('user-guide-page.chooseAModule')}</strong>
                    {t('user-guide-page.theBottomNavigationOpensHomeHabitsWorkoutMoodStat')}
                  </span>
                </li>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>{t('user-guide-page.startWithOneThing')}</strong>
                    {t('user-guide-page.createAHabitPlanAWorkoutRecordAMood')}
                  </span>
                </li>
              </ol>
              <a className="text-button" href={siteConfig.appUrl}>
                {t('user-guide-page.openHabitTracker')}
                <ArrowUpRight size={17} />
              </a>
            </section>
            {productModules.map((module, index) => {
              const guide = userGuides[module.id];
              return (
                <section
                  className="guide-module"
                  id={`guide-${module.id}`}
                  key={module.id}
                  aria-labelledby={`guide-${module.id}-title`}
                >
                  <div className="guide-module-heading">
                    <Image src={module.icon} alt="" width={48} height={48} />
                    <div>
                      <p className="eyebrow">
                        {t('common.moduleNumber', { number: String(index + 1).padStart(2, '0') })}
                      </p>
                      <h2 id={`guide-${module.id}-title`}>{module.name}</h2>
                    </div>
                  </div>
                  <p className="guide-module-intro">{guide.introduction}</p>
                  <figure className={`guide-photo guide-photo-${module.photo.format}`}>
                    <a
                      href={module.photo.src}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={t('common.referencePhoto', { name: module.name })}
                    >
                      <Image
                        src={module.photo.src}
                        alt={module.photo.alt}
                        width={module.photo.width}
                        height={module.photo.height}
                        sizes="(max-width: 650px) 80vw, 260px"
                      />
                    </a>
                    <figcaption>{module.photo.caption}</figcaption>
                  </figure>
                  <ol className="guide-steps">
                    {guide.steps.map((step, stepIndex) => (
                      <li key={step.title}>
                        <span>{stepIndex + 1}</span>
                        <div>
                          <h3>{step.title}</h3>
                          <p>{step.description}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="guide-tip">
                    <Lightbulb size={19} />
                    <p>{guide.tip}</p>
                  </div>
                  <div className="guide-module-actions">
                    <a className="text-button" href={new URL(module.path, siteConfig.appUrl).href}>
                      {t('common.openModule', { name: module.name })}
                      <ArrowUpRight size={17} />
                    </a>
                    <Link href={localizedPath(locale, `/#module-${module.id}`)}>
                      {t('user-guide-page.exploreFeatures')}
                    </Link>
                  </div>
                </section>
              );
            })}
            <section className="guide-sync" id="guide-sync" aria-labelledby="guide-sync-title">
              <Wifi size={26} />
              <h2 id="guide-sync-title">
                {t('user-guide-page.saveFirst')}
                <em>{t('user-guide-page.thenSwitchDevices')}</em>
              </h2>
              <p>{t('user-guide-page.useAnInternetConnectionToSyncCloudBackedRecords')}</p>
              <ul>
                <li>{t('user-guide-page.checkTheSaveStatusWhereItIsShownWait')}</li>
                <li>{t('user-guide-page.ifASyncErrorAppearsKeepYourLocalData')}</li>
                <li>
                  {t(
                    'user-guide-page.inBudgetSettingsDisplayCurrencySavesAutomaticallyWalletEdits',
                  )}
                </li>
                <li>
                  {t('user-guide-page.exportABudgetBackupBeforeImportingRestoringResettingOr')}
                </li>
              </ul>
              <p className="guide-reference-note">
                {t('user-guide-page.photosAreReferencesFromTheLiveAppYourEntries')}
              </p>
            </section>
          </div>
        </div>
      </main>
      <footer className="shell guide-footer">
        <Link className="brand-link" href={localizedPath(locale)}>
          <Brand />
        </Link>
        <Link href={localizedPath(locale)}>{t('user-guide-page.backToTheProduct')}</Link>
        <Link href={localizedPath(locale, '/#contact')}>{t('user-guide-page.contactUs')}</Link>
        <a href={siteConfig.appUrl}>
          {t('user-guide-page.openTheApp')}
          <ArrowUpRight size={15} />
        </a>
      </footer>
    </>
  );
}
