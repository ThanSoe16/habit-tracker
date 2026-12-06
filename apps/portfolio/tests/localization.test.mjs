import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../src/lib/i18n/messages/en.json' with { type: 'json' };
import my from '../src/lib/i18n/messages/my.json' with { type: 'json' };
import { getTranslator, isLocale, localizedPath, switchLocalePath } from '../src/lib/i18n/index.ts';
import { getProductModules } from '../src/lib/product-modules.ts';
import { getUserGuides } from '../src/lib/user-guide.ts';
import {
  getContactError,
  getContactTopic,
  getLocalizedContactSchema,
} from '../src/lib/i18n/contact.ts';
import { ContactRequestError } from '../src/features/contact/services/api.ts';
import { contactSchema, contactTopics } from '../src/features/contact/types/index.ts';
import { getPageMetadata } from '../src/lib/i18n/metadata.ts';

test('translations cover every message and preserve interpolation values', () => {
  assert.deepEqual(Object.keys(my).sort(), Object.keys(en).sort());
  const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const key of Object.keys(en)) {
    assert.ok(my[key].trim(), key);
    assert.deepEqual(placeholders(my[key]), placeholders(en[key]), key);
  }
  assert.equal(
    getTranslator('my')('demo.habitsComplete', { complete: 3, total: 4 }),
    'အလေ့အကျင့် 4 ခုအနက် 3 ခု ပြီးမြောက်ပြီး',
  );
});

test('locale links preserve the guide, anchors, and query parameters', () => {
  assert.equal(isLocale('my'), true);
  assert.equal(isLocale('fr'), false);
  assert.equal(isLocale(undefined), false);
  assert.equal(localizedPath('my'), '/my');
  assert.equal(localizedPath('my', '/#contact'), '/my#contact');
  assert.equal(localizedPath('my', '/guide#guide-budget'), '/my/guide#guide-budget');
  assert.equal(switchLocalePath('/en/guide', 'my'), '/my/guide');
  assert.equal(switchLocalePath('/my', 'en'), '/en');
  assert.equal(switchLocalePath('/guide', 'my'), '/my/guide');
  assert.equal(
    switchLocalePath('/en/guide?from=home#guide-budget', 'my'),
    '/my/guide?from=home#guide-budget',
  );
});

test('translated modules and guides retain IDs, destinations, and every instruction', () => {
  const english = getProductModules('en');
  const myanmar = getProductModules('my');
  const englishGuides = getUserGuides('en');
  const myanmarGuides = getUserGuides('my');
  assert.equal(myanmar.length, 5);
  myanmar.forEach((module, index) => {
    const original = english[index];
    assert.equal(module.id, original.id);
    assert.equal(module.path, original.path);
    assert.equal(module.photo.src, original.photo.src);
    assert.notEqual(module.name, original.name);
    assert.equal(module.features.length, original.features.length);
    assert.equal(module.details.length, module.features.length);
    assert.equal(myanmarGuides[module.id].steps.length, englishGuides[module.id].steps.length);
    assert.notEqual(myanmarGuides[module.id].tip, englishGuides[module.id].tip);
  });
});

test('Myanmar contact labels keep the existing payload contract and localized validation', () => {
  const values = {
    name: 'နမူနာ',
    email: 'visitor@example.com',
    topic: 'General question',
    message: 'စမ်းသပ်မှုအတွက် နမူနာစာသာဖြစ်သည်။',
    website: '',
  };
  const schema = getLocalizedContactSchema('my');
  assert.deepEqual(schema.parse(values), contactSchema.parse(values));
  for (const topic of contactTopics) assert.notEqual(getContactTopic('my', topic), topic);
  const invalid = schema.safeParse({ ...values, name: '', email: 'bad', message: 'x' });
  assert.equal(invalid.success, false);
  assert.ok(invalid.error.issues.every((issue) => /[\u1000-\u109F]/.test(issue.message)));
  for (const error of [
    new ContactRequestError('network'),
    new ContactRequestError('limit', 429),
    new ContactRequestError('unavailable', 503),
    new ContactRequestError('unconfirmed', 200),
  ])
    assert.match(getContactError('my', error), /[\u1000-\u109F]/);
  assert.equal(
    getContactError('my', new Error('private diagnostic')),
    getTranslator('my')('contact.sendFailed'),
  );
});

test('metadata points to matching translated pages and social previews', () => {
  const metadata = getPageMetadata('my', '/guide');
  assert.equal(metadata.alternates.canonical, '/my/guide');
  assert.deepEqual(metadata.alternates.languages, {
    en: '/en/guide',
    my: '/my/guide',
    'x-default': '/en/guide',
  });
  assert.equal(metadata.openGraph.locale, 'my_MM');
  assert.equal(metadata.openGraph.title, metadata.title);
  assert.equal(metadata.twitter.title, metadata.title);
  assert.match(metadata.description, /[\u1000-\u109F]/);
});
