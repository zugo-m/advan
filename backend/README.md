# SKA Backend – Detailed Documentation

A Node.js/Express backend that powers the SKA (Student Career Advisor) MVP. It provides user profile storage, AI-driven recommendations, assessments, study progress tracking, interview practice, reminders, resources, and simple analytics.

- Runtime: Node 18+
- Framework: Express 4
- DB: SQLite via `better-sqlite3`
- Auth: Lightweight guest session via signed cookie
- AI: Local Ollama models (pluggable provider layer)

## Architecture Overview

- `src/server.js` – App bootstrap: middleware, route mounting, health check, reminder scheduler, and AI seed file watcher.
- `src/routes/` – REST endpoints grouped by domain (profiles, recommend, progress, resources, interview, etc.).
- `src/controllers/` – Business logic per route group. Works with the DB and AI services.
- `src/services/db/` – SQLite database instance and seed script for careers, assessments, and curated resources.
- `src/services/ai/` – AI prompt builder (`prompts.js`) and skills/resources auto-seeding watcher (`seed.js`).
- `src/middleware/` – Validation (`zod`), auth session, rate limiting, error handling.

## Environment

Create `backend/.env` (use `.env.example` as a starting point):

- `PORT=4000`
- `CORS_ORIGIN=http://localhost:3000`
- `DATA_DIR=./data`
- `OLLAMA_URL=http://localhost:11434`
- `OLLAMA_MODEL=gemma2:2b`
- Optionally: `SESSION_SECRET`, `SESSION_TTL_DAYS`, `NODE_ENV`

## Server and Middleware Flow

- `src/server.js`
  - Security and basics: `helmet`, `cors`, `cookie-parser`, `express.json`, `morgan`.
  - Health: `GET /api/health` → `{ status: 'ok', service: 'ska-backend' }`.
  - Routes mounted under `/api` in this order: `auth`, `profiles`, `careers`, `recommend`, `progress`, `upload`, `analytics`, `flags`, `assessments`, `resources`, `admin`, `userResources`, `reminders`, `checkins`, `interview`, `ai`.
  - Reminder scheduler: calls `dispatchDueReminders()` every 60s.
  - AI seed/watch: `watchAndAutoSeed()` watches `skills.json` and `resources.json` to upsert skills/resources.
  - Error handling: `notFound`, `errorHandler`.

### Auth (`src/middleware/auth.js`)
- Session cookie name: `ska_sess` (signed).
- `requireAuth` checks cookie, loads session from DB, and attaches `req.user = { id }`.
- `setSessionCookie(res, token)` sets signed cookie respecting `NODE_ENV`.
- `createSessionForUser(userId)` inserts a session with TTL.
- `ensureUserParamMatches(param)` ensures path parameter matches the authenticated user id.

### Validation (`src/middleware/validate.js`)
- `validateProfile` enforces onboarding payload schema.
- `validateRecommendProfile` relaxes some fields but requires `interests` and `strengths`.
- `validateUserIdParam`, `validateInterviewUpload`, `validateInterviewScore` cover other flows.

### Rate Limiting (`src/middleware/rateLimit.js`)
- `recommendLimiter` – max 10/min.
- `uploadLimiter` – max 20/min.
- `interviewLimiter` – max 15/min.

### Errors (`src/middleware/errorHandler.js`)
- `notFound` → 404 JSON.
- `errorHandler` → logs and returns `{ error }` with status code.

## Database Schema (summary)
Defined in `src/services/db/index.js`. Tables:

- Users: `users(id, profile_json, label, created_at, updated_at)`
- Careers and skills: `careers`, `career_skills(core|adjacent)`
- AI outputs: `recommendations(user_id, result_json)`
- Sessions: `sessions(user_id, token, ... indexes)`
- Progress: per-week milestones/tasks with completion and timing
- Analytics: `events(type, payload_json)`
- Feature flags: `feature_flags(key, enabled, payload_json)`
- Assessments: `assessments`, `questions`, `attempts`
- Skills graph: `skills`, `skill_prereqs`
- Learning resources: `resources`, ratings `resource_ratings`
- Per-user resources: `user_resources`
- Reminders: `reminders(channel=email|whatsapp, run_at, sent_at, error)`
- Weekly check-ins: `weekly_checkins`
- Interview practice: `interview_attempts(question, transcript_text, file_path, score_json)`

