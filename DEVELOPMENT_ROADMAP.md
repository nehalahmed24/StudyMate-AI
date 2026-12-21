# StudyMate AI - Development Roadmap

## 1. Development Strategy

Build in vertical slices. Each phase must deliver a testable capability rather than creating isolated placeholders. No feature is complete until its frontend, backend, database, security, and tests are integrated.

The roadmap assumes the requested stack and free-tier services. Paid services require explicit user approval.

## 2. Phase 0 - Repository and Architecture Baseline

### Deliverables

- Confirm the architecture documents in this directory
- Initialize Git repository structure
- Add root `.gitignore`
- Add `frontend/.env.example`
- Add `backend/.env.example`
- Add Supabase CLI configuration
- Define formatting, linting, and test commands

### Exit Criteria

- Clean project structure
- No secrets committed
- Development commands documented
- Architecture decisions reviewed

## 3. Phase 1 - Supabase Foundation and Authentication

### Deliverables

- Supabase project configuration
- Auth redirect URL configuration
- Initial `profiles` migration and auth trigger
- Frontend auth provider and session handling
- Login, sign-up, forgot-password, reset-password, and auth callback pages
- Protected-route guard
- Backend bearer-token validation
- Profile GET/PATCH endpoints

### Tests

- Sign-up creates a profile
- Sign-in and session refresh work
- Invalid/missing token is rejected
- User A cannot access User B's profile
- Password recovery flow redirects correctly

### Exit Criteria

- A user can create an account, sign in, recover a password, and access a protected page.
- The backend derives user identity from the verified token.

## 4. Phase 2 - Database Schema and RLS

### Deliverables

- All migrations for conversations, messages, notes, quizzes, questions, attempts, and answers
- Indexes and constraints
- RLS policies
- Updated-at and auth-profile triggers
- Database isolation tests

### Tests

- Anonymous access is denied
- Cross-user reads/writes are denied
- Child-table ownership checks work
- Cascades behave as documented
- Invalid option indexes and duplicate question positions are rejected

### Exit Criteria

- Every application table has RLS enabled.
- Cross-user access tests pass.
- Migration can be applied from a clean database.

## 5. Phase 3 - Backend API Foundation

### Deliverables

- FastAPI app factory and `/health`
- Pydantic Settings and environment validation
- Request ID middleware
- CORS configuration
- Error handler with stable error codes
- Request-scoped Supabase client
- Shared pagination and ownership helpers
- Backend test fixtures

### Tests

- CORS behavior
- Error response shape
- Request ID propagation
- Invalid configuration fails fast
- Database/validation errors are mapped correctly

### Exit Criteria

- Backend starts cleanly from documented environment variables.
- API failures use consistent, safe responses.

## 6. Phase 4 - Frontend Design System and Routing

### Deliverables

- Tailwind theme for dark navy, blue, and cyan
- Shared button, input, card, modal, toast, table, badge, and skeleton components
- Responsive authenticated layout
- Sidebar and mobile navigation
- Public and protected route structure
- Loading, empty, error, and unauthorized states
- TanStack Query provider

### Tests

- Component rendering and keyboard behavior
- Protected route redirects
- Mobile, tablet, and desktop layout checks
- Reduced-motion behavior

### Exit Criteria

- A coherent responsive UI shell exists.
- All pages can be added without duplicating navigation or loading behavior.

### Frontend UI Implementation Status - Complete

The React + TypeScript + Vite frontend has been initialized in `frontend/` with Tailwind CSS and the architecture-defined module structure.

Completed frontend pages:

- Landing page at `/`
- Login and registration pages at `/login` and `/register`
- Dashboard at `/app`
- AI Chat interface at `/app/chat`
- Notes Summarizer interface at `/app/summarize`
- MCQ Generator interface at `/app/mcq`
- Notes Management interface at `/app/notes`
- Settings and Profile page at `/app/profile`

Completed reusable components and infrastructure:

- Reusable `Button`, `Input`, `Card`, `Badge`, and `PageHeader` components
- Responsive desktop sidebar and mobile navigation drawer
- Public/authenticated route structure with React Router
- Dark navy, electric blue, and cyan Tailwind theme
- Responsive grid layouts, focus states, reduced-motion support, and subtle transitions
- Local preview interactions for chat, summarization, MCQ generation, note search, and profile save

