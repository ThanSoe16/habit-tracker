'use client';

import { useState } from 'react';
import { Plus, Moon, Dumbbell, Edit2, Check, RotateCcw } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useGymStore, Exercise, PlanExercise } from '@/store/use-gym-store';
import { SortablePlanExercises } from './_components/sortable-plan-exercises';
import { ExerciseSelectorModal } from '../../workouts/_components/exercise-selector-modal';
import { ExerciseGuideModal } from '../../workouts/_components/exercise-guide-modal';
import { AddSetsModal } from './_components/add-sets-modal';

import { useWorkoutDate } from '@/features/gym/hooks/use-workout-date';
import { activePlan, cycleIndex, workoutCount } from '@/features/gym/store/schedule';

export function PlanEditor() {
  const rotating = useGymStore((state) => !!state.gymSettings.rotating);
  const length = useGymStore((state) => activePlan(state).length);
  const today = useWorkoutDate();
  const current = useGymStore((state) => cycleIndex(state, today));
  const loaded = useGymStore((state) => state.isLoaded);
  if (!loaded) return <p role="status">Loading plan…</p>;
  return (
    <div className="space-y-4">
      {rotating && (
        <p className="px-1 text-sm text-muted-foreground">
          Current day{' '}
          <strong className="text-foreground">
            {current + 1} of {length}
          </strong>{' '}
          · Finish workouts in Today. Rest days advance automatically.
        </p>
      )}
      <DayEditor key={rotating ? length : 'weekly'} rotating={rotating} current={current} />
    </div>
  );
}

