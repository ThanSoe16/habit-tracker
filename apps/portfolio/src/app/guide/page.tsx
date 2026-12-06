import type { Metadata } from 'next';
import { UserGuidePage } from '@/components/landing/user-guide-page';

export const metadata: Metadata = {
  title: 'User Guide — Habit Tracker',
  description:
    'Step-by-step guides to Habits, Workout, Mood Stat, Budget, and Goals, with photos from the live app.',
};

export default function Page() {
  return <UserGuidePage />;
}
