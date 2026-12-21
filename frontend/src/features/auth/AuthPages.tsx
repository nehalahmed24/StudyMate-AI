import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bot, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { Button, Input, StatePanel } from '../../components/ui'
import { useUser } from '../profile/useUser'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [show, setShow] = useState(false)
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [submitting,setSubmitting]=useState(false)
  const [notice,setNotice]=useState('')
  const navigate=useNavigate()
  const { session, loading, authError, isConfigured, signIn, signUp }=useUser()
  const register = mode === 'register'

  useEffect(() => {
    if (session) navigate('/app', { replace: true })
  }, [session, navigate])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setNotice('')
    if (register) {
      const result = await signUp(email.trim(), password, name.trim())
      if (result.requiresConfirmation) {
        setNotice('Account created. Check your email to confirm your address before signing in.')
      } else if (!result.error) {
        navigate('/app')
      }
    } else {
      const success = await signIn(email.trim(), password)
      if (success) navigate('/app')
    }
    setSubmitting(false)
  }

  if (loading) return <div className="min-h-screen bg-navy-950"><StatePanel type="loading" title="Loading your session" description="Checking your StudyMate account." /></div>

  return <div className="grid min-h-screen bg-navy-950 lg:grid-cols-2">
    <div className="relative hidden overflow-hidden border-r border-slate-800/70 p-12 lg:flex lg:flex-col lg:justify-between">
      <div className="absolute inset-0 grid-bg opacity-30" /><div className="absolute left-1/2 top-1/3 size-96 -translate-x-1/2 rounded-full bg-electric/10 blur-[100px]" />
      <Link to="/" className="relative flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan"><Bot /></div><span className="text-xl font-bold">StudyMate <span className="text-cyan">AI</span></span></Link>
      <div className="relative max-w-lg"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan">Built for focus</p><h2 className="mt-4 text-5xl font-bold leading-tight">Turn every study session into progress.</h2><p className="mt-5 text-lg leading-8 text-slate-400">A calm, intelligent workspace for understanding concepts, organizing notes, and practicing with confidence.</p></div>
      <p className="relative text-xs text-slate-600">© 2026 StudyMate AI</p>
    </div>
    <div className="flex items-center justify-center p-5 sm:p-10"><div className="w-full max-w-md animate-rise">
      <div className="mb-10 lg:hidden"><Link to="/" className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan"><Bot size={20}/></div><span className="text-lg font-bold">StudyMate <span className="text-cyan">AI</span></span></Link></div>
      <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan">{register ? 'Join StudyMate' : 'Welcome back'}</p><h1 className="mt-3 text-3xl font-bold">{register ? 'Create your account' : 'Sign in to your workspace'}</h1><p className="mt-3 text-sm text-slate-400">{register ? 'Start learning smarter in less than a minute.' : 'Continue your learning journey.'}</p>
      <form className="mt-8 space-y-5" onSubmit={submit}>
        {register && <label className="block text-sm font-medium text-slate-300">Full name<Input className="mt-2" placeholder="Your full name" value={name} onChange={e=>setName(e.target.value)} required /></label>}
        <label className="block text-sm font-medium text-slate-300">Email address<div className="relative mt-2"><Mail size={17} className="absolute left-4 top-3.5 text-slate-500" /><Input className="pl-11" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} required /></div></label>
        <label className="block text-sm font-medium text-slate-300">Password<div className="relative mt-2"><LockKeyhole size={17} className="absolute left-4 top-3.5 text-slate-500" /><Input className="pl-11 pr-11" type={show?'text':'password'} placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required /><button type="button" aria-label={show?'Hide password':'Show password'} className="absolute right-4 top-3.5 text-slate-500" onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
        {!register && <div className="flex items-center justify-between text-xs"><label className="flex items-center gap-2 text-slate-400"><input type="checkbox" className="accent-electric" /> Remember me</label><button type="button" className="text-cyan">Forgot password?</button></div>}
        {!isConfigured && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Supabase is not configured. Add the two Vite environment variables and restart the dev server.</p>}
        {isConfigured && authError && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{authError}</p>}
        {notice && <p role="status" className="rounded-xl border border-cyan/20 bg-cyan/10 px-4 py-3 text-sm text-cyan">{notice}</p>}
        <Button className="w-full" type="submit" disabled={submitting || !isConfigured}>{submitting ? 'Please wait...' : register ? 'Create account' : 'Sign in'}</Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">{register ? 'Already have an account?' : 'New to StudyMate?'} <Link to={register?'/login':'/register'} className="font-semibold text-cyan">{register?'Sign in':'Create account'}</Link></p>
    </div></div>
  </div>
}
