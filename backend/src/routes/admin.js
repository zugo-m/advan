import { Router } from 'express';
import { upsertSkill, upsertResource, bulkUpsertResources, createAssessment, bulkUpsertQuestions } from '../controllers/adminController.js';

export const router = Router();

// Skills & Resources
router.post('/admin/skill', upsertSkill);
router.post('/admin/resource', upsertResource);
router.post('/admin/resources/bulk', bulkUpsertResources);

// Assessments
router.post('/admin/assessment', createAssessment);
router.post('/admin/questions/bulk', bulkUpsertQuestions);