Frontend boundaries:

- The UI currently uses realistic temporary preview data only.
- No API keys, credentials, or direct OpenRouter calls are included.
- No backend or database functionality is implemented in this phase.
- Supabase authentication, TanStack Query, protected-route session guards, and real API integration remain pending until the backend architecture is implemented.
- The dashboard statistics and generated results are preview UI data and must be replaced by backend-computed data before production use.

Validation:

- `npm run build` passes with TypeScript and Vite.
- `npm run test:responsive` passes on desktop and mobile Chromium viewports.
- The Vite preview server responds successfully.
- Responsive smoke tests verify that the landing page and dashboard do not overflow their viewport.

Remaining frontend issues:

- Add automated component and responsive browser tests.
- Replace preview-only interactions with authenticated API queries and mutations.
- Add real loading, error, retry, empty, and unauthorized states when backend endpoints exist.
- Add the forgot-password, reset-password, and auth callback routes from the architecture.
- Add route-level session protection after Supabase Auth is configured.

## 7. Phase 5 - Personal Notes and Standalone Summarizer

### Deliverables

- Notes list/search/create/edit/delete
- Note editor
- Standalone summary page
- OpenRouter summary service
- Strict summary JSON schema
- `POST /summaries`
- `POST /notes/{id}/summarize`
- Save generated summary to a note

### Tests

- Note CRUD ownership
- Search and pagination
- Summary output schema
- Invalid AI JSON handling
- Summary input size limit
- Stale summary indication after note edit

### Exit Criteria

- Users can create/manage notes.
- Users can summarize pasted text and persist a summary to a note.
- AI failures are visible and retryable.

## 8. Phase 6 - AI Study Chat

### Deliverables

- Conversation list/create/rename/delete
- Chat detail page
- SSE client
- `POST /conversations/{id}/messages`
- Context-window loading
- User and assistant message persistence
- Chat error/retry behavior

### Tests

- Conversation ownership
- Message persistence
- SSE `meta`, `delta`, `done`, and `error` events
- Context window limit
- Provider timeout/failure
- Cross-user conversation access denied

### Exit Criteria

- Chat streams visibly, persists history, and resumes existing conversations.
- No fake response is shown after provider failure.

## 9. Phase 7 - Quiz Generation and Attempts

### Deliverables

- Quiz generation form
- Quiz list/detail
- AI quiz generator service
- Strict quiz JSON validation
- Attempt-safe quiz endpoint
- Attempt creation and submission
- Result review with explanations
- Quiz deletion

### Tests

- Generated quiz has exactly the requested question count
- Every question has four options and valid answer index
- Pre-attempt response omits answer keys
- Submission rejects missing/duplicate questions
- Grade calculation is correct
- Result reveals answer keys only after submission
- Wrong-user attempt access is denied

### Exit Criteria

- A user can generate, take, submit, and review a quiz.
- Answer keys cannot leak before submission.

## 10. Phase 8 - Dashboard and Profile

### Deliverables

- Dashboard overview endpoint
- Real note/conversation/quiz/attempt statistics
- Recent activity lists
- Profile page
- Empty dashboard states
- Account sign-out

### Tests

- Dashboard counts match database records
- Average score is null with no completed attempts
- Recent lists are ordered correctly
- Profile updates preserve required fields

### Exit Criteria

- Dashboard contains no hardcoded statistics.
- New users see meaningful zeros and empty states.

## 11. Phase 9 - Quality, Security, and Accessibility

### Deliverables

- End-to-end tests for all core flows
- API and service unit tests
- RLS isolation tests
- Accessibility audit and fixes
- Responsive visual checks
- Input-size and rate-limit validation
- Structured logging review
- Dependency vulnerability review

### Core End-to-End Flows

1. Sign up -> dashboard -> sign out -> sign in
2. Create note -> summarize -> edit -> delete
3. Start chat -> stream response -> reopen conversation
4. Generate quiz -> take -> submit -> review
5. Verify dashboard statistics update from real activity

### Exit Criteria

