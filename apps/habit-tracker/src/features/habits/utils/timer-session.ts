import { z } from 'zod';

export const timerSessionSchema = z.object({
  seconds: z.number().finite().nonnegative(),
  anchorMs: z.number().finite().nonnegative().nullable(),
  goalSeconds: z.number().finite().positive(),
  down: z.boolean(),
  notified: z.boolean(),
});
export type TimerSession = z.infer<typeof timerSessionSchema>;

export function timerSeconds(session: TimerSession, now: number) {
  const elapsed =
    session.anchorMs === null ? 0 : Math.max(0, Math.floor((now - session.anchorMs) / 1000));
  return session.down ? Math.max(0, session.seconds - elapsed) : session.seconds + elapsed;
}

export function timerReachedGoal(session: TimerSession, now: number) {
  const seconds = timerSeconds(session, now);
  return session.down ? seconds === 0 : seconds >= session.goalSeconds;
}

export function pauseTimer(session: TimerSession, now: number): TimerSession {
  return { ...session, seconds: timerSeconds(session, now), anchorMs: null };
}

export function claimTimerCompletion(session: TimerSession, now: number) {
  const notify = !session.notified && session.anchorMs !== null && timerReachedGoal(session, now);
  const next =
    session.down && session.anchorMs !== null && timerReachedGoal(session, now)
      ? pauseTimer(session, now)
      : session;
  return { notify, session: notify ? { ...next, notified: true } : next };
}
