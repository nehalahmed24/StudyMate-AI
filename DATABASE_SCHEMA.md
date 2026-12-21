# StudyMate AI - Database Schema

## 1. Schema Principles

- Supabase Auth is the source of truth for accounts.
- `auth.users.id` is the root identity.
- Every application table is owned by a user or has a clear ownership path.
- UUID primary keys are used.
- Timestamps use `timestamptz`.
- RLS is enabled on every application table.
- No frontend direct application-table queries are required.
- Correct quiz answers are stored but hidden from pre-attempt API responses.

## 2. Entity Relationship Diagram

```text
auth.users
   |
   | 1:1
   v
profiles
   |
   +---- 1:N ---> conversations ---- 1:N ---> chat_messages
   |
   +---- 1:N ---> notes
   |                 |
   |                 +---- optional source for quizzes
   |
   +---- 1:N ---> quizzes ---- 1:N ---> quiz_questions
   |                 |
   |                 +---- 1:N ---> quiz_attempts ---- 1:N ---> quiz_answers
   |                                           |
   +-------------------------------------------+
                                               |
                                               +-- each answer -> one quiz_question
```

## 3. Tables

### 3.1 `profiles`

One profile per authenticated user.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, FK -> `auth.users.id` ON DELETE CASCADE | Same value as auth user ID |
| `display_name` | `text` | nullable | User-provided display name |
| `avatar_url` | `text` | nullable | Optional external image URL |
| `learning_goal` | `text` | nullable | Short profile goal |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | Updated by trigger |

An auth trigger inserts a profile whenever `auth.users` receives a new account.

### 3.2 `conversations`

A named chat thread owned by one user.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `user_id` | `uuid` | NOT NULL, FK -> `auth.users.id` ON DELETE CASCADE | Owner |
| `title` | `text` | NOT NULL, check length 1..120 | Default `"New study chat"` |
| `model` | `text` | nullable | Model used for latest/primary generation |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | Updated on message changes |

Indexes:

- `conversations(user_id, updated_at DESC)`

### 3.3 `chat_messages`

Persisted user and assistant messages.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `conversation_id` | `uuid` | NOT NULL, FK -> `conversations.id` ON DELETE CASCADE | |
| `role` | `text` | NOT NULL, check `user` or `assistant` | System prompts are never stored |
| `content` | `text` | NOT NULL, check length > 0 | Message body |
| `model` | `text` | nullable | Assistant model used |
| `input_tokens` | `integer` | nullable, check >= 0 | Optional usage metadata |
| `output_tokens` | `integer` | nullable, check >= 0 | Optional usage metadata |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |

Indexes:

- `chat_messages(conversation_id, created_at ASC)`

No `user_id` is stored because ownership is derived through `conversation_id`.

### 3.4 `notes`

Personal note content and optional persisted summary.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `user_id` | `uuid` | NOT NULL, FK -> `auth.users.id` ON DELETE CASCADE | Owner |
| `title` | `text` | NOT NULL, check length 1..160 | |
| `content` | `text` | NOT NULL | Full note text |
| `summary` | `text` | nullable | Generated summary |
| `key_points` | `jsonb` | nullable | Array of summary key points |
| `summary_generated_at` | `timestamptz` | nullable | Last summary generation |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | |

Indexes:

- `notes(user_id, updated_at DESC)`
- GIN index on `to_tsvector('english', coalesce(title,'') || ' ' || coalesce(content,''))` for future full-text search

The MVP search can use `ILIKE`; the full-text index is optional until query load requires it.

### 3.5 `quizzes`

Saved AI-generated quiz metadata.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `user_id` | `uuid` | NOT NULL, FK -> `auth.users.id` ON DELETE CASCADE | Owner |
| `source_note_id` | `uuid` | nullable, FK -> `notes.id` ON DELETE SET NULL | Optional source note |
| `title` | `text` | NOT NULL, check length 1..160 | |
| `topic` | `text` | NOT NULL, check length 1..500 | Topic or source description |
| `difficulty` | `text` | NOT NULL, check `easy`, `medium`, or `hard` | |
| `question_count` | `integer` | NOT NULL, check 1..25 | Requested count |
| `status` | `text` | NOT NULL, check `ready` or `failed` | Failed generation should be removed or flagged |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |

Indexes:

- `quizzes(user_id, created_at DESC)`
- `quizzes(source_note_id)`

The source note must belong to the same user. This is enforced by backend validation and a trigger or composite ownership check in the migration.

### 3.6 `quiz_questions`

Question and answer-key data.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `quiz_id` | `uuid` | NOT NULL, FK -> `quizzes.id` ON DELETE CASCADE | |
| `position` | `integer` | NOT NULL, check >= 1 | Ordered position |
| `prompt` | `text` | NOT NULL | Question text |
| `options` | `jsonb` | NOT NULL | Array of exactly 4 strings |
| `correct_option_index` | `integer` | NOT NULL, check 0..3 | Answer key |
| `explanation` | `text` | NOT NULL | Why the answer is correct |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | |

Constraints:

- Unique `(quiz_id, position)`
- JSONB validation that `options` is an array with 4 string elements

Indexes:

- `quiz_questions(quiz_id, position)`

### 3.7 `quiz_attempts`

One learner attempt for a quiz.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `quiz_id` | `uuid` | NOT NULL, FK -> `quizzes.id` ON DELETE CASCADE | |
| `user_id` | `uuid` | NOT NULL, FK -> `auth.users.id` ON DELETE CASCADE | Owner |
| `status` | `text` | NOT NULL, check `in_progress` or `submitted` | |
| `score` | `integer` | nullable, check 0..100 | Percentage after submission |
| `correct_count` | `integer` | nullable, check >= 0 | |
| `started_at` | `timestamptz` | NOT NULL, default `now()` | |
| `submitted_at` | `timestamptz` | nullable | |

