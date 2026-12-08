'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Flex } from '@radix-ui/themes';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQueryIdentity } from '@/components/providers/query-provider';
import { useSubmissionScope } from '@/features/base/hooks/use-submission-scope';
import {
  useReadNotification,
  useRespondToInvitation,
} from '@/features/notifications/services/mutations';
import type { HabitNotification, InvitationDecision } from '@/features/notifications/types';
import { habitPath } from '@/features/habits/utils/habit-path';
import { getLocalDateString } from '@/utils/date-utils';
import {
  describeHabitSchedule,
  describeHabitMeasurement,
  describeHabitEndCondition,
} from '@habit-tracker/habit-settings';

export function InvitationCard({
  notification,
  onNavigate,
}: {
  notification: HabitNotification;
  onNavigate?: () => void;
}) {
  const userId = useQueryIdentity();
  const scope = useSubmissionScope();
  const read = useReadNotification();
  const response = useRespondToInvitation();
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  // Keep the confirmed result visible even when a following list refresh fails.
  const saved = response.data ?? notification;
  const habit = notification.habit_announcements;
  const task = habit.type === 'task';
  const pending = response.isPending || read.isPending;
  async function markRead() {
    if (!userId || notification.read_at) return;
    try {
      await scope.assertCurrent();
      await read.mutateAsync({ userId, id: notification.id });
      if (scope.isCurrent()) setError('');
    } catch {
      if (scope.isCurrent())
        setError('Could not mark this notification as read. Open its details again to retry.');
    }
  }
  async function respond(decision: InvitationDecision) {
    if (!userId) return;
    setError('');
    try {
      await scope.assertCurrent();
      await response.mutateAsync({
        userId,
        id: notification.id,
        decision,
        startDate: getLocalDateString(),
      });
      if (scope.isCurrent())
        toast.success(
          decision === 'accepted'
            ? task
              ? 'Task added to your one-time tasks.'
              : 'Habit added to your regular habits.'
            : task
              ? 'Task invitation rejected.'
              : 'Habit invitation rejected.',
        );
    } catch {
      if (scope.isCurrent())
        setError('Could not confirm your response. Refresh notifications and try again.');
    }
  }
  return (
    <Card>
      <CardHeader>
        <Flex align="center" justify="between" gap="3" wrap="wrap">
          <CardTitle>
            <h2 className="break-words">{habit.name}</h2>
          </CardTitle>
          <Flex gap="2" align="center">
            {!notification.read_at && !read.isSuccess && <Badge>New</Badge>}
            <Badge variant="secondary">
              {saved.status === 'pending'
                ? 'Awaiting response'
                : saved.status === 'accepted'
                  ? 'Accepted'
                  : 'Rejected'}
            </Badge>
          </Flex>
        </Flex>
        <CardDescription>
          {task ? 'One-time task invitation' : 'Regular habit invitation'} ·{' '}
          {new Date(notification.created_at).toLocaleDateString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Flex direction="column" gap="4">
          <Button
            variant="outline"
            disabled={pending}
            aria-expanded={expanded}
            aria-controls={`invitation-${notification.id}`}
            onClick={() => {
              setExpanded(!expanded);
              if (!expanded) void markRead();
            }}
          >
            {expanded ? 'Hide details' : task ? 'View task details' : 'View habit details'}
          </Button>
          {expanded && (
            <Flex id={`invitation-${notification.id}`} direction="column" gap="3">
              <p className="whitespace-pre-wrap break-words">{habit.description}</p>
              <p className="text-sm text-muted-foreground">
                {!task && <>{habit.habit_kind === 'quit' ? 'Quit a habit' : 'Build a habit'} · </>}
                {describeHabitSchedule(habit)}
              </p>
              {!task && (
                <p className="text-sm text-muted-foreground">{describeHabitMeasurement(habit)}</p>
              )}
              {!task && (
                <p className="text-sm text-muted-foreground">{describeHabitEndCondition(habit)}</p>
              )}
              <p className="text-sm text-muted-foreground">
                {task ? 'Task date' : 'Start date'}: {habit.start_date ?? 'When accepted'}
              </p>
              {saved.status === 'pending' && (
                <p className="text-sm text-muted-foreground">
                  {task
                    ? 'Accept to add this task to your One-Time Tasks for the task date above.'
                    : 'Accept to add your own copy with this schedule and goal. You can track and edit it with your other habits.'}
                </p>
              )}
            </Flex>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </Flex>
      </CardContent>
      {expanded && (
        <CardFooter>
          <Flex gap="3" wrap="wrap">
            {saved.status === 'pending' && (
              <>
                <Button disabled={pending} onClick={() => void respond('accepted')}>
                  {response.isPending ? 'Saving…' : task ? 'Accept task' : 'Accept habit'}
                </Button>
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() => void respond('rejected')}
                >
                  Reject
                </Button>
              </>
            )}
            {saved.status === 'accepted' && saved.habit_id && (
              <Button asChild variant="outline">
                <Link href={habitPath(saved.habit_id)} onClick={onNavigate}>
                  {task ? 'Open task' : 'Open habit'}
                </Link>
              </Button>
            )}
            {saved.status === 'rejected' && (
              <p className="text-sm text-muted-foreground">
                This {task ? 'task' : 'habit'} was not added.
              </p>
            )}
          </Flex>
        </CardFooter>
      )}
    </Card>
  );
}
