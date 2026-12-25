'use client';

import { identityRevision, assertIdentityRevision } from '@/lib/supabase/identity-scope';

import { createSaveQueue } from '@/features/settings/save-queue';
import { reportSettingsSync } from '@/features/settings/sync-status';
import { isPartitioningStores } from '@/lib/supabase/identity-scope';
import { create } from 'zustand';
import { gymService } from '@/features/gym/services/supabase';
import type { GymStore } from '@/features/gym/store/types';
import { gymBodyMetricsService } from '@/features/gym/services/body-metrics';
import {
  applyRemoteGymState,
  isApplyingRemoteGymState,
  saveWorkoutLog,
  scheduleGymPlanSave,
} from '@/features/gym/store/gym-sync';
import {
  DEFAULT_DAY1_EXERCISES,
  DEFAULT_DAY2_EXERCISES,
  DEFAULT_DAY3_EXERCISES,
  DEFAULT_DAY5_EXERCISES,
  DEFAULT_DAY6_EXERCISES,
  DEFAULT_INITIAL_PLAN,
} from '@/features/gym/store/presets';
import { syncUncompletedLogsWithPlan } from '@/features/gym/store/workout-plan-sync';
import { activePlan, scheduledDay, isCycleRest, workoutCount } from '@/features/gym/store/schedule';
import { reorderPlanExercises } from '@/features/gym/store/reorder-plan-exercises';
import {
  DEFAULT_GYM_SETTINGS,
  type Exercise,
  type PlanDay,
  type PlanExercise,
  type WorkoutLog,
} from '@/features/gym/store/model';

export * from '@/features/gym/store/model';
export * from '@/features/gym/store/presets';

const gymSettingsQueue = createSaveQueue(gymService.saveGymSettings, (status, error) =>
  reportSettingsSync('workout', status, () => gymSettingsQueue.retry(), error),
);

function cycleExerciseChanges(state: GymStore, edit: (plan: PlanDay[]) => PlanDay[]) {
  const { gymSettings } = state;
  return gymSettings.cyclePlan
    ? { gymSettings: { ...gymSettings, cyclePlan: edit(gymSettings.cyclePlan) } }
    : {};
}

function planChanges(
  state: GymStore,
  days: GymStore['weeklyPlan'],
  history = syncUncompletedLogsWithPlan(days, state.history, state.gymSettings.rotating),
) {
  if (!state.gymSettings.rotating) return { weeklyPlan: days, history };
  const gymSettings = { ...state.gymSettings, cyclePlan: days };
  return { gymSettings, history };
}

