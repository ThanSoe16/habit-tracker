'use client';

import { useState } from 'react';
import { Box, Button, Card, Dialog, Flex, Table, Text } from '@radix-ui/themes';
import { useMessage, useMessages } from '@/features/admin/services/queries';
import { PageHeading } from '@/components/shared/page-heading';
import {
  ListControls,
  Pagination,
  QueryFeedback,
  useListParams,
} from '@/components/shared/list-controls';
import { DateTime, StatusBadge } from '@/components/shared/status-badge';

const statuses = [
  { value: 'all', label: 'All statuses' },
  { value: 'sent', label: 'SMTP accepted' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Review required' },
];
export default function MessagesPage() {
  const { params, setValues } = useListParams(statuses.map((item) => item.value));
  const query = useMessages(params);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Box>
      <PageHeading
        title="Contact messages"
        description="Inquiries submitted through the portfolio contact form."
      />
      <Card className="table-panel" size="1">
        <ListControls
          search={params.search}
          status={params.status}
          statuses={statuses}
          placeholder="Search sender, email, or topic"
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
                    <Table.ColumnHeaderCell>Sender</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Topic</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Delivery status</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Received</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Message</Table.ColumnHeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {query.data.items.map((message) => (
                    <Table.Row key={message.id}>
                      <Table.RowHeaderCell>
                        <Text as="p" weight="medium">
                          {message.name}
                        </Text>
                        <Text as="p" color="gray" size="2">
                          {message.email}
                        </Text>
                      </Table.RowHeaderCell>
                      <Table.Cell>{message.topic}</Table.Cell>
                      <Table.Cell>
                        <StatusBadge status={message.status} />
                      </Table.Cell>
                      <Table.Cell>
                        <DateTime value={message.created_at} />
                      </Table.Cell>
                      <Table.Cell>
                        <Button
                          variant="soft"
                          size="2"
                          onClick={() => setSelected(message.id)}
                          aria-label={`Read message from ${message.name}`}
                        >
                          Read message
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                  {query.data.items.length === 0 && (
                    <Table.Row>
                      <Table.Cell colSpan={5}>
                        <Text color="gray">No archived contact messages match these filters.</Text>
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
        History starts when contact archiving is configured. “SMTP accepted” means the mail server
        accepted the message; inbox delivery is not tracked.
      </Text>
      {selected && <MessageDialog key={selected} id={selected} onClose={() => setSelected(null)} />}
    </Box>
  );
}

function MessageDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useMessage(id);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content maxWidth="640px">
        <Dialog.Title>Contact message</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          Submitted through the portfolio contact form.
        </Dialog.Description>
        <QueryFeedback
          pending={query.isPending}
          error={query.isError}
          retry={() => void query.refetch()}
        />
        {query.data && (
          <Flex direction="column" gap="4">
            <Box>
              <Text as="p" size="2" color="gray">
                From
              </Text>
              <Text as="p" weight="medium">
                {query.data.name} · {query.data.email}
              </Text>
            </Box>
            <Flex justify="between" gap="3" wrap="wrap">
              <Text weight="medium">{query.data.topic}</Text>
              <StatusBadge status={query.data.status} />
            </Flex>
            <Text size="2" color="gray">
              <DateTime value={query.data.created_at} />
            </Text>
            <Card>
              <Text as="p" className="message-body">
                {query.data.message}
              </Text>
            </Card>
          </Flex>
        )}
        {query.isSuccess && query.data === null && <Text>This message is unavailable.</Text>}
        <Flex justify="end" mt="5">
          <Dialog.Close>
            <Button variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
