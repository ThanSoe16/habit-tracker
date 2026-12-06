/** Static exports include a trailing slash; route matching uses one canonical path. */
export function normalizePathname(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/';
}
