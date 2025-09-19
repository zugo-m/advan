import axios from 'axios';
import dotenv from 'dotenv';
import { buildPrompt } from './prompts.js';

dotenv.config();

const VERTEX_API_KEY = process.env.VERTEX_API_KEY || '';
const VERTEX_MODEL = process.env.VERTEX_MODEL || 'gemini-1.5-flash';
const VERTEX_TIMEOUT_MS = Number(process.env.VERTEX_TIMEOUT_MS || 180000);

export async function generateRecommendationsVertex(profile, opts = {}){
  const key = opts.vertexApiKey || VERTEX_API_KEY;
  if (!key) throw new Error('VERTEX_API_KEY is not set. Please configure it or pass vertexApiKey.');
  const model = opts.model || VERTEX_MODEL;
  const prompt = buildPrompt(profile);

  // Strong JSON instruction
  const system = 'You are a helpful assistant. Return STRICT JSON only. No code fences, no markdown, no commentary.';

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = {
    contents: [
      { role: 'user', parts: [ { text: `${system}\n\n${prompt}` } ] }
    ],
    generationConfig: { temperature: 0.3 }
  };

  let resp;
  try {
    resp = await axios.post(url, body, { headers: { 'x-goog-api-key': key }, timeout: VERTEX_TIMEOUT_MS });
  } catch (err) {
    await new Promise(r => setTimeout(r, 1200));
    resp = await axios.post(url, body, { headers: { 'x-goog-api-key': key }, timeout: VERTEX_TIMEOUT_MS });
  }

  const msg = resp?.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  let text = String(msg);
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) text = text.slice(jsonStart, jsonEnd + 1);
  try {
    return JSON.parse(text);
  } catch {
    return { profileSummary: 'Unable to parse AI response. Please try again.', careers: [], learningPlan: [], interviewPrep: { questions: [], starTemplates: [] }, raw: text };
  }
}
