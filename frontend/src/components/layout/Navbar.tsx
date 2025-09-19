import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import Button from '@/components/ui/Button';
import { api } from '@/lib/api';
import { useEffect, useState } from 'react';

export default function Navbar(){
  const { model, setModel, provider, setProvider, providerConfig, setProviderConfig, addToast, profile, recommendations } = useApp();
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [cloudModels, setCloudModels] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (provider !== 'ollama') return;
      try {
        const out = await api.listOllamaModels(providerConfig.ollamaUrl);
        if (!cancelled && out?.ok && Array.isArray(out.models)) {
          setOllamaModels(out.models);
          if (out.models.length && !model) setModel(out.models[0]);
        }
      } catch {}
    };
    load();
    return () => { cancelled = true; };
  }, [provider, providerConfig.ollamaUrl]);

  // Load models for cloud providers when keys are present
  useEffect(() => {
    let cancelled = false;
    const loadCloud = async () => {
      if (provider === 'ollama') { setCloudModels([]); return; }
      // Basic key pattern guard to avoid hitting wrong provider with wrong key
      if (provider === 'openai') {
        const k = providerConfig.openaiApiKey || '';
        if (!k || !k.startsWith('sk-')) { setCloudModels([]); return; }
      }
      if (provider === 'anthropic') {
        const k = providerConfig.anthropicApiKey || '';
        if (!k) { setCloudModels([]); return; }
      }
      if (provider === 'vertex') {
        const k = providerConfig.vertexApiKey || '';
        // Gemini API keys typically start with 'AIza' but not always; require presence at least
        if (!k) { setCloudModels([]); return; }
      }
      try {
        const out = await api.listModels({
          provider,
          openaiApiKey: provider==='openai' ? providerConfig.openaiApiKey : undefined,
          anthropicApiKey: provider==='anthropic' ? providerConfig.anthropicApiKey : undefined,
          vertexApiKey: provider==='vertex' ? providerConfig.vertexApiKey : undefined,
        });
        if (!cancelled && out?.ok && Array.isArray(out.models)) {
          setCloudModels(out.models);
          if (out.models.length && !model) setModel(out.models[0]);
        } else {
          setCloudModels([]);
        }
      } catch {
        setCloudModels([]);
      }
    };
    loadCloud();
    return () => { cancelled = true; };
  }, [provider, providerConfig.openaiApiKey, providerConfig.anthropicApiKey, providerConfig.vertexApiKey]);
  return (
    <header className="bg-white shadow" suppressHydrationWarning>
      <div className="container py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-bold text-xl text-primary">SCA</Link>
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-slate-600">Provider</span>
              <select aria-label="Select AI Provider" value={provider} onChange={e=>setProvider(e.target.value)} className="border rounded-md px-2 py-1">
                <option value="ollama">Ollama</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="vertex">Vertex</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-600">Model</span>
              {provider === 'ollama' ? (
                <select aria-label="Select Ollama Model" value={model} onChange={e=>setModel(e.target.value)} className="border rounded-md px-2 py-1 w-48">
                  {ollamaModels.length === 0 ? (
                    <option value="">Loading...</option>
                  ) : (
                    ollamaModels.map(m => <option key={m} value={m}>{m}</option>)
                  )}
                </select>
              ) : cloudModels.length > 0 ? (
                <select aria-label="Select Cloud Model" value={model} onChange={e=>setModel(e.target.value)} className="border rounded-md px-2 py-1 w-56">
                  {cloudModels.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              ) : (
                <input aria-label="Select AI Model" value={model} onChange={e=>setModel(e.target.value)} className="border rounded-md px-2 py-1 w-36" placeholder={provider==='openai' ? 'gpt-4o-mini' : (provider==='anthropic' ? 'claude-3-haiku' : 'gemini-1.5-flash (optional)')} />
              )}
            </div>
            {provider !== 'ollama' && (
              <div className="flex items-center gap-2">
                <span className="text-slate-600">API Key</span>
                <input aria-label="Provider API Key" type="password" value={provider==='openai' ? (providerConfig.openaiApiKey||'') : (provider==='anthropic' ? (providerConfig.anthropicApiKey||'') : (providerConfig.vertexApiKey||''))} onChange={e=>setProviderConfig(
                  provider==='openai' ? { ...providerConfig, openaiApiKey: e.target.value }
                  : provider==='anthropic' ? { ...providerConfig, anthropicApiKey: e.target.value }
                  : { ...providerConfig, vertexApiKey: e.target.value }
                )} className="border rounded-md px-2 py-1 w-56" placeholder={provider==='openai' ? 'sk-...' : (provider==='anthropic' ? 'anthropic-key' : 'vertex-api-key')} />
              </div>
            )}
            {provider !== 'ollama' && (
            <Button size="sm" variant="secondary" onClick={async ()=>{
              try {
                // minimal validation
                if (provider!=='vertex' && !model.trim()) { addToast({ type: 'error', message: 'Enter a model name' }); return; }
                if (provider==='openai' && !providerConfig.openaiApiKey) { addToast({ type: 'error', message: 'Enter your OpenAI API key' }); return; }
                if (provider==='openai' && providerConfig.openaiApiKey && !providerConfig.openaiApiKey.startsWith('sk-')) { addToast({ type: 'error', message: 'That does not look like an OpenAI key (should start with sk-)' }); return; }
                if (provider==='anthropic' && !providerConfig.anthropicApiKey) { addToast({ type: 'error', message: 'Enter your Anthropic API key' }); return; }
                if (provider==='anthropic' && providerConfig.anthropicApiKey && !providerConfig.anthropicApiKey.toLowerCase().includes('ant')) { addToast({ type: 'info', message: 'Double-check your Anthropic key' }); }
                if (provider==='vertex' && !providerConfig.vertexApiKey) { addToast({ type: 'error', message: 'Enter your Vertex API key' }); return; }
                const payload: any = { provider, model };
                // For Ollama we use backend default OLLAMA_URL unless user has set one previously
                if (provider==='ollama' && providerConfig.ollamaUrl) payload.ollamaUrl = providerConfig.ollamaUrl;
                if (provider==='openai') payload.openaiApiKey = providerConfig.openaiApiKey;
                if (provider==='anthropic') payload.anthropicApiKey = providerConfig.anthropicApiKey;
                if (provider==='vertex') payload.vertexApiKey = providerConfig.vertexApiKey;
                const out = await api.testProvider(payload);
                if (out?.ok) {
                  // align local state to confirmed provider/model
                  if (out.provider && out.provider !== provider) setProvider(out.provider);
                  if (out.model && out.model !== model) setModel(out.model);
                  addToast({ type: 'success', message: `Connected to ${out.provider} (${out.model}) ✓` });
                } else {
                  addToast({ type: 'error', message: out?.error || 'Connection failed' });
                }
              } catch (e: any) {
                addToast({ type: 'error', message: e?.message || 'Connection failed' });
              }
            }}>Connect</Button>
            )}
          </div>
        </div>
        <nav className="flex items-center gap-3">
          {!(profile && recommendations) && (
            <Link href="/onboarding"><Button size="sm">Get Started</Button></Link>
          )}
          {profile?.id ? (
            <Link href="/assessment"><Button variant="secondary" size="sm">Take Assessment</Button></Link>
          ) : (
            <Button variant="secondary" size="sm" disabled title="Create your profile first.">Take Assessment</Button>
          )}
        </nav>
      </div>
    </header>
  );
}

