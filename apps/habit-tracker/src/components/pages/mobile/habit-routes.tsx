'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import HabitDetail from '@/components/pages/(habit)/managements/detail';
import EditHabit from '@/components/pages/(habit)/managements/detail/edit';
import { LoadingStatus } from '@/components/shared/loading-status';

function HabitRoute({ edit = false }: { edit?: boolean }) {
  const id = useSearchParams().get('id');
  if (!id)
    return (
      <p role="alert" className="p-6">
        Choose a habit to open.
      </p>
    );
  return edit ? <EditHabit key={id} id={id} /> : <HabitDetail key={id} id={id} />;
}

export function MobileHabitDetailRoute() {
  return (
    <Suspense fallback={<LoadingStatus label="Opening habit…" />}>
      <HabitRoute />
    </Suspense>
  );
}

export function MobileHabitEditRoute() {
  return (
    <Suspense fallback={<LoadingStatus label="Opening habit…" />}>
      <HabitRoute edit />
    </Suspense>
  );
}
