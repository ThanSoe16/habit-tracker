'use client';

import type { UseFormReturn } from 'react-hook-form';
import { Flex, SegmentedControl, Switch, Text, TextField } from '@radix-ui/themes';
import { calculateDurationDays, calculateEndDate } from '@habit-tracker/habit-settings';
import type { AnnouncementValues } from '@/features/habit-announcements/types';

export function HabitEndConditionFields({
  form,
  disabled,
}: {
  form: UseFormReturn<AnnouncementValues>;
  disabled: boolean;
}) {
  const enabled = form.watch('endHabitEnabled');
  const mode = form.watch('endHabitMode');
  const startDate = form.watch('startDate');
  const endDate = form.watch('endHabitDate');
  const days = form.watch('endHabitDays');
  const validDays =
    Number.isInteger(days) && days >= 1 && days <= 2147483647 && calculateEndDate(startDate, days)
      ? days
      : 365;
  const projectedEnd = calculateEndDate(startDate, days);
  const error =
    mode === 'date' ? form.formState.errors.endHabitDate : form.formState.errors.endHabitDays;
  return (
    <Flex direction="column" gap="3">
      <Flex align="center" justify="between" gap="3">
        <Text as="label" htmlFor="habit-end-enabled" weight="medium">
          End Habit Condition
        </Text>
        <Switch
          id="habit-end-enabled"
          checked={enabled}
          disabled={disabled}
          onCheckedChange={(checked) => {
            if (days !== validDays) form.setValue('endHabitDays', validDays, { shouldDirty: true });
            if (
              checked &&
              mode === 'date' &&
              (!form.getFieldState('endHabitDate').isDirty || endDate < startDate || !endDate)
            )
              form.setValue('endHabitDate', calculateEndDate(startDate, validDays), {
                shouldDirty: true,
              });
            form.setValue('endHabitEnabled', checked, { shouldDirty: true, shouldValidate: true });
            if (!checked) form.clearErrors(['endHabitDate', 'endHabitDays']);
          }}
        />
      </Flex>
      {enabled && (
        <>
          <SegmentedControl.Root
            aria-label="End condition mode"
            value={mode}
            disabled={disabled}
            onValueChange={(next: 'date' | 'days') => {
              if (days !== validDays)
                form.setValue('endHabitDays', validDays, { shouldDirty: true });
              if (next === 'date')
                form.setValue('endHabitDate', calculateEndDate(startDate, validDays), {
                  shouldDirty: true,
                });
              else {
                const duration = calculateDurationDays(startDate, endDate);
                form.setValue('endHabitDays', duration >= 1 ? duration : validDays, {
                  shouldDirty: true,
                });
              }
              form.clearErrors(['endHabitDate', 'endHabitDays']);
              form.setValue('endHabitMode', next, { shouldDirty: true, shouldValidate: true });
            }}
          >
            <SegmentedControl.Item value="date">By Date</SegmentedControl.Item>
            <SegmentedControl.Item value="days">By Days</SegmentedControl.Item>
          </SegmentedControl.Root>
          {mode === 'date' ? (
            <Flex direction="column" gap="2">
              <Text as="label" htmlFor="habit-end-date" size="2">
                End date
              </Text>
              <TextField.Root
                id="habit-end-date"
                type="date"
                min={startDate}
                disabled={disabled}
                {...form.register('endHabitDate')}
                aria-invalid={Boolean(error)}
                aria-describedby="habit-end-error"
              />
            </Flex>
          ) : (
            <Flex direction="column" gap="2">
              <Text as="label" htmlFor="habit-end-days" size="2">
                Duration (days)
              </Text>
              <TextField.Root
                id="habit-end-days"
                type="number"
                min="1"
                max="2147483647"
                step="1"
                disabled={disabled}
                {...form.register('endHabitDays', { valueAsNumber: true })}
                aria-invalid={Boolean(error)}
                aria-describedby="habit-end-error habit-end-help"
              />
              <Text id="habit-end-help" size="2" color="gray">
                {projectedEnd ? `Ends on ${projectedEnd}. ` : ''}The start date counts as day 1.
              </Text>
            </Flex>
          )}
          {error && (
            <Text id="habit-end-error" role="alert" color="red">
              {error.message}
            </Text>
          )}
        </>
      )}
    </Flex>
  );
}
