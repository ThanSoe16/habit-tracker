'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { useSettingsSync, type SettingsScope } from '@/features/settings/sync-status';

const labels: Record<SettingsScope, string> = {
  profile: 'Account',
  workout: 'Workout',
  budget: 'Budget',
  goals: 'Goals',
};

export function SettingsSyncToasts() {
  useEffect(() => {
    const timers = new Map<SettingsScope, ReturnType<typeof setTimeout>>();
    const scopes = Object.keys(labels) as SettingsScope[];
    const unsubscribe = useSettingsSync.subscribe((state, previous) => {
      for (const scope of scopes) {
        const sync = state[scope];
        if (
          sync === previous[scope] ||
          (sync.status === 'saving' && previous[scope].status === 'saving')
        )
          continue;
        const id = `settings-sync-${scope}`;
        // Sonner merges options when updating a toast with the same ID.
        const options = { id, action: undefined, description: undefined };
        clearTimeout(timers.get(scope));
        timers.delete(scope);
        switch (sync.status) {
          case 'saving':
            timers.set(
              scope,
              setTimeout(() => {
                toast.loading('Saving changes…', options);
              }, 500),
            );
            break;
          case 'saved':
            // Background reads also report saved. Only acknowledge a completed write.
            if (previous[scope].status === 'saving') {
              toast.success('All changes saved.', { ...options, duration: 2000 });
            } else {
              toast.dismiss(id);
            }
            break;
          case 'error':
            toast.error(`${labels[scope]} sync failed`, {
              id,
              description: sync.error,
              duration: Infinity,
              action: sync.retry && {
                label: 'Retry',
                onClick: () => {
                  if (useSettingsSync.getState()[scope] === sync) sync.retry?.();
                },
              },
            });
            break;
          case 'idle':
            toast.dismiss(id);
        }
      }
    });

    return () => {
      unsubscribe();
      timers.forEach(clearTimeout);
      for (const scope of scopes) toast.dismiss(`settings-sync-${scope}`);
    };
  }, []);

  return null;
}
