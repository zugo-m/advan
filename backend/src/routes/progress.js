import { Router } from 'express';
import { getProgress, upsertProgress } from '../controllers/progressController.js';
import { requireAuth, ensureUserParamMatches } from '../middleware/auth.js';

export const router = Router();

// GET all progress items for a user
router.get('/progress/:userId', requireAuth, ensureUserParamMatches('userId'), getProgress);

// UPSERT many progress items at once: { items: [{ week, kind: 'milestone'|'task', item_index, text, done }] }
router.post('/progress/:userId', requireAuth, ensureUserParamMatches('userId'), upsertProgress);
