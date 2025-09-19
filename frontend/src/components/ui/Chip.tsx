import React from 'react';

type ChipProps = {
  children: React.ReactNode;
  color?: 'default' | 'green' | 'amber' | 'blue';
  variant?: 'solid' | 'outline' | 'soft';
};

export default function Chip({ children, color = 'default', variant = 'soft' }: ChipProps){
  const base = 'text-xs inline-flex items-center rounded-full px-2 py-0.5';
  const palette: Record<string, Record<string, string>> = {
    default: {
      soft: 'bg-slate-100 text-slate-700',
      outline: 'border border-slate-300 text-slate-700',
      solid: 'bg-slate-700 text-white'
    },
    green: {
      soft: 'bg-green-50 text-green-700',
      outline: 'border border-green-300 text-green-700',
      solid: 'bg-green-600 text-white'
    },
    amber: {
      soft: 'bg-amber-50 text-amber-800',
      outline: 'border border-amber-300 text-amber-800',
      solid: 'bg-amber-600 text-white'
    },
    blue: {
      soft: 'bg-blue-50 text-blue-700',
      outline: 'border border-blue-300 text-blue-700',
      solid: 'bg-blue-600 text-white'
    }
  };
  const cls = `${base} ${palette[color]?.[variant] || palette.default.soft}`;
  return <span className={cls}>{children}</span>;
}
