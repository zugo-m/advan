import { Router } from 'express';
import { audioUpload } from '../controllers/uploadController.js';
import { listAttempts, uploadAttemptMeta, scoreAttempt } from '../controllers/interviewController.js';
import { interviewLimiter } from '../middleware/rateLimit.js';
import { validateUserIdParam, validateInterviewUpload, validateInterviewScore } from '../middleware/validate.js';
import { requireAuth, ensureUserParamMatches } from '../middleware/auth.js';

export const router = Router();

router.get('/interview/attempts/:userId', requireAuth, interviewLimiter, validateUserIdParam, ensureUserParamMatches('userId'), listAttempts);
router.post('/interview/upload', requireAuth, interviewLimiter, audioUpload.single('audio'), validateInterviewUpload, uploadAttemptMeta);
router.post('/interview/score', requireAuth, interviewLimiter, validateInterviewScore, scoreAttempt);
