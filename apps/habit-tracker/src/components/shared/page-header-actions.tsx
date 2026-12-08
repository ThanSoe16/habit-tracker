'use client';

import type { ReactNode } from 'react';
import { Flex } from '@radix-ui/themes';
import { NotificationBell } from './notification-bell';

/** Keep notifications in the same rightmost slot across module headers. */
export function PageHeaderActions({ children }: { children?: ReactNode }) {
  return (
    <Flex align="center" gap="2" flexShrink="0">
      {children}
      <NotificationBell />
    </Flex>
  );
}
