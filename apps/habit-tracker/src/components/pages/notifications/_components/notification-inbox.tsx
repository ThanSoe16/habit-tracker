'use client';

import { useEffect } from 'react';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQueryIdentity } from '@/components/providers/query-provider';
import { useNotifications } from '@/features/notifications/services/queries';
import { LIST_PAGE_SIZE } from '@/lib/supabase/pagination';
import { InvitationCard } from './invitation-card';

export function NotificationInbox({
  page,
  onPageChange,
  onNavigate,
}: {
  page: number;
  onPageChange: (page: number) => void;
  onNavigate?: () => void;
}) {
  const userId = useQueryIdentity();
  const query = useNotifications(page);
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / LIST_PAGE_SIZE)) : undefined;
  useEffect(() => {
    if (pages && page > pages) onPageChange(pages);
  }, [pages, page, onPageChange]);
  return (
    <Flex direction="column" gap="4">
      <Flex justify="end">
        <Button
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </Flex>
      {query.isPending && !query.isError && (
        <Skeleton className="h-32 w-full" aria-label="Loading notifications" />
      )}
      {query.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            <Flex direction="column" gap="3">
              <p>
                Could not load the latest notifications. Previously loaded invitations are kept.
              </p>
              <Button
                variant="outline"
                disabled={query.isFetching}
                onClick={() => void query.refetch()}
              >
                Try again
              </Button>
            </Flex>
          </AlertDescription>
        </Alert>
      )}
      {query.data?.total === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>You’re all caught up</EmptyTitle>
            <EmptyDescription>New habit and task invitations will appear here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {query.data?.rows.map((notification) => (
        <InvitationCard
          key={`${userId}:${notification.id}`}
          notification={notification}
          onNavigate={onNavigate}
        />
      ))}
      {pages !== undefined && (
        <Flex justify="between" align="center" gap="3">
          <Button
            variant="outline"
            disabled={page <= 1 || query.isFetching}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <p className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </p>
          <Button
            variant="outline"
            disabled={page >= pages || query.isFetching}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </Flex>
      )}
    </Flex>
  );
}
