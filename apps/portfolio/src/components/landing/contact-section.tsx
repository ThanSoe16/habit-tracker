import { getTranslator, localizedPath, type Locale } from '@/lib/i18n';
import Link from 'next/link';
import { BookOpen, Mail } from 'lucide-react';
import { siteConfig } from '@/lib/site-config';
import { ContactForm } from './contact-form';
import './contact-section.css';

export function ContactSection({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);

  return (
    <section className="shell contact-section" id="contact" aria-labelledby="contact-title">
      <div className="contact-copy">
        <p className="eyebrow">{t('contact-section.contactUs')}</p>
        <h2 id="contact-title">
          {t('contact-section.aQuestionAnIdea')}
          <br />
          <em>{t('contact-section.letSTalk')}</em>
        </h2>
        <p className="contact-intro">
          {t('contact-section.needAHandWithHabitTrackerHaveAFeature')}
        </p>
        <a className="contact-email" href={`mailto:${siteConfig.contactEmail}`}>
          <Mail size={20} /> {siteConfig.contactEmail}
        </a>
        <p className="contact-email-note">
          {t('contact-section.preferEmailYouCanReachUsDirectlyToo')}
        </p>
      </div>
      <div className="contact-details">
        <span className="contact-mail-icon" aria-hidden="true">
          <Mail size={28} />
        </span>
        <h3>{t('contact-section.sendUsAMessage')}</h3>
        <p>{t('contact-section.tellUsHowWeCanHelp')}</p>
        <ContactForm locale={locale} />
        <Link className="contact-guide-link" href={localizedPath(locale, '/guide')}>
          <BookOpen size={17} />
          {t('contact-section.lookingForAQuickAnswerReadTheUserGuide')}
        </Link>
      </div>
    </section>
  );
}
