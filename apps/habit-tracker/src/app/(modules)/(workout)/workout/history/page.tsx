import { GymHistory } from '@/components/pages/(workout)/workouts/history';
import { Suspense } from 'react';

export default function WorkoutTodayPageRoute() {
  return (
    <Suspense>
      <GymHistory />
    </Suspense>
  );
}
