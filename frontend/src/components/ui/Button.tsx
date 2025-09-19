import React from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
};

const base = 'inline-flex items-center justify-center rounded-md transition shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed';
const sizes: Record<NonNullable<Props['size']>, string> = {
  sm: 'px-2.5 py-1.5 text-sm',
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-4 py-2.5 text-base'
};
const variants: Record<Variant, string> = {
  // Indigo primary palette for a modern, harmonic feel
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-600',
  secondary: 'border border-slate-300 text-slate-800 bg-white hover:bg-slate-50 focus-visible:ring-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600',
  ghost: 'text-slate-700 hover:bg-slate-100 focus-visible:ring-slate-300'
};

export default function Button({ variant = 'primary', size = 'md', loading, className = '', children, ...rest }: Props){
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>
      {loading && (
        <span className="mr-2 h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}
