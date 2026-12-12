import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  tone?: 'neutral' | 'velvet' | 'gold' | 'emerald' | 'amber' | 'red';
  className?: string;
}

const toneMap: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-slate-100 text-slate-800 border-slate-200',
  velvet: 'bg-velvet-50 text-velvet-800 border-velvet-200',
  gold: 'bg-amber-50 text-amber-900 border-amber-300',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-orange-50 text-orange-800 border-orange-200',
  red: 'bg-red-50 text-red-800 border-red-200',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toneMap[tone]} ${className}`}
  >
    {children}
  </span>
);
