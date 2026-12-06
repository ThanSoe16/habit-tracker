import { supabase } from '@/lib/supabase/client';
import { REALTIME_TARGETS, type SyncTarget } from '@/features/sync/realtime-targets';

/** Reuse the web table/feature map so every shared route receives the same invalidations. */
export function subscribeMobileRealtime(userId: string) {
  const timers = new Map<SyncTarget, ReturnType<typeof setTimeout>>();
  let channel = supabase.channel(`mobile-db-changes:${userId}`);
  for (const target of REALTIME_TARGETS) {
    channel = channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: target.table,
        ...(target.userScoped ? { filter: `user_id=eq.${userId}` } : {}),
      },
      () => {
        clearTimeout(timers.get(target.sync));
        timers.set(
          target.sync,
          setTimeout(() => {
            timers.delete(target.sync);
            window.dispatchEvent(new CustomEvent('server-data-change', { detail: target.sync }));
            if (target.sync === 'wellbeing-event')
              window.dispatchEvent(new Event('digital-wellbeing-change'));
          }, 250),
        );
      },
    );
  }
  channel.subscribe();
  return () => {
    timers.forEach(clearTimeout);
    void supabase.removeChannel(channel);
  };
}
