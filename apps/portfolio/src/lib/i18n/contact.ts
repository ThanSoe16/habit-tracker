import { createContactSchema, type ContactValues } from '@/features/contact/types';
import { ContactRequestError } from '@/features/contact/services/api';
import { getTranslator, type Locale, type MessageKey } from './index';

export function getLocalizedContactSchema(locale: Locale) {
  const t = getTranslator(locale);
  return createContactSchema({
    nameRequired: t('contact.nameRequired'),
    nameMax: t('contact.nameMax'),
    emailInvalid: t('contact.emailInvalid'),
    emailMax: t('contact.emailMax'),
    messageMin: t('contact.messageMin'),
    messageMax: t('contact.messageMax'),
  });
}

const topicKeys: Record<ContactValues['topic'], MessageKey> = {
  'General question': 'contact.generalQuestion',
  'Product support': 'contact.productSupport',
  'Feature idea': 'contact.featureIdea',
  Partnership: 'contact.partnership',
};

export function getContactTopic(locale: Locale, topic: ContactValues['topic']) {
  return getTranslator(locale)(topicKeys[topic]);
}

const statusKeys: Record<number, MessageKey> = {
  400: 'contact.invalid',
  403: 'contact.refresh',
  413: 'contact.tooLong',
  415: 'contact.refresh',
  429: 'contact.rateLimited',
  503: 'contact.unavailable',
};

export function getContactError(locale: Locale, error: unknown) {
  const t = getTranslator(locale);
  if (!(error instanceof ContactRequestError)) return t('contact.sendFailed');
  if (error.status === undefined) return t('contact.networkError');
  return t(statusKeys[error.status] ?? 'contact.unconfirmed');
}
