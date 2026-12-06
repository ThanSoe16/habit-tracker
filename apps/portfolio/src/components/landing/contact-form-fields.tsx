import { getTranslator, type Locale } from '@/lib/i18n';
import { getContactTopic } from '@/lib/i18n/contact';
import type { UseFormReturn } from 'react-hook-form';
import { contactTopics, type ContactValues } from '@/features/contact/types';

export function ContactFormFields({
  form,
  locale,
}: {
  form: UseFormReturn<ContactValues>;
  locale: Locale;
}) {
  const t = getTranslator(locale);
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <>
      <div className="contact-honeypot" aria-hidden="true">
        <label htmlFor="contact-website">{t('contact-form-fields.leaveThisFieldEmpty')}</label>
        <input id="contact-website" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      <div className="contact-field-row">
        <div className="contact-field">
          <label htmlFor="contact-name">{t('contact-form-fields.yourName')}</label>
          <input
            id="contact-name"
            required
            autoComplete="name"
            maxLength={100}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p id="contact-name-error" className="contact-field-error">
              {errors.name.message}
            </p>
          )}
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">{t('contact-form-fields.emailAddress')}</label>
          <input
            id="contact-email"
            required
            type="email"
            autoComplete="email"
            maxLength={254}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            {...register('email')}
          />
          {errors.email && (
            <p id="contact-email-error" className="contact-field-error">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-topic">{t('contact-form-fields.whatSOnYourMind')}</label>
        <select id="contact-topic" {...register('topic')}>
          {contactTopics.map((topic) => (
            <option key={topic} value={topic}>
              {getContactTopic(locale, topic)}
            </option>
          ))}
        </select>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">{t('contact-form-fields.yourMessage')}</label>
        <textarea
          id="contact-message"
          required
          rows={5}
          maxLength={3000}
          placeholder={t('contact-form-fields.howCanWeHelp')}
          aria-invalid={!!errors.message}
          aria-describedby={`contact-message-hint${errors.message ? ' contact-message-error' : ''}`}
          {...register('message')}
        />
        <p id="contact-message-hint" className="contact-field-hint">
          {t('contact-form-fields.pleaseLeaveOutPasswordsAccountBalancesAndOtherPrivate')}
        </p>
        {errors.message && (
          <p id="contact-message-error" className="contact-field-error">
            {errors.message.message}
          </p>
        )}
      </div>
    </>
  );
}
