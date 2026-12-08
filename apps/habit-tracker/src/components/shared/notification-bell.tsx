'use client';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUnreadNotifications } from '@/features/notifications/services/queries';
import { NotificationDrawer } from '@/components/pages/notifications/_components/notification-drawer';

const bellClassName = 'relative size-10 rounded-full shadow-xs';

export function NotificationBell() {
  const query = useUnreadNotifications();
  const isMobile = useIsMobile();
  const count = query.data;
  const label = count
    ? `Notifications, ${count} unread`
    : query.isError
      ? 'Notifications, unread count unavailable'
      : 'Notifications';
  const content = (
    <>
      <Bell aria-hidden="true" />
      {count !== undefined && count > 0 && (
        <Badge
          variant="secondary"
          className="absolute -right-1 -top-1 min-w-5 px-1 ring-2 ring-background"
          aria-hidden="true"
        >
          {count > 99 ? '99+' : count}
        </Badge>
      )}
    </>
  );
  if (isMobile)
    return (
      <NotificationDrawer>
        <Button
          type="button"
          size="icon"
          className={bellClassName}
          aria-label={label}
          title="Notifications"
        >
          {content}
        </Button>
      </NotificationDrawer>
    );
  return (
    <Button asChild size="icon" className={bellClassName}>
      <Link href="/notifications" aria-label={label} title="Notifications">
        {content}
      </Link>
    </Button>
  );
}
