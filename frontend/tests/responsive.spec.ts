import { expect, test, type Page } from '@playwright/test'

const installSession = async (page: Page) => {
  await page.addInitScript(() => {
    const now = Math.floor(Date.now() / 1000)
    localStorage.setItem('studymate-auth', JSON.stringify({
      access_token: 'test-access-token',
      refresh_token: 'test-refresh-token',
      expires_in: 3600,
      expires_at: now + 3600,
      token_type: 'bearer',
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        aud: 'authenticated',
        role: 'authenticated',
        email: 'student@example.com',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: { display_name: 'Test Student' },
        created_at: new Date().toISOString(),
      },
    }))
  })
}

test('landing page fits the viewport', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Learn smarter/i })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('dashboard navigation and content fit the viewport', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/notes', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ items: [] }),
  }))
  await page.route('http://localhost:8000/api/v1/conversations', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ items: [] }),
  }))
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Recent notes' })).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'Continue learning' })).not.toBeVisible()
  await expect(page.getByText('No activity yet')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('dashboard shows only saved notes and conversations', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/notes', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      items: [{
        id: 'note-1',
        title: 'Saved note',
        content: 'Real note content',
        summary: null,
        key_points: null,
        summary_generated_at: null,
        created_at: '',
        updated_at: new Date().toISOString(),
      }],
    }),
  }))
  await page.route('http://localhost:8000/api/v1/conversations', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      items: [
        {
          id: 'dummy',
          title: 'New study chat',
          model: null,
          created_at: '',
          updated_at: new Date().toISOString(),
        },
        {
          id: 'chat-1',
          title: 'Saved conversation',
          model: null,
          created_at: '',
          updated_at: new Date().toISOString(),
        },
      ],
    }),
  }))
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Recent notes' })).toBeVisible()
  await expect(page.getByText('Saved note')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Continue learning' })).toBeVisible()
  await expect(page.getByText('Saved conversation')).toBeVisible()
  await expect(page.getByText('New study chat')).not.toBeVisible()
})

test('authenticated session persists across reload', async ({ page }) => {
  await installSession(page)
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible()
})

test('all application routes fit the viewport', async ({ page }) => {
  await installSession(page)
  for (const route of ['/app', '/app/chat', '/app/summarize', '/app/mcq', '/app/notes', '/app/profile']) {
    await page.goto(route)
    await expect(page.locator('main')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, route).toBeLessThanOrEqual(1)
  }
})

test('sidebar links navigate to their pages', async ({ page }) => {
  await installSession(page)
  await page.goto('/app')
  const routes = [
    ['AI Chat', '/app/chat'],
    ['Summarizer', '/app/summarize'],
    ['MCQ Generator', '/app/mcq'],
    ['My Notes', '/app/notes'],
    ['Settings & Profile', '/app/profile'],
  ]
  for (const [name, route] of routes) {
    const menu = page.getByRole('button', { name: 'Open navigation' })
    if (await menu.isVisible()) await menu.click()
    await page.getByRole('link', { name }).click()
    await expect(page).toHaveURL(new RegExp(`${route}$`))
  }
})

test('creates a new note from the notes page', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/notes', route => {
    if (route.request().method() === 'POST') {
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'note-1',
          title: 'Test study note',
          content: 'A short note for testing.',
          summary: null,
          key_points: null,
          summary_generated_at: null,
          created_at: '',
          updated_at: new Date().toISOString(),
        }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [] }),
    })
  })
  await page.route('http://localhost:8000/api/v1/notes/note-1', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      id: 'note-1',
      title: 'Test study note',
      content: 'A short note for testing.',
      summary: null,
      key_points: null,
      summary_generated_at: null,
      created_at: '',
      updated_at: new Date().toISOString(),
    }),
  }))
  await page.route('http://localhost:8000/api/v1/notes/note-1/summarize', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      summary: 'A saved note summary.',
      key_points: ['A saved key point'],
      study_questions: [],
    }),
  }))
  await page.goto('/app/notes')
  await page.getByRole('button', { name: 'New note' }).click()
  await expect(page.getByRole('dialog', { name: 'Create a new note' })).toBeVisible()
  await page.getByLabel('Title').fill('Test study note')
  await page.getByLabel('Note content').fill('A short note for testing.')
  await page.getByRole('button', { name: 'Create note' }).click()
  await expect(page).toHaveURL(/\/app\/notes\/note-1$/)
  await expect(page.getByLabel('Title')).toHaveValue('Test study note')
  await expect(page.getByLabel('Note content')).toHaveValue('A short note for testing.')
  await page.getByRole('button', { name: 'Generate summary' }).click()
  await expect(page.getByText('A saved note summary.')).toBeVisible()
})

