import React from 'react';
import { Globe } from 'lucide-react';
import { useI18n } from '../../i18n';

export const LanguageSwitcher: React.FC = () => {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-velvet-700/40 bg-velvet-950/50 px-2 py-1 text-xs text-ivory-100"
      role="group"
      aria-label="Seleziona lingua"
    >
      <Globe className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
      <button
        type="button"
        onClick={() => setLocale('it')}
        className={`rounded px-1.5 py-0.5 font-semibold transition ${
          locale === 'it' ? 'bg-gold-500 text-slate-950' : 'hover:text-gold-300'
        }`}
        aria-pressed={locale === 'it'}
      >
        IT
      </button>
      <button
        type="button"
        onClick={() => setLocale('en')}
        className={`rounded px-1.5 py-0.5 font-semibold transition ${
          locale === 'en' ? 'bg-gold-500 text-slate-950' : 'hover:text-gold-300'
        }`}
        aria-pressed={locale === 'en'}
      >
        EN
      </button>
    </div>
  );
};
