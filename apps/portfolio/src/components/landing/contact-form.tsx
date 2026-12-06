'use client';

import { getTranslator, type Locale } from '@/lib/i18n';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CircleCheck, Mail } from 'lucide-react';
import { type ContactValues } from '@/features/contact/types';
import { useSendContactMessage } from '@/features/contact/services/mutations';
import { getContactError, getLocalizedContactSchema } from '@/lib/i18n/contact';
import { siteConfig } from '@/lib/site-config';
import { ContactFormFields } from './contact-form-fields';

const defaultValues: ContactValues = {
  name: '',
  email: '',
  topic: 'General question',
  message: '',
  website: '',
};

function MessageForm({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);

  const [submitted, setSubmitted] = useState(false);
  const form = useForm<ContactValues>({
    resolver: zodResolver(getLocalizedContactSchema(locale)),
    defaultValues,
  });
  const mutation = useSendContactMessage();
  const pending = form.formState.isSubmitting;
  const error = form.formState.errors.root?.server?.message;

  async function onSubmit(values: ContactValues) {
    if (mutation.isPending) return;
    form.clearErrors('root');
    setSubmitted(false);
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      form.setError('root.server', {
        message: getContactError(locale, error),
      });
      return;
    }
    form.reset(defaultValues);
    mutation.reset();
    setSubmitted(true);
  }

  return (
    <form
      className="contact-form"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      aria-busy={pending}
      onChange={() => setSubmitted(false)}
    >
      <fieldset disabled={pending}>
        <legend className="sr-only">{t('contact-form.sendAMessageToHabitTracker')}</legend>
        <ContactFormFields form={form} locale={locale} />
        <p className="contact-privacy-note">
          {t('contact.privacy', { email: siteConfig.contactEmail })}
        </p>
        {error && (
          <p className="contact-form-error" role="alert">
            {error}
          </p>
        )}
        {submitted && (
          <p className="contact-form-success" role="status">
            <CircleCheck size={20} />
            {t('contact-form.messageSubmittedThanksForReachingOutWeLlReply')}
          </p>
        )}
        <button className="button button-green" type="submit" disabled={pending}>
          <Mail size={18} /> {pending ? t('contact-form.sending') : t('contact-form.sendMessage')}
        </button>
      </fieldset>
    </form>
  );
}

export function ContactForm({ locale }: { locale: Locale }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <MessageForm locale={locale} />
    </QueryClientProvider>
  );
}
