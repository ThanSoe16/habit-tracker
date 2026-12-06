import type { ListParams } from '../types';
import type { UserDataParams, RecordKey } from '../types/user-data';

export const adminKeys = {
  scope: (userId: string) => ['admin', userId] as const,
  access: (userId: string) => [...adminKeys.scope(userId), 'access'] as const,
  overview: (userId: string) => [...adminKeys.scope(userId), 'overview'] as const,
  list: (userId: string, kind: 'accounts' | 'audit' | 'messages', params: ListParams) =>
    [...adminKeys.scope(userId), kind, params] as const,
  message: (userId: string, id: string) => [...adminKeys.scope(userId), 'message', id] as const,
  userSummary: (viewerId: string, targetId: string) =>
    [...adminKeys.scope(viewerId), 'user-data', targetId, 'summary'] as const,
  userRecords: (viewerId: string, params: UserDataParams) =>
    [
      ...adminKeys.scope(viewerId),
      'user-data',
      params.userId,
      params.dataset,
      params.page,
    ] as const,
  userRecord: (viewerId: string, targetId: string, dataset: string, key: RecordKey) =>
    [...adminKeys.scope(viewerId), 'user-data', targetId, dataset, 'detail', key] as const,
};
