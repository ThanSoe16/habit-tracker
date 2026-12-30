import { useId, useState } from 'react';
import { SettingsChoice, SettingsSection } from '@/components/settings/settings-controls';
import { CalendarDays } from 'lucide-react';
import { Flex, Grid } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useGymStore } from '@/store/use-gym-store';
import { useWorkoutDate } from '@/features/gym/hooks/use-workout-date';
import { createCycle, cycleIndex, resizeCycle, workoutCount } from '@/features/gym/store/schedule';

export function ScheduleMode() {
  const state = useGymStore();
  const { gymSettings, updateGymSettings, setActiveDayIndex } = state;
  const [setup, setSetup] = useState(false);
  const [editing, setEditing] = useState(false);
  const rotating = !!gymSettings.rotating;
  const today = useWorkoutDate();
  const current = cycleIndex(state, today);
  const plan = gymSettings.cyclePlan;

  function switchMode(useCycle: boolean) {
    setEditing(false);
    setSetup(useCycle && !plan);
    if (useCycle && !plan) return;
    updateGymSettings({ rotating: useCycle });
    if (!useCycle) setActiveDayIndex(0);
  }

  return (
    <SettingsSection title="Schedule mode" icon={CalendarDays}>
      <SettingsChoice
        label="Workout schedule"
        value={rotating || setup ? 'cycle' : 'weekly'}
        onChange={(mode) => switchMode(mode === 'cycle')}
        options={[
          { value: 'weekly', label: 'Weekly split' },
          { value: 'cycle', label: 'Rotating cycle' },
        ]}
      />
      {rotating && plan && (
        <Flex align="center" justify="between" gap="2">
          <p className="text-sm text-muted-foreground" role="status">
            Current day{' '}
            <strong className="text-foreground">
              {current + 1} of {plan.length}
            </strong>
          </p>
          {!editing && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Edit cycle
            </Button>
          )}
        </Flex>
      )}
      {(setup || editing) && (
        <CycleSetup
          today={today}
          initial={setup}
          onClose={() => {
            setEditing(false);
            setSetup(false);
          }}
        />
      )}
      {rotating && !editing && (
        <p className="text-xs text-muted-foreground">
          Finish workouts in Today. Rest days advance automatically.
        </p>
      )}
    </SettingsSection>
  );
}

function CycleSetup({
  today,
  initial,
  onClose,
}: {
  today: string;
  initial: boolean;
  onClose: () => void;
}) {
  const state = useGymStore();
  const { gymSettings, weeklyPlan, updateGymSettings } = state;
  const plan = gymSettings.cyclePlan;
  const [workouts, setWorkouts] = useState(plan ? workoutCount(plan) : 4);
  const [rests, setRests] = useState(plan ? plan.length - workoutCount(plan) : 1);
  const [start, setStart] = useState<number>();
  const total = workouts + rests;
  const resized = resizeCycle(gymSettings, workouts, rests);
  const suggested = cycleIndex(
    {
      ...state,
      gymSettings: { ...gymSettings, cyclePlan: resized.cyclePlan },
    },
    today,
  );
  const startingDay = Math.min(start ?? suggested, total - 1);

  function save(source?: typeof weeklyPlan) {
    const changes = {
      rotating: true,
      ...(source ? { cyclePlan: createCycle(source, workouts, rests) } : resized),
      cycleStart: startingDay,
      cycleStartDate: today,
      cycleStartAfter: state.lastCycleDay?.date,
    };
    updateGymSettings(changes);
    onClose();
  }

  return (
    <>
      <Grid columns="2" gap="2">
        <CycleSelect label="Workout days" value={workouts} onChange={setWorkouts} />
        <CycleSelect label="Rest days" value={rests} onChange={setRests} />
      </Grid>
      <CycleSelect
        label="Starting day"
        value={startingDay}
        onChange={setStart}
        options={Array.from({ length: total }, (_, index) => ({
          value: index,
          label: `Day ${index + 1} · ${index >= workouts ? 'Rest' : 'Workout'}`,
        }))}
      />
      {!initial && (
        <p className="text-xs text-muted-foreground">
          This sets your next cycle day. If you already started or finished a session today, the
          change applies to your next session.
        </p>
      )}
      {initial ? (
        <>
          <p className="text-xs text-muted-foreground">
            Weekly rest days copy as empty workout slots. Your weekly split stays saved.
          </p>
          <Button onClick={() => save(weeklyPlan)}>
            {workouts === 1 ? 'Copy weekly Day 1' : `Copy weekly Days 1–${workouts}`}
          </Button>
          <Button variant="outline" onClick={() => save([])}>
            Start blank
          </Button>
        </>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Extra workouts are saved for when you expand the cycle again.
          </p>
          <Grid columns="2" gap="2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => save()}>Save cycle</Button>
          </Grid>
        </>
      )}
    </>
  );
}

const dayCounts = [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: String(value) }));

function CycleSelect({
  label,
  value,
  onChange,
  options = dayCounts,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  options?: typeof dayCounts;
}) {
  const id = useId();
  return (
    <Flex direction="column" gap="1" className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Flex>
  );
}
