import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-ivory-200 bg-white shadow-sm ${className}`}
  >
    {children}
  </div>
);
