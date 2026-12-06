import { z } from 'zod';
import type { StateStorage } from 'zustand/middleware';
import { indexedDbStorage } from './indexed-db-storage';
import {
  appearanceSettingsSchema,
  homeSettingsSchema,
  moodSettingsSchema,
  themeSchema,
} from '@/store/use-user-store';

const schema = z.object({
  name: z.string(),
  avatarEmoji: z.string(),
  theme: themeSchema,
  appearanceSettings: appearanceSettingsSchema,
  homeSettings: homeSettingsSchema,
  moodSettings: moodSettingsSchema,
  remindersEnabled: z.boolean(),
  dailyReminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

/** A view-only account cache. Restoring it never submits a profile to Supabase. */
export function createProfileCache(storage: StateStorage) {
  return {
    async read(userId: string) {
      const value = await storage.getItem(`mobile-profile:${userId}`);
      return value ? schema.parse(JSON.parse(value)) : null;
    },
    async save(userId: string, value: z.input<typeof schema>) {
      await storage.setItem(`mobile-profile:${userId}`, JSON.stringify(schema.parse(value)));
    },
  };
}

export const mobileProfileCache = createProfileCache(indexedDbStorage);
