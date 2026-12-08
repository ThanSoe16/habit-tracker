import type { AnnouncementType } from '../types';

export const announcementKeys = {
  scope: (userId: string) => ['admin', userId, 'habit-announcements'] as const,
  lists: (userId: string) => [...announcementKeys.scope(userId), 'list'] as const,
  responseCounts: (userId: string, id: string) =>
    [...announcementKeys.scope(userId), 'responses', id] as const,
  list: (userId: string, page: number, type: AnnouncementType) =>
    [...announcementKeys.lists(userId), type, page] as const,
};
