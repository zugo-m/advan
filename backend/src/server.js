import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import { router as careersRouter } from './routes/careers.js';
import { router as profilesRouter } from './routes/profiles.js';
import { router as recommendRouter } from './routes/recommend.js';
import { router as progressRouter } from './routes/progress.js';
import { router as uploadRouter } from './routes/upload.js';
import { router as analyticsRouter } from './routes/analytics.js';
import { router as flagsRouter } from './routes/flags.js';
import { router as assessmentsRouter } from './routes/assessments.js';
import { router as resourcesRouter } from './routes/resources.js';
import { router as adminRouter } from './routes/admin.js';
import { router as userResourcesRouter } from './routes/userResources.js';
import { router as remindersRouter } from './routes/reminders.js';
import { dispatchDueReminders } from './controllers/remindersController.js';
import { router as checkinsRouter } from './routes/checkins.js';
import { router as interviewRouter } from './routes/interview.js';
import { router as aiRouter } from './routes/ai.js';
import { router as authRouter } from './routes/auth.js';
import './services/db/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { watchAndAutoSeed } from './services/ai/seed.js';

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'], credentials: true }));
app.use(cookieParser(process.env.SESSION_SECRET || 'dev-secret-change-me'));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ska-backend' });
});

app.use('/api', authRouter);
app.use('/api', profilesRouter);
app.use('/api', careersRouter);
app.use('/api', recommendRouter);
app.use('/api', progressRouter);
app.use('/api', uploadRouter);
app.use('/api', analyticsRouter);
app.use('/api', flagsRouter);
app.use('/api', assessmentsRouter);
app.use('/api', resourcesRouter);
app.use('/api', adminRouter);
app.use('/api', userResourcesRouter);
app.use('/api', remindersRouter);
app.use('/api', checkinsRouter);
app.use('/api', interviewRouter);
app.use('/api', aiRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

// Simple in-process scheduler for reminders (runs every 60s)
setInterval(() => {
  dispatchDueReminders().catch(() => {});
}, 60 * 1000);

// Auto-seed skills and resources (and watch files for changes)
watchAndAutoSeed();

// Fallbacks
app.use(notFound);
app.use(errorHandler);

