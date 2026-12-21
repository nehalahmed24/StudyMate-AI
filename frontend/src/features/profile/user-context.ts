import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export type UserProfile = {
  name: string
  email: string
  learningGoal: string
  studyGoalMinutes: number
  completedMinutes: number
}

export type UserContextValue = {
  profile: UserProfile
  session: Session | null
  loading: boolean
  authError: string | null
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (email: string, password: string, name: string) => Promise<{ requiresConfirmation: boolean; error?: string }>
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>
  clearAuthError: () => void
}

export const defaults: UserProfile = {
  name: 'Student',
  email: '',
  learningGoal: '',
  studyGoalMinutes: 50,
  completedMinutes: 36,
}

export const UserContext = createContext<UserContextValue | null>(null)
