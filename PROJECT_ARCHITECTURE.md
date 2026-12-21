# StudyMate AI - Project Architecture

## 1. Purpose and Scope

StudyMate AI is a responsive, AI-assisted learning platform for students. The MVP must provide:

- AI study chatbot with persisted conversation history
- AI notes summarizer
- AI-generated MCQ quizzes and scored attempts
- Personal notes management
- Dashboard learning statistics computed from real user activity
- Authentication and profile management

The architecture is intentionally MVP-focused. It avoids unnecessary microservices, background workers, analytics platforms, and paid infrastructure.

## 2. Architecture Decisions

### 2.1 Selected Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React + TypeScript + Vite | Fast development, strong typing, broad ecosystem |
| UI | Tailwind CSS + reusable components | Responsive, consistent SaaS design with low custom CSS |
| Routing/state | React Router + TanStack Query | Clear page routing and server-state caching |
| Backend | Python + FastAPI | Typed APIs, async I/O, excellent OpenRouter and Supabase integration |
| Database/auth/storage | Supabase | Free-tier Postgres, hosted auth, RLS, and migrations |
| AI | OpenRouter API | Configurable model selection and access to free-tier models |
| Frontend hosting | Vercel | Free-tier static/SPA deployment |
| Backend hosting | Render | Free-tier Python service deployment |

### 2.2 Architectural Style

Use a modular monolith:

- One React SPA
- One FastAPI service
- One Supabase Postgres database
- OpenRouter called only by FastAPI

This is the best practical MVP architecture because it keeps deployment simple, preserves a single security boundary, and avoids distributed-system complexity. The backend remains modular enough to split later if load requires it.

### 2.3 Key Boundaries

- Frontend owns presentation, navigation, form validation, and Supabase authentication UI.
- Supabase Auth owns account creation, sign-in, password recovery, sessions, and email verification.
- FastAPI owns authorization checks, AI requests, prompt construction, input validation, response shaping, and domain operations.
- Supabase Postgres owns durable application data and Row Level Security (RLS).
- OpenRouter owns AI model inference only.

The frontend must never receive the OpenRouter API key or call OpenRouter directly.

## 3. System Diagram

```text
Browser
  |
  | Supabase Auth SDK (sign-in, sign-up, password recovery, session)
  v
Supabase Auth
  |
  | access token in browser session
  v
React SPA
  |
  | HTTPS + Bearer access token
  v
FastAPI Backend
  |                         |
  | request-scoped          | HTTPS
  | Supabase client         v
  | + user JWT              OpenRouter API
  v
Supabase Postgres (RLS)
```

The browser obtains a Supabase access token and sends it to FastAPI. FastAPI validates the token and creates a request-scoped Supabase client using that token. Application reads/writes therefore remain protected by RLS. The backend never uses a Supabase service-role key.

## 4. Communication Flows

### 4.1 Authentication

1. React uses the Supabase JS SDK for sign-up, sign-in, OAuth if enabled, password reset, and session refresh.
2. Supabase Auth returns an access token and refresh token in the browser session.
3. React sends `Authorization: Bearer <access_token>` to FastAPI.
4. FastAPI validates the token through Supabase Auth/JWKS and extracts `sub` as the authenticated user ID.
5. FastAPI uses the user JWT with a request-scoped Supabase client so RLS applies.

The backend does not create its own passwords or issue its own auth tokens.

### 4.2 Data Operations

React calls FastAPI for application operations, including notes, conversations, quizzes, attempts, and dashboard data. FastAPI:

1. Validates the bearer token.
2. Validates request data with Pydantic schemas.
3. Uses the authenticated user ID for ownership checks.
4. Queries/updates Supabase with RLS.
5. Returns only the fields needed by the frontend.

The frontend does not directly query application tables. This keeps response shaping and authorization behavior consistent.

### 4.3 AI Chat

1. React sends a message to `POST /api/v1/conversations/{id}/messages`.
2. FastAPI verifies ownership of the conversation.
3. FastAPI loads the latest bounded context window from Supabase.
4. FastAPI persists the user's message.
5. FastAPI sends a system prompt plus the context window to OpenRouter.
6. FastAPI streams assistant output to React using Server-Sent Events (SSE).
7. FastAPI persists the complete assistant response after the stream finishes.

If the stream fails, the backend returns an explicit error event and does not present a fake response.

### 4.4 Summarization

1. React submits text and requested summary style.
2. FastAPI validates maximum text size and constructs an educational prompt.
3. FastAPI calls OpenRouter.
4. FastAPI validates the returned JSON shape.
5. FastAPI returns summary, key points, and optional study questions.
6. If the user selected a note, the note-summary endpoint persists the generated summary.

### 4.5 Quiz Generation and Attempts

