import { Router } from 'express';
import { listCareers } from '../controllers/careersController.js';

export const router = Router();

router.get('/careers', listCareers);
