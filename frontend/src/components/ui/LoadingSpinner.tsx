import React from 'react';
import { useI18n } from '../../i18n';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label }) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12" role="status">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-velvet-200 border-t-velvet-700" />
      <span className="text-sm font-medium text-slate-600">{label || t('common.loading')}</span>
    </div>
  );
};
