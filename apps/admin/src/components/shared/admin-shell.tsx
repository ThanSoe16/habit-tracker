'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Flex, Text, Badge, Separator } from '@radix-ui/themes';
import {
  LayoutDashboard,
  UsersRound,
  Mail,
  ScrollText,
  ShieldCheck,
  Sparkles,
  ListChecks,
} from 'lucide-react';
import { SignOutButton } from './admin-provider';

const links = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/accounts', label: 'Accounts', icon: UsersRound },
  { href: '/habits/regular', label: 'Regular Habits', icon: Sparkles },
  { href: '/habits/one-time', label: 'One-Time Tasks', icon: ListChecks },
  { href: '/messages', label: 'Contact messages', icon: Mail },
  { href: '/audit-log', label: 'Audit log', icon: ScrollText },
];
export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Flex className="admin-shell" direction={{ initial: 'column', md: 'row' }}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Flex asChild direction="column" className="sidebar" p="5" gap="6">
        <aside>
          <Flex gap="3" align="center">
            <span className="brand-mark">h</span>
            <Box>
              <Text as="p" weight="bold" size="4">
                Habit Tracker
              </Text>
              <Text as="p" size="2" className="sidebar-muted">
                Admin workspace
              </Text>
            </Box>
          </Flex>
          <Box>
            <Text as="p" className="sidebar-label" mb="3">
              WORKSPACE
            </Text>
            <Flex asChild direction={{ initial: 'row', md: 'column' }} gap="2" wrap="wrap">
              <nav aria-label="Main navigation">
                {links.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="nav-link"
                    aria-current={
                      pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))
                        ? 'page'
                        : undefined
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </Link>
                ))}
              </nav>
            </Flex>
          </Box>
          <Flex direction="column" gap="3" className="sidebar-footer">
            <Separator size="4" />
            <Flex gap="2" align="center">
              <ShieldCheck size={16} />
              <Text size="2">Administrator</Text>
            </Flex>
            <Text size="2" className="sidebar-muted account-email">
              {email}
            </Text>
            <SignOutButton />
          </Flex>
        </aside>
      </Flex>
      <Box className="workspace" flexGrow="1">
        <Flex
          asChild
          align="center"
          justify="between"
          px={{ initial: '4', md: '7' }}
          py="4"
          className="workspace-header"
        >
          <header>
            <Text size="2" color="gray">
              Workspace / Administration
            </Text>
            <Flex gap="3" align="center">
              <Badge color="green" variant="soft">
                <ShieldCheck size={13} /> Restricted access
              </Badge>
              <Box display={{ initial: 'block', md: 'none' }}>
                <SignOutButton />
              </Box>
            </Flex>
          </header>
        </Flex>
        <Box asChild id="main-content" p={{ initial: '4', md: '7' }}>
          <main>{children}</main>
        </Box>
      </Box>
    </Flex>
  );
}
