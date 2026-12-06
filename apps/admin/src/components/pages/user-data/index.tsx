'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { Badge, Box, Button, Card, Flex, Grid, Heading, Select, Text } from '@radix-ui/themes';
import { Check } from 'lucide-react';
import { useUserSummary } from '@/features/admin/services/queries';
import { userDatasetKeys, type UserSummary } from '@/features/admin/types/user-data';
import { isBlocked } from '@/features/admin/types';
import { PageHeading } from '@/components/shared/page-heading';
import { QueryFeedback } from '@/components/shared/list-controls';
import { DateTime, StatusBadge } from '@/components/shared/status-badge';
import { RecordsTable } from './_components/records-table';

export default function UserDataPage() {
  const { id } = useParams<{ id: string }>();
  if (!z.string().uuid().safeParse(id).success)
    return (
      <Box>
        <Heading as="h1">Invalid account</Heading>
        <Button asChild mt="4">
          <Link href="/accounts">Back to accounts</Link>
        </Button>
      </Box>
    );
  return <UserDataAccount key={id} id={id} />;
}

function UserDataAccount({ id }: { id: string }) {
  const query = useUserSummary(id);
  return (
    <Box>
      <Button asChild variant="soft" color="gray" mb="5">
        <Link href="/accounts">Back to accounts</Link>
      </Button>
      <QueryFeedback
        pending={query.isPending}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {query.data && (
        <>
          <PageHeading
            title={query.data.account.name || 'User data'}
            description={query.data.account.email ?? query.data.account.id}
            action={
              <Badge color="indigo" size="2">
                Read-only user data
              </Badge>
            }
          />
          <Card size="3" mb="5">
            <Flex gap="5" wrap="wrap" align="center">
              <StatusBadge status={isBlocked(query.data.account) ? 'blocked' : 'active'} />
              <Text size="2" color="gray">
                Created <DateTime value={query.data.account.created_at} />
              </Text>
              <Text size="2" color="gray">
                Last sign in <DateTime value={query.data.account.last_sign_in_at} />
              </Text>
              <Text className="mono" color="gray">
                {id}
              </Text>
            </Flex>
          </Card>
          <UserDataBrowser id={id} summary={query.data} />
        </>
      )}
      {query.isSuccess && query.data === null && <Text>This account is no longer available.</Text>}
    </Box>
  );
}

function UserDataBrowser({ id, summary }: { id: string; summary: UserSummary }) {
  const [values, setValues] = useQueryStates({
    dataset: parseAsStringLiteral(userDatasetKeys).withDefault('habits'),
    page: parseAsInteger.withDefault(1),
  });
  const current = summary.datasets.find((item) => item.key === values.dataset);
  const groups = [...new Set(summary.datasets.map((item) => item.group))];
  const page = Math.min(100000, Math.max(1, values.page));
  return (
    <Flex direction="column" gap="5">
      <Grid columns={{ initial: '2', sm: '4' }} gap="4">
        {groups.map((group) => {
          const datasets = summary.datasets.filter((item) => item.group === group);
          const count = datasets.reduce((total, item) => total + (item.count ?? 0), 0);
          const selected = current?.group === group;
          return (
            <Card key={group} asChild size="3" className="data-group-card">
              <button
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  void setValues({
                    dataset: datasets.find((item) => item.available)?.key ?? datasets[0].key,
                    page: 1,
                  })
                }
              >
                <Flex direction="column" gap="3">
                  <Flex align="center" justify="between" gap="2">
                    <Text size="3" weight="medium" color={selected ? 'indigo' : undefined}>
                      {group}
                    </Text>
                    {selected && <Check size={18} aria-hidden="true" />}
                  </Flex>
                  <Flex align="baseline" gap="2" wrap="wrap">
                    <Text size="6" weight="bold" color={selected ? 'indigo' : undefined}>
                      {count.toLocaleString()}
                    </Text>
                    <Text size="2" color="gray">
                      {count === 1 ? 'record' : 'records'}
                    </Text>
                  </Flex>
                </Flex>
              </button>
            </Card>
          );
        })}
      </Grid>
      <Flex justify="between" align="center" gap="3" wrap="wrap">
        <Flex gap="3" align="center">
          <Text as="label" htmlFor="user-dataset" size="2" weight="medium">
            Data type
          </Text>
          <Select.Root
            value={values.dataset}
            onValueChange={(dataset) => {
              const key = userDatasetKeys.find((item) => item === dataset);
              if (key) void setValues({ dataset: key, page: 1 });
            }}
          >
            <Select.Trigger id="user-dataset" aria-label="Select user data type" />
            <Select.Content>
              {groups.map((group) => (
                <Select.Group key={group}>
                  <Select.Label>{group}</Select.Label>
                  {summary.datasets
                    .filter((item) => item.group === group)
                    .map((item) => (
                      <Select.Item key={item.key} value={item.key}>
                        {item.label} · {item.available ? item.count : 'Unavailable'}
                      </Select.Item>
                    ))}
                </Select.Group>
              ))}
            </Select.Content>
          </Select.Root>
        </Flex>
        <Text size="2" color="gray">
          Saved cloud records for this account
        </Text>
      </Flex>
      {current && (
        <RecordsTable
          key={`${id}:${current.key}:${page}`}
          params={{ userId: id, dataset: current.key, page }}
          label={current.label}
          available={current.available}
          onPageChange={(nextPage) => void setValues({ page: nextPage })}
        />
      )}
      {current?.group === 'Media' && (
        <Text size="2" color="gray">
          Media records show file metadata. Photos, recordings, and download links are not loaded
          here.
        </Text>
      )}
    </Flex>
  );
}
