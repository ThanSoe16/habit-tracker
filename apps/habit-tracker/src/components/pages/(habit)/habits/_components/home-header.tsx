'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { PageHeaderActions } from '@/components/shared/page-header-actions';

interface HomeHeaderProps {
  formattedDate: string;
}

export function HomeHeader({ formattedDate }: HomeHeaderProps) {
  return (
    <header className="flex justify-between items-center px-1 py-1">
      {/* Shadcn Sidebar Trigger */}
      <SidebarTrigger className="w-10 h-10 rounded-full bg-white dark:bg-zinc-800 shadow-xs border border-gray-100 dark:border-zinc-700 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition-colors" />

      {/* Title */}
      <h1 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">
        {formattedDate || 'Today'}
      </h1>

      <PageHeaderActions />
    </header>
  );
}
