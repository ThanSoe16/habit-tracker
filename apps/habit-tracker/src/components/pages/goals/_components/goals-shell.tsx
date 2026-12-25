'use client';
import { useAppPathname } from '@/hooks/use-app-pathname';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { useGoalsStore } from '@/features/goals/store/use-goals-store';
import { cn } from '@/utils/cn';
import { GoalsAppSidebar } from './goals-sidebar';
import { isNativeApp } from '@/lib/native/runtime';
import { NativeSyncControl } from './native-sync-control';
import { SettingsPageHeader } from '@/components/shared/settings/settings-page-header';
import { PageHeaderActions } from '@/components/shared/page-header-actions';

function getHeader(pathname: string) {
  if (pathname.startsWith('/goals/manage')) {
    return { title: 'Goal list', description: 'Review and update your active goals.' };
  }
  if (pathname.startsWith('/goals/create')) {
    return { title: 'Create goal', description: 'Capture a goal, target date, money, and ideas.' };
  }
  if (pathname.startsWith('/goals/history')) {
    return { title: 'Goal history', description: 'Completed goals and notes.' };
  }
  if (pathname.startsWith('/goals/settings')) {
    return { title: 'Goal settings', description: 'Small preferences for this section.' };
  }
  return { title: 'Wishes', description: '' };
}

export function GoalsShell({
  children,
  sidebar,
}: {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}) {
  const pathname = useAppPathname();
  const goalsReady = useGoalsStore((state) => state.ready);
  const header = getHeader(pathname);
  const isHome = pathname === '/goals';
  const isSettings = pathname.startsWith('/goals/settings');
  const hasPageHeader =
    pathname.startsWith('/goals/manage') || pathname.startsWith('/goals/create');

  return (
    <SidebarProvider defaultOpen={false}>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        {sidebar ?? <GoalsAppSidebar />}
        <main className="w-full flex-1 overflow-x-hidden">
          <div
            className={cn(
              'mx-auto flex min-h-screen w-full flex-col px-4 pb-32',
              isSettings ? 'max-w-2xl gap-6 pt-6' : 'max-w-lg gap-3 pt-4',
            )}
          >
            {isSettings ? (
              <SettingsPageHeader
                title="Goal settings"
                description="Personalize your Goals home and manage completed goals."
                navigation={
                  <SidebarTrigger className="size-10 rounded-xl border border-border bg-card shadow-xs" />
                }
              />
            ) : (
              !hasPageHeader && (
                <header className="flex items-center justify-between px-1 py-1">
                  <SidebarTrigger
                    className={cn(
                      'flex size-10 items-center justify-center rounded-full text-foreground',
                      !isHome && 'border border-border bg-card shadow-xs',
                    )}
                  />
                  <div className="min-w-0 text-center">
                    <h1
                      className={cn(
                        'text-lg text-foreground',
                        isHome ? 'font-semibold' : 'font-black tracking-tight',
                      )}
                    >
                      {header.title}
                    </h1>
                    {header.description && (
                      <p className="max-w-56 truncate text-xs font-medium text-muted-foreground">
                        {header.description}
                      </p>
                    )}
                  </div>
                  <PageHeaderActions />
                </header>
              )
            )}

            {isNativeApp && <NativeSyncControl alwaysVisible={isSettings} />}
            {goalsReady ? (
              children
            ) : (
              <p role="status" className="px-1 py-8 text-sm text-muted-foreground">
                Loading goals...
              </p>
            )}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
