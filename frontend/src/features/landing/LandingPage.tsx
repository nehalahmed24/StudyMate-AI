import { Link } from 'react-router-dom'
import { ArrowRight, Bot, BrainCircuit, CheckCircle2, MessageSquareText, NotebookPen, Sparkles } from 'lucide-react'
import { Button } from '../../components/ui'

export function LandingPage() {
  const features = [
    { icon: MessageSquareText, title: 'AI study chat', text: 'Ask difficult concepts and get clear, contextual answers.' },
    { icon: Sparkles, title: 'Smart summaries', text: 'Turn dense notes into concise, exam-ready study material.' },
    { icon: BrainCircuit, title: 'Instant MCQs', text: 'Generate practice questions with explanations in seconds.' },
    { icon: NotebookPen, title: 'Notes workspace', text: 'Keep every concept organized and easy to revisit.' },
  ]
  return <div className="min-h-screen overflow-hidden bg-navy-950 text-white">
    <div className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_50%_-20%,rgba(55,124,246,.32),transparent_58%)]" />
    <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-6">
      <Link to="/" className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan"><Bot size={22} /></div><span className="text-xl font-bold">StudyMate <span className="text-cyan">AI</span></span></Link>
      <div className="flex items-center gap-3"><Link to="/login" className="hidden text-sm font-semibold text-slate-300 sm:block">Sign in</Link><Link to="/register"><Button>Start for free</Button></Link></div>
    </nav>
    <main className="relative">
      <section className="mx-auto max-w-7xl px-5 pb-24 pt-20 text-center sm:pt-28">
        <div className="animate-rise">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-cyan/20 bg-cyan/10 px-4 py-2 text-xs font-semibold text-cyan"><Sparkles size={14} /> Your intelligent study companion</div>
          <h1 className="mx-auto max-w-5xl text-5xl font-extrabold leading-[1.05] tracking-[-.04em] sm:text-7xl">Learn smarter. <span className="bg-gradient-to-r from-electric via-cyan to-emerald-300 bg-clip-text text-transparent">Remember more.</span></h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-slate-400">StudyMate AI brings chat, summaries, quizzes, and notes into one focused workspace built for students who want better results.</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"><Link to="/register"><Button className="h-12 px-6">Create free account <ArrowRight size={17} /></Button></Link><Link to="/app"><Button variant="secondary" className="h-12 px-6">Explore dashboard</Button></Link></div>
          <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"><CheckCircle2 size={14} className="text-emerald-400" /> No credit card required</p>
        </div>
        <div className="glass animate-rise mx-auto mt-16 max-w-5xl overflow-hidden rounded-3xl p-2 text-left">
          <div className="rounded-[20px] border border-slate-800/70 bg-navy-950 p-5 sm:p-8">
            <div className="mb-6 flex items-center justify-between"><div className="flex gap-2"><i className="size-2.5 rounded-full bg-red-400" /><i className="size-2.5 rounded-full bg-amber-400" /><i className="size-2.5 rounded-full bg-emerald-400" /></div><span className="text-xs text-slate-600">studymate.ai/app</span></div>
            <div className="grid gap-4 md:grid-cols-[220px_1fr]"><div className="rounded-xl border border-slate-800 bg-navy-900 p-4"><div className="mb-4 h-2 w-24 rounded bg-cyan/40" />{[70,45,58,64].map((w,i)=><div key={i} className="mb-3 h-7 rounded-lg bg-white/[.035]" style={{width:`${w}%`}} />)}</div><div className="rounded-xl border border-slate-800 bg-navy-900 p-5"><p className="text-xs font-semibold text-cyan">AI STUDY ASSISTANT</p><p className="mt-4 text-lg font-semibold">Explain photosynthesis in simple terms</p><div className="mt-5 rounded-xl border border-electric/20 bg-electric/5 p-4 text-sm leading-6 text-slate-300">Photosynthesis converts light energy into chemical energy. Plants use chlorophyll to capture sunlight, then combine carbon dioxide and water to produce glucose and oxygen.</div></div></div>
          </div>
        </div>
      </section>
      <section className="border-y border-slate-800/60 bg-navy-900/50 py-24"><div className="mx-auto max-w-7xl px-5"><div className="mb-12 text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan">Everything you need</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">One workspace. Better learning.</h2></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({icon:Icon,title,text}) => <div key={title} className="glass rounded-2xl p-6 transition hover:-translate-y-1 hover:border-cyan/25"><div className="mb-5 grid size-11 place-items-center rounded-xl bg-electric/10 text-cyan"><Icon size={22}/></div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{text}</p></div>)}</div></div></section>
    </main>
  </div>
}
