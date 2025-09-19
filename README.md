# SKA – Student Career Advisor (MVP)

A personalized career and skills advisor web application for students in India.

- Frontend: Next.js (TypeScript) + Tailwind CSS
- Backend: Express.js + SQLite (better-sqlite3)
- AI Integration: Ollama local models (e.g., Gemma 2). Future‑ready for Vertex AI via a pluggable service layer.

## Monorepo Structure

```
SKA/
  backend/
    src/
      server.js
      routes/
        careers.js
        profiles.js
        recommend.js
      controllers/
        careersController.js
        profilesController.js
        recommendController.js
      services/
        ai/
          ollamaClient.js
          prompts.js
        db/
          index.js
          seed.js
      middleware/
        validate.js
        errorHandler.js
    package.json
    .env.example

  frontend/
    src/
      pages/
        _app.tsx
        index.tsx
        onboarding.tsx
        dashboard.tsx
      components/
        layout/
          Layout.tsx
          Navbar.tsx
          Footer.tsx
        ui/
          Card.tsx
          ProgressBar.tsx
          Expandable.tsx
        dashboard/
          ProfileSummaryCard.tsx
          CareerRecommendations.tsx
          SkillGapSection.tsx
          LearningPlan.tsx
          InterviewPrep.tsx
        forms/
          OnboardingForm.tsx
      context/
        AppContext.tsx
      lib/
        api.ts
        types.ts
    public/
      logo.svg
    styles/
      globals.css
    tailwind.config.ts
    postcss.config.js
    next.config.mjs
    tsconfig.json
    package.json
    .env.example

  package.json (root – scripts)
```

## Key Features

- Personalized onboarding form that captures interests, strengths, and goals
- AI‑generated career recommendations, skill‑gap analysis, learning plan, and interview prep
- Dashboard with modular widgets (profile summary, recommendations, progress, resources)
- File uploads for resumes (PDF/DOCX) with parsing utilities
- Auth/session placeholder routes for quick integration later
- SQLite local data store using `better-sqlite3`

## Quick Start

1) Prerequisites
- Node.js 18+
- Ollama installed locally and a model pulled, for example:
  - `ollama pull gemma2:2b` or `gemma2:9b-instruct` (choose what your machine supports)

2) Install dependencies
```
npm run setup
```

3) Configure environment
- Copy `backend/.env.example` to `backend/.env`
- Copy `frontend/.env.example` to `frontend/.env`

4) Seed careers data and start servers
```
npm run seed
npm run dev
```
- Backend: http://localhost:4000
- Frontend: http://localhost:3000

## API Overview
- POST /api/register – Create/update a user profile
- GET /api/profile/:id – Retrieve stored user profile
- POST /api/recommend – Generate AI-based recommendations
- GET /api/careers – List predefined careers

Additional route groups exist under `backend/src/routes/` for assessments, progress, reminders, resources, uploads, interview prep, and simple admin/analytics utilities. See the directory for the latest list.

## Swap Ollama with Vertex AI (Future)
- The AI service is abstracted in `backend/src/services/ai/`. Add a `vertexClient.js` and switch via env config.
- Prompt templates live in `backend/src/services/ai/prompts.js`.

## Scripts

- Root (`package.json`)
  - `setup` – Install all workspaces
  - `seed` – Seed the database via backend script
  - `dev` – Run backend and frontend concurrently
  - `dev:backend`, `dev:frontend` – Run each side independently
- Backend (`backend/package.json`)
  - `dev` – Watch mode server on port 4000
  - `seed` – Populate initial careers/skills data
  - `start` – Start the server
  - `test:resume` – Test resume parsing script
- Frontend (`frontend/package.json`)
  - `dev` – Next.js dev server on port 3000
  - `build` – Next.js production build
  - `start` – Next.js production server

## Environment Variables

- Backend (`backend/.env`)
  - `PORT=4000`
  - `CORS_ORIGIN=http://localhost:3000`
  - `DATA_DIR=./data` (SQLite and related data live here)
  - `OLLAMA_URL=http://localhost:11434`
  - `OLLAMA_MODEL=gemma2:2b` (adjust based on what you pulled)
- Frontend (`frontend/.env`)
  - `NEXT_PUBLIC_API_BASE=http://localhost:4000/api`

Copy the provided `.env.example` files into `.env` in each workspace and adjust as needed.

## Data and Storage

