# SKA – Build Story

This document captures the why, what, and how behind building SKA (Student Career Advisor), so you can quickly recall decisions and explain the project to others.

## Problem & Goals
- Help students in India get personalized career guidance, an actionable learning plan, and curated resources.
- MVP priorities: fast local setup, reliability of AI outputs, and a clean separation of concerns.

## High-Level Architecture
- Monorepo with two workspaces managed by root scripts in `package.json`.
  - Backend: `backend/` → Express + SQLite (`better-sqlite3`). Entry: `backend/src/server.js`.
  - Frontend: `frontend/` → Next.js (TypeScript) + Tailwind.
- Backend structure:
  - `routes/` define endpoints (e.g., `profiles.js`, `recommend.js`, `progress.js`).
  - `controllers/` implement business logic.
  - `services/` provide DB (`services/db/`) and AI helpers (`services/ai/`).
  - `middleware/` covers auth, validation, rate limiting, and error handling.

## Key Design Decisions
- Local-first dev:
  - SQLite DB file under `backend/data/ska.db` for zero-ops setup.
  - Local AI via Ollama (`OLLAMA_URL`, `OLLAMA_MODEL`) for offline iteration.
- Strict prompt shaping:
  - `backend/src/services/ai/prompts.js` forces JSON-only, with constraints for plan length, skills buckets, and deduplication.
- Minimal auth (MVP):
  - Guest sessions via signed cookie `ska_sess` (`middleware/auth.js`). Fits a single-user demo flow.
- Content as data:
  - `services/ai/skills.json` and `resources.json` (optional files) get auto-seeded by `watchAndAutoSeed()` in `services/ai/seed.js`.

## Database & Data Model
- Defined/migrated in `backend/src/services/db/index.js` on startup.
- Highlights:
  - `users(profile_json,label)` stores onboarding profiles as JSON for flexibility.
  - `recommendations(result_json)` preserves full AI outputs.
  - `progress` tracks weekly milestones/tasks, completion time, and timestamps.
  - `skills`, `resources`, `user_resources`, and `resource_ratings` power curated + personal learning resources.
  - `assessments`, `questions`, `attempts` support quizzes and adaptive assessments.
  - `reminders`, `weekly_checkins`, `interview_attempts` add engagement features.

## API Surface (Summary)
Base path: `/api` (see `backend/README.md` for details)
- Auth: `POST /auth/guest` creates/re-uses a session cookie.
- Profiles: `POST /register`, `GET /profile/:id`, list/delete helpers.
- Recommendation: `POST /recommend`, `POST /recommend/stream`.
- Careers: `GET /careers`.
- Progress: `GET/POST /progress/:userId`.
- Resources: `GET /resources`, `POST /resources/:id/rate`, `GET /skills/:key/prereqs`.
- User Resources: CRUD under `/users/:userId/resources`.
- Assessments: list, questions, submit, generate/grade adaptive, plan adapt.
- Interview: upload audio, list attempts, score.
- Uploads: `POST /upload/resume` for resume parsing.
- Reminders: schedule email/WhatsApp, manual dispatch.
- Check-ins: weekly feedback loop.
- Analytics, Flags, Admin, AI Tools.

## Build Steps & Developer Experience
- Install all workspaces: `npm run setup` (root).
- Seed DB (careers, assessments, curated skills/resources): `npm run seed`.
- Run both apps: `npm run dev`.
- Backend watch mode via Node `--watch`; Next.js HMR on frontend.
- Environment templates: `backend/.env.example`, `frontend/.env.example`.

## AI Prompt Evolution
- Started with a simple prompt; iterated to enforce:
  - Exact `durationWeeks` weeks in `learningPlan`.
  - Distinct skills across `coreKnown`, `coreUnknown`, `adjacentKnown`, `adjacentUnknown`.
  - Minimum counts for unknown skills to avoid shallow plans.
  - Repair mode fields: `__repairAttempt`, `__priorOutput`, `__repairIssues` to guide re-asks.
- Result: Higher-quality, parseable outputs compatible with UI sections.

## Challenges & Solutions
- JSON reliability from models → strict schema and post-parse validation; repair attempts when needed.
- Data consistency across features → centralized DB schema (`services/db/index.js`) and idempotent seeders.
- Local performance → `better-sqlite3` synchronous API keeps things simple and fast.
- Auth for MVP → signed cookie sessions with simple user model.

## Security & Guardrails
- CORS via `CORS_ORIGIN` (comma-separated for multiple origins).
- Rate limiters in `middleware/rateLimit.js` protect heavy endpoints.
- Error handling returns consistent JSON (`middleware/errorHandler.js`).

## What To Demo (Happy Path)
1) `POST /api/auth/guest` to get a session cookie.
2) Fill onboarding on the frontend or `POST /api/register` directly.
3) `POST /api/recommend` and view careers, plan, interview prep.
4) Track tasks via `/api/progress/:userId`.
5) Explore curated resources (`/api/resources`) and add personal bookmarks.

## Roadmap Ideas
- Swap SQLite with Postgres (migrations + pooling).
- Pluggable cloud AI (Vertex AI) with provider switch in `services/ai/`.
- Real auth (OAuth/JWT) and RBAC for admin routes.
- Background jobs for reminders; queue-based processing.
- Telemetry + analytics dashboard.

## Files To Point To Quickly
- Server entry: `backend/src/server.js`
- DB schema: `backend/src/services/db/index.js`
- AI prompt: `backend/src/services/ai/prompts.js`
- AI seeding/watcher: `backend/src/services/ai/seed.js`
- Auth middleware: `backend/src/middleware/auth.js`
- Validation: `backend/src/middleware/validate.js`
- Endpoints catalog: `backend/README.md`
