import { z } from 'zod';

export const SkillBuckets = z.object({
  coreKnown: z.array(z.string()).optional().default([]),
  coreUnknown: z.array(z.string()).optional().default([]),
  adjacentKnown: z.array(z.string()).optional().default([]),
  adjacentUnknown: z.array(z.string()).optional().default([])
});

export const Career = z.object({
  name: z.string().min(1).or(z.literal('').transform(()=> '')),
  rationale: z.string().optional().default(''),
  skills: SkillBuckets.optional().default({})
});

export const LearningWeek = z.object({
  week: z.number().int().min(1).max(52),
  milestones: z.array(z.string()).optional().default([]),
  tasks: z.array(z.string()).optional().default([])
});

export const InterviewPrep = z.object({
  questions: z.array(z.string()).optional().default([]),
  starTemplates: z.array(z.string()).optional().default([])
});

export const AIResponse = z.object({
  profileSummary: z.string().optional().default(''),
  careers: z.array(Career).optional().default([]),
  learningPlan: z.array(LearningWeek).optional().default([]),
  interviewPrep: InterviewPrep.optional().default({ questions: [], starTemplates: [] }),
  raw: z.string().optional()
});

export function evaluateQuality(ai, desiredWeeks = 8){
  const issues = [];
  let score = 0; let total = 0;
  const add = (ok, msg) => { total++; if (!ok) issues.push(msg); else score++; };

  // Checks
  add(!!ai.profileSummary && ai.profileSummary.length >= 40, 'Profile summary too short');
  add(Array.isArray(ai.careers) && ai.careers.length >= 3, 'Too few career options (<3)');
  if (Array.isArray(ai.careers)) {
    ai.careers.forEach((c, i) => {
      add(!!c.name, `Career[${i}] missing name`);
      const s = c.skills || {};
      const unknownCount = (s.coreUnknown?.length || 0) + (s.adjacentUnknown?.length || 0);
      add(unknownCount >= 3, `Career[${i}] has sparse unknown skills (<3)`);
    });
  }
  const targetWeeks = Math.max(1, Math.min(52, Number(desiredWeeks) || 8));
  add(Array.isArray(ai.learningPlan) && ai.learningPlan.length === targetWeeks, `Learning plan is not ${targetWeeks} weeks`);
  if (Array.isArray(ai.learningPlan)) {
    ai.learningPlan.forEach((w, i) => {
      add(Array.isArray(w.milestones) && w.milestones.length >= 2, `Week ${i+1} has few milestones (<2)`);
      add(Array.isArray(w.tasks) && w.tasks.length >= 3, `Week ${i+1} has few tasks (<3)`);
    });
  }
  const ip = ai.interviewPrep || { questions: [], starTemplates: [] };
  add(Array.isArray(ip.questions) && ip.questions.length >= 5, 'Too few interview questions (<5)');
  add(Array.isArray(ip.starTemplates) && ip.starTemplates.length >= 2, 'Too few STAR templates (<2)');

  const pct = total ? Math.round((score/total)*100) : 0;
  return { scorePct: pct, totalChecks: total, passed: score, issues };
}
