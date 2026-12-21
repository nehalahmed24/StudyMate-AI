import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { LandingPage } from '../features/landing/LandingPage'
import { AuthPage } from '../features/auth/AuthPages'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { ChatPage } from '../features/chat/ChatPage'
import { SummarizerPage } from '../features/summarize/SummarizerPage'
import { MCQPage } from '../features/quizzes/MCQPage'
import { NotesPage } from '../features/notes/NotesPage'
import { NoteEditorPage } from '../features/notes/NoteEditorPage'
import { ProfilePage } from '../features/profile/ProfilePage'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <AuthPage mode="login" /> },
  { path: '/register', element: <AuthPage mode="register" /> },
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'chat', element: <ChatPage /> },
      { path: 'summarize', element: <SummarizerPage /> },
      { path: 'mcq', element: <MCQPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'notes/:noteId', element: <NoteEditorPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
])
