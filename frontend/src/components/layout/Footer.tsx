import React from 'react';
import { useI18n } from '../../i18n';

export const Footer: React.FC = () => {
  const { t } = useI18n();
  return (
    <footer className="no-print mt-16 border-t border-ivory-200 bg-velvet-950 py-8 text-ivory-200">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
        <div>
          <span className="font-display text-base font-bold text-gold-300">
            {t('brand')}
          </span>
          <span className="ml-2 text-ivory-200/70">· {t('tagline')}</span>
        </div>
        <p className="text-center text-ivory-200/70">{t('checkout.termsRefund')}</p>
      </div>
    </footer>
  );
};
