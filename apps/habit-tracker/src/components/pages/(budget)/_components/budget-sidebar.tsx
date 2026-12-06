'use client';
import { useAppPathname } from '@/hooks/use-app-pathname';
import { useSettingsRouter } from '@/features/settings/use-unsaved-changes';
import * as React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider as ShadcnSidebarProvider,
  useSidebar as useShadcnSidebar,
} from '@/components/ui/sidebar';
import {
  Home,
  Calendar,
  TrendingDown,
  TrendingUp,
  Users,
  BarChart3,
  Settings,
  ArrowRightLeft,
  HandCoins,
  Wallet,
  Sun,
  Moon,
  Gem,
  PiggyBank,
  HeartHandshake,
} from 'lucide-react';
import { LogoutButton } from '@/components/shared/buttons/logout-button';
import { cn } from '@/utils/cn';
import { useUserStore } from '@/store/use-user-store';


export function BudgetAppSidebar() {
  const { name, avatarEmoji, theme, setTheme } = useUserStore();
  const router = useSettingsRouter();
  const pathname = useAppPathname();
  const { setOpenMobile } = useShadcnSidebar();

  const isHomeActive = pathname === '/budget';
  const isFamilyActive = pathname === '/budget/family';
  const isIncomeActive = pathname === '/budget/income';
  const isExpensesActive = pathname === '/budget/expenses';
  const isSalaryActive = pathname === '/budget/salary';
  const isExchangeActive = pathname === '/budget/exchange';
  const isLoansActive = pathname === '/budget/loans';
  const isGoldActive = pathname === '/budget/gold';
  const isReportsActive = pathname === '/budget-generals/reports';
  const isSettingsActive = pathname === '/budget-generals/settings';

  const menuSections = [
    {
      title: 'BUDGET',
      items: [
        {
          id: 'budget-home',
          label: 'Home',
          icon: Home,
          action: () => {
            router.push('/budget');
            setOpenMobile(false);
          },
          isActive: isHomeActive,
        },
        {
          id: 'budget-family',
          label: 'Family Budget',
          icon: Users,
          action: () => {
            router.push('/budget/family');
            setOpenMobile(false);
          },
          isActive: isFamilyActive,
        },
        {
          id: 'budget-relationship-funds',
          label: 'Relationship Funds',
          icon: HeartHandshake,
          action: () => {
            router.push('/budget/relationship-funds');
            setOpenMobile(false);
          },
          isActive: pathname === '/budget/relationship-funds',
        },
        {
          id: 'budget-income',
          label: 'Income',
          icon: TrendingUp,
          action: () => {
            router.push('/budget/income');
            setOpenMobile(false);
          },
          isActive: isIncomeActive,
        },
        {
          id: 'budget-expenses',
          label: 'Expenses',
          icon: TrendingDown,
          action: () => {
            router.push('/budget/expenses');
            setOpenMobile(false);
          },
          isActive: isExpensesActive,
        },
        {
          id: 'budget-salary',
          label: 'Monthly Salary',
          icon: Calendar,
          action: () => {
            router.push('/budget/salary');
            setOpenMobile(false);
          },
          isActive: isSalaryActive,
        },
        {
          id: 'budget-exchange',
          label: 'Currency Exchange',
          icon: ArrowRightLeft,
          action: () => {
            router.push('/budget/exchange');
            setOpenMobile(false);
          },
          isActive: isExchangeActive,
        },
        {
          id: 'budget-loans',
          label: 'Loan & Borrow',
          icon: HandCoins,
          action: () => {
            router.push('/budget/loans');
            setOpenMobile(false);
          },
          isActive: isLoansActive,
        },
        {
          id: 'budget-gold',
          label: 'Gold Holdings',
          icon: Gem,
          action: () => {
            router.push('/budget/gold');
            setOpenMobile(false);
          },
          isActive: isGoldActive,
        },
        {
          id: 'budget-savings',
          label: 'Savings',
          icon: PiggyBank,
          action: () => {
            router.push('/budget/savings');
            setOpenMobile(false);
          },
          isActive: pathname === '/budget/savings',
        },
      ],
    },
    {
      title: 'GENERAL',
      items: [
        {
          id: 'budget-reports',
          label: 'Budget Reports',
          icon: BarChart3,
          action: () => {
            router.push('/budget-generals/reports');
            setOpenMobile(false);
          },
          isActive: isReportsActive,
        },
        {
          id: 'budget-settings',
          label: 'Budget Settings',
          icon: Settings,
          action: () => {
            router.push('/budget-generals/settings');
            setOpenMobile(false);
          },
          isActive: isSettingsActive,
        },
      ],
    },
  ];

  const handleThemeToggle = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
    }
  };

  return (
    <Sidebar className="border-r border-gray-100 dark:border-zinc-800/80 bg-[#fffefb] dark:bg-[#12161f] text-gray-900 dark:text-zinc-100 p-0">
      {/* 1. LOGO HEADER */}
      <SidebarHeader className="p-5 border-none bg-transparent">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-black text-xl shadow-md shadow-primary/30">
            <Wallet className="w-5 h-5 fill-white stroke-none text-emerald-600" />
          </div>
          <h2 className="font-extrabold text-base text-gray-900 dark:text-white tracking-tight">
            Budget Tracker
          </h2>
        </div>
      </SidebarHeader>

      {/* 2. MENU SECTIONS */}
      <SidebarContent className="px-3 py-1 space-y-4 bg-transparent overflow-y-auto no-scrollbar">
        {menuSections.map((section) => (
          <SidebarGroup key={section.title} className="p-0 space-y-1">
            <SidebarGroupLabel className="text-[11px] font-black text-gray-400 dark:text-zinc-500 tracking-wider px-3 mb-1 uppercase">
              {section.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        variant="primary"
                        onClick={item.action}
                        isActive={item.isActive}
                        className={cn(
                          'w-full flex items-center justify-between px-3 py-5 rounded font-bold text-xs transition-all duration-150',
                          item.isActive
                            ? 'font-extrabold shadow-2xs'
                            : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800/60',
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={cn(
                              'w-4 h-4 shrink-0',
                              item.isActive
                                ? 'text-primary-foreground'
                                : 'text-gray-500 dark:text-zinc-400',
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* 3. LIGHT / DARK MODE TOGGLE & PROFILE FOOTER */}
      <SidebarFooter className="p-4 space-y-4 border-t border-gray-100 dark:border-zinc-800/80 bg-transparent">
        {/* Light / Dark Mode Toggle Pill */}
        <div className="bg-[#f3f4f6] dark:bg-zinc-800/80 p-1 rounded-full flex items-center gap-1 border border-gray-200/50 dark:border-zinc-700/40">
          <button
            type="button"
            onClick={() => handleThemeToggle('light')}
            className={cn(
              'flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
              theme !== 'dark'
                ? 'bg-white text-gray-900 shadow-sm font-black'
                : 'text-gray-400 hover:text-white',
            )}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => handleThemeToggle('dark')}
            className={cn(
              'flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
              theme === 'dark'
                ? 'bg-primary text-primary-foreground shadow-sm font-black'
                : 'text-gray-500 hover:text-gray-900',
            )}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>
        </div>

        {/* User Profile Bar */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              router.push('/account');
              setOpenMobile(false);
            }}
            className="flex items-center gap-3 text-left min-w-0 flex-1"
          >
            <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-zinc-700 text-base flex items-center justify-center shrink-0">
              {avatarEmoji || '💰'}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-extrabold text-xs text-gray-900 dark:text-white truncate">
                {name || 'User'}
              </h4>
              <p className="text-[10px] text-gray-400 dark:text-zinc-400 truncate">
                Budget Tracker
              </p>
            </div>
          </button>

          <LogoutButton />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export { ShadcnSidebarProvider };
