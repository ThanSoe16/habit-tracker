'use client';
import { AuthGuard } from '@/components/providers/auth-guard';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/use-user-store';
import { SettingsLoading, SettingsSaveStatus } from '@/components/settings/settings-controls';
import { isNativeApp } from '@/lib/native/runtime';
import { useDeviceConnection } from '@/lib/native/connectivity';
export default function RootPage() {
  const router = useRouter();
  const { isLoaded, homeSettings } = useUserStore();
  const connected = useDeviceConnection((state) => state.connected);
  useEffect(() => {
    if (isLoaded || (isNativeApp && connected === false))
      router.replace(`/habits/${homeSettings.homeDefaultView}`);
  }, [isLoaded, homeSettings.homeDefaultView, connected, router]);
  return (
    <AuthGuard>
      <div className="mx-auto max-w-lg p-6">
        <SettingsSaveStatus />
        <SettingsLoading />
      </div>
    </AuthGuard>
  );
}
