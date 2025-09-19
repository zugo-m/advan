import { Router } from 'express';
import { postEvent, getEvents } from '../controllers/analyticsController.js';

export const router = Router();

router.get('/events', getEvents);
router.post('/events', postEvent);
