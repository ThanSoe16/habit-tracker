import { BookOpen, Check, Droplets, Footprints, Heart, Leaf, Target } from 'lucide-react';
import { getTranslator, type Locale } from '@/lib/i18n';

export function getDemoData(locale: Locale) {
  const t = getTranslator(locale);
  const habits = [
    {
      id: 'read',
      name: t('product-demo.readAFewPages'),
      detail: t('product-demo.aLittleInspiration'),
      icon: BookOpen,
      tone: 'peach',
    },
    {
      id: 'water',
      name: t('product-demo.stayHydrated'),
      detail: t('product-demo.makeSpaceForSelfCare'),
      icon: Droplets,
      tone: 'blue',
    },
    {
      id: 'walk',
      name: t('product-demo.goForAWalk'),
      detail: t('product-demo.freshAirFreshPerspective'),
      icon: Footprints,
      tone: 'sage',
    },
    {
      id: 'pause',
      name: t('product-demo.takeAMindfulMoment'),
      detail: t('product-demo.slowDownBreathe'),
      icon: Leaf,
      tone: 'lilac',
    },
  ];
  const sections = [
    { id: 'habits', name: t('product-demo.habits'), icon: Check },
    { id: 'goals', name: t('product-demo.goals'), icon: Target },
    { id: 'mood', name: t('product-demo.mood'), icon: Heart },
  ] as const;
  const moods = [
    {
      face: '😔',
      name: t('product-demo.low'),
      message: t('product-demo.aGentlerPaceIsProgressToo'),
    },
    {
      face: '😕',
      name: t('product-demo.aLittleOff'),
      message: t('product-demo.makeALittleSpaceForYourselfToday'),
    },
    {
      face: '😐',
      name: t('product-demo.okay'),
      message: t('product-demo.everyDayIsANewStartingPoint'),
    },
    {
      face: '🙂',
      name: t('product-demo.good'),
      message: t('product-demo.noticeTheLittleThingsThatWentWell'),
    },
    {
      face: '😊',
      name: t('product-demo.great'),
      message: t('product-demo.holdOnToWhatMadeTodayFeelGood'),
    },
  ];

  return { habits, sections, moods };
}