- SQLite file lives under `backend/data/` (created/seeded automatically)
- Uploaded files are stored under `backend/uploads/`
- These folders can grow; avoid committing them. They are excluded from packaging instructions below.

## Development Notes

- The server is in `backend/src/server.js`; routes are in `backend/src/routes/` with corresponding controllers.
- AI prompts live in `backend/src/services/ai/prompts.js` and can be tweaked per use‑case.
- To try different Ollama models, run `ollama pull <model>` and update `OLLAMA_MODEL`.

## Packaging/Sharing the Project

To share a clean copy (without bulky dependencies or local data):

1) Ensure you’ve copied environment examples: `backend/.env.example` → `backend/.env`, `frontend/.env.example` → `frontend/.env` (do not include secrets)
2) Create a ZIP from the project root while excluding `node_modules`, Next.js build output, local data, and uploads. On Windows PowerShell with built‑in `tar`:

```
tar -a -c -f SKA_share.zip \
  --exclude=node_modules \
  --exclude=frontend/.next \
  --exclude=backend/uploads \
  --exclude=backend/data/ska.db \
  .
```

Your friend can then unzip and run:

```
npm run setup
copy backend/.env.example backend/.env
copy frontend/.env.example frontend/.env
npm run seed
npm run dev
```

## How This Was Built

### Goals
- Build an MVP for a student career advisor focused on India.
- Prioritize fast iteration, local-first development, and clear separation of concerns.
- Keep the stack simple and lightweight while leaving room to scale.

### Tech Choices
- Frontend: Next.js (TypeScript) + Tailwind for rapid UI iteration and good DX.
- Backend: Express + SQLite (`better-sqlite3`) for a zero-ops local DB and fast queries.
- AI: Local Ollama models so contributors can run AI offline/locally. Service layer is pluggable to swap in Vertex AI later.

### Architecture
- Monorepo with two workspaces: `backend/` and `frontend/` managed by root scripts.
- Backend organizes logic into `routes/` and `controllers/`, with shared utilities in `services/` and request guards in `middleware/`.
- Database schema lives in `backend/src/services/db/index.js` and migrates safely at startup.
- AI prompts and content seeding live in `backend/src/services/ai/` with a file watcher to auto-update the DB as curated JSON changes.

### Data Model Highlights
- Users table stores the onboarding profile as JSON for flexibility during MVP stages.
- Recommendations table captures full AI outputs for reproducibility and analytics.
- Skills/resources tables enable a growing curated knowledge base and per-user bookmarks/ratings.
- Assessments/attempts tables support quiz-based and adaptive evaluations.
- Progress table models weekly milestones/tasks with completion timestamps and time tracking.

### AI Integration
- `buildPrompt(profile)` in `backend/src/services/ai/prompts.js` enforces a strict JSON output schema and constraints to maintain quality.
- The recommend controller calls the AI provider, validates/repairs outputs, and persists results. A streaming endpoint supports incremental UI updates.
- `watchAndAutoSeed()` auto-imports curated `skills.json` and `resources.json` into the DB to keep content fresh without redeploys.

### Auth & Security
- Lightweight guest auth with signed cookies (`ska_sess`) to enable user-specific storage without heavy auth providers.
- CORS is configurable via `CORS_ORIGIN` for local dev and future deployments.
- Rate limiters protect heavier endpoints like recommend, upload, and interview flows.

### Developer Experience (DX)
- Root scripts: `npm run setup`, `npm run dev`, `npm run seed` for one-command onboarding.
- Backend runs with Node’s `--watch` for quick reloads; Next.js handles hot reload on the frontend.
- Clear `.env.example` files document required env config.

### Trade-offs
- SQLite is perfect for local dev and small deployments; for production scale, swap to Postgres/MySQL with a migration tool.
- Guest auth accelerates MVP but should be replaced with OAuth or email/pass for real users.
- Local models are convenient; cloud models (e.g., Vertex AI) can offer better quality/latency at cost.

### How to Extend
- Add a cloud AI provider by implementing a `vertexClient.js` in `backend/src/services/ai/` and switching via env.
- Replace SQLite by adapting `src/services/db/index.js` to a SQL client and adding migrations.
- Harden auth by integrating a provider and replacing `requireAuth` with JWT/session validation.
- Grow content by editing `backend/src/services/ai/skills.json` and `resources.json` and letting the watcher reseed.

## License
MIT
