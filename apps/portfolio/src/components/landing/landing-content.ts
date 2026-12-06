import { Check, SlidersHorizontal, Sparkles } from 'lucide-react';
import { getTranslator, type Locale } from '@/lib/i18n';

export function getLandingContent(locale: Locale) {
  const t = getTranslator(locale);
  const steps = [
    {
      icon: SlidersHorizontal,
      title: t('landing-page.makeItYours'),
      description: t('landing-page.chooseAHabitOrGoalThatMattersToYou'),
    },
    {
      icon: Check,
      title: t('landing-page.showUpYourWay'),
      description: t('landing-page.checkOffAHabitLogYourProgressOrPause'),
    },
    {
      icon: Sparkles,
      title: t('landing-page.watchItAddUp'),
      description: t('landing-page.lookBackOnYourDaysAndSpotYourPatterns'),
    },
  ];
  const faqs = [
    {
      question: t('landing-page.whatCanITrackWithHabitTracker'),
      answer: t('landing-page.habitTrackerHasFiveMainModulesHabitsWorkoutMood'),
    },
    {
      question: t('landing-page.areTheFeaturePhotosFromTheRealApp'),
      answer: t('landing-page.yesTheFiveFeatureSectionsUseScreenshotsFromThe'),
    },
    {
      question: t('landing-page.canIUseItOnMyPhone'),
      answer: t('landing-page.yesTheWebAppHasResponsiveLayoutsSoYou'),
    },
    {
      question: t('landing-page.howDoesTheInteractivePreviewWork'),
      answer: t('landing-page.thePreviewOnThisPageUsesSampleDataCheck'),
    },
    {
      question: t('landing-page.howDoIGetStarted'),
      answer: t('landing-page.selectStartTrackingToOpenTheAppSignIn'),
    },
  ];

  return { steps, faqs };
}
