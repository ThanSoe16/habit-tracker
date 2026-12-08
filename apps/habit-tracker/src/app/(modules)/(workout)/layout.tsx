'use client';
import { useAppPathname } from '@/hooks/use-app-pathname';
import React from 'react';
import { SettingsPageHeader } from '@/components/shared/settings/settings-page-header';
import { cn } from '@/utils/cn';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { WorkoutAppSidebar } from '@/components/pages/(workout)/_components/workout-sidebar';
import { Dumbbell } from 'lucide-react';
import { PageHeaderActions } from '@/components/shared/page-header-actions';

export default function WorkoutLayout({ children }: { children: React.ReactNode }) {
  const isSettings = useAppPathname().endsWith('/settings');
  return (
    <SidebarProvider defaultOpen={false}>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <WorkoutAppSidebar />
        <main className="flex-1 w-full overflow-x-hidden">
          <div
            className={cn(
              'w-full mx-auto px-4 pt-6 pb-28',
              isSettings ? 'max-w-2xl flex flex-col gap-6' : 'max-w-lg space-y-5',
            )}
          >
            {isSettings ? (
              <SettingsPageHeader
                title="Workout settings"
                description="Set up your units, training defaults, and rest timer."
                navigation={
                  <SidebarTrigger className="size-10 rounded-xl border border-border bg-card shadow-xs" />
                }
              />
            ) : (
              <header className="flex justify-between items-center py-1">
                <SidebarTrigger className="w-10 h-10 rounded-full bg-white dark:bg-zinc-800 shadow-xs border border-gray-100 dark:border-zinc-700 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition-colors" />

                <h1 className="text-lg font-black tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                  {'Gym & Fitness Split'} <Dumbbell className="w-5 h-5 text-primary" />
                </h1>

                <PageHeaderActions />
              </header>
            )}
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
