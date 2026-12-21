import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../../lib/supabase'
import { defaults, UserContext, type UserProfile } from './user-context'

export function UserProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('studymate-study-goal')
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults
    } catch {
      return defaults
    }
  })
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState<string | null>(supabaseConfigError)

  useEffect(() => {
    localStorage.setItem('studymate-study-goal', JSON.stringify({
      studyGoalMinutes: profile.studyGoalMinutes,
      completedMinutes: profile.completedMinutes,
    }))
  }, [profile])

  const loadProfile = useCallback(async (user: User) => {
    const client = supabase
    if (!client) return
    const { data, error } = await client
      .from('profiles')
      .select('display_name, avatar_url, learning_goal')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      setAuthError(error.message)
      setProfile(current => ({
        ...current,
        name: user.user_metadata.display_name || user.email?.split('@')[0] || 'Student',
        email: user.email || '',
      }))
      return
    }

    const row = data ?? {
      display_name: user.user_metadata.display_name ?? user.email?.split('@')[0] ?? 'Student',
      avatar_url: null,
      learning_goal: null,
    }

    if (!data) {
      const { error: upsertError } = await client.from('profiles').upsert({
        id: user.id,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
        learning_goal: row.learning_goal,
      })
      if (upsertError) setAuthError(upsertError.message)
    }

    setProfile(current => ({
      ...current,
      name: row.display_name || user.email?.split('@')[0] || 'Student',
      email: user.email || '',
      learningGoal: row.learning_goal || '',
    }))
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    const initialize = async () => {
      const { data, error } = await client.auth.getSession()
      if (!active) return
      if (error) setAuthError(error.message)
      setSession(data.session)
      if (data.session) void loadProfile(data.session.user)
      setLoading(false)
    }

    void initialize()

    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession) {
        void loadProfile(nextSession.user)
        setLoading(false)
      } else {
        setProfile(current => ({ ...defaults, ...current, name: 'Student', email: '', learningGoal: '' }))
        setLoading(false)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = async (email: string, password: string) => {
    setAuthError(null)
    if (!supabase) {
      setAuthError(supabaseConfigError)
      return false
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setAuthError(error.message)
      return false
    }
    return true
  }

  const signUp = async (email: string, password: string, name: string) => {
    setAuthError(null)
    if (!supabase) {
      setAuthError(supabaseConfigError)
      return { requiresConfirmation: false, error: supabaseConfigError ?? 'Supabase is not configured.' }
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    })
    if (error) {
      setAuthError(error.message)
      return { requiresConfirmation: false }
    }
    return { requiresConfirmation: !data.session }
  }

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setAuthError(error.message)
  }

  const updateProfile = async (updates: Partial<UserProfile>) => {
    setAuthError(null)
    const goalUpdates = {
      ...(updates.studyGoalMinutes !== undefined && { studyGoalMinutes: updates.studyGoalMinutes }),
      ...(updates.completedMinutes !== undefined && { completedMinutes: updates.completedMinutes }),
    }
    setProfile(current => ({ ...current, ...updates }))

    if (!session || !supabase) return false

    if (updates.email !== undefined && updates.email !== session.user.email) {
      const { error } = await supabase.auth.updateUser({ email: updates.email })
      if (error) {
        setAuthError(error.message)
        return false
      }
    }

    const profileUpdates = {
      ...(updates.name !== undefined && { display_name: updates.name }),
      ...(updates.learningGoal !== undefined && { learning_goal: updates.learningGoal }),
    }
    if (Object.keys(profileUpdates).length) {
      const { error } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', session.user.id)
      if (error) {
        setAuthError(error.message)
        return false
      }
    }

    if (Object.keys(goalUpdates).length) {
      localStorage.setItem('studymate-study-goal', JSON.stringify({
        ...goalUpdates,
        studyGoalMinutes: goalUpdates.studyGoalMinutes ?? profile.studyGoalMinutes,
        completedMinutes: goalUpdates.completedMinutes ?? profile.completedMinutes,
      }))
    }
    return true
  }

  const value = {
    profile,
    session,
    loading,
    authError,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    updateProfile,
    clearAuthError: () => setAuthError(null),
  }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

