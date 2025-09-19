import { Router } from 'express';
import { testProvider, listOllamaModels, listModels } from '../controllers/aiTestController.js';

export const router = Router();

router.post('/ai/test', testProvider);
router.get('/ai/ollama/models', listOllamaModels);
router.get('/ai/models', listModels);
router.post('/ai/models', listModels);
