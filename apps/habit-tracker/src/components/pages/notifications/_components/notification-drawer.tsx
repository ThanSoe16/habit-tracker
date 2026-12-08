'use client';

import { useState, type ReactNode } from 'react';
import { Flex } from '@radix-ui/themes';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from '@/components/ui/sheet';
import { NotificationInbox } from './notification-inbox';

export function NotificationDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 data-[side=right]:w-11/12 data-[side=right]:max-w-md"
      >
        <SheetHeader className="shrink-0 border-b">
          <Flex align="center" justify="between" gap="3">
            <SheetTitle>Notifications</SheetTitle>
            <SheetClose asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Close notifications">
                <X aria-hidden="true" />
              </Button>
            </SheetClose>
          </Flex>
          <SheetDescription>Review habit and task invitations from your admin.</SheetDescription>
        </SheetHeader>
        <Flex direction="column" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {open && <DrawerInbox onNavigate={() => setOpen(false)} />}
        </Flex>
      </SheetContent>
    </Sheet>
  );
}

// Local pagination leaves the underlying module's URL and filters untouched.
function DrawerInbox({ onNavigate }: { onNavigate: () => void }) {
  const [page, setPage] = useState(1);
  return <NotificationInbox page={page} onPageChange={setPage} onNavigate={onNavigate} />;
}
