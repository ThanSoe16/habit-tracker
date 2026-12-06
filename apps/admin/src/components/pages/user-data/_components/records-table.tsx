'use client';

import { useState } from 'react';
import { Box, Button, Card, Flex, Heading, Table, Text } from '@radix-ui/themes';
import type { UserDataParams, UserRecord } from '@/features/admin/types/user-data';
import { useUserRecords } from '@/features/admin/services/queries';
import { Pagination, QueryFeedback } from '@/components/shared/list-controls';
import { fieldLabel, recordTitle, shortValue } from './data-values';
import { RecordDialog } from './record-dialog';

export function RecordsTable({
  params,
  label,
  available,
  onPageChange,
}: {
  params: UserDataParams;
  label: string;
  available: boolean;
  onPageChange: (page: number) => void;
}) {
  const query = useUserRecords(params, available);
  const data = query.data;
  const [selected, setSelected] = useState<UserRecord | null>(null);
  if (!available)
    return (
      <Card size="3">
        <Text>This dataset is unavailable in this installation.</Text>
      </Card>
    );
  return (
    <Card className="table-panel" size="1">
      <Flex p="4" align="center" justify="between" gap="3">
        <Box>
          <Heading size="4">{label}</Heading>
          <Text size="2" color="gray">
            Select a record to read its full details.
          </Text>
        </Box>
        <Button
          variant="outline"
          color="gray"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          {query.isFetching ? 'Refreshing…' : 'Refresh records'}
        </Button>
      </Flex>
      <QueryFeedback
        pending={query.isPending}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {data && (
        <>
          <Box className="table-scroll">
            <Table.Root className="data-table">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeaderCell>Record</Table.ColumnHeaderCell>
                  {data.fields.map((field) => (
                    <Table.ColumnHeaderCell key={field}>{fieldLabel(field)}</Table.ColumnHeaderCell>
                  ))}
                  <Table.ColumnHeaderCell>Details</Table.ColumnHeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {data.items.map((record) => (
                  <Table.Row key={JSON.stringify(record.key)}>
                    <Table.RowHeaderCell>
                      <Text weight="medium">{recordTitle(record)}</Text>
                    </Table.RowHeaderCell>
                    {data.fields.map((field) => (
                      <Table.Cell key={field}>
                        <Text className="data-preview">
                          {shortValue(record.values[field] ?? null)}
                        </Text>
                      </Table.Cell>
                    ))}
                    <Table.Cell>
                      <Button
                        variant="soft"
                        size="2"
                        onClick={() => setSelected(record)}
                        aria-label={`View details for ${recordTitle(record)}`}
                      >
                        View details
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
                {data.items.length === 0 && (
                  <Table.Row>
                    <Table.Cell colSpan={data.fields.length + 2}>
                      <Text color="gray">This user has no records in {label.toLowerCase()}.</Text>
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Root>
          </Box>
          <Pagination page={params.page} total={data.total} onChange={onPageChange} />
        </>
      )}
      {query.isSuccess && query.data === null && (
        <Box p="4">
          <Text>This account is no longer available.</Text>
        </Box>
      )}
      {selected && (
        <RecordDialog
          userId={params.userId}
          dataset={params.dataset}
          recordKey={selected.key}
          title={recordTitle(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </Card>
  );
}
