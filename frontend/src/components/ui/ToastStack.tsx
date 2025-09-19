import { useApp } from '@/context/AppContext';

export default function ToastStack(){
  const { toasts, removeToast } = useApp();
  if (!toasts?.length) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] space-y-2 w-[90%] max-w-sm">
      {toasts.map(t => (
        <div key={t.id} className={`rounded-md shadow px-4 py-3 text-sm flex items-start gap-2 ${
          t.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' :
          t.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' :
          'bg-slate-50 text-slate-800 border border-slate-200'
        }`}>
          <span className={`mt-0.5 inline-block w-2 h-2 rounded-full ${
            t.type === 'success' ? 'bg-green-500' : t.type === 'error' ? 'bg-rose-500' : 'bg-slate-500'
          }`} />
          <div className="flex-1">{t.message}</div>
          <button onClick={() => removeToast(t.id)} aria-label="Dismiss" className="text-xs text-slate-500 hover:text-slate-700">✕</button>
        </div>
      ))}
    </div>
  );
}
