'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Dialog, Flex, Text } from '@radix-ui/themes';
import { Pencil, Plus } from 'lucide-react';
import { calculateEndDate } from '@habit-tracker/habit-settings';
import { useAdmin } from '@/components/shared/admin-provider';
import { useSaveHabitDraft } from '@/features/habit-announcements/services/mutations';
import {
  announcementSchema,
  type AnnouncementValues,
  type AnnouncementType,
  type HabitAnnouncement,
  draftValues,
} from '@/features/habit-announcements/types';

import { HabitDraftFields } from './habit-draft-fields';

function createDefaults(type: AnnouncementType): AnnouncementValues {
  const now = new Date();
  const localDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  return {
    type,
    name: '',
    description: '',
    habitKind: 'build',
    frequency: type === 'task' ? 'specific' : 'daily',
    repeatDays: type === 'task' ? [] : [0, 1, 2, 3, 4, 5, 6],
    startDate: localDate,
    specificDates: [],
    unitType: 'simple',
    goalValue: 1,
    unit: 'Count',
    timerMode: 'down',
    timeUnit: 'min',
    endHabitEnabled: false,
    endHabitMode: 'date',
    endHabitDate: calculateEndDate(localDate, 365),
    endHabitDays: 365,
  };
}

export function HabitDraftDialog({
  type,
  habit,
  onSaved,
}: {
  type: AnnouncementType;
  habit?: HabitAnnouncement;
  onSaved: (message: string) => void;
}) {
  const task = type === 'task';
  const label = task ? 'Task' : 'Habit';
  const [open, setOpen] = useState(false);
  const { userId } = useAdmin();
  const mutation = useSaveHabitDraft();
  const requestId = useRef<string | null>(null);
  const revision = useRef<number | undefined>(habit?.revision);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const form = useForm<AnnouncementValues>({
    resolver: zodResolver(announcementSchema),
    defaultValues: createDefaults(type),
  });
  function close() {
    if (mutation.isPending) return;
    if (
      form.formState.isDirty &&
      !window.confirm(`Discard your unsaved ${label.toLowerCase()} changes?`)
    )
      return;
    form.reset(createDefaults(type));
    requestId.current = null;
    setOpen(false);
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          close();
          return;
        }
        form.reset(habit ? draftValues(habit) : createDefaults(type));
        revision.current = habit?.revision;
        requestId.current = habit?.id ?? null;
        setOpen(true);
      }}
    >
      <Dialog.Trigger>
        <Button
          variant={habit ? 'outline' : 'solid'}
          aria-label={habit ? `Edit ${habit.name}` : undefined}
        >
          {habit ? <Pencil size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          {habit ? 'Edit' : `Create ${label}`}
        </Button>
      </Dialog.Trigger>
      <Dialog.Content maxWidth="760px">
        <Dialog.Title>
          {habit ? 'Edit' : 'Create'} {label}
        </Dialog.Title>
        <Dialog.Description size="2" mb="5">
          Save a draft, then turn on its status in the table when you are ready to notify users.
        </Dialog.Description>
        <form
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            form.clearErrors('root');
            requestId.current ??= crypto.randomUUID();
            try {
              const saved = await mutation.mutateAsync({
                userId,
                id: requestId.current,
                values,
                revision: revision.current,
              });
              if (!active.current) return;
              requestId.current = null;
              form.reset(createDefaults(type));
              setOpen(false);
              onSaved(
                `${saved.type === 'task' ? 'Task' : 'Habit'} draft saved. Turn on its status to publish and notify users.`,
              );
            } catch (error) {
              if (active.current)
                form.setError('root', {
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Could not save the draft. Your input is kept.',
                });
            }
          })}
        >
          <fieldset disabled={mutation.isPending}>
            <Flex direction="column" gap="4">
              <HabitDraftFields form={form} disabled={mutation.isPending} />
              <Text as="p" size="2" color="gray">
                Drafts can be edited and do not notify users. Once published, this{' '}
                {label.toLowerCase()} is locked.
              </Text>
              {form.formState.errors.root && (
                <Text as="p" role="alert" color="red">
                  {form.formState.errors.root.message}
                </Text>
              )}
              <Flex justify="end" gap="3" wrap="wrap">
                <Button
                  type="button"
                  variant="soft"
                  color="gray"
                  disabled={mutation.isPending}
                  onClick={close}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending
                    ? 'Saving…'
                    : habit
                      ? 'Save changes'
                      : `Create ${label.toLowerCase()} draft`}
                </Button>
              </Flex>
            </Flex>
          </fieldset>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