function DayEditor({ rotating, current }: { rotating: boolean; current: number }) {
  const weeklyPlan = useGymStore(activePlan);
  const {
    activeDayIndex: weeklyDay,
    setActiveDayIndex: setWeeklyDay,
    updateDayTitle,
    toggleRestDay,
    addExerciseToDay,
    removeExerciseFromDay,
    reorderExercisesInDay,
    updatePlanExercise,
    applyDefaultDay1Routine,
    applyDefaultDay2Routine,
    applyDefaultDay3Routine,
    applyDefaultDay5Routine,
    applyDefaultDay6Routine,
    resetWeeklyPlanToDefault,
  } = useGymStore();

  const [selectedCycleDay, setSelectedCycleDay] = useState<number>();
  const activeDayIndex = rotating ? (selectedCycleDay ?? current) : weeklyDay;
  const setActiveDayIndex = rotating ? setSelectedCycleDay : setWeeklyDay;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [selectedGuideName, setSelectedGuideName] = useState<string | null>(null);

  // Set Details Configuration Modal State
  const [selectedSetsExercise, setSelectedSetsExercise] = useState<PlanExercise | null>(null);

  const workouts = workoutCount(weeklyPlan);
  const sortedWeeklyPlan = [...weeklyPlan].sort((a, b) => a.dayIndex - b.dayIndex);
  const currentDay =
    weeklyPlan.find((day) => day.dayIndex === activeDayIndex) || sortedWeeklyPlan[0];

  const handleStartEditTitle = () => {
    setTitleInput(currentDay.title);
    setEditingTitle(true);
  };

  const handleSaveTitle = () => {
    if (titleInput.trim()) {
      updateDayTitle(currentDay.dayIndex, titleInput.trim());
    }
    setEditingTitle(false);
  };

  const handleSelectExercise = (
    exercise: Exercise,
    sets: number,
    reps: string,
    weight?: string,
  ) => {
    addExerciseToDay(currentDay.dayIndex, exercise, sets, reps, weight);
  };

  return (
    <div className="space-y-4">
      {/* 7-Day Day Selector Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-3 border border-gray-100 dark:border-zinc-800 shadow-sm">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-1">
          {rotating
            ? `${weeklyPlan.length}-Day Cycle · ${workouts} workout${workouts === 1 ? '' : 's'} + ${weeklyPlan.length - workouts} rest`
            : '7-Day Weekly Split'}
        </div>
        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${Math.min(weeklyPlan.length, 7)}, minmax(0,1fr))`,
          }}
        >
          {sortedWeeklyPlan.map((day) => {
            const isActive = day.dayIndex === activeDayIndex;
            return (
              <button
                key={day.dayIndex}
                onClick={() => {
                  setActiveDayIndex(day.dayIndex);
                  setEditingTitle(false);
                }}
                className={cn(
                  'flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition-all',
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.03]'
                    : day.isRestDay
                      ? 'bg-gray-50 dark:bg-zinc-800/40 text-gray-400 hover:bg-gray-100'
                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200',
                )}
              >
                <span className="text-[10px] font-bold opacity-80">{day.dayName}</span>
                <span className="text-xs font-black mt-0.5">
                  {day.isRestDay ? '💤' : day.exercises.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Day Details Card */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-gray-100 dark:border-zinc-800 shadow-sm space-y-4">
        {/* Day Header Info */}
        <div className="space-y-2 border-b border-gray-100 dark:border-zinc-800 pb-4">
          {/* Subtitle & Buttons */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {currentDay.dayName} Plan
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {(!rotating || !currentDay.isRestDay) &&
                [0, 1, 2, 4, 5].includes(currentDay.dayIndex) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (currentDay.dayIndex === 0) applyDefaultDay1Routine();
                      if (currentDay.dayIndex === 1) applyDefaultDay2Routine();
                      if (currentDay.dayIndex === 2) applyDefaultDay3Routine();
                      if (currentDay.dayIndex === 4) applyDefaultDay5Routine();
                      if (currentDay.dayIndex === 5) applyDefaultDay6Routine();
                    }}
                    title={`Load Preset Day ${currentDay.dayIndex + 1}`}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40 hover:bg-blue-100 flex items-center gap-1 transition-all whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    Load Preset
                  </button>
                )}

              {!rotating && (
                <button
                  type="button"
                  onClick={() => toggleRestDay(currentDay.dayIndex)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 border whitespace-nowrap',
                    currentDay.isRestDay
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200'
                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 border-transparent hover:bg-gray-200',
                  )}
                >
                  <Moon className="w-3 h-3 shrink-0" />
                  {currentDay.isRestDay ? 'Rest Day' : 'Rest'}
                </button>
              )}
            </div>
          </div>

          {/* Title Row */}
          <div>
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-base font-bold rounded-xl bg-gray-100 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveTitle}
                  className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-gray-900 dark:text-white leading-tight">
                  {currentDay.title}
                </h3>
                <button
                  type="button"
                  onClick={handleStartEditTitle}
                  className="text-gray-400 hover:text-blue-600 transition-colors p-1 shrink-0"
                  title="Edit day title"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Exercises List */}
        {currentDay.isRestDay ? (
          <div className="text-center py-10 px-4 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl border border-dashed border-amber-200/50">
            <span className="text-3xl mb-2 block">😴</span>
            <h4 className="font-bold text-gray-800 dark:text-gray-200">Rest & Recovery Day</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
              Give your muscles time to rebuild and recover today!
            </p>
            {!rotating && (
              <button
                onClick={() => toggleRestDay(currentDay.dayIndex)}
                className="mt-4 px-4 py-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 shadow-sm hover:bg-gray-50"
              >
                Add Workout Instead
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Planned Exercises ({currentDay.exercises.length})
              </span>
              <button
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Exercise
              </button>
            </div>

            {currentDay.exercises.length === 0 ? (
              <div className="text-center py-8 px-4 bg-gray-50 dark:bg-zinc-800/30 rounded-2xl border border-dashed border-gray-200 dark:border-zinc-800">
                <Dumbbell className="w-8 h-8 mx-auto text-gray-300 dark:text-zinc-600 mb-2" />
                <p className="text-xs text-muted-foreground font-medium">
                  No exercises planned for {currentDay.dayName} yet.
                </p>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  + Add First Exercise
                </button>
              </div>
            ) : (
              <SortablePlanExercises
                key={currentDay.dayIndex}
                exercises={currentDay.exercises}
                onReorder={(activeId, overId) =>
                  reorderExercisesInDay(currentDay.dayIndex, activeId, overId)
                }
                onGuide={setSelectedGuideName}
                onEditSets={setSelectedSetsExercise}
                onDelete={(id) => removeExerciseFromDay(currentDay.dayIndex, id)}
              />
            )}
          </div>
        )}
      </div>

      {/* Global Reset Option */}
      {!rotating && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={resetWeeklyPlanToDefault}
            className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors flex items-center justify-center gap-1.5 mx-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Entire 7-Day Split to Default
          </button>
        </div>
      )}

      {/* Exercise Selector Modal */}
      <ExerciseSelectorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectExercise={handleSelectExercise}
      />

      {/* Exercise How-To Guide Modal */}
      <ExerciseGuideModal
        exerciseName={selectedGuideName}
        isOpen={!!selectedGuideName}
        onClose={() => setSelectedGuideName(null)}
      />

      {/* Per-Set Reps & KG Modal */}
      <AddSetsModal
        isOpen={!!selectedSetsExercise}
        exercise={selectedSetsExercise}
        onClose={() => setSelectedSetsExercise(null)}
        onSave={(setsDetails, targetSets, targetReps, weight) => {
          if (selectedSetsExercise) {
            updatePlanExercise(currentDay.dayIndex, selectedSetsExercise.id, {
              setsDetails,
              targetSets,
              targetReps,
              weight,
            });
          }
        }}
      />
    </div>
  );
}
