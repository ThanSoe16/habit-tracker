'use client';

import { parseAsInteger, useQueryState } from 'nuqs';
import { Button, Callout, Card, Flex, Heading } from '@radix-ui/themes';
import { useState } from 'react';
import { useAdmin } from '@/components/shared/admin-provider';
import { PageHeading } from '@/components/shared/page-heading';
import { Pagination, QueryFeedback } from '@/components/shared/list-controls';
import { useAnnouncements } from '@/features/habit-announcements/services/queries';
import { HabitDraftDialog } from './_components/habit-draft-dialog';
import { HabitsTable } from './_components/habits-table';
import type { AnnouncementType } from '@/features/habit-announcements/types';

export default function HabitsPage({ type }: { type: AnnouncementType }) {
  const { userId } = useAdmin();
  const [pageValue, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.min(100000, Math.max(1, pageValue));
  const query = useAnnouncements(page, type);
  const task = type === 'task';
  const [message, setMessage] = useState('');
  return (
    <Flex direction="column" gap="5">
      <PageHeading
        title={task ? 'One-Time Tasks' : 'Regular Habits'}
        description={
          task
            ? 'Create and edit drafts, then publish tasks for users to accept.'
            : 'Create and edit drafts, then publish habits with repeat schedules and goals.'
        }
        action={
          <HabitDraftDialog
            key={`${userId}:${type}`}
            type={type}
            onSaved={(text) => {
              setMessage(text);
              void setPage(1);
            }}
          />
        }
      />
      {message && (
        <Callout.Root role="status">
          <Callout.Text>{message}</Callout.Text>
        </Callout.Root>
      )}
      <Card className="table-panel" size="1">
        <Flex align="center" justify="between" gap="3" p="4" wrap="wrap">
          <Heading as="h2" size="5">
            {task ? 'Tasks' : 'Habits'}
          </Heading>
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        </Flex>
        <QueryFeedback
          pending={query.isPending}
          error={query.isError}
          retry={() => void query.refetch()}
        />
        {query.data && (
          <>
            <HabitsTable key={userId} habits={query.data.items} type={type} onSaved={setMessage} />
            <Pagination
              page={page}
              total={query.data.total}
              onChange={(value) => void setPage(value)}
            />
          </>
        )}
      </Card>
    </Flex>
  );
}
