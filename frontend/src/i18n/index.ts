import it from './it.json';
import en from './en.json';
import { useUiStore } from '../store/uiStore';

export type Locale = 'it' | 'en';

const dictionaries = { it, en } as const;

type NestedRecord = { [key: string]: string | NestedRecord };

function getByPath(obj: NestedRecord, path: string): string {
  const parts = path.split('.');
  let current: string | NestedRecord | undefined = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

export function useI18n() {
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const dict = dictionaries[locale] as unknown as NestedRecord;

  const t = (key: string): string => getByPath(dict, key);

  const formatPrice = (cents: number): string =>
    new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-US', {
      style: 'currency',
      currency: 'EUR',
    }).format(cents / 100);

  const formatDateTime = (iso: string): string =>
    new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  return { locale, setLocale, t, formatPrice, formatDateTime };
}
