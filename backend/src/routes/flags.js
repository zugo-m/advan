import { Router } from 'express';
import { getFlags } from '../controllers/flagsController.js';

export const router = Router();

router.get('/flags', getFlags);
