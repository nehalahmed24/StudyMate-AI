import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
const password = process.env.TEST_USER_PASSWORD

if (!url || !key || !password) {
  console.error('Missing VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, or TEST_USER_PASSWORD.')
  process.exit(1)
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const users = [
  { email: `studymate-a-${suffix}@gmail.com`, name: 'StudyMate Test A' },
  { email: `studymate-b-${suffix}@gmail.com`, name: 'StudyMate Test B' },
]

const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

const createTestClient = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const register = async (user) => {
  const client = createTestClient()
  const { data, error } = await client.auth.signUp({
    email: user.email,
    password,
    options: { data: { display_name: user.name } },
  })
  if (error) throw error
  assert(data.session, 'Email confirmation is enabled. Disable it temporarily for this smoke test or confirm the test accounts.')
  return client
}

const run = async () => {
  const clientA = await register(users[0])
  const clientB = await register(users[1])

  const profileA = await clientA.from('profiles').select('id, display_name').single()
  assert(!profileA.error && profileA.data?.display_name === users[0].name, 'Profile trigger did not create the authenticated profile.')

  const profileUpdate = await clientA.from('profiles').update({ learning_goal: 'Pass the Supabase smoke test' }).eq('id', profileA.data.id)
  assert(!profileUpdate.error, 'Profile update failed.')

  const conversation = await clientA.from('conversations').insert({ user_id: profileA.data.id, title: 'Smoke test conversation' }).select('id').single()
  assert(!conversation.error, 'Conversation insert failed.')

  const message = await clientA.from('chat_messages').insert({ conversation_id: conversation.data.id, role: 'user', content: 'Test message' }).select('id').single()
  assert(!message.error, 'Message insert failed.')

  const note = await clientA.from('notes').insert({ user_id: profileA.data.id, title: 'Smoke test note', content: 'Test content' }).select('id').single()
  assert(!note.error, 'Note insert failed.')

  const quiz = await clientA.from('quizzes').insert({
    user_id: profileA.data.id,
    source_note_id: note.data.id,
    title: 'Smoke test quiz',
    topic: 'Testing',
    difficulty: 'easy',
    question_count: 1,
  }).select('id').single()
  assert(!quiz.error, 'Quiz insert failed.')

  const crossUserNote = await clientB.from('notes').select('id').eq('id', note.data.id)
  assert(!crossUserNote.error && crossUserNote.data?.length === 0, 'Cross-user note access was not blocked by RLS.')

  const crossUserConversation = await clientB.from('conversations').select('id').eq('id', conversation.data.id)
  assert(!crossUserConversation.error && crossUserConversation.data?.length === 0, 'Cross-user conversation access was not blocked by RLS.')

  await clientA.from('quizzes').delete().eq('id', quiz.data.id)
  await clientA.from('notes').delete().eq('id', note.data.id)
  await clientA.from('chat_messages').delete().eq('id', message.data.id)
  await clientA.from('conversations').delete().eq('id', conversation.data.id)

  const signOutA = await clientA.auth.signOut()
  assert(!signOutA.error, 'Sign out failed.')

  const signInA = await clientA.auth.signInWithPassword({ email: users[0].email, password })
  assert(!signInA.error && Boolean(signInA.data.session), 'Sign in failed.')

  const sessionCheck = await clientA.auth.getSession()
  assert(!sessionCheck.error && Boolean(sessionCheck.data.session), 'Session was not restored after sign in.')

  await clientA.auth.signOut()
  await clientB.auth.signOut()
  console.log('Supabase smoke test passed: registration, login, profile, CRUD, RLS, and logout.')
}

run().catch(error => {
  console.error(`Supabase smoke test failed: ${error.message}`)
  process.exit(1)
})
