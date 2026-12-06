'use client';

import { SettingsSaveStatus } from '@/components/settings/settings-controls';
import { useSettingsSync } from '@/features/settings/sync-status';

export function BudgetSyncStatus() {
  const status = useSettingsSync((state) => state.budget.status);
  return status === 'idle' ? null : <SettingsSaveStatus scope="budget" />;
}
