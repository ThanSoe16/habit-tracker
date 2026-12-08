'use client';

import { useState } from 'react';
import { Box, Button, Dialog, Flex, Text } from '@radix-ui/themes';
import {
  describeHabitMeasurement,
  describeHabitSchedule,
  describeHabitEndCondition,
} from '@habit-tracker/habit-settings';
import type { HabitAnnouncement } from '@/features/habit-announcements/types';
import { DateTime } from '@/components/shared/status-badge';
import { InvitationResponseSummary } from './invitation-response-summary';

export function HabitDetailsDialog({ habit }: { habit: HabitAnnouncement }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <Button size="2" variant="soft" aria-label={`View details for ${habit.name}`}>
          View details
        </Button>
      </Dialog.Trigger>
      <Dialog.Content maxWidth="640px">
        <Dialog.Title className="data-value">{habit.name}</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          {habit.status === 'draft'
            ? 'Draft · Editable until published'
            : 'Published · Editing locked'}
        </Dialog.Description>
        <Flex direction="column" gap="4">
          <Text as="p" className="message-body">
            {habit.description}
          </Text>
          {open && <InvitationResponseSummary id={habit.id} draft={habit.status === 'draft'} />}
          {habit.type !== 'task' && (
            <Box>
              <Text as="p" size="2" color="gray">
                Direction
              </Text>
              <Text>{habit.habit_kind === 'quit' ? 'Quit a habit' : 'Build a habit'}</Text>
            </Box>
          )}
          <Box>
            <Text as="p" size="2" color="gray">
              Schedule
            </Text>
            <Text className="data-value">{describeHabitSchedule(habit)}</Text>
          </Box>
          {habit.type !== 'task' && (
            <Box>
              <Text as="p" size="2" color="gray">
                Goal &amp; Unit
              </Text>
              <Text>{describeHabitMeasurement(habit)}</Text>
            </Box>
          )}
          <Box>
            <Text as="p" size="2" color="gray">
              {habit.type === 'task' ? 'Task date' : 'Start date'}
            </Text>
            <Text>{habit.start_date ?? 'When accepted'}</Text>
          </Box>
          {habit.type === 'habit' && (
            <Box>
              <Text as="p" size="2" color="gray">
                End condition
              </Text>
              <Text>{describeHabitEndCondition(habit)}</Text>
            </Box>
          )}
          <Box>
            <Text as="p" size="2" color="gray">
              Created
            </Text>
            <DateTime value={habit.created_at} />
          </Box>
          {habit.published_at && (
            <Box>
              <Text as="p" size="2" color="gray">
                Published
              </Text>
              <DateTime value={habit.published_at} />
            </Box>
          )}
        </Flex>
        <Flex justify="end" mt="5">
          <Dialog.Close>
            <Button variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
