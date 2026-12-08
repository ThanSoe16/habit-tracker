'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { PageHeaderActions } from '@/components/shared/page-header-actions';
import { NotificationInbox } from './_components/notification-inbox';

export default function NotificationsPage() {
  const [pageValue, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.min(100000, Math.max(1, pageValue));
  const onPageChange = useCallback(
    (value: number) => {
      void setPage(value);
    },
    [setPage],
  );
  return (
    <Flex direction="column" gap="5" p="4" className="mx-auto max-w-3xl pb-24">
      <Button asChild variant="ghost" size="sm">
        <Link href="/habits/today">Back to habits</Link>
      </Button>
      <Flex align="center" justify="between" gap="3">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <PageHeaderActions />
      </Flex>
      <p className="text-muted-foreground">
        Discover regular habits and one-time tasks from your admin. Review each invitation and
        choose whether to add it.
      </p>
      <NotificationInbox page={page} onPageChange={onPageChange} />
    </Flex>
  );
}
