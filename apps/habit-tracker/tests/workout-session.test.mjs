import {
  createCycle,
  cycleIndex,
  resizeCycle,
  isCycleRest,
} from '../src/features/gym/store/schedule.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { useGymStore } from '../src/store/use-gym-store.ts';
import { gymService } from '../src/features/gym/services/supabase.ts';
import { gymBodyMetricsService } from '../src/features/gym/services/body-metrics.ts';
import { applyRemoteGymState, saveWorkoutLog } from '../src/features/gym/store/gym-sync.ts';
import { setIdentityScope } from '../src/lib/supabase/identity-scope.ts';
import { workoutLogSchema, DEFAULT_GYM_SETTINGS } from '../src/features/gym/store/model.ts';

const date = '2026-10-05';
const exercise = {
  id: 'squat',
  exerciseId: 'squat',
  name: 'Squat',
  category: 'Legs',
  targetSets: 3,
  targetReps: '8-12',
};
const plan = [
  { dayIndex: 0, dayName: 'Monday', title: 'Legs', isRestDay: false, exercises: [exercise] },
];
const state = () => useGymStore.getState();
const log = () => state().history[date];
const deferred = () => {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

beforeEach((t) => {
  setIdentityScope('workout-test-user');
  applyRemoteGymState(() =>
    useGymStore.setState({
      lastCycleDay: undefined,
      history: {},
      weeklyPlan: plan,
      gymSettings: DEFAULT_GYM_SETTINGS,
    }),
  );
  t.mock.method(gymService, 'upsertWorkoutLog', async (_date, value) => structuredClone(value));
});

test('unstarted exercises cannot change and finishing cannot create a session', async () => {
  state().updateCompletedSet(date, exercise.id, 1);
  state().toggleExerciseDone(date, exercise.id);
  await state().finishWorkout(date);
  assert.equal(log(), undefined);
  assert.equal(gymService.upsertWorkoutLog.mock.callCount(), 0);
});

test('start unlocks only after persistence and preserves the original timestamp on repeated starts', async () => {
  const pending = deferred();
  const save = gymService.upsertWorkoutLog.mock;
  save.mockImplementation(async (_date, value) => {
    await pending.promise;
    return value;
  });
  const starting = state().startWorkout(date);
  assert.equal(log(), undefined);
  state().updateCompletedSet(date, exercise.id, 1);
  pending.resolve();
  await starting;
  const startedAt = log().startedAt;
  assert.ok(Number.isFinite(Date.parse(startedAt)));
  assert.equal(log().exercises[0].completedSets, 0);
  await state().startWorkout(date);
  assert.equal(log().startedAt, startedAt);
  assert.equal(save.callCount(), 1);
});

test('session ends explicitly, preserves actual sets, and note edits preserve both timestamps', async () => {
  await state().startWorkout(date);
  const startedAt = log().startedAt;
  state().updateCompletedSet(date, exercise.id, 1);
  await state().finishWorkout(date, 'Good workout');
  const completedAt = log().completedAt;
  assert.ok(completedAt >= startedAt);
  assert.equal(log().completed, true);
  assert.equal(log().exercises[0].completedSets, 1);
  state().updateCompletedSet(date, exercise.id, 1);
  state().toggleExerciseDone(date, exercise.id);
  assert.equal(log().exercises[0].completedSets, 1);
  await state().finishWorkout(date, 'Updated notes');
  assert.equal(log().startedAt, startedAt);
  assert.equal(log().completedAt, completedAt);
  assert.equal(log().notes, 'Updated notes');
  assert.deepEqual(
    workoutLogSchema.parse(JSON.parse(JSON.stringify(log()))),
    JSON.parse(JSON.stringify(log())),
  );
});

test('checking the final set waits for Complete even with a legacy auto-finish preference', async () => {
  applyRemoteGymState(() =>
    useGymStore.setState({ gymSettings: { ...DEFAULT_GYM_SETTINGS, autoFinishWorkout: true } }),
  );
  await state().startWorkout(date);
  state().toggleExerciseDone(date, exercise.id);
  assert.equal(log().exercises[0].completed, true);
  assert.equal(log().completed, false);
  assert.equal(log().completedAt, undefined);
  await saveWorkoutLog(date, log());
});

test('failed start and completion retain state and support retry', async () => {
  gymService.upsertWorkoutLog.mock.mockImplementationOnce(async () => {
    throw new Error('offline');
  });
  await assert.rejects(state().startWorkout(date), /offline/);
  assert.equal(log(), undefined);
  await state().startWorkout(date);
  const started = log();
  gymService.upsertWorkoutLog.mock.mockImplementationOnce(async () => {
    throw new Error('offline');
  });
  await assert.rejects(state().finishWorkout(date, 'Keep these notes'), /offline/);
  assert.equal(log(), started);
  await state().finishWorkout(date, 'Keep these notes');
  assert.equal(log().notes, 'Keep these notes');
  assert.equal(log().completed, true);
});

test('legacy partial progress survives starting, while completed history gains no invented start time', async () => {
  const legacy = {
    ...state().getWorkoutLogForDate(date),
    id: 'legacy',
    exercises: [{ ...exercise, completedSets: 2, completed: false }],
  };
  applyRemoteGymState(() => useGymStore.setState({ history: { [date]: legacy } }));
  await state().startWorkout(date);
  assert.equal(log().id, 'legacy');
  assert.equal(log().exercises[0].completedSets, 2);
  const oldEnd = '2026-10-05T06:00:00.000Z';
  applyRemoteGymState(() =>
    useGymStore.setState({
      history: { [date]: { ...legacy, completed: true, completedAt: oldEnd } },
    }),
  );
  await state().startWorkout(date);
  await state().finishWorkout(date, 'History note');
  assert.equal(log().startedAt, undefined);
  assert.equal(log().completedAt, oldEnd);
});

test('an older remote snapshot cannot erase a start saved during refresh', async (t) => {
  const pending = deferred();
  t.mock.method(gymService, 'fetchGymPlans', () => pending.promise);
  t.mock.method(gymService, 'fetchCustomExercises', async () => []);
  t.mock.method(gymService, 'fetchWorkoutLogs', async () => ({}));
  t.mock.method(gymService, 'fetchGymSettings', async () => DEFAULT_GYM_SETTINGS);
  t.mock.method(gymBodyMetricsService, 'fetchLogs', async () => []);
  const refreshing = state().fetchFromSupabase();
  await state().startWorkout(date);
  const started = log();
  pending.resolve(plan);
  await refreshing;
  assert.equal(log(), started);
});

test('an account change while saving cannot apply the old workout to the new account', async () => {
  const pending = deferred();
  const requested = deferred();
  gymService.upsertWorkoutLog.mock.mockImplementation(async (_date, value) => {
    requested.resolve();
    await pending.promise;
    return value;
  });
  const starting = state().startWorkout(date);
  await requested.promise;
  setIdentityScope('another-user');
  pending.resolve();
  await assert.rejects(starting, /session changed/);
  assert.equal(log(), undefined);
});

test('cycle edits stay separate and switching back resumes after missed dates', async (t) => {
  t.mock.method(gymService, 'saveGymSettings', async () => {});
  const cyclePlan = createCycle(plan);
  assert.equal(
    createCycle([]).every((day) => day.exercises.length === 0),
    true,
  );
  assert.deepEqual(
    cyclePlan.map((day) => day.isRestDay),
    [false, false, false, false, true],
  );
  assert.deepEqual(cyclePlan[0].exercises, plan[0].exercises);
  assert.notEqual(cyclePlan[0].exercises, plan[0].exercises);
  state().updateGymSettings({ rotating: true, cyclePlan, cycleStart: 0 });
  state().updateDayTitle(0, 'Cycle legs');
  assert.equal(state().weeklyPlan[0].title, 'Legs');
  await state().startWorkout(date);
  state().updateGymSettings({ rotating: false });
  applyRemoteGymState(() => state().updateDayTitle(0, 'Weekly legs'));
  assert.equal(log().dayTitle, 'Cycle legs');
  await state().finishWorkout(date);
  await state().finishWorkout(date, 'Revised');
  state().updateGymSettings({ rotating: true });
  assert.equal(state().getWorkoutLogForDate('2026-10-12').dayIndex, 1);
  assert.equal(state().getWorkoutLogForDate(date).notes, 'Revised');
  assert.equal(state().gymSettings.cyclePlan[0].title, 'Cycle legs');
});

test('Day 4 on Dec 29 gives one automatic rest day, then Day 1 even after a gap', async (t) => {
  setIdentityScope('cycle-reload');
  const settings = { ...DEFAULT_GYM_SETTINGS, rotating: true, cyclePlan: createCycle(plan) };
  t.mock.method(gymService, 'fetchGymPlans', async () => plan);
  t.mock.method(gymService, 'fetchGymSettings', async () => settings);
  t.mock.method(gymService, 'latestCycleDay', async () => ({ dayIndex: 3, date: '2026-12-29' }));
  await state().fetchFromSupabase('session');
  const rest = state().getWorkoutLogForDate('2026-12-30');
  assert.equal(rest.dayIndex, 4);
  assert.equal(isCycleRest(rest), true);
  await state().startWorkout(rest.date);
  await state().finishWorkout(rest.date);
  assert.deepEqual(state().history, {});
  assert.equal(gymService.upsertWorkoutLog.mock.callCount(), 0);

  await state().fetchFromSupabase('session');
  assert.equal(cycleIndex(state(), '2026-12-31'), 0);
  assert.equal(state().getWorkoutLogForDate('2026-12-31').dayTitle, 'Legs');
  assert.equal(state().getWorkoutLogForDate('2027-01-08').dayIndex, 0);
});

test('a late legacy rest entry is replaced only when the scheduled workout starts', async () => {
  const today = '2026-12-31';
  const legacy = {
    id: 'rest',
    date: today,
    cycle: true,
    dayIndex: 4,
    dayTitle: 'Rest & Recovery',
    completed: true,
    completedAt: '2026-12-31T01:00:00Z',
    exercises: [],
  };
  applyRemoteGymState(() =>
    useGymStore.setState({
      gymSettings: { ...DEFAULT_GYM_SETTINGS, rotating: true, cyclePlan: createCycle(plan) },
      lastCycleDay: { dayIndex: 3, date: '2026-12-29' },
      history: { [today]: legacy },
    }),
  );
  const workout = state().getWorkoutLogForDate(today);
  assert.equal(workout.dayIndex, 0);
  assert.equal(workout.completed, false);
  assert.equal(state().history[today], legacy);
  assert.equal(gymService.upsertWorkoutLog.mock.callCount(), 0);
  gymService.upsertWorkoutLog.mock.mockImplementationOnce(async () => {
    throw new Error('offline');
  });
  await assert.rejects(state().startWorkout(today), /offline/);
  assert.equal(state().history[today], legacy);
  await state().startWorkout(today);
  assert.ok(state().history[today].startedAt);
  assert.equal(state().history[today].completedAt, undefined);
  assert.equal(state().history[today].exercises.length, 1);
  await state().finishWorkout(today);
  assert.equal(state().getWorkoutLogForDate(today).completed, true);
  assert.equal(state().getWorkoutLogForDate('2027-01-01').dayIndex, 1);
});

test('3+1 makes Day 4 rest, and restoring 4+1 keeps the saved workout and progress', async () => {
  const cyclePlan = createCycle([]);
  cyclePlan[3].title = 'Upper body';
  cyclePlan[3].exercises = [exercise];
  const resized = resizeCycle({ cyclePlan }, 3, 1);
  applyRemoteGymState(() =>
    useGymStore.setState({
      gymSettings: { ...DEFAULT_GYM_SETTINGS, ...resized, rotating: true },
      lastCycleDay: { dayIndex: 2, cycleWorkouts: 3, date: '2026-10-04' },
    }),
  );
  const rest = state().getWorkoutLogForDate(date);
  assert.equal(rest.dayIndex, 3);
  assert.equal(isCycleRest(rest), true);
  assert.deepEqual(rest.exercises, []);
  assert.equal(cycleIndex(state(), '2026-10-06'), 0);
  const expanded = resizeCycle(state().gymSettings, 4, 1);
  assert.deepEqual(expanded.cyclePlan[3], cyclePlan[3]);
  assert.equal(cycleIndex({ ...state(), gymSettings: expanded }, '2026-10-06'), 0);
});

test('empty workout slots wait, while multiple rest days advance without opening Today', () => {
  const cyclePlan = createCycle([], 5, 2);
  applyRemoteGymState(() =>
    useGymStore.setState({
      gymSettings: { ...DEFAULT_GYM_SETTINGS, rotating: true, cyclePlan, cycleStart: 4 },
    }),
  );
  assert.equal(isCycleRest(state().getWorkoutLogForDate(date)), false);
  assert.equal(state().getWorkoutLogForDate('2026-12-31').dayIndex, 4);
  applyRemoteGymState(() =>
    state().updateGymSettings({ cycleStart: 5, cycleStartDate: '2026-12-31' }),
  );
  assert.equal(state().getWorkoutLogForDate('2026-12-31').dayIndex, 5);
  assert.equal(state().getWorkoutLogForDate('2027-01-01').dayIndex, 6);
  assert.equal(state().getWorkoutLogForDate('2027-01-02').dayIndex, 0);
  assert.equal(gymService.upsertWorkoutLog.mock.callCount(), 0);
});

test('all cycle lengths advance only through rest slots after the final workout', () => {
  for (let workouts = 1; workouts <= 7; workouts++) {
    for (let rests = 1; rests <= 7; rests++) {
      const cyclePlan = createCycle([], workouts, rests);
      assert.equal(cyclePlan.length, workouts + rests);
      for (const day of cyclePlan) {
        const lastCycleDay = { date, dayIndex: day.dayIndex, cycleWorkouts: workouts };
        assert.equal(isCycleRest({ ...lastCycleDay, cycle: true }), day.isRestDay);
        if (day.isRestDay) continue;
        const schedule = { gymSettings: { cyclePlan }, lastCycleDay };
        assert.equal(cycleIndex(schedule, '2026-10-06'), day.dayIndex + 1);
        assert.equal(cycleIndex(schedule, '2026-10-20'), (day.dayIndex + 1) % workouts);
        if (day.dayIndex === workouts - 1) {
          for (let offset = 0; offset <= rests; offset++) {
            const localDate = '2026-10-' + String(6 + offset).padStart(2, '0');
            assert.equal(cycleIndex(schedule, localDate), (workouts + offset) % cyclePlan.length);
          }
        }
      }
    }
  }
});

test('a rest selected after completing a workout today gets a full calendar day', () => {
  const schedule = {
    gymSettings: {
      cyclePlan: createCycle(plan),
      cycleStart: 4,
      cycleStartDate: date,
      cycleStartAfter: date,
    },
    lastCycleDay: { dayIndex: 2, date },
  };
  assert.equal(cycleIndex(schedule, '2026-10-06'), 4);
  assert.equal(cycleIndex(schedule, '2026-10-07'), 0);
});

test('changing the starting day after a completion survives reload and advances once', async (t) => {
  setIdentityScope('cycle-restart');
  const previous = { dayIndex: 1, date: '2026-10-02', cycleWorkouts: 4 };
  const settings = {
    ...DEFAULT_GYM_SETTINGS,
    rotating: true,
    cyclePlan: createCycle(plan),
    cycleStart: 4,
    cycleStartAfter: previous.date,
    cycleStartDate: date,
  };
  t.mock.method(gymService, 'fetchGymPlans', async () => plan);
  t.mock.method(gymService, 'fetchGymSettings', async () => structuredClone(settings));
  t.mock.method(gymService, 'latestCycleDay', async () => previous);
  await state().fetchFromSupabase('session');
  assert.equal(cycleIndex(state(), date), 4);
  assert.equal(isCycleRest(state().getWorkoutLogForDate(date)), true);
  const next = '2026-10-06';
  assert.equal(cycleIndex(state(), next), 0);
  await state().startWorkout(next);
  await state().finishWorkout(next);
  const completed = state().history[next];
  assert.equal(state().getWorkoutLogForDate('2026-10-07').dayIndex, 1);
  applyRemoteGymState(() => state().updateGymSettings({ cycleStart: 2, cycleStartAfter: next }));
  assert.equal(state().getWorkoutLogForDate(next), completed);
  assert.equal(state().getWorkoutLogForDate('2026-10-07').dayIndex, 2);
});
