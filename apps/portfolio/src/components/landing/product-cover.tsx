import { getTranslator, type Locale } from '@/lib/i18n';
import Image from 'next/image';

export function ProductCover({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);

  return (
    <figure className="product-cover">
      <div className="cover-art">
        <Image
          src="/brand/cover.webp"
          alt={t('product-cover.habitTrackerCoverArtworkWithItsColorfulLogoA')}
          width={1536}
          height={1024}
          sizes="(max-width: 900px) 90vw, 560px"
          priority
        />
      </div>
      <figcaption>
        <Image src="/brand/habit-tracker-icon.webp" alt="" width={42} height={42} />
        <span>
          <strong>{t('product-cover.fiveModulesOneEverydayCompanion')}</strong>
          <small>{t('product-cover.aLittleProgressInEveryPartOfYourDay')}</small>
        </span>
      </figcaption>
    </figure>
  );
}
