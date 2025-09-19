import axios from 'axios';
import dotenv from 'dotenv';
import { buildPrompt } from './prompts.js';

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const OPENAI_TIMEOUT_MS = Number(process.env.OPENAI_TIMEOUT_MS || 180000);

export async function generateRecommendationsOpenAI(profile, opts = {}){
  if (!OPENAI_API_KEY && !process.env.OPENAI_API_BASE) {
    throw new Error('OPENAI_API_KEY is not set. Please configure it in your environment to use OpenAI provider.');
  }
  const apiBase = process.env.OPENAI_API_BASE || 'https://api.openai.com/v1';
  const model = opts.model || OPENAI_MODEL;
  const prompt = buildPrompt(profile);

  const messages = [
    { role: 'system', content: 'You are a helpful career and skill development assistant. Reply ONLY with a single JSON object that matches the expected schema. Do not include markdown, code fences, or commentary.' },
    { role: 'user', content: prompt }
  ];

  const body = {
    model,
    messages,
    temperature: 0.3,
    response_format: { type: 'json_object' }
  };

  const headers = {
    'Content-Type': 'application/json',
    ...(OPENAI_API_KEY ? { 'Authorization': `Bearer ${OPENAI_API_KEY}` } : {})
  };

  let resp;
  try {
    resp = await axios.post(`${apiBase}/chat/completions`, body, { headers, timeout: OPENAI_TIMEOUT_MS });
  } catch (err) {
    // quick retry once
    await new Promise(r => setTimeout(r, 1500));
    resp = await axios.post(`${apiBase}/chat/completions`, body, { headers, timeout: OPENAI_TIMEOUT_MS });
  }

  const content = resp?.data?.choices?.[0]?.message?.content || '';
  let text = content;
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    text = text.slice(jsonStart, jsonEnd + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    return { profileSummary: 'Unable to parse AI response. Please try again.', careers: [], learningPlan: [], interviewPrep: { questions: [], starTemplates: [] }, raw: text };
  }
}
