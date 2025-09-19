import { Router } from 'express';
import { listUserResources, addUserResource, deleteUserResource } from '../controllers/userResourcesController.js';
import { requireAuth, ensureUserParamMatches } from '../middleware/auth.js';

export const router = Router();

router.get('/users/:userId/resources', requireAuth, ensureUserParamMatches('userId'), listUserResources);
router.post('/users/:userId/resources', requireAuth, ensureUserParamMatches('userId'), addUserResource);
router.delete('/users/:userId/resources/:id', requireAuth, ensureUserParamMatches('userId'), deleteUserResource);
