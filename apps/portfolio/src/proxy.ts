import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, isLocale, localeCookie, localizedPath } from './lib/i18n/config';

/** Keep existing bookmarks working and honor an explicitly chosen language. */
export function proxy(request: NextRequest) {
  const saved = request.cookies.get(localeCookie)?.value;
  const locale = isLocale(saved) ? saved : defaultLocale;
  const url = request.nextUrl.clone();
  url.pathname = localizedPath(locale, url.pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/', '/guide'] };
