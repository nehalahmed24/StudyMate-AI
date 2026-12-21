import { supabase } from './supabase'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

export type SummaryResult = {
  summary: string
  key_points: string[]
  study_questions: string[]
}

export type QuizQuestionResult = {
  question_id: string
  selected_option_index: number
  correct_option_index: number
  is_correct: boolean
  explanation: string
}

export type QuizSubmission = {
  quiz_id: string
  score: number
  correct_count: number
  wrong_count: number
  total: number
  results: QuizQuestionResult[]
}

export type StudyNote = {
  id: string
  title: string
  content: string
  summary: string | null
  key_points: string[] | null
  summary_generated_at: string | null
  created_at: string
  updated_at: string
}

export async function deleteNote(noteId: string) {
  await apiFetch<void>(`/api/v1/notes/${noteId}`, { method: 'DELETE' })
}

export type Conversation = {
  id: string
  title: string
  model: string | null
  created_at: string
  updated_at: string
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export type SafeQuizQuestion = {
  id: string
  position: number
  prompt: string
  options: string[]
}

export type SafeQuiz = {
  id: string
  title: string
  topic: string
  difficulty: string
  question_count: number
  questions: SafeQuizQuestion[]
}

async function getAccessToken() {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session) throw new Error('Your session has expired. Please sign in again.')
  return data.session.access_token
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAccessToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.error?.message || 'The request could not be completed.'
    throw new Error(message)
  }
  return body as T
}

export async function createConversation(title = 'New study chat') {
  return apiFetch<Conversation>(
    '/api/v1/conversations',
    {
      method: 'POST',
      body: JSON.stringify({ title }),
    },
  )
}

export async function listConversations() {
  return apiFetch<{ items: Conversation[] }>('/api/v1/conversations')
}

export async function getConversation(conversationId: string) {
  return apiFetch<{ conversation: Conversation; messages: ChatMessage[] }>(
    `/api/v1/conversations/${conversationId}`,
  )
}

export async function summarizeText(
  text: string,
  style: 'concise' | 'detailed' | 'exam_focus',
  includeStudyQuestions: boolean,
) {
  return apiFetch<SummaryResult>('/api/v1/summaries', {
    method: 'POST',
    body: JSON.stringify({
      text,
      style,
      include_study_questions: includeStudyQuestions,
    }),
  })
}

export async function listNotes() {
  return apiFetch<{ items: StudyNote[] }>('/api/v1/notes')
}

export async function createNote(title: string, content: string) {
  return apiFetch<StudyNote>('/api/v1/notes', {
    method: 'POST',
    body: JSON.stringify({ title, content }),
  })
}

export async function getNote(noteId: string) {
  return apiFetch<StudyNote>(`/api/v1/notes/${noteId}`)
}

export async function updateNote(noteId: string, input: { title?: string; content?: string }) {
  return apiFetch<StudyNote>(`/api/v1/notes/${noteId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function summarizeNote(noteId: string) {
  return apiFetch<SummaryResult>(`/api/v1/notes/${noteId}/summarize`, {
    method: 'POST',
    body: JSON.stringify({ style: 'concise', include_study_questions: true }),
  })
}

export async function generateQuiz(input: {
  title: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  question_count: number
}) {
  return apiFetch<{ id: string }>('/api/v1/quizzes/generate', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getQuiz(quizId: string) {
  return apiFetch<SafeQuiz>(`/api/v1/quizzes/${quizId}`)
}

export async function submitQuiz(quizId: string, answers: Record<string, number>) {
  return apiFetch<QuizSubmission>(`/api/v1/quizzes/${quizId}/submit`, {
    method: 'POST',
    body: JSON.stringify({
      answers: Object.entries(answers).map(([question_id, selected_option_index]) => ({
        question_id,
        selected_option_index,
      })),
    }),
  })
}

export async function streamChat(
  conversationId: string,
  content: string,
  callbacks: {
    onDelta: (text: string) => void
    onDone: () => void
    onError: (message: string) => void
  },
) {
  let token: string
  try {
    token = await getAccessToken()
  } catch (error) {
    callbacks.onError(error instanceof Error ? error.message : 'Authentication failed.')
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    })
    if (!response.ok || !response.body) {
      const body = await response.json().catch(() => null)
      throw new Error(body?.error?.message || 'The chat request failed.')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done })
      const blocks = buffer.split('\n\n')
      buffer = blocks.pop() || ''

      for (const block of blocks) {
        const lines = block.split('\n')
        let event = 'message'
        let data = ''
        for (const line of lines) {
          if (line.startsWith('event:')) event = line.slice(6).trim()
          if (line.startsWith('data:')) data += line.slice(5).trim()
        }
        if (!data) continue
        const payload = JSON.parse(data)
        if (event === 'delta') callbacks.onDelta(payload.text)
        if (event === 'done') callbacks.onDone()
        if (event === 'error') callbacks.onError(payload.message)
      }
      if (done) break
    }
  } catch (error) {
    callbacks.onError(error instanceof Error ? error.message : 'The chat stream failed.')
  }
}
