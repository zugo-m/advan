import React from 'react';

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export default function Textarea({ label, hint, error, className = '', id, rows = 3, ...rest }: Props){
  const areaId = id || React.useId();
  return (
    <div className={className}>
      {label && <label htmlFor={areaId} className="block text-sm font-medium text-slate-700">{label}</label>}
      <textarea id={areaId} rows={rows} {...rest}
        className={`mt-1 w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/60 focus:border-primary ${error ? 'border-red-400' : 'border-slate-300'}`} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
