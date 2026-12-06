'use client';

import { Box, Card, Table, Text } from '@radix-ui/themes';
import { useAudit } from '@/features/admin/services/queries';
import { PageHeading } from '@/components/shared/page-heading';
import {
  ListControls,
  Pagination,
  QueryFeedback,
  useListParams,
} from '@/components/shared/list-controls';
import { DateTime, StatusBadge } from '@/components/shared/status-badge';

const statuses = [
  { value: 'all', label: 'All outcomes' },
  { value: 'succeeded', label: 'Succeeded' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Review required' },
];
export default function AuditLogPage() {
  const { params, setValues } = useListParams(statuses.map((item) => item.value));
  const query = useAudit(params);
  return (
    <Box>
      <PageHeading
        title="Audit log"
        description="A durable record of account changes made through the admin portal."
      />
      <Card className="table-panel" size="1">
        <ListControls
          search={params.search}
          status={params.status}
          statuses={statuses}
          placeholder="Search action, administrator, or target ID"
          onSearch={(q) => void setValues({ q, page: 1 })}
          onStatus={(status) => void setValues({ status, page: 1 })}
          onRefresh={() => void query.refetch()}
          fetching={query.isFetching}
        />
        <QueryFeedback
          pending={query.isPending}
          error={query.isError}
          retry={() => void query.refetch()}
        />
        {query.data && (
          <>
            <Box className="table-scroll">
              <Table.Root className="data-table">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeaderCell>Action</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Administrator</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Target account</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Outcome</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Time</Table.ColumnHeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {query.data.items.map((entry) => (
                    <Table.Row key={entry.id}>
                      <Table.RowHeaderCell>
                        <Text weight="medium">
                          {entry.action.charAt(0).toUpperCase() + entry.action.slice(1)} account
                        </Text>
                        <Text as="p" size="1" color="gray" className="mono" mt="1">
                          {entry.id}
                        </Text>
                      </Table.RowHeaderCell>
                      <Table.Cell>{entry.actor}</Table.Cell>
                      <Table.Cell className="mono">{entry.target_id ?? 'Not assigned'}</Table.Cell>
                      <Table.Cell>
                        <StatusBadge status={entry.status} />
                      </Table.Cell>
                      <Table.Cell>
                        <DateTime value={entry.created_at} />
                      </Table.Cell>
                    </Table.Row>
                  ))}
                  {query.data.items.length === 0 && (
                    <Table.Row>
                      <Table.Cell colSpan={5}>
                        <Text color="gray">No audit entries match these filters.</Text>
                      </Table.Cell>
                    </Table.Row>
                  )}
                </Table.Body>
              </Table.Root>
            </Box>
            <Pagination
              page={params.page}
              total={query.data.total}
              onChange={(page) => void setValues({ page })}
            />
          </>
        )}
      </Card>
      <Text as="p" mt="4" size="2" color="gray">
        Entries marked “Review required” were started but their final outcome was not recorded.
        Check the account before repeating the action. Passwords and message contents are excluded
        from this log.
      </Text>
    </Box>
  );
}