export const useGymStore = create<GymStore>()((set, get) => ({
  lastCycleDay: undefined,
  weeklyPlan: DEFAULT_INITIAL_PLAN,
  customExercises: [],
  history: {},
  activeDayIndex: 0,
  gymSettings: DEFAULT_GYM_SETTINGS,
  bodyMetricLogs: [],
  isLoaded: false,

  fetchFromSupabase: async (scope) => {
    const accountRevision = identityRevision();
    const settingsRevision = gymSettingsQueue.revision;
    const lastAtFetch = get().lastCycleDay;
    const historyAtFetch = get().history;
    try {
      const remotePlans =
        !scope || scope === 'session' || scope === 'plans'
          ? await gymService.fetchGymPlans()
          : get().weeklyPlan;
      assertIdentityRevision(accountRevision);
      const remoteCustomEx =
        !scope || scope === 'plans'
          ? await gymService.fetchCustomExercises()
          : get().customExercises;
      assertIdentityRevision(accountRevision);
      const remoteHistory = !scope ? await gymService.fetchWorkoutLogs() : get().history;
      assertIdentityRevision(accountRevision);
      const remoteSettings = await gymService.fetchGymSettings();
      assertIdentityRevision(accountRevision);
      const lastCycleDay =
        (!scope || scope === 'plans' || scope === 'session') &&
        (remoteSettings?.cyclePlan || get().gymSettings.cyclePlan)
          ? await gymService.latestCycleDay()
          : lastAtFetch;
      assertIdentityRevision(accountRevision);
      const remoteMetrics = !scope
        ? await gymBodyMetricsService.fetchLogs()
        : scope === 'profile'
          ? await gymBodyMetricsService.latest()
          : get().bodyMetricLogs;
      assertIdentityRevision(accountRevision);

      if (remotePlans.length === 0) {
        for (const plan of DEFAULT_INITIAL_PLAN) {
          await gymService.upsertGymPlan(plan);
          assertIdentityRevision(accountRevision);
        }
      }

      // Preserve session changes made while this snapshot was loading.
      const history = { ...remoteHistory };
      const currentHistory = get().history;
      for (const date of new Set([
        ...Object.keys(historyAtFetch),
        ...Object.keys(currentHistory),
      ])) {
        if (currentHistory[date] !== historyAtFetch[date]) {
          if (currentHistory[date]) history[date] = currentHistory[date];
          else delete history[date];
        }
      }
      applyRemoteGymState(() => {
        set({
          weeklyPlan: remotePlans.length > 0 ? remotePlans : DEFAULT_INITIAL_PLAN,
          lastCycleDay: get().lastCycleDay === lastAtFetch ? lastCycleDay : get().lastCycleDay,
          customExercises: remoteCustomEx,
          history,
          gymSettings: {
            ...DEFAULT_GYM_SETTINGS,
            ...(gymSettingsQueue.hasPending || settingsRevision !== gymSettingsQueue.revision
              ? get().gymSettings
              : remoteSettings || {}),
          },
          bodyMetricLogs:
            scope === 'profile'
              ? [
                  ...get().bodyMetricLogs.filter(
                    (row) => !remoteMetrics.some((item) => item.id === row.id),
                  ),
                  ...remoteMetrics,
                ].sort((a, b) => a.logged_at.localeCompare(b.logged_at))
              : remoteMetrics,
          isLoaded: true,
        });
      });
    } catch (e) {
      assertIdentityRevision(accountRevision);
      reportSettingsSync(
        'workout',
        'error',
        () => {
          void get().fetchFromSupabase();
        },
        e instanceof Error ? e.message : 'Unable to load workout settings.',
      );
    }
  },

  addBodyMetricLog: async (row) => {
    const accountRevision = identityRevision();
    const saved = await gymBodyMetricsService.insertLog(row);
    assertIdentityRevision(accountRevision);
    if (saved) {
      set((state) => ({
        bodyMetricLogs: [...state.bodyMetricLogs, saved].sort(
          (a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime(),
        ),
      }));
    }
  },

  deleteBodyMetricLog: async (id) => {
    const accountRevision = identityRevision();
    await gymBodyMetricsService.deleteLog(id);
    assertIdentityRevision(accountRevision);
    set((state) => ({
      bodyMetricLogs: state.bodyMetricLogs.filter((m) => m.id !== id),
    }));
  },

  updateGymSettings: (updates) => {
    set((state) => {
      const newSettings = { ...state.gymSettings, ...updates };
      return { gymSettings: newSettings };
    });
  },

  setWeightGoal: (updates) => {
    set((state) => {
      const newSettings = { ...state.gymSettings, ...updates };
      return { gymSettings: newSettings };
    });
  },

  setHydrationGoal: (goalMl) => {
    set((state) => {
      const newSettings = { ...state.gymSettings, hydrationGoalMl: goalMl };
      return { gymSettings: newSettings };
    });
  },

  logWaterIntake: (dateStr, deltaMl) => {
    set((state) => {
      const current = state.gymSettings.dailyHydrationLogs[dateStr] || 0;
      const updated = Math.max(0, current + deltaMl);
      const newLogs = { ...state.gymSettings.dailyHydrationLogs, [dateStr]: updated };
      const newSettings = { ...state.gymSettings, dailyHydrationLogs: newLogs };
      return { gymSettings: newSettings };
    });
  },

  setDailyWaterIntake: (dateStr, totalMl) => {
    set((state) => {
      const newLogs = { ...state.gymSettings.dailyHydrationLogs, [dateStr]: totalMl };
      const newSettings = { ...state.gymSettings, dailyHydrationLogs: newLogs };
      return { gymSettings: newSettings };
    });
  },

  setActiveDayIndex: (index) => set({ activeDayIndex: index }),

  updateDayTitle: (dayIndex, title) => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === dayIndex ? { ...day, title } : day,
      );
      return planChanges(state, newPlan);
    });
  },

  toggleRestDay: (dayIndex) => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === dayIndex ? { ...day, isRestDay: !day.isRestDay } : day,
      );
      return planChanges(state, newPlan);
    });
  },

  addExerciseToDay: (dayIndex, exercise, sets, reps, weight) => {
    const newPlanExercise: PlanExercise = {
      id: crypto.randomUUID(),
      exerciseId: exercise.id,
      name: exercise.name,
      category: exercise.category,
      targetSets: sets || exercise.defaultSets || get().gymSettings.defaultTargetSets,
      targetReps: reps || exercise.defaultReps || '10',
      weight: weight || '',
    };

    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === dayIndex
          ? {
              ...day,
              isRestDay: false,
              exercises: [...day.exercises, newPlanExercise],
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  removeExerciseFromDay: (dayIndex, planExerciseId) => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === dayIndex
          ? {
              ...day,
              exercises: day.exercises.filter((ex) => ex.id !== planExerciseId),
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  reorderExercisesInDay: (dayIndex, activeId, overId) => {
    set((state) => {
      const result = reorderPlanExercises(
        activePlan(state),
        state.history,
        dayIndex,
        activeId,
        overId,
        state.gymSettings.rotating,
      );
      return result ? planChanges(state, result.weeklyPlan, result.history) : state;
    });
  },

  updatePlanExercise: (dayIndex, planExerciseId, updates) => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === dayIndex
          ? {
              ...day,
              exercises: day.exercises.map((ex) =>
                ex.id === planExerciseId ? { ...ex, ...updates } : ex,
              ),
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  addCustomExercise: (name, category, defaultSets = 4, defaultReps = '8-12', imageUrl) => {
    const newEx: Exercise = {
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      category,
      defaultSets,
      defaultReps,
      isCustom: true,
      imageUrl,
    };
    set((state) => ({ customExercises: [...state.customExercises, newEx] }));
    gymService.upsertCustomExercise(newEx);
    return newEx;
  },

  updateCustomExercise: (id, updates) => {
    set((state) => {
      const updatedCustom = state.customExercises.map((ex) =>
        ex.id === id ? { ...ex, ...updates } : ex,
      );
      const updatePlan = (days: PlanDay[]) =>
        days.map((day) => ({
          ...day,
          exercises: day.exercises.map((e) =>
            e.exerciseId === id || e.id === id
              ? {
                  ...e,
                  name: updates.name ?? e.name,
                  category: updates.category ?? e.category,
                  targetSets: updates.defaultSets ?? e.targetSets,
                  targetReps: updates.defaultReps ?? e.targetReps,
                }
              : e,
          ),
        }));
      return {
        customExercises: updatedCustom,
        weeklyPlan: updatePlan(state.weeklyPlan),
        ...cycleExerciseChanges(state, updatePlan),
      };
    });
    const updated = get().customExercises.find((ex) => ex.id === id);
    if (updated) gymService.upsertCustomExercise(updated);
  },

  deleteCustomExercise: (id) => {
    const remove = (days: PlanDay[]) =>
      days.map((day) => ({
        ...day,
        exercises: day.exercises.filter((ex) => ex.exerciseId !== id && ex.id !== id),
      }));
    set((state) => ({
      customExercises: state.customExercises.filter((ex) => ex.id !== id),
      weeklyPlan: remove(state.weeklyPlan),
      ...cycleExerciseChanges(state, remove),
    }));
    gymService.deleteCustomExercise(id);
  },

  applyDefaultDay1Routine: () => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === 0
          ? {
              ...day,
              title: 'Chest, Shoulders & Triceps',
              isRestDay: false,
              exercises: DEFAULT_DAY1_EXERCISES,
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  applyDefaultDay2Routine: () => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === 1
          ? {
              ...day,
              title: 'Back, Rear Delt & Biceps',
              isRestDay: false,
              exercises: DEFAULT_DAY2_EXERCISES,
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  applyDefaultDay3Routine: () => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === 2
          ? {
              ...day,
              title: 'Legs & Calves',
              isRestDay: false,
              exercises: DEFAULT_DAY3_EXERCISES,
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  applyDefaultDay5Routine: () => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === 4
          ? {
              ...day,
              title: 'Upper Body (Chest, Back, Shoulders & Arms)',
              isRestDay: false,
              exercises: DEFAULT_DAY5_EXERCISES,
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  applyDefaultDay6Routine: () => {
    set((state) => {
      const newPlan = activePlan(state).map((day) =>
        day.dayIndex === 5
          ? {
              ...day,
              title: 'Lower Body (Legs, Glutes & Calves)',
              isRestDay: false,
              exercises: DEFAULT_DAY6_EXERCISES,
            }
          : day,
      );
      return planChanges(state, newPlan);
    });
  },

  resetWeeklyPlanToDefault: () => {
    set((state) => ({
      weeklyPlan: DEFAULT_INITIAL_PLAN,
      history: syncUncompletedLogsWithPlan(DEFAULT_INITIAL_PLAN, state.history),
    }));
  },

  getWorkoutLogForDate: (dateStr) => {
    const state = get();
    const existing = state.history[dateStr];
    if (existing) return existing;

    const mappedDayIndex = scheduledDay(state, dateStr);
    const days = activePlan(state);
    const dayPlan = days[mappedDayIndex];
    const schedule = state.gymSettings.rotating
      ? { cycle: true, cycleWorkouts: workoutCount(days) }
      : {};

    if (!dayPlan || dayPlan.isRestDay) {
      return {
        ...schedule,
        id: `rest-${dateStr}`,
        date: dateStr,
        dayIndex: mappedDayIndex,
        dayTitle: dayPlan?.title || 'Rest Day',
        completed: false,
        exercises: [],
      };
    }

    return {
      ...schedule,
      id: `temp-${dateStr}`,
      date: dateStr,
      dayIndex: dayPlan.dayIndex,
      dayTitle: dayPlan.title,
      completed: false,
      exercises: dayPlan.exercises.map((ex) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        name: ex.name,
        category: ex.category,
        targetSets: ex.targetSets,
        completedSets: 0,
        targetReps: ex.targetReps,
        weight: ex.weight,
        setsDetails: ex.setsDetails,
        completed: false,
      })),
    };
  },

  initializeWorkoutLogForDate: (dateStr, dayIndex) => {
    const state = get();
    const mappedDayIndex = dayIndex ?? scheduledDay(state, dateStr);
    const plan = activePlan(state);
    const dayPlan = plan[mappedDayIndex] ?? plan[0];

    const existingLog = state.history[dateStr];
    if (existingLog) {
      if (!existingLog.completed && !!existingLog.cycle === !!state.gymSettings.rotating) {
        const updatedExercises = dayPlan.exercises.map((ex) => {
          const prevEx = existingLog.exercises.find(
            (e) => e.id === ex.id || e.exerciseId === ex.exerciseId,
          );
          return {
            id: ex.id,
            exerciseId: ex.exerciseId,
            name: ex.name,
            category: ex.category,
            targetSets: ex.targetSets,
            completedSets: prevEx ? Math.min(prevEx.completedSets, ex.targetSets) : 0,
            targetReps: ex.targetReps,
            weight: ex.weight,
            setsDetails: ex.setsDetails,
            completed: prevEx ? prevEx.completed : false,
          };
        });

        const syncedLog: WorkoutLog = {
          ...existingLog,
          dayIndex: dayPlan.dayIndex,
          dayTitle: dayPlan.title,
          exercises: updatedExercises,
        };

        set((s) => ({
          history: {
            ...s.history,
            [dateStr]: syncedLog,
          },
        }));

        return syncedLog;
      }
      return existingLog;
    }

    const initialLog: WorkoutLog = {
      ...(state.gymSettings.rotating ? { cycle: true, cycleWorkouts: workoutCount(plan) } : {}),
      id: crypto.randomUUID(),
      date: dateStr,
      dayIndex: dayPlan.dayIndex,
      dayTitle: dayPlan.title,
      completed: false,
      exercises: dayPlan.exercises.map((ex) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        name: ex.name,
        category: ex.category,
        targetSets: ex.targetSets,
        completedSets: 0,
        targetReps: ex.targetReps,
        weight: ex.weight,
        setsDetails: ex.setsDetails,
        completed: false,
      })),
    };

    set((s) => ({
      history: {
        ...s.history,
        [dateStr]: initialLog,
      },
    }));

    return initialLog;
  },

  finishRestDay: async (dateStr) => {
    const state = get();
    const log = state.getWorkoutLogForDate(dateStr);
    if (
      !log?.cycle ||
      !isCycleRest(log) ||
      log.completed ||
      log.exercises.length ||
      (state.lastCycleDay && dateStr <= state.lastCycleDay.date)
    )
      return;
    const revision = identityRevision();
    const saved = await saveWorkoutLog(dateStr, {
      ...log,
      id: crypto.randomUUID(),
      completed: true,
      completedAt: new Date().toISOString(),
    });
    assertIdentityRevision(revision);
    applyRemoteGymState(() =>
      set((state) => ({
        history: { ...state.history, [dateStr]: saved },
        lastCycleDay: saved,
      })),
    );
  },

  startWorkout: async (dateStr) => {
    const revision = identityRevision();
    const existing = get().history[dateStr];
    if (existing?.startedAt || existing?.completed) return;
    const log = get().getWorkoutLogForDate(dateStr);
    if (!log?.exercises.length) return;
    const saved = await saveWorkoutLog(dateStr, {
      ...log,
      id: existing?.id ?? crypto.randomUUID(),
      startedAt: new Date().toISOString(),
    });
    assertIdentityRevision(revision);
    applyRemoteGymState(() =>
      set((state) => ({ history: { ...state.history, [dateStr]: saved } })),
    );
  },

  updateCompletedSet: (dateStr, planExerciseId, deltaSets) => {
    set((state) => {
      const log = state.history[dateStr];
      if (!log?.startedAt || log.completed) return state;

      const updatedExercises = log.exercises.map((ex) => {
        if (ex.id !== planExerciseId) return ex;
        const newSets = Math.max(0, Math.min(ex.targetSets + 5, ex.completedSets + deltaSets));
        const isCompleted = newSets >= ex.targetSets;
        return {
          ...ex,
          completedSets: newSets,
          completed: isCompleted,
        };
      });

      return {
        history: {
          ...state.history,
          [dateStr]: {
            ...log,
            exercises: updatedExercises,
          },
        },
      };
    });
  },

  toggleExerciseDone: (dateStr, planExerciseId) => {
    set((state) => {
      const log = state.history[dateStr];
      if (!log?.startedAt || log.completed) return state;

      const updatedExercises = log.exercises.map((ex) => {
        if (ex.id !== planExerciseId) return ex;
        const nextState = !ex.completed;
        return {
          ...ex,
          completed: nextState,
          completedSets: nextState ? ex.targetSets : 0,
        };
      });

      return {
        history: {
          ...state.history,
          [dateStr]: {
            ...log,
            exercises: updatedExercises,
          },
        },
      };
    });
  },

  finishWorkout: async (dateStr, notes) => {
    const revision = identityRevision();
    const log = get().history[dateStr];
    if (!log || (!log.startedAt && !log.completed)) return;
    const saved = await saveWorkoutLog(dateStr, {
      ...log,
      completed: true,
      notes: notes !== undefined ? notes : log.notes,
      completedAt: log.completedAt ?? new Date().toISOString(),
    });
    assertIdentityRevision(revision);
    applyRemoteGymState(() =>
      set((state) => ({
        history: { ...state.history, [dateStr]: saved },
        lastCycleDay:
          saved.cycle && (!state.lastCycleDay || dateStr > state.lastCycleDay.date)
            ? saved
            : state.lastCycleDay,
      })),
    );
  },

  deleteWorkoutLog: (dateStr) => {
    set((state) => {
      const newHistory = { ...state.history };
      delete newHistory[dateStr];
      return { history: newHistory };
    });
    gymService.deleteWorkoutLog(dateStr);
  },
}));

useGymStore.subscribe((state, previousState) => {
  if (isApplyingRemoteGymState() || isPartitioningStores()) return;

  if (state.gymSettings !== previousState.gymSettings) {
    gymSettingsQueue.save(state.gymSettings);
  }

  if (state.weeklyPlan !== previousState.weeklyPlan) {
    const previousPlans = new Map(previousState.weeklyPlan.map((plan) => [plan.dayIndex, plan]));
    state.weeklyPlan.forEach((plan) => {
      const previousPlan = previousPlans.get(plan.dayIndex);
      if (
        !previousPlan ||
        (previousPlan !== plan && JSON.stringify(previousPlan) !== JSON.stringify(plan))
      ) {
        scheduleGymPlanSave(plan);
      }
    });
  }

  if (state.history !== previousState.history) {
    Object.entries(state.history).forEach(([dateKey, log]) => {
      const previousLog = previousState.history[dateKey];
      if (
        !previousLog ||
        (log !== previousLog && JSON.stringify(log) !== JSON.stringify(previousLog))
      ) {
        void saveWorkoutLog(dateKey, log).catch(() => {
          console.warn('Could not sync workout progress.');
        });
      }
    });
  }
});
