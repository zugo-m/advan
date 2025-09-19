import axios from 'axios';
import type { Profile, RecommendationResponse, ProgressItem } from './types';

const baseURL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000/api';

// Send cookies with all API calls (for guest sessions)
axios.defaults.withCredentials = true;

export const api = {
  async authGuest(): Promise<{ ok: boolean; userId: number; reused?: boolean }>{
    const { data } = await axios.post(`${baseURL}/auth/guest`, {}, { withCredentials: true });
    return data;
  },
  async registerProfile(profile: Profile): Promise<{ id: number }> {
    const { data } = await axios.post(`${baseURL}/register`, profile);
    return data;
  },
  async recommendStream(profile: any, onEvent: (e: any) => void): Promise<RecommendationResponse> {
    try {
      const resp = await fetch(`${baseURL}/recommend/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
        credentials: 'include'
      });
      if (!resp.body) throw new Error('No response body');
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let done: boolean | undefined = false;
      let lastData: any = null;
      while (!done) {
        const result = await reader.read();
        done = result.done;
        buffer += decoder.decode(result.value || new Uint8Array(), { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          try {
            const obj = JSON.parse(line);
            onEvent(obj);
            if (obj.stage === 'done' && obj.data) {
              return obj.data as RecommendationResponse;
            }
            if (obj.data) lastData = obj.data; // capture last full data if provided early
            if (obj.stage === 'error') {
              throw new Error(obj.message || 'Stream error');
            }
          } catch {}
        }
      }
      if (lastData) return lastData as RecommendationResponse;
      // fallback to non-stream if ended without result
      const { data } = await axios.post(`${baseURL}/recommend`, profile);
      return data as RecommendationResponse;
    } catch (e) {
      // final fallback
      const { data } = await axios.post(`${baseURL}/recommend`, profile);
      return data as RecommendationResponse;
    }
  },
  async getProfile(id: number): Promise<Profile> {
    const { data } = await axios.get(`${baseURL}/profile/${id}`);
    return data;
  },
  async careers(): Promise<any[]> {
    const { data } = await axios.get(`${baseURL}/careers`);
    return data;
  },
  async recommend(profile: Profile): Promise<RecommendationResponse> {
    try {
      const { data } = await axios.post(`${baseURL}/recommend`, profile);
      return data;
    } catch (e: any) {
      const details = e?.response?.data?.details || e?.response?.data?.error || e?.message;
      throw new Error(details || 'Failed to generate recommendations');
    }
  },
  async getProgress(userId: number): Promise<ProgressItem[]> {
    const { data } = await axios.get(`${baseURL}/progress/${userId}`);
    // Normalize booleans
    return (Array.isArray(data) ? data : []).map((d: any) => ({
      week: Number(d.week),
      kind: d.kind,
      item_index: Number(d.item_index),
      text: String(d.text ?? ''),
      done: !!d.done
    }));
  },
  async upsertProgress(userId: number, items: ProgressItem[]): Promise<{ ok: boolean; count: number }>{
    const { data } = await axios.post(`${baseURL}/progress/${userId}`, { items });
    return data;
  },
  async uploadResume(file: File): Promise<{ text: string; bytes: number }>{
    const form = new FormData();
    form.append('file', file);
    const { data } = await axios.post(`${baseURL}/upload/resume`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data;
  },
  async logEvent(type: string, payload?: Record<string, any>): Promise<{ ok: boolean; id: number }>{
    try {
      const { data } = await axios.post(`${baseURL}/events`, { type, payload });
      return data;
    } catch {
      return { ok: false, id: -1 } as any;
    }
  },
  async getFlags(): Promise<Record<string, { enabled: boolean; payload?: any }>>{
    try {
      const { data } = await axios.get(`${baseURL}/flags`);
      return data;
    } catch {
      return {};
    }
  },
  // Assessments
  async listAssessments(role?: string): Promise<Array<{ id: number; name: string; role?: string }>>{
    const url = role ? `${baseURL}/assessments?role=${encodeURIComponent(role)}` : `${baseURL}/assessments`;
    const { data } = await axios.get(url);
    return data;
  },
  async getAssessment(id: number): Promise<{ id: number; name: string; role?: string; questions: Array<{ id: number; skill?: string; prompt: string; choices: string[] }>}> {
    const { data } = await axios.get(`${baseURL}/assessments/${id}`);
    return data;
  },
  async submitAssessment(userId: number, assessmentId: number, answers: Array<{ id: number; choiceIndex: number }>): Promise<{ score: number; skillScores: Record<string, number>; attemptId: number }>{
    const { data } = await axios.post(`${baseURL}/assessments/submit`, { userId, assessmentId, answers });
    return data;
  },
  // Adaptive, model-first assessments
  async generateAdaptiveAssessment(userId: number, numQuestions = 10, opts?: { model?: string; provider?: string; openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }): Promise<{ id: number; name: string; role?: string; questions: Array<{ id: number; skill?: string; prompt: string; choices: string[] }> }> {
    const { data } = await axios.post(`${baseURL}/assessments/generate`, { userId, numQuestions, ...opts });
    return data;
  },
  async gradeAdaptiveAssessment(userId: number, questions: Array<{ id: number; skill?: string; prompt: string; choices: string[] }>, answers: Array<{ id: number; choiceIndex: number }>, opts?: { model?: string; provider?: string; openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }): Promise<{ ok: boolean; score: number; perSkillScores?: Record<string, number>; results: Array<{ idx: number; correctIndex: number; isCorrect: boolean; explanation: string }>; attemptId: number }>{
    const { data } = await axios.post(`${baseURL}/assessments/grade`, { userId, questions, answers, ...opts });
    return data;
  },
  async testProvider(payload: { provider: string; model: string; openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }): Promise<{ ok: boolean; provider?: string; model?: string; error?: string }>{
    const { data } = await axios.post(`${baseURL}/ai/test`, payload);
    return data;
  },
  async listOllamaModels(ollamaUrl?: string): Promise<{ ok: boolean; models?: string[]; error?: string }>{
    const url = ollamaUrl ? `${baseURL}/ai/ollama/models?ollamaUrl=${encodeURIComponent(ollamaUrl)}` : `${baseURL}/ai/ollama/models`;
    const { data } = await axios.get(url);
    return data;
  },
  async listModels(params: { provider: string; openaiApiKey?: string; anthropicApiKey?: string; vertexApiKey?: string; ollamaUrl?: string }): Promise<{ ok: boolean; models?: string[]; error?: string }>{
    const { data } = await axios.post(`${baseURL}/ai/models`, params);
    return data;
  },
  async adaptPlan(userId: number, attemptId?: number): Promise<{ ok: boolean; learningPlan: any[] }>{
    const { data } = await axios.post(`${baseURL}/plan/adapt`, { userId, attemptId });
    return data;
  },
  async resources(skill: string): Promise<Array<{ id: number; url: string; title?: string; type?: string; provider?: string; level?: string; rating?: number; free?: boolean; duration_min?: number }>>{
    const { data } = await axios.get(`${baseURL}/resources`, { params: { skill } });
    return Array.isArray(data) ? data : [];
  },
  async rateResource(resourceId: number, userId: number, rating: number): Promise<{ ok: boolean; avg?: number; count?: number }>{
    const { data } = await axios.post(`${baseURL}/resources/${resourceId}/rate`, { userId, rating });
    return data;
  },
  async skillPrereqs(skillKey: string): Promise<Array<{ key: string; name: string }>>{
    const { data } = await axios.get(`${baseURL}/skills/${encodeURIComponent(skillKey)}/prereqs`);
    return Array.isArray(data) ? data : [];
  },
  // Admin APIs
  async adminUpsertSkill(key: string, name: string): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/admin/skill`, { key, name });
    return data;
  },
  async adminUpsertResource(item: { skillKey: string; url: string; title?: string; type?: string; provider?: string; level?: string; rating?: number; free?: boolean; duration_min?: number }): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/admin/resource`, item);
    return data;
  },
  async adminBulkUpsertResources(items: Array<{ skillKey: string; url: string; title?: string; type?: string; provider?: string; level?: string; rating?: number; free?: boolean; duration_min?: number }>): Promise<{ ok: boolean; count: number }>{
    const { data } = await axios.post(`${baseURL}/admin/resources/bulk`, { items });
    return data;
  },
  async adminCreateAssessment(name: string, role?: string): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/admin/assessment`, { name, role });
    return data;
  },
  async adminBulkUpsertQuestions(assessmentId: number, questions: Array<{ skill?: string; prompt: string; choices: string[]; correctIndex: number }>): Promise<{ ok: boolean; count: number }>{
    const { data } = await axios.post(`${baseURL}/admin/questions/bulk`, { assessmentId, questions });
    return data;
  },
  // Per-user resources
  async userResourcesList(userId: number): Promise<Array<{ id: number; url: string; title?: string; notes?: string; skillKey?: string; created_at: string }>>{
    const { data } = await axios.get(`${baseURL}/users/${userId}/resources`);
    return Array.isArray(data) ? data : [];
  },
  async userResourcesAdd(userId: number, item: { url: string; title?: string; notes?: string; skillKey?: string }): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/users/${userId}/resources`, item);
    return data;
  },
  async userResourcesDelete(userId: number, id: number): Promise<{ ok: boolean }>{
    const { data } = await axios.delete(`${baseURL}/users/${userId}/resources/${id}`);
    return data;
  },
  // Reminders
  async createEmailReminder(userId: number, address: string, title: string, message: string, runAtISO: string): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/reminders/email`, { userId, address, title, message, runAtISO });
    return data;
  },
  async createWhatsAppReminder(userId: number, address: string, title: string, message: string, runAtISO: string): Promise<{ ok: boolean; id: number }>{
    const { data } = await axios.post(`${baseURL}/reminders/whatsapp`, { userId, address, title, message, runAtISO });
    return data;
  },
  // Weekly check-ins & auto-adapt
  async submitCheckin(userId: number, week: number, rating: 'easy'|'ok'|'hard', blockers?: string): Promise<{ ok: boolean }>{
    const { data } = await axios.post(`${baseURL}/checkins`, { userId, week, rating, blockers });
    return data;
  },
  async getCheckins(userId: number, week?: number): Promise<any>{
    const url = week ? `${baseURL}/checkins/${userId}?week=${week}` : `${baseURL}/checkins/${userId}`;
    const { data } = await axios.get(url);
    return data;
  },
  async adaptPlanAuto(userId: number): Promise<{ ok: boolean; learningPlan: any[] }>{
    const { data } = await axios.post(`${baseURL}/plan/adapt/auto`, { userId });
    return data;
  },
  // Interview practice
  async interviewAttempts(userId: number): Promise<any[]>{
    const { data } = await axios.get(`${baseURL}/interview/attempts/${userId}`);
    return data;
  },
  async interviewUpload(userId: number, file: File, question?: string, transcript?: string): Promise<{ ok: boolean; attemptId: number; filePath?: string }>{
    const fd = new FormData();
    fd.append('userId', String(userId));
    if (question) fd.append('question', question);
    if (transcript) fd.append('transcript', transcript);
    fd.append('audio', file);
    const { data } = await axios.post(`${baseURL}/interview/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data;
  },
  async interviewScore(payload: { attemptId?: number; transcript?: string; rubricKey?: string }): Promise<{ ok: boolean; score: any }>{
    const { data } = await axios.post(`${baseURL}/interview/score`, payload);
    return data;
  }
};

