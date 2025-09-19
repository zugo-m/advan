import axios from 'axios';
import dotenv from 'dotenv';
import { buildPrompt } from './prompts.js';

dotenv.config();

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma3:1b';
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 180000);

export async function generateRecommendations(profile, opts = {}) {
  const prompt = buildPrompt(profile);
  const body = {
    model: opts.model || OLLAMA_MODEL,
    prompt,
    stream: false,
    options: { temperature: 0.3 }
  };
  let data;
  try {
    ({ data } = await axios.post(`${OLLAMA_URL}/api/generate`, body, { timeout: OLLAMA_TIMEOUT_MS }));
  } catch (err) {
    // One quick retry in case the model was cold
    await new Promise(r => setTimeout(r, 1500));
    try {
      ({ data } = await axios.post(`${OLLAMA_URL}/api/generate`, body, { timeout: OLLAMA_TIMEOUT_MS }));
    } catch (err2) {
      const msg = err2?.response?.data?.error || err2?.message || 'Unknown error';
      throw new Error(`Ollama request failed (url=${OLLAMA_URL}, model='${OLLAMA_MODEL}', timeout=${OLLAMA_TIMEOUT_MS}ms). Ensure Ollama is running and the model is available. Details: ${msg}`);
    }
  }
  // Ollama returns { response: string, ... }
  let text = data?.response || '';

  // Attempt to extract JSON
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    text = text.slice(jsonStart, jsonEnd + 1);
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    // Fallback structure
    return {
      profileSummary: 'Unable to parse AI response. Please try again.',
      careers: [],
      learningPlan: [],
      interviewPrep: { questions: [], starTemplates: [] },
      raw: text
    };
  }
}
