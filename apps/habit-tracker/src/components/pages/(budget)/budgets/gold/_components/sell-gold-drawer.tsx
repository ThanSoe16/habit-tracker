'use client';

import type { FormEvent } from 'react';
import { TrendingUp } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { MoneyInput } from '@/components/ui/money-input';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { formatCurrency, type GoldHolding } from '@/features/budget/store/model';
import { formatGoldWeight } from '@/features/budget/utils/gold-weight';

type SellGoldDrawerProps = {
  holding: GoldHolding | null;
  price: string;
  setPrice: (price: string) => void;
  date: string;
  setDate: (date: string) => void;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
};

export function SellGoldDrawer({
  holding,
  price,
  setPrice,
  date,
  setDate,
  pending,
  error,
  onClose,
  onSubmit,
}: SellGoldDrawerProps) {
  return (
    <Drawer open={!!holding} onOpenChange={(open) => !open && !pending && onClose()}>
      <DrawerContent className="z-[80] mx-auto max-w-lg rounded-t-3xl bg-card p-6 text-card-foreground">
        <DrawerTitle className="mb-1 flex items-center gap-2 text-base font-black">
          <TrendingUp className="size-5 text-primary" /> Sell Gold
        </DrawerTitle>
        <p className="mb-5 text-xs text-muted-foreground">
          {holding && formatGoldWeight(holding)} · Cost{' '}
          {holding && formatCurrency(holding.buyPrice, holding.currency)}
        </p>
        <form onSubmit={onSubmit} aria-busy={pending}>
          <fieldset disabled={pending} className="space-y-4">
            <div>
              <label htmlFor="gold-sale-price" className="mb-1.5 block text-xs font-semibold">
                Total selling price
              </label>
              <MoneyInput
                id="gold-sale-price"
                aria-describedby="gold-sale-balance-help"
                value={price}
                setValue={setPrice}
                postfix={holding?.currency || 'MMK'}
                placeholder="Enter total sale price"
              />
              <p id="gold-sale-balance-help" className="mt-2 text-xs text-muted-foreground">
                The full selling price is added to your main {holding?.currency || 'MMK'} balance.
                Both the sale and balance must finish saving to the cloud before confirmation.
              </p>
            </div>
            <div>
              <span id="gold-sale-date-label" className="mb-1.5 block text-xs font-semibold">
                Sold date
              </span>
              <div role="group" aria-labelledby="gold-sale-date-label">
                <DatePicker value={date} onChange={setDate} />
              </div>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? 'Saving sale to cloud…' : 'Confirm Sale'}
            </Button>
          </fieldset>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
