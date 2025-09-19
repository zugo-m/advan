import { generateRecommendations as generateOllama } from './ollamaClient.js';
import { generateRecommendationsOpenAI } from './openaiClient.js';
import { generateRecommendationsAnthropic } from './anthropicClient.js';
import { generateRecommendationsVertex } from './vertexClient.js';

// Unified dispatcher to support multiple model providers.
// opts: { provider?: 'ollama'|'openai'|'anthropic', model?: string }
export async function generateRecommendationsUnified(profile, opts = {}){
  const provider = (opts.provider || process.env.AI_PROVIDER || 'ollama').toLowerCase();
  const common = { model: opts.model };
  if (provider === 'openai') {
    return await generateRecommendationsOpenAI(profile, { ...common, openaiApiKey: opts.openaiApiKey });
  }
  if (provider === 'anthropic') {
    return await generateRecommendationsAnthropic(profile, { ...common, anthropicApiKey: opts.anthropicApiKey });
  }
  if (provider === 'vertex') {
    return await generateRecommendationsVertex(profile, { ...common, vertexApiKey: opts.vertexApiKey });
  }
  // default to Ollama
  return await generateOllama(profile, { ...common, ollamaUrl: opts.ollamaUrl });
}
