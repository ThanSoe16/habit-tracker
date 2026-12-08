import { Badge, Box, Flex, Table, Text } from '@radix-ui/themes';
import {
  describeHabitMeasurement,
  describeHabitSchedule,
  describeHabitEndCondition,
} from '@habit-tracker/habit-settings';
import type { HabitAnnouncement, AnnouncementType } from '@/features/habit-announcements/types';
import { DateTime } from '@/components/shared/status-badge';
import { HabitDetailsDialog } from './habit-details-dialog';
import { HabitDraftDialog } from './habit-draft-dialog';
import { HabitStatusSwitch } from './habit-status-switch';

export function HabitsTable({
  habits,
  type,
  onSaved,
}: {
  habits: HabitAnnouncement[];
  type: AnnouncementType;
  onSaved: (message: string) => void;
}) {
  const task = type === 'task';
  return (
    <Box className="table-scroll">
      <Table.Root className="data-table" aria-label={task ? 'One-time tasks' : 'Regular habits'}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>{task ? 'Task' : 'Habit'}</Table.ColumnHeaderCell>
            {!task && (
              <>
                <Table.ColumnHeaderCell>Direction</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Schedule</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Goal &amp; Unit</Table.ColumnHeaderCell>
              </>
            )}
            <Table.ColumnHeaderCell>{task ? 'Task date' : 'Start date'}</Table.ColumnHeaderCell>
            {!task && <Table.ColumnHeaderCell>End condition</Table.ColumnHeaderCell>}
            <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>Created</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>Actions</Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {habits.map((habit) => (
            <Table.Row key={habit.id}>
              <Table.RowHeaderCell>
                <Flex direction="column" gap="1">
                  <Text weight="medium" className="data-preview">
                    {habit.name}
                  </Text>
                  <Text size="2" color="gray" className="data-preview">
                    {habit.description.length > 100
                      ? `${habit.description.slice(0, 100)}…`
                      : habit.description}
                  </Text>
                </Flex>
              </Table.RowHeaderCell>
              {!task && (
                <>
                  <Table.Cell>
                    <Badge variant="soft">{habit.habit_kind === 'quit' ? 'Quit' : 'Build'}</Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <Text className="data-preview">
                      {describeHabitSchedule(habit).length > 120
                        ? `${describeHabitSchedule(habit).slice(0, 120)}…`
                        : describeHabitSchedule(habit)}
                    </Text>
                  </Table.Cell>
                  <Table.Cell>
                    <Text className="data-preview">{describeHabitMeasurement(habit)}</Text>
                  </Table.Cell>
                </>
              )}
              <Table.Cell>{habit.start_date ?? 'When accepted'}</Table.Cell>
              {!task && (
                <Table.Cell>
                  <Text className="data-preview">{describeHabitEndCondition(habit)}</Text>
                </Table.Cell>
              )}
              <Table.Cell>
                <HabitStatusSwitch habit={habit} onSaved={onSaved} />
              </Table.Cell>
              <Table.Cell>
                <DateTime value={habit.created_at} />
              </Table.Cell>
              <Table.Cell>
                <Flex gap="2" wrap="wrap">
                  <HabitDetailsDialog habit={habit} />
                  {habit.status === 'draft' && (
                    <HabitDraftDialog type={habit.type} habit={habit} onSaved={onSaved} />
                  )}
                </Flex>
              </Table.Cell>
            </Table.Row>
          ))}
          {habits.length === 0 && (
            <Table.Row>
              <Table.Cell colSpan={task ? 5 : 9}>
                <Text color="gray">
                  No {task ? 'tasks' : 'habits'} created yet. Choose Create{' '}
                  {task ? 'Task' : 'Habit'} to save your first draft.
                </Text>
              </Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}
