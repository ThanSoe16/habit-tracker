'use client';
import type { UseFormReturn } from 'react-hook-form';
import { Flex, Select, Separator, Text, TextArea, TextField } from '@radix-ui/themes';
import type { AnnouncementValues } from '@/features/habit-announcements/types';
import { HabitScheduleFields } from './habit-schedule-fields';
import { HabitMeasurementFields } from './habit-measurement-fields';

export function HabitDraftFields({
  form,
  disabled,
}: {
  form: UseFormReturn<AnnouncementValues>;
  disabled: boolean;
}) {
  const task = form.watch('type') === 'task';
  const label = task ? 'Task' : 'Habit';
  const error = (field: keyof AnnouncementValues) => form.formState.errors[field]?.message;
  return (
    <Flex direction="column" gap="4">
      <label>
        <Text as="span" size="2" weight="medium">
          {label} name
        </Text>
        <TextField.Root
          {...form.register('name')}
          maxLength={120}
          aria-invalid={Boolean(error('name'))}
          aria-describedby="habit-name-error"
        />
      </label>
      {error('name') && (
        <Text id="habit-name-error" role="alert" color="red">
          {error('name')}
        </Text>
      )}
      <label>
        <Text as="span" size="2" weight="medium">
          Description
        </Text>
        <TextArea
          {...form.register('description')}
          maxLength={3000}
          rows={4}
          aria-invalid={Boolean(error('description'))}
          aria-describedby="habit-description-error"
          placeholder={`Explain the ${label.toLowerCase()} and how to complete it.`}
        />
      </label>
      {error('description') && (
        <Text id="habit-description-error" role="alert" color="red">
          {error('description')}
        </Text>
      )}
      {!task && (
        <Flex gap="4" wrap="wrap">
          <Flex direction="column" gap="2">
            <Text as="label" id="habit-kind-label" size="2" weight="medium">
              Habit direction
            </Text>
            <Select.Root
              value={form.watch('habitKind')}
              onValueChange={(value: 'build' | 'quit') =>
                form.setValue('habitKind', value, { shouldDirty: true })
              }
              disabled={disabled}
            >
              <Select.Trigger aria-labelledby="habit-kind-label" />
              <Select.Content>
                <Select.Group>
                  <Select.Item value="build">Build a habit</Select.Item>
                  <Select.Item value="quit">Quit a habit</Select.Item>
                </Select.Group>
              </Select.Content>
            </Select.Root>
          </Flex>
        </Flex>
      )}
      {!task && (
        <>
          <Separator size="4" />
          <HabitMeasurementFields form={form} disabled={disabled} />
        </>
      )}
      <Separator size="4" />
      <HabitScheduleFields form={form} disabled={disabled} />
    </Flex>
  );
}
