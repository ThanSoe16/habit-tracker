'use client';

import { useState } from 'react';
import { AlertDialog, Button, Flex, Text, TextField } from '@radix-ui/themes';
import type { Account } from '@/features/admin/types';
import { useAccountCommand } from '@/features/admin/services/mutations';
import { useAdmin } from '@/components/shared/admin-provider';

export type AccountAction = { account: Account; action: 'delete' | 'block' | 'unblock' };
export function AccountActionDialog({
  account,
  action,
  onClose,
  onSaved,
}: AccountAction & { onClose: () => void; onSaved: (message: string) => void }) {
  const { userId } = useAdmin();
  const mutation = useAccountCommand();
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const label = { delete: 'Delete account', block: 'Block account', unblock: 'Unblock account' }[
    action
  ];
  const expected = account.email ?? account.id;
  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <AlertDialog.Content maxWidth="480px">
        <AlertDialog.Title>{label}</AlertDialog.Title>
        <AlertDialog.Description size="2">
          {action === 'delete'
            ? 'This permanently deletes the account and its account-owned data. This cannot be undone.'
            : action === 'block'
              ? 'The account will lose access to its cloud data and cannot sign in while blocked.'
              : 'The account will be able to sign in and access its data again.'}
        </AlertDialog.Description>
        <Text as="p" mt="4" weight="medium" className="account-email">
          {expected}
        </Text>
        {action === 'delete' && (
          <Text as="label" htmlFor="delete-confirmation" size="2">
            Type the email address or account ID above to confirm
            <TextField.Root
              id="delete-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              disabled={mutation.isPending}
              mt="2"
            />
          </Text>
        )}
        {error && (
          <Text as="p" color="red" role="alert" mt="4">
            {error}
          </Text>
        )}
        <Flex justify="end" gap="3" mt="5">
          <Button variant="soft" color="gray" disabled={mutation.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            color={action === 'unblock' ? 'indigo' : 'red'}
            disabled={mutation.isPending || (action === 'delete' && confirmation !== expected)}
            onClick={async () => {
              setError('');
              try {
                const result = await mutation.mutateAsync({
                  userId,
                  command: { action, id: account.id },
                });
                onSaved(
                  result.auditPending
                    ? 'Account changed. Its audit status needs review.'
                    : `Account ${action === 'delete' ? 'deleted' : action === 'block' ? 'blocked' : 'unblocked'}.`,
                );
                onClose();
              } catch {
                setError('Could not confirm the change. Check the audit log before retrying.');
              }
            }}
          >
            {mutation.isPending ? 'Working…' : label}
          </Button>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
