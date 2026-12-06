'use client';

import Link from 'next/link';
import { Badge, Box, Button, Callout, Card, Flex, Grid, Heading, Text } from '@radix-ui/themes';
import { UsersRound, ShieldBan, Mail, CircleCheck, ScrollText, Settings2 } from 'lucide-react';
import { useOverview } from '@/features/admin/services/queries';
import { PageHeading } from '@/components/shared/page-heading';
import { QueryFeedback } from '@/components/shared/list-controls';

export default function OverviewPage() {
  const query = useOverview();
  const data = query.data;
  return (
    <Box>
      <PageHeading
        title="Workspace overview"
        description="Account access, contact activity, and the tools to keep things running."
        action={
          <Button
            variant="outline"
            color="gray"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? 'Refreshing…' : 'Refresh overview'}
          </Button>
        }
      />
      <QueryFeedback
        pending={query.isPending}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {data && (
        <>
          <Grid columns={{ initial: '1', xs: '2', lg: '4' }} gap="4" mb="6">
            {[
              {
                label: 'Total accounts',
                value: data.accounts,
                caption: `${data.accounts - data.blocked} with active access`,
                icon: UsersRound,
              },
              {
                label: 'Blocked accounts',
                value: data.blocked,
                caption: 'Access currently restricted',
                icon: ShieldBan,
              },
              {
                label: 'Contact messages',
                value: data.messages,
                caption: 'Archived from your portfolio',
                icon: Mail,
              },
              {
                label: 'Messages accepted',
                value: data.sent,
                caption: 'Accepted by the SMTP server',
                icon: CircleCheck,
              },
            ].map(({ label, value, caption, icon: Icon }) => (
              <Card key={label} size="3">
                <Flex justify="between" align="center" mb="4">
                  <Text size="2" weight="medium" color="gray">
                    {label}
                  </Text>
                  <Icon size={40} className="metric-icon" />
                </Flex>
                <Text as="p" className="metric-value">
                  {value.toLocaleString()}
                </Text>
                <Text as="p" size="2" color="gray" mt="2">
                  {caption}
                </Text>
              </Card>
            ))}
          </Grid>
          {(data.failed > 0 || data.pending > 0) && (
            <Callout.Root color="amber" mb="5">
              <Callout.Text>
                {data.failed} failed messages and {data.pending} messages with unconfirmed delivery
                status. Review the contact message history.
              </Callout.Text>
            </Callout.Root>
          )}
          <Grid columns={{ initial: '1', md: '2' }} gap="5">
            <Card size="4">
              <Flex direction="column" gap="4">
                <Flex justify="between" align="center">
                  <Heading size="4">Manage your workspace</Heading>
                  <Badge color="indigo">Admin tools</Badge>
                </Flex>
                {[
                  {
                    href: '/accounts',
                    icon: UsersRound,
                    title: 'Accounts & access',
                    description: 'Create and update accounts, or block and restore access.',
                  },
                  {
                    href: '/messages',
                    icon: Mail,
                    title: 'Contact messages',
                    description: 'Read inquiries and check their email delivery status.',
                  },
                  {
                    href: '/audit-log',
                    icon: ScrollText,
                    title: 'Audit trail',
                    description: 'Review account changes and the administrator responsible.',
                  },
                ].map(({ href, icon: Icon, title, description }) => (
                  <Link className="section-link" href={href} key={href}>
                    <Flex gap="3" py="3">
                      <Icon size={22} />
                      <Box>
                        <Text as="p" weight="medium" mb="1">
                          {title}
                        </Text>
                        <Text as="p" size="2" color="gray">
                          {description}
                        </Text>
                      </Box>
                    </Flex>
                  </Link>
                ))}
              </Flex>
            </Card>
            <Card size="4">
              <Flex direction="column" gap="4">
                <Settings2 size={24} />
                <Heading size="4">Access at a glance</Heading>
                <Flex justify="between">
                  <Text color="gray">Unconfirmed email addresses</Text>
                  <Text weight="bold">{data.unconfirmed}</Text>
                </Flex>
                <Flex justify="between">
                  <Text color="gray">Messages needing review</Text>
                  <Text weight="bold">{data.pending}</Text>
                </Flex>
                <Text as="p" size="2" color="gray">
                  Administrator accounts are protected from changes in this portal. Membership is
                  managed by your database operator.
                </Text>
                <Text as="p" size="2" color="gray">
                  Contact history begins when archiving is enabled. SMTP acceptance does not confirm
                  inbox delivery.
                </Text>
              </Flex>
            </Card>
          </Grid>
        </>
      )}
    </Box>
  );
}
