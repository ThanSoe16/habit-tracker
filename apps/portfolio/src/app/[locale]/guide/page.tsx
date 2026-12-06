import { notFound } from 'next/navigation';
import { UserGuidePage } from '@/components/landing/user-guide-page';
import { isLocale } from '@/lib/i18n';
import { getPageMetadata } from '@/lib/i18n/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return getPageMetadata(locale, '/guide');
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <UserGuidePage locale={locale} />;
}
