import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

function tryParseJson(txt){
  const clean = String(txt || '').replace(/```json|```/g, '');
  const s = clean.indexOf('{'); const e = clean.lastIndexOf('}');
  return s>=0 && e>s ? JSON.parse(clean.slice(s, e+1)) : JSON.parse(clean);
}

export async function listModels(req, res){
  try {
    const providerRaw = (req.query?.provider || req.body?.provider || '').toString().toLowerCase();
    const provider = providerRaw === 'gemini' ? 'vertex' : providerRaw;
    if (!provider) return res.status(400).json({ ok: false, error: 'provider required' });
    if (provider === 'vertex'){
      const key = (req.query?.vertexApiKey || req.body?.vertexApiKey || process.env.VERTEX_API_KEY);
      if (!key) return res.status(400).json({ ok: false, error: 'VERTEX_API_KEY required' });
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
      const { data } = await axios.get(url, { timeout: 10000 });
      const models = Array.isArray(data?.models) ? data.models.map(m => m?.name?.split('/').pop()).filter(Boolean) : [];
      return res.json({ ok: true, models });
    }
    if (provider === 'openai'){
      const key = (req.query?.openaiApiKey || req.body?.openaiApiKey || process.env.OPENAI_API_KEY);
      if (!key) return res.status(400).json({ ok: false, error: 'OPENAI_API_KEY required' });
      const { data } = await axios.get('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` }, timeout: 10000 });
      const all = Array.isArray(data?.data) ? data.data.map(x=>x?.id).filter(Boolean) : [];
      // Prioritize commonly used chat models
      const preferred = all.filter(id => /gpt/i.test(id));
      const models = preferred.length ? preferred : all;
      return res.json({ ok: true, models });
    }
    if (provider === 'anthropic'){
      // Anthropic doesn't expose a list API in the same way; provide a curated set
      const models = [
        'claude-3-5-sonnet-latest',
        'claude-3-opus-20240229',
        'claude-3-haiku-20240307'
      ];
      return res.json({ ok: true, models });
    }
    if (provider === 'ollama'){
      // Reuse existing tags endpoint
      const base = (req.query?.ollamaUrl || req.body?.ollamaUrl || OLLAMA_URL);
      const { data } = await axios.get(`${base}/api/tags`, { timeout: 10000 });
      const models = Array.isArray(data?.models) ? data.models.map(m => m?.name).filter(Boolean) : [];
      return res.json({ ok: true, models });
    }
    return res.status(400).json({ ok: false, error: `Unknown provider ${provider}` });
  } catch (e){
    return res.status(400).json({ ok: false, error: e?.message || 'Failed to list models' });
  }
}

export async function listOllamaModels(req, res){
  try {
    const base = (req.query?.ollamaUrl || req.body?.ollamaUrl || OLLAMA_URL);
    const { data } = await axios.get(`${base}/api/tags`, { timeout: 10000 });
    const models = Array.isArray(data?.models) ? data.models.map(m => m?.name).filter(Boolean) : [];
    return res.json({ ok: true, models });
  } catch (e){
    return res.status(400).json({ ok: false, error: e?.message || 'Failed to fetch models' });
  }
}

async function callProviderOnce({ provider, model, prompt, openaiApiKey, anthropicApiKey, vertexApiKey, ollamaUrl, timeoutMs = 15000 }){
  provider = String(provider||'').toLowerCase();
  if (provider === 'gemini') provider = 'vertex';
  if (provider === 'ollama'){
    const url = (ollamaUrl || OLLAMA_URL);
    const body = { model, prompt, stream: false, options: { temperature: 0.1 } };
    const { data } = await axios.post(`${url}/api/generate`, body, { timeout: timeoutMs });
    return tryParseJson(data?.response || '{}');
  }
  if (provider === 'openai'){
    const key = openaiApiKey || process.env.OPENAI_API_KEY;
    if (!key) throw new Error('OPENAI_API_KEY not set');
    const { data } = await axios.post('https://api.openai.com/v1/chat/completions', {
      model,
      temperature: 0.1,
      messages: [ { role: 'system', content: 'Return STRICT JSON only.' }, { role: 'user', content: prompt } ]
    }, { headers: { Authorization: `Bearer ${key}` }, timeout: timeoutMs });
    const msg = data?.choices?.[0]?.message?.content || '{}';
    return tryParseJson(msg);
  }
  if (provider === 'anthropic'){
    const key = anthropicApiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('ANTHROPIC_API_KEY not set');
    const { data } = await axios.post('https://api.anthropic.com/v1/messages', {
      model,
      max_tokens: 64,
      temperature: 0.1,
      messages: [ { role: 'user', content: prompt } ]
    }, {
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      timeout: timeoutMs
    });
    const msg = Array.isArray(data?.content) ? (data.content[0]?.text || '{}') : (data?.content || '{}');
    return tryParseJson(msg);
  }
  if (provider === 'vertex'){
    const key = vertexApiKey || process.env.VERTEX_API_KEY;
    if (!key) throw new Error('VERTEX_API_KEY not set');
    const vModel = model || process.env.VERTEX_MODEL || 'gemini-1.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(vModel)}:generateContent?key=${encodeURIComponent(key)}`;
    const body = {
      contents: [ { role: 'user', parts: [ { text: prompt } ] } ],
      generationConfig: { temperature: 0.1 },
      responseMimeType: 'application/json'
    };
    const { data } = await axios.post(url, body, { headers: { 'x-goog-api-key': key }, timeout: timeoutMs });
    const msg = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return tryParseJson(msg);
  }
  throw new Error(`Unknown provider ${provider}`);
}

export async function testProvider(req, res){
  try {
    let { provider = 'ollama', model = 'gemma3:1b', openaiApiKey, anthropicApiKey, vertexApiKey, ollamaUrl } = req.body || {};
    const prov = String(provider||'').toLowerCase() === 'gemini' ? 'vertex' : provider;
    if (provider === 'vertex' && (!model || !String(model).trim())) {
      model = process.env.VERTEX_MODEL || 'gemini-1.5-flash';
    }
    if (!prov || !model) return res.status(400).json({ ok: false, error: 'provider and model required' });
    const prompt = '{"ok":true}';
    const json = await callProviderOnce({ provider: prov, model, prompt, openaiApiKey, anthropicApiKey, vertexApiKey, ollamaUrl });
    if (json && json.ok === true){
      return res.json({ ok: true, provider: prov, model });
    }
    return res.status(400).json({ ok: false, error: 'Provider responded but JSON malformed or ok!=true' });
  } catch (e){
    // Map common Gemini errors into clearer messages
    let msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to connect';
    if (/permission|apikey|api key|unauthorized|invalid/i.test(String(msg))) {
      msg = 'Gemini API rejected the key. Verify you pasted the correct Gemini API key from AI Studio and that it is enabled.';
    }
    if (/tls|ssl|certificate|forbidden by/i.test(String(msg))) {
      msg = 'Network blocked or SSL inspection prevented connection to generativelanguage.googleapis.com. Try another network or whitelist the domain.';
    }
    return res.status(400).json({ ok: false, error: msg });
  }
}