## AI Layer

- Prompt builder: `src/services/ai/prompts.js` → `buildPrompt(profile)` assembles strict JSON-only prompts and constraints for the model.
- Seeder/watcher: `src/services/ai/seed.js`
  - Reads `backend/src/services/ai/skills.json` and `resources.json` if present.
  - Upserts canonical skills and resource URLs into the DB.
  - Watches files for changes and reseeds (debounced) while the server runs.

## Endpoints
Base URL for all endpoints below: `/api`

### Auth
- POST `/auth/guest`
  - Creates or reuses a guest user + session cookie. Response: `{ ok, userId, reused }`.

### Health
- GET `/health` → `{ status: 'ok', service: 'ska-backend' }`

### Profiles (`src/routes/profiles.js`)
- POST `/register` (auth required, cookie)
  - Body: onboarding profile (age, education, interests, strengths, experience, goals, skills[level], durationWeeks, pace, optional labels/biases).
  - Effect: upserts into `users.profile_json` and returns the stored user id/record.
- GET `/profile/:id` (auth, must match `:id`)
  - Returns saved profile JSON.
- GET `/profiles`
  - Admin/diagnostic listing of users.
- DELETE `/profile/:id` (auth, must match `:id`)
  - Deletes a user and related data where applicable.

### Recommendation (`src/routes/recommend.js`)
- POST `/recommend` (rate limited)
  - Body: similar to profile, but only key fields required.
  - Flow:
    1) Build prompt via `buildPrompt(profile)`.
    2) Call AI provider (Ollama via `OLLAMA_URL` and `OLLAMA_MODEL`).
    3) Parse/validate structured JSON (controller enforces constraints and repairs if needed).
    4) Persist to `recommendations` and optionally enrich with skills/resources.
  - Response: `{ profileSummary, careers[], learningPlan[], interviewPrep }`.
- POST `/recommend/stream` (rate limited)
  - Same logic but in a streaming fashion (SSE-like response). Client consumes partial chunks.

### Careers (`src/routes/careers.js`)
- GET `/careers`
  - Returns careers and their core/adjacent skills (seeded by DB seed script).

### Progress (`src/routes/progress.js`)
- GET `/progress/:userId` (auth, must match)
  - Returns all milestones/tasks for a user across weeks.
- POST `/progress/:userId` (auth, must match)
  - Body: `{ items: [{ week, kind: 'milestone'|'task', item_index, text, done, time_spent_min? }] }`
  - Upserts many items; tracks completion timestamps.

### Resources (`src/routes/resources.js`)
- GET `/resources` – Public list of curated resources (optionally filtered in controller).
- POST `/resources/:id/rate` (auth)
  - Body: `{ rating: 1..5 }` → stores/updates in `resource_ratings`.
- GET `/skills/:key/prereqs` – Returns prerequisite graph for a skill.

### Per-user Resources (`src/routes/userResources.js`)
- GET `/users/:userId/resources` (auth, must match) – list bookmarks/custom resources.
- POST `/users/:userId/resources` (auth, must match) – add resource `{ skill_key?, url, title?, notes? }`.
- DELETE `/users/:userId/resources/:id` (auth, must match) – remove.

### Assessments (`src/routes/assessments.js`)
- GET `/assessments` – list assessments.
- GET `/assessments/:id` – questions for an assessment.
- POST `/assessments/submit` – submit answers and record an attempt.
- POST `/assessments/generate` – generate an adaptive assessment from context.
- POST `/assessments/grade` – grade an adaptive assessment submission.
- POST `/plan/adapt` – adapt a learning plan based on performance/signals.
- POST `/plan/adapt/auto` – auto-adapt plan.

