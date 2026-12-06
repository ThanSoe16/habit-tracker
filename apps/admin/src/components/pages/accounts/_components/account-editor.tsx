'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Dialog, Flex, Text } from '@radix-ui/themes';
import {
  accountFieldsSchema,
  createAccountSchema,
  type Account,
  type CreateAccountValues,
} from '@/features/admin/types';
import { useAccountCommand } from '@/features/admin/services/mutations';
import { useAdmin } from '@/components/shared/admin-provider';
import { AccountFields } from './account-fields';

export function AccountEditor({
  account,
  onClose,
  onSaved,
}: {
  account: Account | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { userId } = useAdmin();
  const mutation = useAccountCommand();
  const creating = account === null;
  const form = useForm<CreateAccountValues>({
    resolver: zodResolver(
      creating ? createAccountSchema : accountFieldsSchema.extend({ password: z.string().max(0) }),
    ),
    defaultValues: { name: account?.name ?? '', email: account?.email ?? '', password: '' },
  });
  const pending = mutation.isPending;
  function close() {
    if (pending) return;
    if (!form.formState.isDirty || window.confirm('Discard your unsaved account changes?'))
      onClose();
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Content maxWidth="480px">
        <Dialog.Title>{creating ? 'Create account' : 'Edit account'}</Dialog.Title>
        <Dialog.Description size="2" mb="5">
          {creating
            ? 'Provision a verified email address and an initial password. No email will be sent.'
            : 'Changes apply immediately, including a change to the email address.'}
        </Dialog.Description>
        <form
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            form.clearErrors('root');
            try {
              const result = await mutation.mutateAsync({
                userId,
                command: creating
                  ? { action: 'create', ...values }
                  : { action: 'update', id: account.id, name: values.name, email: values.email },
              });
              form.reset({ name: result.name, email: result.email ?? '', password: '' });
              onSaved(
                result.auditPending
                  ? 'Account saved. Its audit status needs review.'
                  : creating
                    ? 'Account created.'
                    : 'Account updated.',
              );
              onClose();
            } catch {
              form.setError('root', {
                message:
                  'Could not confirm the change. Your input is kept. Check the audit log before retrying.',
              });
            }
          })}
        >
          <fieldset disabled={pending}>
            <AccountFields form={form} creating={creating} />
            {form.formState.errors.root && (
              <Text as="p" mt="4" color="red" role="alert">
                {form.formState.errors.root.message}
              </Text>
            )}
            <Flex justify="end" gap="3" mt="5">
              <Button type="button" variant="soft" color="gray" onClick={close} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? 'Saving…' : creating ? 'Create account' : 'Save changes'}
              </Button>
            </Flex>
          </fieldset>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
