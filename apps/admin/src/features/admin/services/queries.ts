'use client';

import { useQuery } from '@tanstack/react-query';
import type { ListParams } from '../types';
import type { UserDataParams, RecordKey } from '../types/user-data';
import { useAdmin } from '@/components/shared/admin-provider';
import { adminKeys } from './query-keys';

export function useOverview() {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.overview(userId),
    queryFn: ({ signal }) => service.overview(signal),
  });
}
export function useUserSummary(id: string) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.userSummary(userId, id),
    queryFn: ({ signal }) => service.userSummary(id, signal),
  });
}
export function useUserRecords(params: UserDataParams, enabled: boolean) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.userRecords(userId, params),
    queryFn: ({ signal }) => service.userRecords(params, signal),
    enabled,
  });
}
export function useUserRecord(params: Omit<UserDataParams, 'page'> & { key: RecordKey }) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.userRecord(userId, params.userId, params.dataset, params.key),
    queryFn: ({ signal }) => service.userRecord(params, signal),
  });
}
export function useAccounts(params: ListParams) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.list(userId, 'accounts', params),
    queryFn: ({ signal }) => service.accounts(params, signal),
  });
}
export function useAudit(params: ListParams) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.list(userId, 'audit', params),
    queryFn: ({ signal }) => service.audit(params, signal),
  });
}
export function useMessages(params: ListParams) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.list(userId, 'messages', params),
    queryFn: ({ signal }) => service.messages(params, signal),
  });
}
export function useMessage(id: string) {
  const { userId, service } = useAdmin();
  return useQuery({
    queryKey: adminKeys.message(userId, id),
    queryFn: ({ signal }) => service.message(id, signal),
    enabled: Boolean(id),
  });
}
