import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import type { Profile, RecommendationResponse, ProgressItem } from '@/lib/types';
import { api } from '@/lib/api';

export type AppState = {
  profile?: Profile;
  setProfile: (p: Profile) => Promise<number | undefined>; // returns id
  setProfileLocal: (partial: Partial<Profile>) => void;
  recommendations?: RecommendationResponse;
  setRecommendations: (r: RecommendationResponse) => void;
  loading: boolean;
  generating: boolean;
  error?: string;
  generate: (p?: Profile) => Promise<void>;
  // progress tracking
  progress: ProgressItem[];
  loadProgress: (userId: number) => Promise<void>;
  toggleProgress: (userId: number, item: ProgressItem) => void;
  // model selection
  model: string;
  setModel: (m: string) => void;
  provider: string;
  setProvider: (p: string) => void;
  providerConfig: { openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string };
  setProviderConfig: (cfg: { openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }) => void;
  // toasts
  toasts: { id: number; type: 'success'|'error'|'info'; message: string }[];
  addToast: (t: { type: 'success'|'error'|'info'; message: string; durationMs?: number }) => void;
  removeToast: (id: number) => void;
  // live generation progress (from streaming)
  loadingStage?: string;
  loadingPct?: number;
  loadingMessage?: string;
};

const Ctx = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }){
  const [profile, setProfileState] = useState<Profile | undefined>(undefined);
  const [recommendations, setRecommendations] = useState<RecommendationResponse | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [saveTimer, setSaveTimer] = useState<any>(null);
  const [model, setModelState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ska_model') || 'gemma3:1b';
    }
    return 'gemma3:1b';
  });
  const setModel = (m: string) => {
    setModelState(m);
    if (typeof window !== 'undefined') localStorage.setItem('ska_model', m);
  };
  const [provider, setProviderState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ska_provider') || 'ollama';
    }
    return 'ollama';
  });
  const setProvider = (p: string) => {
    setProviderState(p);
    if (typeof window !== 'undefined') localStorage.setItem('ska_provider', p);
  };
  const [providerConfig, setProviderConfigState] = useState<{ openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }>(() => {
    if (typeof window !== 'undefined') {
      try { return JSON.parse(localStorage.getItem('ska_provider_cfg') || '{}') || {}; } catch { return {}; }
    }
    return {};
  });
  const setProviderConfig = (cfg: { openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }) => {
    setProviderConfigState(cfg);
    if (typeof window !== 'undefined') localStorage.setItem('ska_provider_cfg', JSON.stringify(cfg||{}));
  };

  const setProfileLocal = (partial: Partial<Profile>) => {
    setProfileState(prev => ({ ...(prev || {} as Profile), ...partial }));
  };

  // Toasts
  const [toasts, setToasts] = useState<{ id: number; type: 'success'|'error'|'info'; message: string }[]>([]);
  const addToast = ({ type, message, durationMs = 3500 }: { type: 'success'|'error'|'info'; message: string; durationMs?: number }) => {
    const id = Date.now() + Math.floor(Math.random()*1000);
    setToasts(prev => [...prev, { id, type, message }]);
    // auto-remove once
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), durationMs);
  };
  const removeToast = (id: number) => setToasts(prev => prev.filter(t => t.id !== id));

  // Live generation progress
  const [loadingStage, setLoadingStage] = useState<string | undefined>(undefined);
  const [loadingPct, setLoadingPct] = useState<number | undefined>(undefined);
  const [loadingMessage, setLoadingMessage] = useState<string | undefined>(undefined);

  // Ensure a guest session cookie exists
  useEffect(() => {
    (async () => {
      try { await api.authGuest(); } catch {}
    })();
  }, []);

  const setProfile = async (p: Profile) => {
    setLoading(true); setError(undefined);
    try {
      const { id } = await api.registerProfile(p);
      setProfileState({ ...p, id });
      return id;
    } catch (e: any) {
      setError(e?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const generate = async (p?: Profile) => {
    setGenerating(true); setError(undefined);
    try {
      const target = p || profile;
      if (!target) throw new Error('Profile is required');
      // include selected model in payload and use streaming to get live progress
      setLoadingStage('start'); setLoadingPct(5); setLoadingMessage('Starting');
      const data = await api.recommendStream({ ...target, model, provider, ...providerConfig, strictModel: true }, (evt) => {
        if (evt.stage) setLoadingStage(evt.stage);
        if (typeof evt.pct === 'number') setLoadingPct(evt.pct);
        if (evt.message) setLoadingMessage(evt.message);
      });
      setRecommendations(data);
      // one-time success toast with summary
      const weeks = Array.isArray(data?.learningPlan) ? data.learningPlan : [];
      const totalTasks = weeks.reduce((sum, w: any) => {
        const ms = Array.isArray(w?.milestones) ? w.milestones.length : (typeof w?.milestones === 'string' && w?.milestones ? 1 : 0);
        const ts = Array.isArray(w?.tasks) ? w.tasks.length : (typeof w?.tasks === 'string' && w?.tasks ? 1 : 0);
        return sum + ms + ts;
      }, 0);
      addToast({ type: 'success', message: `Plan generated ✓ — ${weeks.length}-week plan ready, ${totalTasks} items.` });
      // meta repair info
      if ((data as any)?.meta?.repair?.applied) {
        addToast({ type: 'info', message: 'Model applied a repair pass to fix structure/constraints.' });
      }
      // pull fresh progress from backend (it is seeded on recommend)
      if (target.id) {
        const items = await api.getProgress(target.id);
        setProgress(items);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to generate recommendations');
      addToast({ type: 'error', message: `Generation failed: ${e?.message || 'Unknown error'}` });
    } finally {
      setGenerating(false);
      setLoadingStage(undefined); setLoadingPct(undefined); setLoadingMessage(undefined);
    }
  };

  const loadProgress = async (userId: number) => {
    try {
      const items = await api.getProgress(userId);
      setProgress(items);
    } catch (e) {
      // ignore silently for now; can add error UI later
    }
  };

  const toggleProgress = (userId: number, item: ProgressItem) => {
    // optimistic update
    setProgress(prev => {
      const next = [...prev];
      const idx = next.findIndex(p => p.week === item.week && p.kind === item.kind && p.item_index === item.item_index);
      if (idx >= 0) {
        next[idx] = { ...next[idx], done: !next[idx].done };
      } else {
        next.push({ ...item, done: !item.done });
      }
      return next;
    });
    // debounce save
    if (saveTimer) clearTimeout(saveTimer);
    const t = setTimeout(async () => {
      try {
        const itemsToSave = [ { ...item, done: !item.done } ];
        await api.upsertProgress(userId, itemsToSave);
      } catch (e) {
        // could show toast in future
      }
    }, 400);
    setSaveTimer(t);
  };

  const value = useMemo(() => ({ profile, setProfile, setProfileLocal, recommendations, setRecommendations, loading, generating, error, generate, progress, loadProgress, toggleProgress, model, setModel, provider, setProvider, providerConfig, setProviderConfig, toasts, addToast, removeToast, loadingStage, loadingPct, loadingMessage }), [profile, recommendations, loading, generating, error, progress, model, provider, providerConfig, toasts, loadingStage, loadingPct, loadingMessage]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(){
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used within AppProvider');
  return v;
}
