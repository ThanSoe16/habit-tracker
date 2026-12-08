'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertDialog, Badge, Button, Flex, Switch, Text } from '@radix-ui/themes';
import { useAdmin } from '@/components/shared/admin-provider';
import { usePublishHabit } from '@/features/habit-announcements/services/mutations';
import type { HabitAnnouncement } from '@/features/habit-announcements/types';

export function HabitStatusSwitch({
  habit,
  onSaved,
}: {
  habit: HabitAnnouncement;
  onSaved: (message: string) => void;
}) {
  const { userId } = useAdmin();
  const mutation = usePublishHabit();
  const [open, setOpen] = useState(false);
  const revision = useRef(habit.revision);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const published = habit.status === 'published' || mutation.isSuccess;
  return (
    <Flex direction="column" gap="2" align="start">
      <Flex gap="2" align="center">
        <Switch
          checked={published}
          disabled={published || mutation.isPending}
          aria-label={`Publish ${habit.name}`}
          onCheckedChange={(checked) => {
            if (!checked || published) return;
            mutation.reset();
            revision.current = habit.revision;
            setOpen(true);
          }}
        />
        <Badge color={published ? 'green' : 'gray'}>{published ? 'Published' : 'Draft'}</Badge>
      </Flex>
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!mutation.isPending) setOpen(next);
        }}
      >
        <AlertDialog.Content maxWidth="480px">
          <AlertDialog.Title>Publish {habit.type === 'task' ? 'task' : 'habit'}?</AlertDialog.Title>
          <AlertDialog.Description>
            Publishing “{habit.name}” sends an invitation to every existing user. It permanently
            locks editing and cannot be switched off.
          </AlertDialog.Description>
          {mutation.isError && (
            <Text as="p" role="alert" color="red" mt="3">
              {mutation.error.message}
            </Text>
          )}
          <Flex justify="end" gap="3" mt="4">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray" disabled={mutation.isPending}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button
              disabled={mutation.isPending}
              onClick={async () => {
                try {
                  const saved = await mutation.mutateAsync({
                    userId,
                    id: habit.id,
                    revision: revision.current,
                  });
                  if (!active.current) return;
                  setOpen(false);
                  onSaved(`Published. ${saved.recipients} users received an invitation.`);
                } catch {
                  /* The mutation error stays in the dialog for retry. */
                }
              }}
            >
              {mutation.isPending ? 'Publishing…' : 'Publish and notify users'}
            </Button>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Flex>
  );
}
