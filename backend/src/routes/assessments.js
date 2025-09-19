import { Router } from 'express';
import { getAssessments, getAssessmentQuestions, submitAssessment, adaptPlan, adaptPlanAuto, generateAdaptiveAssessment, gradeAdaptiveAssessment } from '../controllers/assessmentsController.js';

export const router = Router();

router.get('/assessments', getAssessments);
router.get('/assessments/:id', getAssessmentQuestions);
router.post('/assessments/submit', submitAssessment);
router.post('/assessments/generate', generateAdaptiveAssessment);
router.post('/assessments/grade', gradeAdaptiveAssessment);
router.post('/plan/adapt', adaptPlan);
router.post('/plan/adapt/auto', adaptPlanAuto);
