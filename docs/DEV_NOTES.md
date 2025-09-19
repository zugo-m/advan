# SCA (Student Career Advisor) – Developer Notes

This document records important implementation details and conventions. Please keep it updated when we add new subsystems or make non-obvious decisions.

## Backend

- **App entry**: `backend/src/server.js`
- **Routing**: feature routers under `backend/src/routes/`
- **Controllers**: business logic under `backend/src/controllers/`
- **DB**: SQLite via `better-sqlite3` in `backend/src/services/db/`

### Key Endpoints

- **POST `/api/register`** → `profilesController.registerProfile`
  - Stores `profile_json` with: `age, education, interests[], strengths[], experience[], goals, pace? (3|5|7)`
- **GET `/api/profile/:id`** → `profilesController.getProfile`
- **POST `/api/recommend`** → `recommendController.recommend`
  - Non-stream generation (returns full JSON)
- **POST `/api/recommend/stream`** → `recommendController.recommendStream`
  - Streaming (NDJSON). Emits `{stage, pct?, message?, data?}` lines and ends with `{stage:"done", data}`

### Prompting

- **Template**: `backend/src/services/ai/prompts.js`
  - Enforces STRICT JSON output.
  - Requires 8-week `learningPlan`. Each week must include `milestones[>=2]` and `tasks[>=3]`.

### Parsing & Validation

- **Schema**: `backend/src/services/ai/schema.js`
  - Validates structure; returns `ai.meta.quality.scorePct` and issues list.
- **Normalization**: `recommendController` ensures final `learningPlan` is exactly 8 weeks and arrays exist.

### Fallback Enrichment

- Implemented in `recommendController` (both non-stream and stream):
  - If `careers[].skills.*` are empty, we seed them from profile inputs and foundations.
  - If any week lacks content, we synthesize actionable milestones/tasks with a balanced “study / practice / document / problems / project” cadence.

### Pacing Engine

- **Profile field**: `pace` (3,5,7) stored in `profile_json`.
- **Shaping**: In `recommendController`, weekly caps are applied:
  - 3-day → up to 4 tasks/week
  - 5-day → up to 5 tasks/week
  - 7-day → up to 7 tasks/week
  - Milestones capped proportionally (2–4).
- Applied in both non-stream and stream endpoints.

### Skills Ontology & Normalization

- **Ontology**: `backend/src/services/ai/skills.json`
  - `canonical` skill names
  - `synonyms` map (e.g., `js` → `JavaScript`)
  - `buckets.core`, `buckets.adjacent` (for reference)
- **Normalizer**: `backend/src/services/ai/skills.js`
  - `normalizeSkillName(name)` → canonical
  - `normalizeBuckets(buckets)` → normalizes/dedups arrays
- **Wiring**: normalization is applied to careers in `recommendController` after enrichment.

### Ollama Integration

- **Client**: `backend/src/services/ai/ollamaClient.js`
  - Env: `OLLAMA_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_MS`
  - One quick retry on timeout.
- **Streaming**: request uses `stream:true` and reads NDJSON lines.

### Resume Extraction

- **Controller**: `backend/src/controllers/uploadController.js`
  - Exported `extractResume(filePath)`
  - Lazy-imports `pdf-parse` and `mammoth` to avoid startup side effects.
- **Test script**: `backend/scripts/test_resume_extractor.js`
  - Run: `npm run test:resume -- <path>`
  - Prints heuristic signals and snippet.

## Frontend

- **Framework**: Next.js (app pages in `frontend/src/pages/`)
- **Global State**: `AppContext` (`frontend/src/context/AppContext.tsx`)
- **API**: `frontend/src/lib/api.ts` (Axios + Fetch streaming)

### Streaming UI

- **Overlay**: `frontend/src/components/ui/LoadingOverlay.tsx`
  - Shows contextual steps or live progress from `loadingStage/loadingPct/loadingMessage`.
  - One-pass only; no loop.
- **Toasts**: `ToastStack` (one-time success/error on generation). Auto-dismiss.

### Dashboard

- **Tabs**: Overview, Careers, Skill Gaps, Learning Plan, Interview Prep
- **Learning Plan**: `frontend/src/components/dashboard/LearningPlan.tsx`
  - Per-week progress bar
  - Export buttons (JSON/Markdown)
  - Tooltips for items
  - Shows `Pace: X days/week`
- **Today Panel**: `frontend/src/components/dashboard/TodayPanel.tsx`
  - Shows Next N tasks where N = `profile.pace` (defaults to 3)
- **Career Rec & Skill Gaps**
  - Render from normalized skills arrays.

### Onboarding

- Weekly pace selector (3/5/7)
- Resume “Suggest from resume” to prefill interests/strengths/experience

## Testing & Troubleshooting

- **Health**: `GET http://localhost:4000/api/health` (if implemented) or verify server logs.
- **Ollama**: `ollama serve`, `ollama list`, `ollama run gemma3:1b "Say hi"`
- **Streaming sanity**:
  ```bash
  curl -N -X POST http://localhost:4000/api/recommend/stream \
    -H "Content-Type: application/json" \
    -d '{"age":18,"education":"Class 12","interests":["web development"],"strengths":["problem solving"],"goals":"internship","pace":5}'
  ```
- **Resume test**:
  ```bash
  npm --workspace backend run test:resume -- ../samples/resume.pdf
  ```

## Conventions & Notes

- **Imports**: Use `.js` files for runtime imports in Node ESM. (We keep `skills.js` next to `skills.json`.)
- **Never blank UI**: Controllers enforce fallbacks for empty arrays.
- **Incremental Adoption**: Add `resources.json` later and render links under tasks.

---

Add to this file when you:
- Change prompt or output schema
- Add new endpoints or background tasks
- Update enrichment or normalization rules
- Add resource linking or telemetry
