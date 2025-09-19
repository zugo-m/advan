import { Router } from 'express';
import { getResources, rateResource, getSkillPrereqs } from '../controllers/resourcesController.js';
import { requireAuth } from '../middleware/auth.js';

export const router = Router();

router.get('/resources', getResources);
router.post('/resources/:id/rate', requireAuth, rateResource);
router.get('/skills/:key/prereqs', getSkillPrereqs);