- All core flows pass on desktop and mobile.
- No critical security or accessibility defects remain.
- AI and database failures are explicit.

## 12. Phase 10 - Deployment and Production Readiness

### Deliverables

- Vercel frontend deployment
- Render backend deployment
- Supabase production migrations
- Production auth redirect URLs
- Environment variable configuration
- Health check and basic uptime verification
- Production CORS allowlist
- Deployment rollback procedure

### Production Checks

- Frontend loads on HTTPS
- Backend `/health` responds
- Auth sign-in and recovery work on production URLs
- API calls include valid bearer tokens
- RLS blocks cross-user access
- OpenRouter calls work with configured model
- Cold-start behavior is acceptable
- Secrets are absent from frontend bundle and Git history

### Exit Criteria

- The deployed MVP supports all core flows.
- Production configuration is documented.
- The user knows any free-tier limitations.

## 13. Recommended Dependency Sets

### Frontend

Runtime:

- `react`, `react-dom`
- `react-router-dom`
- `@supabase/supabase-js`
- `@tanstack/react-query`
- `react-hook-form`
- `zod`
- `lucide-react`
- `sonner`
- `clsx`

Development:

- `typescript`
- `vite`
- `tailwindcss`
- `@tailwindcss/vite` or the project's supported Tailwind integration
- `vitest`
- `@testing-library/react`
- `@testing-library/user-event`
- `@testing-library/jest-dom`
- `eslint`
- `prettier`
- `@vitejs/plugin-react`

Playwright is recommended for end-to-end tests but should be added only when the first complete core flow is available.

### Backend

Runtime:

- `fastapi`
- `uvicorn[standard]`
- `pydantic`
- `pydantic-settings`
- `httpx`
- `supabase`
- `python-jose[cryptography]` or `PyJWT` with JWKS support
- `python-multipart` only if multipart uploads are introduced (not needed for MVP)

Development:

- `pytest`
- `pytest-asyncio`
- `ruff`
- `mypy`
- `respx` for mocked HTTP requests

No additional queue, cache, or background-worker dependency is required for the MVP.

## 14. Milestone Sequence

| Milestone | Meaning |
|---|---|
| M1 | Authenticated user profile works |
| M2 | Database schema and RLS verified |
| M3 | Notes and summary flow works |
| M4 | Chat history and streaming works |
| M5 | Quiz generation, attempt, and result works |
| M6 | Dashboard and profile are complete |
| M7 | Tests and accessibility checks pass |
| M8 | Production deployment verified |

Do not start M4 before M2 is verified. Do not start M5 before AI output validation is proven.

## 15. Testing Matrix

| Area | Unit | Integration | End-to-end |
|---|---|---|---|
| Auth | Token parsing | Supabase Auth | Sign-up/sign-in/recovery |
| Profiles | Schema validation | RLS | Profile update |
| Notes | Validation | CRUD/RLS | Create/edit/delete |
| Summary | Prompt/output schema | OpenRouter mock | Paste/summarize/save |
| Chat | Context construction | SSE/persistence | Stream/reopen |
| Quiz | Generation schema/grading | RLS/transaction | Generate/take/result |
| Dashboard | Computation | Database queries | Stats reflect activity |
| Security | Ownership helpers | RLS isolation | Cross-user blocked |

## 16. Definition of Done

A feature is done only when:

- It is implemented in the frontend and backend
- Its database changes are migrated and RLS-protected
- It has success and failure states
- It has focused tests
- It is responsive and keyboard accessible
- It uses real data, not hardcoded values
- Its secrets are server-side
- It has no known critical bug
- It is documented

## 17. Open Decisions for Review

The following decisions are recommended and should be reviewed before implementation:

1. Use email/password auth only for MVP.
2. Use one request-scoped Supabase client with user JWT; do not use a service-role key.
3. Use SSE for chat streaming.
4. Use synchronous quiz generation with a timeout rather than a background worker.
5. Use a configurable OpenRouter model with one optional fallback.
6. Use free-tier Vercel, Render, Supabase, and OpenRouter model availability.
7. Use in-memory rate limiting initially only if the backend runs one instance; move to a distributed store when scaling.

If paid services or OAuth providers are requested later, they require separate approval.
