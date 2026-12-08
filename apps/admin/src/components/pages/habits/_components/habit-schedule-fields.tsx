'use client';

import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import {
  Button,
  Checkbox,
  Flex,
  Grid,
  Heading,
  SegmentedControl,
  Text,
  TextField,
} from '@radix-ui/themes';
import type { AnnouncementValues } from '@/features/habit-announcements/types';
import { HabitEndConditionFields } from './habit-end-condition-fields';

const weekdays = [
  { day: 1, name: 'Monday' },
  { day: 2, name: 'Tuesday' },
  { day: 3, name: 'Wednesday' },
  { day: 4, name: 'Thursday' },
  { day: 5, name: 'Friday' },
  { day: 6, name: 'Saturday' },
  { day: 0, name: 'Sunday' },
];
const presets = [
  { label: 'Every Day', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
];

export function HabitScheduleFields({
  form,
  disabled,
}: {
  form: UseFormReturn<AnnouncementValues>;
  disabled: boolean;
}) {
  const [date, setDate] = useState('');
  const frequency = form.watch('frequency');
  const repeatDays = form.watch('repeatDays');
  const specificDates = form.watch('specificDates');
  const startDate = form.watch('startDate');
  const task = form.watch('type') === 'task';
  function setDays(days: number[]) {
    form.setValue('repeatDays', days, { shouldDirty: true, shouldValidate: true });
  }
  function toggleDay(day: number) {
    setDays(
      repeatDays.includes(day)
        ? repeatDays.filter((value) => value !== day)
        : [...repeatDays, day].sort((a, b) => a - b),
    );
  }
  return (
    <Flex direction="column" gap="4">
      <Heading as="h3" size="4">
        {task ? 'Task date' : 'Schedule & Repeat'}
      </Heading>
      <Flex direction="column" gap="2">
        <Text as="label" htmlFor="habit-start-date" size="2" weight="medium">
          {task ? 'Date' : 'Start Date'}
        </Text>
        <TextField.Root
          id="habit-start-date"
          type="date"
          {...form.register('startDate')}
          disabled={disabled}
          aria-invalid={Boolean(form.formState.errors.startDate)}
          aria-describedby="habit-start-error"
        />
        {form.formState.errors.startDate && (
          <Text id="habit-start-error" role="alert" color="red">
            {form.formState.errors.startDate.message}
          </Text>
        )}
      </Flex>
      {!task && (
        <>
          <Text size="2" weight="medium" id="habit-frequency-label">
            Repeat Frequency
          </Text>
          <SegmentedControl.Root
            value={frequency}
            aria-labelledby="habit-frequency-label"
            disabled={disabled}
            onValueChange={(value: AnnouncementValues['frequency']) => {
              form.setValue('frequency', value, { shouldDirty: true });
              form.setValue('repeatDays', value === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [], {
                shouldDirty: true,
              });
              form.setValue('specificDates', [], { shouldDirty: true });
              form.clearErrors(['repeatDays', 'specificDates']);
            }}
          >
            <SegmentedControl.Item value="daily">Daily</SegmentedControl.Item>
            <SegmentedControl.Item value="monthly">Monthly</SegmentedControl.Item>
            <SegmentedControl.Item value="specific">Specific Dates</SegmentedControl.Item>
          </SegmentedControl.Root>
          {(frequency === 'daily' || frequency === 'weekly') && (
            <fieldset>
              <legend>Repeat on weekdays</legend>
              <Flex gap="2" wrap="wrap" my="3">
                {presets.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    disabled={disabled}
                    variant={
                      repeatDays.length === preset.days.length &&
                      preset.days.every((day) => repeatDays.includes(day))
                        ? 'solid'
                        : 'outline'
                    }
                    onClick={() => setDays(preset.days)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </Flex>
              <Flex gap="3" wrap="wrap">
                {weekdays.map(({ day, name }) => (
                  <Text as="label" size="2" key={day}>
                    <Checkbox
                      checked={repeatDays.includes(day)}
                      disabled={disabled}
                      onCheckedChange={() => toggleDay(day)}
                    />{' '}
                    {name}
                  </Text>
                ))}
              </Flex>
            </fieldset>
          )}
          {frequency === 'monthly' && (
            <fieldset>
              <legend>Days of the month</legend>
              <Grid columns={{ initial: '4', sm: '7' }} gap="3" mt="3">
                {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
                  <Text as="label" size="2" key={day}>
                    <Checkbox
                      aria-label={`Day ${day} of the month`}
                      checked={repeatDays.includes(day)}
                      disabled={disabled}
                      onCheckedChange={() => toggleDay(day)}
                    />{' '}
                    {day}
                  </Text>
                ))}
              </Grid>
              <Text as="p" size="2" color="gray" mt="2">
                Months without a selected day skip that day.
              </Text>
            </fieldset>
          )}
          {form.formState.errors.repeatDays && (
            <Text role="alert" color="red">
              {form.formState.errors.repeatDays.message}
            </Text>
          )}
          {frequency === 'specific' && (
            <Flex direction="column" gap="3">
              <Text as="label" htmlFor="habit-specific-date" size="2" weight="medium">
                Add a specific date
              </Text>
              <Flex gap="2" wrap="wrap">
                <TextField.Root
                  id="habit-specific-date"
                  type="date"
                  min={startDate}
                  value={date}
                  disabled={disabled}
                  onChange={(event) => setDate(event.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    disabled ||
                    !date ||
                    date < startDate ||
                    specificDates.includes(date) ||
                    specificDates.length >= 366
                  }
                  onClick={() => {
                    form.setValue('specificDates', [...specificDates, date].sort(), {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    setDate('');
                  }}
                >
                  Add date
                </Button>
              </Flex>
              <Flex gap="2" wrap="wrap">
                {specificDates.map((selected) => (
                  <Button
                    key={selected}
                    type="button"
                    variant="soft"
                    disabled={disabled}
                    aria-label={`Remove ${selected}`}
                    onClick={() =>
                      form.setValue(
                        'specificDates',
                        specificDates.filter((value) => value !== selected),
                        { shouldDirty: true, shouldValidate: true },
                      )
                    }
                  >
                    {selected} ×
                  </Button>
                ))}
              </Flex>
              {form.formState.errors.specificDates && (
                <Text role="alert" color="red">
                  {form.formState.errors.specificDates.message}
                </Text>
              )}
            </Flex>
          )}
        </>
      )}
      {!task && <HabitEndConditionFields form={form} disabled={disabled} />}
    </Flex>
  );
}
