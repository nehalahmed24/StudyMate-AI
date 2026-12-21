import { useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bot, BrainCircuit, LayoutDashboard, LogOut, Menu, MessageSquareText, NotebookPen, Settings, Sparkles, X } from 'lucide-react'
import clsx from 'clsx'
import { useUser } from '../../features/profile/useUser'
import { StatePanel } from '../ui'

const links = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/chat', label: 'AI Chat', icon: MessageSquareText },
  { to: '/app/summarize', label: 'Summarizer', icon: Sparkles },
  { to: '/app/mcq', label: 'MCQ Generator', icon: BrainCircuit },
  { to: '/app/notes', label: 'My Notes', icon: NotebookPen },
]

function Logo() {
  return <NavLink to="/app" className="flex items-center gap-3">
    <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan shadow-[0_0_24px_rgba(41,212,239,.18)]"><Bot size={20} /></div>
    <span className="text-lg font-bold tracking-tight">StudyMate <span className="text-cyan">AI</span></span>
  </NavLink>
}

function SidebarContent({ close }: { close?: () => void }) {
  const { profile, signOut } = useUser()
  const initials = profile.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'ST'
  return <>
    <div className="flex h-20 items-center px-6"><Logo /></div>
    <nav className="flex-1 space-y-1 px-3">
      <p className="px-3 pb-2 pt-4 text-[10px] font-bold uppercase tracking-[.2em] text-slate-600">Workspace</p>
      {links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={close}
        className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition', isActive ? 'bg-electric/12 text-cyan' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100')}>
        <Icon size={18} /><span>{label}</span>
      </NavLink>)}
    </nav>
    <div className="p-3">
      <NavLink to="/app/profile" onClick={close} className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition', isActive ? 'bg-electric/12 text-cyan' : 'text-slate-400 hover:bg-white/5')}>
        <Settings size={18} /> Settings & Profile
      </NavLink>
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-800 bg-navy-950/50 p-3">
        <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-electric to-cyan text-sm font-bold">{initials}</div>
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{profile.name}</p><p className="truncate text-xs text-slate-500">{profile.email || 'Complete your profile'}</p></div>
      </div>
      <button onClick={() => { void signOut(); close?.() }} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-red-400/10 hover:text-red-300">
        <LogOut size={18} /> Sign out
      </button>
    </div>
  </>
}

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { session, loading, profile } = useUser()
  const title = links.find(link => location.pathname === link.to)?.label ?? (location.pathname === '/app/profile' ? 'Settings & Profile' : 'StudyMate')
  if (loading) return <div className="min-h-screen bg-navy-950"><StatePanel type="loading" title="Loading your workspace" description="Restoring your StudyMate session." /></div>
  if (!session) return <Navigate to="/login" replace />
  return <div className="min-h-screen bg-navy-950 text-slate-100">
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-800/70 bg-navy-900/95 lg:flex"><SidebarContent /></aside>
    {open && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation" className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} /><aside className="relative flex h-full w-[280px] flex-col border-r border-slate-800 bg-navy-900"><button aria-label="Close menu" className="absolute right-4 top-5 text-slate-400" onClick={() => setOpen(false)}><X /></button><SidebarContent close={() => setOpen(false)} /></aside></div>}
    <div className="lg:pl-64">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/70 bg-navy-950/80 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-3"><button aria-label="Open navigation" className="lg:hidden" onClick={() => setOpen(true)}><Menu /></button><span className="text-sm font-semibold text-slate-300">{title}</span></div>
        <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><span className="size-2 rounded-full bg-emerald-400" /><span>{profile.name}</span></div>
      </header>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  </div>
}
