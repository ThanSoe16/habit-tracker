import type { UseFormReturn } from 'react-hook-form';
import { contactTopics, type ContactValues } from '@/features/contact/types';

export function ContactFormFields({ form }: { form: UseFormReturn<ContactValues> }) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <>
      <div className="contact-honeypot" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      <div className="contact-field-row">
        <div className="contact-field">
          <label htmlFor="contact-name">Your name</label>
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
          <label htmlFor="contact-email">Email address</label>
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
        <label htmlFor="contact-topic">What’s on your mind?</label>
        <select id="contact-topic" {...register('topic')}>
          {contactTopics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">Your message</label>
        <textarea
          id="contact-message"
          required
          rows={5}
          maxLength={3000}
          placeholder="How can we help?"
          aria-invalid={!!errors.message}
          aria-describedby={`contact-message-hint${errors.message ? ' contact-message-error' : ''}`}
          {...register('message')}
        />
        <p id="contact-message-hint" className="contact-field-hint">
          Please leave out passwords, account balances, and other private financial details.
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