1. React submits topic/text, difficulty, question count, and optional source note.
2. FastAPI validates the request and calls OpenRouter.
3. FastAPI validates generated JSON and normalizes it.
4. FastAPI inserts the quiz and questions in a transaction-like sequence.
5. The frontend fetches the quiz through an attempt-safe endpoint that omits correct answers.
6. On submission, FastAPI grades the attempt, records answers, and returns the result.

## 5. Frontend Architecture

### 5.1 Application Pages

| Page | Route | Purpose |
|---|---|---|
| Landing | `/` | Product explanation and sign-in/sign-up calls to action |
| Sign in | `/login` | Supabase email/password sign-in |
| Sign up | `/signup` | Account creation and email verification guidance |
| Forgot password | `/forgot-password` | Send password reset email |
| Reset password | `/reset-password` | Set a new password from Supabase recovery link |
| Auth callback | `/auth/callback` | Complete supported OAuth or recovery redirects |
| Dashboard | `/app` | Real learning stats and recent activity |
| Chat list | `/app/chat` | Conversation history and new-chat action |
| Chat detail | `/app/chat/:conversationId` | Streaming AI study chat |
| Notes list | `/app/notes` | Search, create, and manage personal notes |
| Note editor | `/app/notes/:noteId` | Edit note content and generate/save summary |
| Summarizer | `/app/summarize` | Summarize pasted text without requiring a saved note |
| Quiz list | `/app/quizzes` | Saved quizzes and recent attempts |
| Generate quiz | `/app/quizzes/new` | Configure AI quiz generation |
| Quiz attempt | `/app/quizzes/:quizId/attempt` | Answer questions without correct-answer leakage |
| Quiz result | `/app/quizzes/:quizId/results/:attemptId` | Score, explanations, and review |
| Profile | `/app/profile` | Display name, avatar URL, and account settings |

Public routes are separate from authenticated routes. The authenticated layout includes a responsive sidebar, mobile navigation, page header, and user menu.

### 5.2 Frontend Module Structure

```text
frontend/
  src/
    app/
      App.tsx
      router.tsx
      providers.tsx
    components/
      layout/
      ui/
    features/
      auth/
      dashboard/
      chat/
      notes/
      summarize/
      quizzes/
      profile/
    lib/
      api.ts
      supabase.ts
      query-client.ts
      validation.ts
    types/
    styles/
  public/
  .env.example
  package.json
  vite.config.ts
  tailwind.config.ts
```

Feature modules own their pages, hooks, schemas, and components. Shared UI lives only in `components/ui`.

### 5.3 Frontend State

- Supabase session: auth context
- Server data: TanStack Query
- Form state: React Hook Form
- Chat streaming: local stream state plus query-cache invalidation
- UI state: component state or context only

Do not store application records in global state. Use query keys by user/resource to prevent cross-account data leakage.

### 5.4 UX and Accessibility

- Dark navy theme with blue/cyan accents
- Responsive breakpoints for mobile, tablet, and desktop
- Keyboard-accessible dialogs, menus, forms, and controls
- Visible focus states and semantic labels
- Loading, empty, error, and retry states for every remote operation
- Respect reduced-motion preferences
- Use a consistent component and spacing system

## 6. Backend Architecture

### 6.1 Backend Module Structure

```text
backend/
  app/
    main.py
    core/
      config.py
      logging.py
      security.py
    api/
      router.py
      deps.py
      v1/
        router.py
        routes/
          profiles.py
          conversations.py
          notes.py
          summaries.py
          quizzes.py
          dashboard.py
    schemas/
      profiles.py
      conversations.py
      notes.py
      summaries.py
      quizzes.py
      dashboard.py
      common.py
    services/
      supabase.py
      openrouter.py
      chat.py
      summarizer.py
      quiz_generator.py
      dashboard.py
    db/
      supabase.py
  tests/
    api/
    services/
  .env.example
  pyproject.toml
```

### 6.2 Backend Responsibilities

- Validate bearer tokens and derive user identity
- Apply request limits and input-size limits
- Validate Pydantic request schemas
- Enforce ownership and resource existence
- Call OpenRouter with server-side secrets
- Validate AI JSON outputs before persistence
- Convert domain errors to stable API error responses
- Stream chat responses with SSE

### 6.3 Configuration