### Interview Practice (`src/routes/interview.js`)
- GET `/interview/attempts/:userId` (auth, must match) – list attempts.
- POST `/interview/upload` (auth, multipart form-data)
  - Fields: `userId`, optional `question`, optional `transcript`.
  - File: `audio` (single). Stored under `backend/uploads/` with metadata in `interview_attempts`.
- POST `/interview/score` (auth)
  - Body: either `{ attemptId }` or `{ transcript, rubricKey? }` to score.

### Uploads (`src/routes/upload.js`)
- POST `/upload/resume` (rate limited, multipart form-data)
  - File field: `file` (PDF/DOCX). Extracts text using `pdf-parse` or `mammoth`.
  - Response includes extracted text for client-side preview/merge into profile.

### Reminders (`src/routes/reminders.js`)
- POST `/reminders/email` – schedule an email reminder.
- POST `/reminders/whatsapp` – schedule a WhatsApp reminder.
- POST `/reminders/dispatch` – manually trigger sending due reminders (for testing).

### Check-ins (`src/routes/checkins.js`)
- POST `/checkins` (auth) – submit a weekly check-in with difficulty rating/blockers.
- GET `/checkins/:userId` (auth, must match) – list check-ins.

### Analytics (`src/routes/analytics.js`)
- GET `/events` – list simple analytics events.
- POST `/events` – post an event `{ type, payload_json? }`.

### Feature Flags (`src/routes/flags.js`)
- GET `/flags` – list feature flags.

### Admin (`src/routes/admin.js`)
- POST `/admin/skill` – upsert a skill.
- POST `/admin/resource` – upsert a single resource.
- POST `/admin/resources/bulk` – bulk upsert resources.
- POST `/admin/assessment` – create an assessment.
- POST `/admin/questions/bulk` – bulk upsert questions.

### AI Tools (`src/routes/ai.js`)
- POST `/ai/test` – test the configured AI provider/model.
- GET `/ai/ollama/models` – list available Ollama models from the local runtime.

## Typical Backend Flows

1) Guest session
   - Client calls `POST /api/auth/guest` → cookie set → subsequent calls include cookie.

2) Onboarding + Recommend
   - Client calls `POST /api/register` with profile → stored in `users`.
   - Client calls `POST /api/recommend` with profile (or `userId` context) → AI returns structured JSON → saved in `recommendations`.

3) Track progress
   - Client fetches `GET /api/progress/:userId`, updates via `POST /api/progress/:userId`.

4) Practice interview
   - Upload audio via `POST /api/interview/upload`, then `POST /api/interview/score`.

5) Study resources
   - Browse `GET /api/resources`, bookmark personal items under `/api/users/:userId/resources`.

## Notes and Tips

- CORS: configure multiple origins by comma-separating `CORS_ORIGIN` (e.g., `http://localhost:3000,http://127.0.0.1:3000`).
- Data locations: DB file under `backend/data/ska.db`; uploads under `backend/uploads/`.
- Seeding: `npm run seed` (from repo root) runs `backend/src/services/db/seed.js` to populate careers/skills/assessments/resources.
- AI Models: Pull with `ollama pull <model>` and set `OLLAMA_MODEL`. Default: `gemma2:2b`.
- Production: Consider moving to a managed DB and a proper auth provider. This backend is MVP-friendly and intentionally simple.

## Troubleshooting

- 401 Unauthorized: Ensure you called `/api/auth/guest` and your client sends cookies. Also check `SESSION_SECRET` is consistent across restarts if necessary.
- CORS errors: Set `CORS_ORIGIN` to match your frontend URL(s).
- AI timeouts: Verify `OLLAMA_URL` is reachable, model exists (`ollama pull`), and machine resources are sufficient.
- DB locked: Long-running transactions are rare with `better-sqlite3`; check concurrent writes or antivirus locks on `ska.db`.
