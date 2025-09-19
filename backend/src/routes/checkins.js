import { Router } from 'express';
import { postCheckin, getCheckins } from '../controllers/checkinsController.js';
import { requireAuth, ensureUserParamMatches } from '../middleware/auth.js';

export const router = Router();

router.post('/checkins', requireAuth, postCheckin);
router.get('/checkins/:userId', requireAuth, ensureUserParamMatches('userId'), getCheckins);
