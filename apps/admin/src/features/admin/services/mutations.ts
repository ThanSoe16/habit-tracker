'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AccountCommand } from '../types';
import { useAdmin } from '@/components/shared/admin-provider';
import { adminKeys } from './query-keys';

export function useAccountCommand() {
  const { service, userId } = useAdmin();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ command }: { userId: string; command: AccountCommand }) =>
      service.command(command),
    retry: false,
    onSuccess: async (saved, input) => {
      const userDataKey = [...adminKeys.scope(input.userId), 'user-data', saved.id];
      if (input.command.action === 'delete') {
        await queryClient.cancelQueries({ queryKey: userDataKey });
        queryClient.removeQueries({ queryKey: userDataKey });
      } else {
        await queryClient.invalidateQueries({ queryKey: userDataKey });
      }
      await Promise.all(
        ['accounts', 'audit', 'overview'].map((kind) =>
          queryClient.invalidateQueries({ queryKey: [...adminKeys.scope(input.userId), kind] }),
        ),
      );
    },
    // A failed Auth API operation still produces an audit entry.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: [...adminKeys.scope(userId), 'audit'] });
    },
  });
}
