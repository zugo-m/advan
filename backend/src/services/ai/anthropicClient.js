import axios from 'axios';
import dotenv from 'dotenv';
import { buildPrompt } from './prompts.js';

dotenv.config();

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest';
const ANTHROPIC_TIMEOUT_MS = Number(process.env.ANTHROPIC_TIMEOUT_MS || 180000);

export async function generateRecommendationsAnthropic(profile, opts = {}){
  if (!ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not set. Please configure it in your environment to use Anthropic provider.');
  }
  const apiBase = process.env.ANTHROPIC_API_BASE || 'https://api.anthropic.com';
  const model = opts.model || ANTHROPIC_MODEL;
  const prompt = buildPrompt(profile);

  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': ANTHROPIC_API_KEY,
    'anthropic-version': '2023-06-01'
  };

  const body = {
    model,
    max_tokens: 2000,
    temperature: 0.3,
    messages: [
      { role: 'user', content: `You are a helpful career and skill development assistant. Reply ONLY with a single JSON object that matches the expected schema. Do not include markdown, code fences, or commentary.\n\n${prompt}` }
    ]
  };

  let resp;
  try {
    resp = await axios.post(`${apiBase}/v1/messages`, body, { headers, timeout: ANTHROPIC_TIMEOUT_MS });
  } catch (err) {
    await new Promise(r => setTimeout(r, 1500));
    resp = await axios.post(`${apiBase}/v1/messages`, body, { headers, timeout: ANTHROPIC_TIMEOUT_MS });
  }

  const contentBlocks = resp?.data?.content || [];
  const text = contentBlocks.map(b => b?.text || '').join('\n');
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  let j = text;
  if (jsonStart >= 0 && jsonEnd > jsonStart) j = text.slice(jsonStart, jsonEnd + 1);
  try {
    return JSON.parse(j);
  } catch {
    return { profileSummary: 'Unable to parse AI response. Please try again.', careers: [], learningPlan: [], interviewPrep: { questions: [], starTemplates: [] }, raw: text };
  }
}
