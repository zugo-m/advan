import { Router } from 'express';
import { recommend, recommendStream } from '../controllers/recommendController.js';
import { recommendLimiter } from '../middleware/rateLimit.js';
import { validateRecommendProfile } from '../middleware/validate.js';

export const router = Router();

router.post('/recommend', recommendLimiter, validateRecommendProfile, recommend);
router.post('/recommend/stream', recommendLimiter, validateRecommendProfile, recommendStream);
