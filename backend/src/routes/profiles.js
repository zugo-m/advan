import { Router } from 'express';
import { registerProfile, getProfile, listProfiles, deleteProfile } from '../controllers/profilesController.js';
import { validateProfile } from '../middleware/validate.js';
import { requireAuth, ensureUserParamMatches } from '../middleware/auth.js';

export const router = Router();

router.post('/register', requireAuth, validateProfile, registerProfile);
router.get('/profile/:id', requireAuth, ensureUserParamMatches('id'), getProfile);
// Admin/diagnostic: keep unprotected or add admin auth later
router.get('/profiles', listProfiles);
router.delete('/profile/:id', requireAuth, ensureUserParamMatches('id'), deleteProfile);
