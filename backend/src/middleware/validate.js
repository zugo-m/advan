import { z } from 'zod';

const profileSchema = z.object({
  id: z.number().int().positive().optional(),
  age: z.number().int().min(13).max(65),
  education: z.string().min(2),
  interests: z.array(z.string()).min(1),
  strengths: z.array(z.string()).min(1),
  experience: z.array(z.string()).optional().default([]),
  goals: z.string().min(3),
  label: z.string().min(1).max(120).optional(),
  pace: z.union([z.literal(3), z.literal(5), z.literal(7)]).optional(),
  resumeText: z.string().max(8000).optional(),
  biasCareer: z.string().max(120).optional(),
  biasSkill: z.string().max(120).optional(),
  model: z.string().max(64).optional(),
  skills: z.array(z.object({
    name: z.string().min(1),
    level: z.union([z.literal('beginner'), z.literal('intermediate'), z.literal('advanced')])
  })).optional().default([]),
  durationWeeks: z.number().int().min(1).max(52).optional()
});

export function validateProfile(req, res, next) {
  const result = profileSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Invalid profile', issues: result.error.issues });
  }
  next();
}

export function validateRecommendProfile(req, res, next) {
  // For recommend, allow partial optional fields but still require the core ones
  const schema = profileSchema.refine((p) => Array.isArray(p.interests) && p.interests.length > 0, {
    message: 'interests required'
  }).refine((p) => Array.isArray(p.strengths) && p.strengths.length > 0, {
    message: 'strengths required'
  });
  const result = schema.safeParse(req.body || {});
  if (!result.success) {
    return res.status(400).json({ error: 'Invalid recommend payload', issues: result.error.issues });
  }
  next();
}

export function validateUserIdParam(req, res, next){
  const schema = z.object({ userId: z.string().regex(/^\d+$/) });
  const r = schema.safeParse(req.params);
  if (!r.success) return res.status(400).json({ error: 'Invalid userId' });
  next();
}

export function validateInterviewUpload(req, res, next){
  const schema = z.object({
    userId: z.string().regex(/^\d+$/),
    question: z.string().max(500).optional(),
    transcript: z.string().max(10000).optional()
  });
  const r = schema.safeParse(req.body || {});
  if (!r.success) return res.status(400).json({ error: 'Invalid upload metadata', issues: r.error.issues });
  next();
}

export function validateInterviewScore(req, res, next){
  const schema = z.object({
    attemptId: z.number().int().positive().optional(),
    transcript: z.string().min(5).max(20000).optional(),
    rubricKey: z.string().max(64).optional()
  }).refine((p) => !!p.attemptId || !!p.transcript, {
    message: 'Provide attemptId or transcript'
  });
  const r = schema.safeParse(req.body || {});
  if (!r.success) return res.status(400).json({ error: 'Invalid score payload', issues: r.error.issues });
  next();
}