Use environment variables through Pydantic Settings:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL`
- `OPENROUTER_MODEL`
- `OPENROUTER_FALLBACK_MODEL` (optional)
- `FRONTEND_URL`
- `ENVIRONMENT`
- `LOG_LEVEL`

The backend must not use a Supabase service-role key. The frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## 7. Database and RLS Design

The database schema is documented in `DATABASE_SCHEMA.md`. Core entities are:

- `profiles`
- `conversations`
- `chat_messages`
- `notes`
- `quizzes`
- `quiz_questions`
- `quiz_attempts`
- `quiz_answers`

All application tables use `user_id` or an ownership path back to `auth.users.id`. RLS is enabled on every table. The backend uses a request-scoped user JWT, so RLS remains the database's final authorization boundary.

For child tables, policies verify ownership through parent rows. For example, a chat message is readable only when its conversation belongs to `auth.uid()`. Correct answers are stored in `quiz_questions`, but API endpoints never expose them before submission.

## 8. Authentication and Security

### 8.1 Authentication

- Supabase Auth handles account lifecycle.
- Email/password is the minimum supported method.
- OAuth can be added later only if it remains free and requires no unrelated feature work.
- Password reset uses Supabase recovery links.
- Session refresh is delegated to the Supabase JS SDK.
- FastAPI validates every bearer token and extracts user ID from the verified token.

### 8.2 Security Controls

- HTTPS-only deployments
- Strict CORS allowlist containing only the production frontend and local development origin
- No secrets in frontend bundles or repository files
- RLS enabled on every application table
- Request-scoped Supabase client with user JWT
- Server-side ownership checks for every resource
- Pydantic validation and maximum request sizes
- Prompt-injection-resistant instructions that treat user text as data
- OpenRouter request timeout and bounded output length
- Stable error codes without leaking internal stack traces
- Structured logs without tokens, passwords, or raw AI secrets
- Rate limiting per authenticated user for AI endpoints
- No client-provided `user_id` accepted in write schemas
- `correct_option_index` and explanations omitted from pre-attempt quiz responses

### 8.3 Prompt and AI Safety

The backend uses separate system and user messages. User-provided note/topic text is marked as untrusted content and cannot override system instructions. AI output is parsed into a strict schema. Invalid or non-JSON output is rejected and surfaced as a retryable generation error.

## 9. Reliability and Failure Handling

- OpenRouter calls have connect/read timeouts.
- A configurable fallback model may be attempted once when the primary model fails.
- AI generation endpoints return explicit retryable errors.
- Chat SSE sends a terminal error event on failure.
- Database errors are logged and returned as generic `INTERNAL_ERROR`.
- FastAPI uses request IDs in logs and responses.
- Every write endpoint validates resource ownership before mutation.
- Quiz generation uses a database transaction where supported so partial quizzes are not exposed.

Render's free tier may sleep. The frontend must show loading states and retryable errors; the application must not claim that the backend is always warm.

## 10. Deployment

### 10.1 Frontend (Vercel)

- Build command: `npm run build`
- Output directory: `dist`
- SPA fallback to `index.html`
- Production environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`
- HTTPS and production-domain CORS

### 10.2 Backend (Render)

- Python runtime from `pyproject.toml`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables from `backend/.env.example`
- Health endpoint at `/health`
- Free-tier cold-start behavior accepted and documented

### 10.3 Supabase

- Apply migrations through the Supabase CLI
- Enable RLS and policies in migrations
- Configure allowed auth redirect URLs
- Configure password recovery and email settings
- Use only the free-tier database and auth limits

## 11. Project Structure

```text
study-mate-ai/
  PROJECT_ARCHITECTURE.md
  DATABASE_SCHEMA.md
  API_DOCUMENTATION.md
  DEVELOPMENT_ROADMAP.md
  frontend/
    src/
      app/
      components/
      features/
      lib/
      styles/
      types/
    public/
    package.json
    vite.config.ts
    tailwind.config.ts
    .env.example
  backend/
    app/
      core/
      api/v1/routes/
      schemas/
      services/
      db/
    tests/
    pyproject.toml
    .env.example
  supabase/
    config.toml
    migrations/
    seed.sql
  .gitignore
```

The `supabase/seed.sql` file is optional and should contain only safe development fixtures. It must not include real users or secrets.

## 12. MVP Boundaries

Included:

- Core six feature areas in `agent.md`
- Responsive SaaS UI
- Real database-backed statistics
- Configurable OpenRouter model
- Persistent chat, notes, quizzes, and attempts

Excluded from MVP:

- Paid AI plans or paid infrastructure
- Team/classrooms
- Shared notes or public quizzes
- File/PDF upload
- Voice input
- Native mobile applications
- Advanced analytics or recommendation engines
- Custom model training
- Background generation workers

These exclusions prevent scope creep while leaving clear upgrade paths.

## 13. Architecture Acceptance Criteria

The architecture is complete when:

- Every core feature has an owning frontend module, backend route, database entity, and test case.
- The frontend never receives the OpenRouter key.
- Every application table has RLS enabled and tested.
- The backend derives user identity from a verified token, never a client-supplied user ID.
- Quiz answer keys are hidden until submission.
- Dashboard statistics are computed from database records.
- AI failures are explicit and retryable.
- The deployment plan uses only free-tier services unless the user explicitly approves paid services.
