import { getTranslator, type Locale } from '@/lib/i18n';
import { Camera, ChartNoAxesCombined, Focus, Palette } from 'lucide-react';

export function FeatureCatalog({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const features = [
    {
      icon: Focus,
      title: t('feature-catalog.makeRoomToFocus'),
      description: t('feature-catalog.setUpFocusSessionsExploreDigitalWellbeingChallengesAnd'),
      detail: t('feature-catalog.focusSessionsChallengesBedtime'),
    },
    {
      icon: Camera,
      title: t('feature-catalog.keepTheMomentsToo'),
      description: t('feature-catalog.bringPhotosVideosAndVoiceRecordingsTogetherInYour'),
      detail: t('feature-catalog.photosVideosVoice'),
    },
    {
      icon: ChartNoAxesCombined,
      title: t('feature-catalog.lookBackLearnKeepGoing'),
      description: t('feature-catalog.stepBeyondTodayWithWeeklyViewsHabitHistoryAnd'),
      detail: t('feature-catalog.weeklyViewsHistoryReports'),
    },
    {
      icon: Palette,
      title: t('feature-catalog.aSpaceThatFeelsLikeYou'),
      description: t('feature-catalog.chooseLightOrDarkModePickYourAccentColor'),
      detail: t('feature-catalog.themesAccentColorsAppearance'),
    },
  ];

  return (
    <div className="feature-catalog" aria-labelledby="catalog-title">
      <div className="catalog-intro">
        <p className="eyebrow">{t('feature-catalog.theLittleExtrasThatBringItTogether')}</p>
        <h3 id="catalog-title">
          {t('feature-catalog.moreSupportFor')}
          <em>{t('feature-catalog.yourEveryday')}</em>
        </h3>
        <p>{t('feature-catalog.thereSSpaceForTheRestOfYourEveryday')}</p>
      </div>
      <div className="catalog-grid">
        {features.map(({ icon: Icon, title, description, detail }) => (
          <article className="catalog-card" key={title}>
            <span className="catalog-icon">
              <Icon size={23} />
            </span>
            <h4>{title}</h4>
            <p>{description}</p>
            <span className="catalog-detail">{detail}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
