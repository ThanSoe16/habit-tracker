'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Box,
  Button,
  Callout,
  Card,
  DropdownMenu,
  Flex,
  Table,
  Text,
} from '@radix-ui/themes';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useAccounts } from '@/features/admin/services/queries';
import { isBlocked, type Account } from '@/features/admin/types';
import { PageHeading } from '@/components/shared/page-heading';
import {
  ListControls,
  Pagination,
  QueryFeedback,
  useListParams,
} from '@/components/shared/list-controls';
import { DateTime, StatusBadge } from '@/components/shared/status-badge';
import { AccountEditor } from './_components/account-editor';
import { AccountActionDialog, type AccountAction } from './_components/account-action';

const statuses = [
  { value: 'all', label: 'All accounts' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'unconfirmed', label: 'Unconfirmed email' },
];
export default function AccountsPage() {
  const { params, setValues } = useListParams(statuses.map((item) => item.value));
  const query = useAccounts(params);
  const [editor, setEditor] = useState<{ account: Account | null } | null>(null);
  const [action, setAction] = useState<AccountAction | null>(null);
  const [notice, setNotice] = useState('');
  return (
    <Box>
      <PageHeading
        title="Accounts"
        description="Manage user profiles and control access to Habit Tracker."
        action={
          <Button onClick={() => setEditor({ account: null })}>
            <Plus size={17} />
            Create account
          </Button>
        }
      />
      {notice && (
        <Callout.Root color="green" mb="4" role="status">
          <Callout.Text>{notice}</Callout.Text>
        </Callout.Root>
      )}
      <Card className="table-panel" size="1">
        <ListControls
          search={params.search}
          status={params.status}
          statuses={statuses}
          placeholder="Search name, email, or account ID"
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
                    <Table.ColumnHeaderCell>Account</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Created</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Last sign in</Table.ColumnHeaderCell>
                    <Table.ColumnHeaderCell>Actions</Table.ColumnHeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {query.data.items.map((account) => (
                    <Table.Row key={account.id}>
                      <Table.RowHeaderCell>
                        <Flex direction="column" gap="1">
                          <Flex gap="2" align="center">
                            <Text weight="medium">{account.name || 'Unnamed account'}</Text>
                            {account.is_admin && <Badge color="indigo">Admin</Badge>}
                          </Flex>
                          <Text size="2" color="gray">
                            {account.email ?? 'No email address'}
                          </Text>
                          <Text className="mono" color="gray">
                            {account.id}
                          </Text>
                        </Flex>
                      </Table.RowHeaderCell>
                      <Table.Cell>
                        <Flex direction="column" gap="2" align="start">
                          <StatusBadge status={isBlocked(account) ? 'blocked' : 'active'} />
                          {!account.email_confirmed_at && <StatusBadge status="unconfirmed" />}
                        </Flex>
                      </Table.Cell>
                      <Table.Cell>
                        <DateTime value={account.created_at} />
                      </Table.Cell>
                      <Table.Cell>
                        <DateTime value={account.last_sign_in_at} />
                      </Table.Cell>
                      <Table.Cell>
                        <Flex align="center" gap="3">
                          <Button asChild size="2" variant="soft">
                            <Link href={`/accounts/${account.id}`}>View data</Link>
                          </Button>
                          {account.is_admin ? (
                            <Text size="2" color="gray">
                              Protected
                            </Text>
                          ) : (
                            <DropdownMenu.Root>
                              <DropdownMenu.Trigger>
                                <Button
                                  variant="ghost"
                                  color="gray"
                                  aria-label={`Manage ${account.email ?? account.id}`}
                                >
                                  <MoreHorizontal size={20} />
                                </Button>
                              </DropdownMenu.Trigger>
                              <DropdownMenu.Content>
                                <DropdownMenu.Item onSelect={() => setEditor({ account })}>
                                  Edit account
                                </DropdownMenu.Item>
                                <DropdownMenu.Item
                                  onSelect={() =>
                                    setAction({
                                      account,
                                      action: isBlocked(account) ? 'unblock' : 'block',
                                    })
                                  }
                                >
                                  {isBlocked(account) ? 'Unblock account' : 'Block account'}
                                </DropdownMenu.Item>
                                <DropdownMenu.Separator />
                                <DropdownMenu.Item
                                  color="red"
                                  onSelect={() => setAction({ account, action: 'delete' })}
                                >
                                  Delete account
                                </DropdownMenu.Item>
                              </DropdownMenu.Content>
                            </DropdownMenu.Root>
                          )}
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                  {query.data.items.length === 0 && (
                    <Table.Row>
                      <Table.Cell colSpan={5}>
                        <Text color="gray">No accounts match these filters.</Text>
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
      {editor && (
        <AccountEditor
          key={editor.account?.id ?? 'create'}
          account={editor.account}
          onClose={() => setEditor(null)}
          onSaved={setNotice}
        />
      )}
      {action && (
        <AccountActionDialog
          key={`${action.account.id}:${action.action}`}
          {...action}
          onClose={() => setAction(null)}
          onSaved={setNotice}
        />
      )}
    </Box>
  );
}
