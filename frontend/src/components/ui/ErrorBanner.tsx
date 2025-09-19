import React from 'react';

type Props = {
  message: string;
  onRetry?: () => void;
  className?: string;
};

export default function ErrorBanner({ message, onRetry, className }: Props){
  return (
    <div className={`border border-red-200 bg-red-50 text-red-800 rounded-md px-3 py-2 text-sm flex items-start justify-between gap-3 ${className || ''}`} role="alert" aria-live="assertive">
      <div className="flex-1">
        {message}
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-100">Retry</button>
      )}
    </div>
  );
}
