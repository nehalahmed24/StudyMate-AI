import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { AlertCircle, FileQuestion, LoaderCircle } from 'lucide-react'
import clsx from 'clsx'

export function Button({ className, variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return <button className={clsx('inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-cyan/60 disabled:opacity-50', {
    'bg-gradient-to-r from-electric to-cyan text-white shadow-[0_10px_35px_rgba(55,124,246,.25)] hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(41,212,239,.25)]': variant === 'primary',
    'border border-slate-700/70 bg-navy-800/70 text-slate-200 hover:border-slate-500 hover:bg-navy-700': variant === 'secondary',
    'text-slate-400 hover:bg-white/5 hover:text-white': variant === 'ghost',
  }, className)} {...props} />
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx('w-full rounded-xl border border-slate-700/70 bg-navy-950/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan/60 focus:ring-2 focus:ring-cyan/10', className)} {...props} />
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('glass rounded-2xl', className)}>{children}</div>
}

export function Badge({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'cyan' | 'green' | 'amber' }) {
  const tones = { blue: 'bg-electric/10 text-blue-300 border-electric/20', cyan: 'bg-cyan/10 text-cyan border-cyan/20', green: 'bg-emerald/10 text-emerald-300 border-emerald/20', amber: 'bg-amber/10 text-amber-300 border-amber/20' }
  return <span className={clsx('inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold', tones[tone])}>{children}</span>
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-cyan">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{description}</p>}
    </div>
    {action}
  </div>
}

export function StatePanel({ type, title, description, action }: {
  type: 'loading' | 'empty' | 'error'
  title: string
  description: string
  action?: ReactNode
}) {
  const Icon = type === 'loading' ? LoaderCircle : type === 'error' ? AlertCircle : FileQuestion
  return <div className="flex min-h-52 flex-col items-center justify-center px-6 text-center">
    <div className={`grid size-12 place-items-center rounded-2xl ${type === 'error' ? 'bg-red-400/10 text-red-300' : 'bg-electric/10 text-cyan'}`}>
      <Icon size={22} className={type === 'loading' ? 'animate-spin' : ''} />
    </div>
    <p className="mt-4 font-semibold text-slate-200">{title}</p>
    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
}
