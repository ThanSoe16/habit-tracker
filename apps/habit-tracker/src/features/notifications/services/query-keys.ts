export const notificationKeys = {
  scope: (userId: string | null) => ['notifications', userId] as const,
  list: (userId: string | null, page: number) => ['notifications', userId, 'list', page] as const,
  unread: (userId: string | null) => ['notifications', userId, 'unread'] as const,
};