test('chat connects to the FastAPI SSE endpoint', async ({ page }) => {
  await installSession(page)
  let createCount = 0
  let createdTitle = ''
  await page.route('http://localhost:8000/api/v1/conversations', route => {
    const isCreate = route.request().method() === 'POST'
    if (isCreate) {
      createCount += 1
      createdTitle = route.request().postDataJSON().title
    }
    const body = !isCreate
      ? { items: [] }
      : { id: 'chat-1', title: createdTitle, model: null, created_at: '', updated_at: '' }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })
  await page.route('http://localhost:8000/api/v1/conversations/chat-1/messages', route => route.fulfill({
    status: 200,
    contentType: 'text/event-stream',
    body: [
      'event: meta',
      'data: {"conversation_id":"chat-1","message_id":"user-1","model":"test"}',
      '',
      'event: delta',
      'data: {"text":"A clear answer"}',
      '',
      'event: done',
      'data: {"assistant_message_id":"assistant-1","content":"A clear answer"}',
      '',
    ].join('\n'),
  }))
  await page.goto('/app/chat')
  expect(createCount).toBe(0)
  await expect(page.getByText('Ask your first question')).toBeVisible()
  await page.getByPlaceholder('Ask anything about your studies...').fill('Explain this')
  await page.getByRole('button', { name: 'Send message' }).click()
  expect(createCount).toBe(1)
  expect(createdTitle).toBe('Explain this')
  await expect(page.getByText('A clear answer')).toBeVisible()
})

test('restores a saved chat conversation', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/conversations', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      items: [
        {
          id: 'dummy-chat',
          title: 'New study chat',
          model: null,
          created_at: '',
          updated_at: new Date().toISOString(),
        },
        {
          id: 'chat-1',
          title: 'Saved study chat',
          model: null,
          created_at: '',
          updated_at: new Date().toISOString(),
        },
      ],
    }),
  }))
  await page.route('http://localhost:8000/api/v1/conversations/chat-1', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      conversation: {
        id: 'chat-1',
        title: 'Saved study chat',
        model: null,
        created_at: '',
        updated_at: '',
      },
      messages: [{
        id: 'message-1',
        role: 'assistant',
        content: 'A saved answer',
        created_at: '',
      }],
    }),
  }))
  await page.goto('/app/chat')
  await expect(page.getByText('New study chat')).not.toBeVisible()
  await expect(page.getByText('A saved answer')).toBeVisible()
})

test('summarizer connects to the FastAPI endpoint', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/summaries', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      summary: 'A connected summary.',
      key_points: ['A key point'],
      study_questions: ['A study question?'],
    }),
  }))
  await page.goto('/app/summarize')
  await page.getByPlaceholder('Paste your notes here...').fill('Source material')
  await page.getByRole('button', { name: 'Generate summary' }).click()
  await expect(page.getByText('A connected summary.')).toBeVisible()
})

test('MCQ generator connects to the FastAPI endpoints', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/quizzes/generate', route => route.fulfill({
    status: 201,
    contentType: 'application/json',
    body: JSON.stringify({ id: 'quiz-1' }),
  }))
  await page.route('http://localhost:8000/api/v1/quizzes/quiz-1', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      id: 'quiz-1',
      title: 'Connected quiz',
      topic: 'Testing',
      difficulty: 'medium',
      question_count: 1,
      questions: [{
        id: 'question-1',
        position: 1,
        prompt: 'Connected question?',
        options: ['A', 'B', 'C', 'D'],
      }],
    }),
  }))
  await page.route('http://localhost:8000/api/v1/quizzes/quiz-1/submit', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      quiz_id: 'quiz-1',
      score: 100,
      correct_count: 1,
      wrong_count: 0,
      total: 1,
      results: [{
        question_id: 'question-1',
        selected_option_index: 0,
        correct_option_index: 0,
        is_correct: true,
        explanation: 'A is correct.',
      }],
    }),
  }))
  await page.goto('/app/mcq')
  await page.getByPlaceholder('Enter a topic or paste source text...').fill('Testing')
  await page.getByRole('button', { name: 'Generate quiz' }).click()
  await expect(page.getByText('Connected question?')).toBeVisible()
  await page.getByRole('button', { name: 'A', exact: true }).click()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByText('1 / 1 marks')).toBeVisible()
  await expect(page.getByText('1 correct')).toBeVisible()
})

test('deletes a saved note', async ({ page }) => {
  await installSession(page)
  await page.route('http://localhost:8000/api/v1/notes', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      items: [{
        id: 'note-1',
        title: 'Delete me',
        content: 'A note to delete.',
        summary: null,
        key_points: null,
        summary_generated_at: null,
        created_at: '',
        updated_at: new Date().toISOString(),
      }],
    }),
  }))
  await page.route('http://localhost:8000/api/v1/notes/note-1', route => route.fulfill({
    status: 204,
    body: '',
  }))
  await page.goto('/app/notes')
  await expect(page.getByRole('heading', { name: 'Delete me' })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Delete Delete me' }).click()
  await expect(page.getByRole('heading', { name: 'Delete me' })).not.toBeVisible()
})
