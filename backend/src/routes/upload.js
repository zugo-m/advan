import { Router } from 'express';
import { resumeUpload, uploadResume } from '../controllers/uploadController.js';
import { uploadLimiter } from '../middleware/rateLimit.js';

export const router = Router();

router.post('/upload/resume', uploadLimiter, resumeUpload.single('file'), uploadResume);