Indexes:

- `quiz_attempts(user_id, started_at DESC)`
- `quiz_attempts(quiz_id, user_id)`

### 3.8 `quiz_answers`

One selected answer per question per attempt.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `attempt_id` | `uuid` | NOT NULL, FK -> `quiz_attempts.id` ON DELETE CASCADE | |
| `question_id` | `uuid` | NOT NULL, FK -> `quiz_questions.id` ON DELETE CASCADE | |
| `selected_option_index` | `integer` | NOT NULL, check 0..3 | |
| `is_correct` | `boolean` | NOT NULL | Calculated server-side |
| `answered_at` | `timestamptz` | NOT NULL, default `now()` | |

Constraints:

- Unique `(attempt_id, question_id)`

The backend grades answers from `quiz_questions.correct_option_index`. The frontend never sends `is_correct`.

## 4. Relationships and Deletion Behavior

| Relationship | Deletion behavior |
|---|---|
| Auth user -> profile | Cascade |
| Auth user -> conversations/notes/quizzes/attempts | Cascade |
| Conversation -> messages | Cascade |
| Note -> source quiz | Set null |
| Quiz -> questions/attempts | Cascade |
| Attempt -> answers | Cascade |
| Question -> answers | Cascade |

Deleting a user via Supabase Auth removes all owned application data.

## 5. RLS Policies

RLS is enabled on all eight application tables.

### 5.1 Direct-owner tables

For `profiles`, `conversations`, `notes`, `quizzes`, and `quiz_attempts`:

- `SELECT`: `user_id = auth.uid()`
- `INSERT`: `user_id = auth.uid()`
- `UPDATE`: `user_id = auth.uid()`
- `DELETE`: `user_id = auth.uid()`

The backend request-scoped client carries the user JWT, so these policies apply.

### 5.2 Child tables

For `chat_messages`:

- Read/write only when the parent conversation has `user_id = auth.uid()`.

For `quiz_questions`:

- Read/write only when the parent quiz has `user_id = auth.uid()`.

For `quiz_answers`:

- Read/write only when the parent attempt has `user_id = auth.uid()`.

The backend additionally verifies ownership and uses explicit filters. RLS remains the database-level defense.

### 5.3 Policy Considerations

- No anonymous access.
- No public read policies.
- No service-role bypass in the backend.
- `profiles` insert is performed by a trusted auth trigger, not the browser.
- `quiz_questions.correct_option_index` is not protected by RLS column visibility. Therefore, all pre-attempt responses are shaped by FastAPI to omit answer keys.

## 6. Triggers and Functions

### 6.1 Profile creation

An `AFTER INSERT` trigger on `auth.users` creates `profiles.id` with the same UUID.

### 6.2 `updated_at`

A reusable trigger updates `updated_at` before updates to:

- `profiles`
- `conversations`
- `notes`

`conversations.updated_at` should also be refreshed when a message is inserted, using a database trigger or an explicit backend update.

### 6.3 Quiz ownership consistency

The backend validates `source_note_id` ownership. A database trigger or constraint is recommended to prevent a quiz from referencing another user's note if direct writes are enabled later.

## 7. Suggested Migration Order

1. Create utility functions and updated-at trigger.
2. Create `profiles` and auth-user trigger.
3. Create `conversations` and `chat_messages`.
4. Create `notes`.
5. Create `quizzes` and `quiz_questions`.
6. Create `quiz_attempts` and `quiz_answers`.
7. Add indexes and check constraints.
8. Enable RLS and add policies.
9. Add test users and verify access isolation.

No migration should disable RLS.

## 8. Data Validation Rules

- Titles: 1-160 characters
- Conversation title: 1-120 characters
- Note content: bounded to a configurable maximum (recommended 100 KB initially)
- Chat message: bounded to a configurable maximum (recommended 8 KB initially)
- Summary input: bounded to a configurable maximum (recommended 100 KB initially)
- Quiz topic: 1-500 characters
- Question count: 1-25
- Four options per question
- Option index: 0-3
- `score`: 0-100
- `correct_count`: no greater than question count

## 9. Dashboard Query Design

Dashboard values are computed from real records:

- Total notes: `COUNT(*) FROM notes`
- Total conversations: `COUNT(*) FROM conversations`
- Total quizzes generated: `COUNT(*) FROM quizzes`
- Completed attempts: `COUNT(*) FROM quiz_attempts WHERE status = 'submitted'`
- Average score: `AVG(score) FROM submitted attempts`
- Recent notes: latest 5 notes
- Recent attempts: latest 5 submitted attempts
- Recent conversations: latest 5 conversations

No dashboard statistic is hardcoded. If a user has no data, the API returns zero values and empty lists.

## 10. Security and Test Cases

Database tests must prove:

- User A cannot read or mutate User B's profile, notes, conversations, quizzes, or attempts.
- User A cannot read User B's chat messages.
- User A cannot add questions or answers to User B's quiz/attempt.
- Anonymous users cannot read or write application tables.
- Deleting a user cascades expected owned data.
- Quiz answer keys are omitted by API response shaping.
- Invalid option indexes and question counts are rejected.

## 11. Future Scaling Notes

The MVP schema can support later features without immediate extra tables:

- Add `model` and usage fields to chats if cost tracking is needed.
- Add a `tags` JSONB field or separate tags table if note organization is requested.
- Add `quiz_attempts.duration_seconds` if time tracking is requested.
- Add a separate `ai_usage` table only when distributed rate limiting or usage accounting is required.

Do not add these fields until a concrete feature requires them.
