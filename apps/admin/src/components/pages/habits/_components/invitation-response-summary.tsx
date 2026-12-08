'use client';

import { useId } from 'react';
import { Box, Button, Callout, Card, Flex, Grid, Heading, Skeleton, Text } from '@radix-ui/themes';
import { useInvitationResponseCounts } from '@/features/habit-announcements/services/queries';

const statuses = [
  { key: 'accepted', label: 'Accepted', color: 'green' },
  { key: 'rejected', label: 'Rejected', color: 'red' },
  { key: 'pending', label: 'Pending', color: 'amber' },
] as const;

export function InvitationResponseSummary({ id, draft }: { id: string; draft: boolean }) {
  const query = useInvitationResponseCounts(id);
  const titleId = useId();
  return (
    <Box role="region" aria-labelledby={titleId}>
      <Flex align="center" justify="between" gap="3" mb="3" wrap="wrap">
        <Heading as="h3" size="3" id={titleId}>
          Invitation responses
        </Heading>
        <Button
          size="1"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? 'Refreshing…' : query.isError ? 'Try again' : 'Refresh'}
        </Button>
      </Flex>
      {query.isPending && (
        <Grid
          columns={{ initial: '1', xs: '3' }}
          gap="3"
          aria-label="Loading invitation responses"
          aria-busy="true"
        >
          {statuses.map(({ key }) => (
            <Skeleton key={key} height="80px" />
          ))}
        </Grid>
      )}
      {query.isError && (
        <Callout.Root color="red" role="alert" mb="3">
          <Callout.Text>
            Could not load the latest invitation responses.
            {query.data
              ? ' Previously loaded counts are shown below.'
              : ' Try again to load the counts.'}
          </Callout.Text>
        </Callout.Root>
      )}
      {query.data && (
        <>
          <Grid columns={{ initial: '1', xs: '3' }} gap="3">
            {statuses.map(({ key, label, color }) => (
              <Card key={key} size="1">
                <Flex direction="column" gap="1">
                  <Text size="2" color={color}>
                    {label}
                  </Text>
                  <Text size="6" weight="bold">
                    {query.data[key].toLocaleString()}
                  </Text>
                </Flex>
              </Card>
            ))}
          </Grid>
          <Text as="p" size="2" color="gray" mt="2">
            {draft && query.data.total === 0
              ? 'No invitations sent. Publish this draft to notify users.'
              : `Total invitations: ${query.data.total.toLocaleString()}`}
          </Text>
        </>
      )}
    </Box>
  );
}
