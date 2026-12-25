import { Suspense } from 'react';
import { WeeklyReview } from '@/components/pages/review';

export default function ReviewPage() {
  return (
    <Suspense>
      <WeeklyReview />
    </Suspense>
  );
}
