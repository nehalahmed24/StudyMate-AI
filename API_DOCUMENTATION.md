# StudyMate AI - API Documentation

## 1. API Overview

- Base URL: `/api/v1`
- Format: JSON unless a streaming endpoint is explicitly documented
- Authentication: `Authorization: Bearer <supabase_access_token>`
- Time zone: UTC
- Request IDs: every response includes `X-Request-ID`

The frontend obtains the access token from Supabase Auth. FastAPI validates it and derives `user_id`; request bodies never accept a trusted `user_id`.

## 2. Common Conventions

### 2.1 Pagination

List endpoints use cursor pagination:

```json
{
  "items": [],
  "next_cursor": null
}
```

Query parameters:

- `limit`: 1-50, default 20
- `cursor`: opaque base64-like cursor returned by the previous response

### 2.2 Error Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid data.",
    "details": [
      {
        "field": "difficulty",
        "message": "Must be easy, medium, or hard."
      }
    ],
    "request_id": "..."
  }
}
```

Stable codes:

- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `RATE_LIMITED`
- `AI_PROVIDER_ERROR`
- `AI_OUTPUT_INVALID`
- `CONFLICT`
- `INTERNAL_ERROR`

### 2.3 Status Codes

- `200` success
- `201` created
- `204` deleted
- `400` invalid request
- `401` missing/invalid token
- `403` ownership or policy failure
- `404` resource not found
- `409` conflict
- `429` rate limited
- `502` upstream AI failure
- `503` backend temporarily unavailable

## 3. Health and Metadata

### `GET /health`

Public liveness check.

Response:

```json
{
  "status": "ok",
  "environment": "production"
}
```

No database or OpenRouter calls are performed by this endpoint.

## 4. Profile Endpoints

### `GET /api/v1/profile`

Returns the authenticated user's profile.

Response:

```json
{
  "id": "uuid",
  "display_name": "Student",
  "avatar_url": null,
  "learning_goal": "Prepare for exams",
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

### `PATCH /api/v1/profile`

Updates profile fields.

Request:

```json
{
  "display_name": "Student",
  "avatar_url": null,
  "learning_goal": "Prepare for exams"
}
```

All fields are optional. Empty display names are rejected. `id` and timestamps cannot be supplied.

## 5. Conversation Endpoints

### `GET /api/v1/conversations`

Lists the authenticated user's conversations.

Query:

- `limit`
- `cursor`
- `search` optional title search

Response:

```json
{
  "items": [
    {
      "id": "uuid",
      "title": "Photosynthesis",
      "model": "configured-model",
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ],
  "next_cursor": null
}
```

### `POST /api/v1/conversations`

Creates a conversation.

Request:

```json
{
  "title": "Photosynthesis"
}
```

The title is optional and defaults to `"New study chat"`.

### `GET /api/v1/conversations/{conversation_id}`

Returns the conversation and latest messages.

Query:

- `message_limit`: 1-100, default 50

Response:

```json
{
  "conversation": {
    "id": "uuid",
    "title": "Photosynthesis",
    "model": "configured-model",
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z"
  },
  "messages": [
    {
      "id": "uuid",
      "role": "user",
      "content": "Explain photosynthesis.",
      "created_at": "2026-01-01T00:00:00Z"
    }
  ]
}
```

### `PATCH /api/v1/conversations/{conversation_id}`

Renames a conversation.

Request:

```json
{
  "title": "Photosynthesis basics"
}
```

### `DELETE /api/v1/conversations/{conversation_id}`

Deletes the conversation and all messages.

### `POST /api/v1/conversations/{conversation_id}/messages`

Adds a user message and streams an AI assistant response.

Request:

```json
{
  "content": "Explain photosynthesis simply."
}
```

Response type: `text/event-stream`.

SSE events:

```text
event: meta
data: {"conversation_id":"uuid","message_id":"uuid","model":"configured-model"}

event: delta
data: {"text":"Photosynthesis "}

event: delta
data: {"text":"uses light energy..."}

event: done
data: {"assistant_message_id":"uuid","content":"Complete response"}

event: error
data: {"code":"AI_PROVIDER_ERROR","message":"The AI service is temporarily unavailable."}
```

The backend persists the user message before starting the stream and persists the complete assistant message only after successful completion.

### `GET /api/v1/conversations/{conversation_id}/messages`

Returns paginated messages for a conversation.

Query:

- `limit`
- `cursor`

Messages are returned oldest-to-newest.

## 6. Note Endpoints

### `GET /api/v1/notes`

Lists notes.

Query:

- `limit`
- `cursor`
- `search` optional title/content search

Response:

```json
{
  "items": [
    {
      "id": "uuid",
      "title": "Cell biology",
      "content": "Note content...",
      "summary": "Generated summary...",
      "key_points": ["Point 1"],
      "summary_generated_at": "2026-01-01T00:00:00Z",
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ],
  "next_cursor": null
}
```

### `POST /api/v1/notes`

Creates a note.

Request:

```json
{
  "title": "Cell biology",
  "content": "Full note content..."
}
```

### `GET /api/v1/notes/{note_id}`

Returns one note.

### `PATCH /api/v1/notes/{note_id}`

Updates title/content.

Request:

```json
{
  "title": "Cell biology",
  "content": "Updated content..."
}
```

When content changes, the old summary remains visible but `summary_generated_at` is cleared by the backend so the UI can indicate stale summary data.

### `DELETE /api/v1/notes/{note_id}`

Deletes a note. Quizzes that referenced it retain metadata and have `source_note_id` set to null.

### `POST /api/v1/notes/{note_id}/summarize`

Generates and persists a summary for an existing note.

Request:

```json
{
  "style": "concise",
  "include_study_questions": true
}
```

Allowed styles: `concise`, `detailed`, `exam_focus`.

Response:

```json
{
  "summary": "A concise summary.",
  "key_points": ["Key point 1"],
  "study_questions": ["Question 1"]
}
```

The backend reads note content from Supabase; the frontend cannot submit a different note body for this endpoint.

## 7. Standalone Summarizer Endpoint

### `POST /api/v1/summaries`

Summarizes pasted text without saving a note.

Request:

```json
{
  "text": "Text to summarize...",
  "style": "concise",
  "include_study_questions": true
}
```

Response:

```json
{
  "summary": "A concise summary.",
  "key_points": ["Key point 1"],
  "study_questions": ["Question 1"]
}
```

The endpoint validates maximum text length and does not persist anything.

## 8. Quiz Endpoints

### `GET /api/v1/quizzes`

Lists saved quizzes.

Query:

- `limit`
- `cursor`
- `difficulty` optional

Response:

```json
{
  "items": [
    {
      "id": "uuid",
      "title": "Photosynthesis quiz",
      "topic": "Photosynthesis",
      "difficulty": "medium",
      "question_count": 10,
      "source_note_id": null,
      "created_at": "2026-01-01T00:00:00Z"
    }
  ],
  "next_cursor": null
}
```

### `POST /api/v1/quizzes/generate`

Calls OpenRouter and saves a quiz.

Request:

```json
{
  "title": "Photosynthesis quiz",
  "topic": "Photosynthesis",
  "difficulty": "medium",
  "question_count": 10,
  "source_note_id": null
}
```

The backend may use `source_note_id` content as source material. It must verify note ownership.

Response `201`:

```json
{
  "id": "uuid",
  "title": "Photosynthesis quiz",
  "topic": "Photosynthesis",
  "difficulty": "medium",
  "question_count": 10,
  "source_note_id": null,
  "created_at": "2026-01-01T00:00:00Z"
}
```

The response intentionally excludes questions and answer keys.

### `GET /api/v1/quizzes/{quiz_id}`

Returns quiz metadata and attempt-safe questions.

Response:

```json
{
  "id": "uuid",
  "title": "Photosynthesis quiz",
  "topic": "Photosynthesis",
  "difficulty": "medium",
  "question_count": 10,
  "questions": [
    {
      "id": "uuid",
      "position": 1,
      "prompt": "What is the main pigment in photosynthesis?",
      "options": ["Chlorophyll", "Hemoglobin", "Melanin", "Keratin"]
    }
  ]
}
```

The response never includes `correct_option_index` or `explanation`.

### `DELETE /api/v1/quizzes/{quiz_id}`

Deletes a quiz, its questions, and attempts.

### `POST /api/v1/quizzes/{quiz_id}/attempts`

Creates an in-progress attempt.

Response `201`:

```json
{
  "id": "uuid",
  "quiz_id": "uuid",
  "status": "in_progress",
  "started_at": "2026-01-01T00:00:00Z"
}
```

### `GET /api/v1/quizzes/{quiz_id}/attempts`

Lists the authenticated user's attempts for a quiz.

Response includes attempt metadata and submitted score, not answer details.

### `GET /api/v1/attempts/{attempt_id}`

Returns an in-progress attempt and its saved answers.

The endpoint must verify that the attempt belongs to the authenticated user.

### `POST /api/v1/attempts/{attempt_id}/submit`

Submits all answers and grades the attempt.

Request:

```json
{
  "answers": [
    {
      "question_id": "uuid",
      "selected_option_index": 0
    }
  ]
}
```

The backend verifies:

- The attempt is in `in_progress`.
- Every question belongs to the attempt's quiz.
- Every question appears exactly once.
- All required questions are answered.
- Option indexes are valid.

Response:

```json
{
  "attempt_id": "uuid",
  "status": "submitted",
  "score": 80,
  "correct_count": 8,
  "question_count": 10,
  "submitted_at": "2026-01-01T00:00:00Z"
}
```

### `GET /api/v1/attempts/{attempt_id}/result`

Returns a submitted attempt with answer review.

Response:

```json
{
  "attempt_id": "uuid",
  "score": 80,
  "correct_count": 8,
  "question_count": 10,
  "answers": [
    {
      "question_id": "uuid",
      "prompt": "Question",
      "options": ["A", "B", "C", "D"],
      "selected_option_index": 0,
      "correct_option_index": 0,
      "is_correct": true,
      "explanation": "Why it is correct."
    }
  ]
}
```

Correct answers are returned only after submission.

## 9. Dashboard Endpoint

### `GET /api/v1/dashboard`

Returns real, database-computed statistics and recent activity.

Response:

```json
{
  "stats": {
    "notes_count": 0,
    "conversations_count": 0,
    "quizzes_count": 0,
    "completed_attempts": 0,
    "average_score": null
  },
  "recent_notes": [],
  "recent_conversations": [],
  "recent_attempts": []
}
```

`average_score` is `null` until the user completes an attempt.

## 10. AI Limits and Reliability

### Request Limits

- Chat message: 8 KB
- Summary text: 100 KB
- Topic: 500 characters
- Quiz question count: 1-25
- Conversation context: latest bounded message window

### Rate Limits

For MVP, apply per-user limits to AI endpoints:

- Chat: 30 requests/hour
- Summaries: 20 requests/hour
- Quiz generation: 10 requests/hour

The exact values are environment-configurable. The implementation should use a distributed store when the backend scales beyond one instance.

### OpenRouter Behavior

- API key is server-side only.
- Model is configured through `OPENROUTER_MODEL`.
- Optional fallback model is attempted once.
- Every call has connect/read timeout.
- AI JSON is parsed and validated with Pydantic.
- Invalid output returns `AI_OUTPUT_INVALID`, not a partial or fake result.
- Provider failures return `AI_PROVIDER_ERROR`.

## 11. API Test Requirements

Every endpoint requires tests for:

- Missing/invalid token
- Wrong-owner resource access
- Validation failure
- Success response shape
- Database failure
- Rate-limit behavior for AI endpoints

Additional tests:

- Chat SSE emits terminal `done` or `error`
- Quiz submission rejects duplicate/missing questions
- Quiz pre-attempt response excludes answer keys
- Quiz result includes answer keys only after submission
- Dashboard values match database records
- Summary and quiz JSON outputs are schema-validated
