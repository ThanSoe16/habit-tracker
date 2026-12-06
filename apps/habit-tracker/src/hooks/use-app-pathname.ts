'use client';

import { usePathname } from 'next/navigation';
import { normalizePathname } from '@/utils/normalize-pathname';

export function useAppPathname() {
  return normalizePathname(usePathname());
}
