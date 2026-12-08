'use client';
import { useAppPathname } from '@/hooks/use-app-pathname';
import React from 'react';
import { SettingsPageHeader } from '@/components/shared/settings/settings-page-header';
import { cn } from '@/utils/cn';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { BudgetAppSidebar } from '@/components/pages/(budget)/_components/budget-sidebar';
import { BudgetSyncStatus } from '@/components/pages/(budget)/_components/budget-sync-status';
import { Wallet } from 'lucide-react';
import { PageHeaderActions } from '@/components/shared/page-header-actions';

export default function BudgetLayout({ children }: { children: React.ReactNode }) {
  const isSettings = useAppPathname().endsWith('/settings');
  return (
    <SidebarProvider defaultOpen={false}>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <BudgetAppSidebar />
        <main className="flex-1 w-full overflow-x-hidden">
          <div
            className={cn(
              'w-full mx-auto px-4 pt-6 pb-28',
              isSettings ? 'max-w-2xl flex flex-col gap-6' : 'max-w-lg space-y-5',
            )}
          >
            {isSettings ? (
              <SettingsPageHeader
                title="Budget settings"
                description="Manage currencies, wallet balances, and your budget data."
                navigation={
                  <SidebarTrigger className="size-10 rounded-xl border border-border bg-card shadow-xs" />
                }
              />
            ) : (
              <header className="flex justify-between items-center py-1">
                <SidebarTrigger className="w-10 h-10 rounded-full bg-gray-50 dark:bg-zinc-900 shadow-xs border border-gray-200 dark:border-zinc-800 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors" />

                <h1 className="text-lg font-black tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                  {'Budget Tracker'} <Wallet className="w-5 h-5 text-primary" />
                </h1>

                <PageHeaderActions />
              </header>
            )}
            {!isSettings && <BudgetSyncStatus />}
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
