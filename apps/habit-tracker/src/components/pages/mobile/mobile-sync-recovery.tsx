'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/shared/dialog/confirmation-dialog';
import { mobileHabits, useMobileHabits } from '@/features/habits/store/mobile-habit-store';
import { syncMobileHabits } from '@/components/providers/mobile-habits-provider';

export function MobileSyncRecovery() {
  const failed = useMobileHabits((state) => state.syncError);
  const syncing = useMobileHabits((state) => state.syncing);
  const first = useMobileHabits((state) => state.pending[0]);
  const habit = useMobileHabits((state) => state.habits.find((item) => item.id === first?.habitId));
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!failed || !first) return null;
  return (
    <>
      <p className="text-sm text-muted-foreground">
        If a queued habit was deleted in the cloud, you can discard its local changes to continue
        syncing.
      </p>
      <Button
        variant="outline"
        disabled={syncing}
        onClick={() => {
          setError(null);
          setSelected({ id: first.habitId, name: habit?.name ?? 'Unavailable habit' });
        }}
      >
        Review queued changes for {habit?.name ?? 'unavailable habit'}
      </Button>
      <ConfirmationDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Discard queued changes?"
        desc={`Discard all unsynced changes for “${selected?.name ?? ''}” on this device. The cloud record will be kept. Sync again to reload its cloud version.`}
        confirmText="Discard local changes"
        isLoading={pending}
        error={error}
        onPress={() => {
          if (!selected) return;
          setPending(true);
          setError(null);
          void mobileHabits
            .discardPending(selected.id)
            .then(() => {
              setSelected(null);
              void syncMobileHabits();
            })
            .catch(() => setError('Could not save this decision. Retry before closing.'))
            .finally(() => setPending(false));
        }}
      />
    </>
  );
}
