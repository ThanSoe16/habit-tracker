import { isNativeApp } from '@/lib/native/runtime';

/** Bundled exports use a query parameter; both routes compose the same page. */
export function habitPath(id: string, edit = false) {
  return isNativeApp
    ? `/managements/${edit ? 'edit' : 'detail'}?id=${encodeURIComponent(id)}`
    : `/managements/${encodeURIComponent(id)}${edit ? '/edit' : ''}`;
}
