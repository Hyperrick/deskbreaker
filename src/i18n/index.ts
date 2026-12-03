import { en } from './locales/en';

export type MessageKey = keyof typeof en;
export type LocaleCatalogue = Record<MessageKey, string>;
export const catalogues = { en } satisfies Record<string, LocaleCatalogue>;
export type SupportedLocale = keyof typeof catalogues;
export const locale: SupportedLocale = 'en';
const messages: LocaleCatalogue = catalogues[locale];

/** Plain-text translations with named placeholders; never interprets markup. */
export function t(
  key: MessageKey,
  variables: Record<string, string | number> = {},
): string {
  return messages[key].replace(
    /\{([a-zA-Z0-9_]+)\}/g,
    (placeholder, name: string) =>
      Object.hasOwn(variables, name) ? String(variables[name]) : placeholder,
  );
}

const captureErrors = new Set<MessageKey>([
  'capture.permission',
  'capture.displays',
  'capture.none',
  'capture.missing',
  'capture.exclude',
  'capture.dimensions',
  'capture.failed',
  'capture.process',
  'capture.unavailable',
  'capture.invalidFormat',
  'capture.canvas',
]);
export function captureError(error: unknown): string {
  const code =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : '';
  return t(
    captureErrors.has(code as MessageKey)
      ? (code as MessageKey)
      : 'capture.failed',
  );
}
