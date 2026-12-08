'use client';

import type { UseFormReturn } from 'react-hook-form';
import { CheckSquare, Clock, Hash, Timer } from 'lucide-react';
import { Flex, Grid, Heading, RadioCards, Select, Text, TextField } from '@radix-ui/themes';
import type { AnnouncementValues } from '@/features/habit-announcements/types';

const modes = [
  { value: 'simple', label: 'Yes / No', description: 'Done / Undone + Remark', icon: CheckSquare },
  { value: 'duration', label: 'Duration', description: 'Timer (Count Down / Up)', icon: Timer },
  { value: 'time', label: 'Time', description: 'Hours, Minutes, Seconds', icon: Clock },
  { value: 'count', label: 'Count', description: 'Incremental (+ / −)', icon: Hash },
] as const;

export function HabitMeasurementFields({
  form,
  disabled,
}: {
  form: UseFormReturn<AnnouncementValues>;
  disabled: boolean;
}) {
  const unitType = form.watch('unitType');
  return (
    <Flex direction="column" gap="4">
      <Heading as="h3" size="4">
        Goal &amp; Unit
      </Heading>
      <Text size="2" id="measurement-mode-label" weight="medium">
        Measurement mode
      </Text>
      <RadioCards.Root
        columns={{ initial: '1', sm: '2' }}
        value={unitType}
        aria-labelledby="measurement-mode-label"
        disabled={disabled}
        onValueChange={(value: AnnouncementValues['unitType']) => {
          if (!Number.isFinite(form.getValues('goalValue')) || form.getValues('goalValue') < 1)
            form.setValue('goalValue', 1, { shouldDirty: true, shouldValidate: true });
          form.setValue('unitType', value, { shouldDirty: true, shouldValidate: true });
        }}
      >
        {modes.map(({ value, label, description, icon: Icon }) => (
          <RadioCards.Item key={value} value={value}>
            <Flex direction="column" align="start" gap="2" width="100%">
              <Icon size={20} aria-hidden="true" />
              <Text weight="bold">{label}</Text>
              <Text size="2" color="gray">
                {description}
              </Text>
            </Flex>
          </RadioCards.Item>
        ))}
      </RadioCards.Root>
      {unitType !== 'simple' && (
        <Grid columns={{ initial: '1', sm: '2' }} gap="4">
          <Flex direction="column" gap="2">
            <Text as="label" htmlFor="habit-target" size="2" weight="medium">
              {unitType === 'duration' ? 'Target duration (minutes)' : 'Target value'}
            </Text>
            <TextField.Root
              id="habit-target"
              type="number"
              min="1"
              step="any"
              disabled={disabled}
              {...form.register('goalValue', { valueAsNumber: true })}
              aria-invalid={Boolean(form.formState.errors.goalValue)}
              aria-describedby="habit-target-error"
            />
            {form.formState.errors.goalValue && (
              <Text id="habit-target-error" role="alert" color="red">
                {form.formState.errors.goalValue.message}
              </Text>
            )}
          </Flex>
          {unitType === 'duration' && (
            <Flex direction="column" gap="2">
              <Text size="2" id="habit-timer-label" weight="medium">
                Timer mode
              </Text>
              <Select.Root
                value={form.watch('timerMode')}
                disabled={disabled}
                onValueChange={(value: 'down' | 'up') =>
                  form.setValue('timerMode', value, { shouldDirty: true })
                }
              >
                <Select.Trigger aria-labelledby="habit-timer-label" />
                <Select.Content>
                  <Select.Group>
                    <Select.Item value="down">Count Down</Select.Item>
                    <Select.Item value="up">Count Up</Select.Item>
                  </Select.Group>
                </Select.Content>
              </Select.Root>
            </Flex>
          )}
          {unitType === 'time' && (
            <Flex direction="column" gap="2">
              <Text size="2" id="habit-time-unit-label" weight="medium">
                Time unit
              </Text>
              <Select.Root
                value={form.watch('timeUnit')}
                disabled={disabled}
                onValueChange={(value: 'hr' | 'min' | 'sec') =>
                  form.setValue('timeUnit', value, { shouldDirty: true })
                }
              >
                <Select.Trigger aria-labelledby="habit-time-unit-label" />
                <Select.Content>
                  <Select.Group>
                    <Select.Item value="hr">Hours</Select.Item>
                    <Select.Item value="min">Minutes</Select.Item>
                    <Select.Item value="sec">Seconds</Select.Item>
                  </Select.Group>
                </Select.Content>
              </Select.Root>
            </Flex>
          )}
          {unitType === 'count' && (
            <Flex direction="column" gap="2">
              <Text as="label" htmlFor="habit-count-unit" size="2" weight="medium">
                Count unit
              </Text>
              <TextField.Root
                id="habit-count-unit"
                {...form.register('unit')}
                maxLength={80}
                placeholder="e.g. glasses, pages, steps"
                disabled={disabled}
                aria-invalid={Boolean(form.formState.errors.unit)}
                aria-describedby="habit-unit-error"
              />
              {form.formState.errors.unit && (
                <Text id="habit-unit-error" role="alert" color="red">
                  {form.formState.errors.unit.message}
                </Text>
              )}
            </Flex>
          )}
        </Grid>
      )}
    </Flex>
  );
}
