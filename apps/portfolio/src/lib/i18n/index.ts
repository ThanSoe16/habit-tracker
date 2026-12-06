import en from './messages/en.json' with { type: 'json' };
import my from './messages/my.json' with { type: 'json' };
import type { Locale } from './config';

export * from './config';
export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
const messages: Record<Locale, Messages> = { en, my };

export function getTranslator(locale: Locale) {
  return (key: MessageKey, values: Record<string, string | number> = {}): string =>
    messages[locale][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      values[name] === undefined ? placeholder : String(values[name]),
    );
}
