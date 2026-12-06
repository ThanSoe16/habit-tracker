'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CircleCheck, Mail } from 'lucide-react';
import { contactSchema, type ContactValues } from '@/features/contact/types';
import { useSendContactMessage } from '@/features/contact/services/mutations';
import { siteConfig } from '@/lib/site-config';
import { ContactFormFields } from './contact-form-fields';

const defaultValues: ContactValues = {
  name: '',
  email: '',
  topic: 'General question',
  message: '',
  website: '',
};

function MessageForm() {
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues });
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
        message:
          error instanceof Error
            ? error.message
            : 'We couldn’t send your message. Please try again.',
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
        <legend className="sr-only">Send a message to Habit Tracker</legend>
        <ContactFormFields form={form} />
        <p className="contact-privacy-note">
          Your name, email, and message will be emailed to {siteConfig.contactEmail} so we can
          reply. We may also store your inquiry in our private admin portal to manage your
          request.
        </p>
        {error && (
          <p className="contact-form-error" role="alert">
            {error}
          </p>
        )}
        {submitted && (
          <p className="contact-form-success" role="status">
            <CircleCheck size={20} /> Message submitted. Thanks for reaching out! We’ll reply to the
            email you provided.
          </p>
        )}
        <button className="button button-green" type="submit" disabled={pending}>
          <Mail size={18} /> {pending ? 'Sending…' : 'Send message'}
        </button>
      </fieldset>
    </form>
  );
}

export function ContactForm() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <MessageForm />
    </QueryClientProvider>
  );
}
