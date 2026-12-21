import { useState } from 'react'
import { Copy, FileText, Sparkles } from 'lucide-react'
import { Badge, Button, Card, PageHeader, StatePanel } from '../../components/ui'
import { summarizeText, type SummaryResult } from '../../lib/api'

export function SummarizerPage() {
  const [source, setSource] = useState('')
  const [style, setStyle] = useState<'concise' | 'detailed' | 'exam_focus'>('concise')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [result, setResult] = useState<SummaryResult | null>(null)
  const [error, setError] = useState('')

  const generate = async () => {
    if (!source.trim()) {
      setStatus('error')
      setError('Add study material before generating a summary.')
      return
    }
    setStatus('loading')
    setError('')
    try {
      const next = await summarizeText(source, style, true)
      setResult(next)
      setStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The summary could not be generated.')
      setStatus('error')
    }
  }

  return <div className="animate-rise">
    <PageHeader eyebrow="AI summarizer" title="Turn notes into clarity" description="Paste your study material and get a focused summary with key points." />
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Source material</h2><p className="mt-1 text-xs text-slate-500">Paste text from your lecture, article, or notes.</p></div><Badge tone="cyan">{Math.round(new Blob([source]).size / 1024)} / 100KB</Badge></div>
        <textarea value={source} onChange={e=>{setSource(e.target.value);setStatus('idle')}} className="h-[360px] w-full resize-none rounded-xl border border-slate-700/70 bg-navy-950/60 p-4 text-sm leading-7 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan/60" placeholder="Paste your notes here..." />
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">{([
            ['concise', 'Concise'],
            ['detailed', 'Detailed'],
            ['exam_focus', 'Exam focus'],
          ] as const).map(([value,label])=> <button key={value} onClick={()=>setStyle(value)} className={`rounded-lg border px-3 py-2 text-xs ${style===value?'border-cyan/30 bg-cyan/10 text-cyan':'border-slate-700 text-slate-500'}`}>{label}</button>)}</div>
          <Button onClick={()=>void generate()} disabled={status==='loading'}><Sparkles size={16}/> {status==='loading'?'Generating...':'Generate summary'}</Button>
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Generated summary</h2><p className="mt-1 text-xs text-slate-500">Clear, structured, and ready to study.</p></div><button aria-label="Copy summary" className="text-slate-500 hover:text-cyan" disabled={!result}><Copy size={18}/></button></div>
        {status==='loading' ? <StatePanel type="loading" title="Creating your summary" description="Structuring the source material into clear study notes." /> :
          status==='error' ? <StatePanel type="error" title="Summary unavailable" description={error} action={<Button variant="secondary" onClick={()=>void generate()}>Try again</Button>} /> :
          status==='success' && result ? <div className="animate-rise">
            <div className="rounded-xl border border-cyan/15 bg-cyan/5 p-5 text-sm leading-7 text-slate-300">{result.summary}</div>
            <h3 className="mt-6 text-sm font-semibold">Key points</h3>
            <ul className="mt-3 space-y-3">{result.key_points.map(point=><li key={point} className="flex gap-3 text-sm text-slate-400"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cyan"/>{point}</li>)}</ul>
            {result.study_questions.length > 0 && <div className="mt-6 rounded-xl border border-slate-800 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Study questions</p>{result.study_questions.map(question=><p key={question} className="mt-2 text-sm">{question}</p>)}</div>}
          </div> :
          <div className="grid h-[420px] place-items-center text-center"><div><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-slate-800 text-slate-500"><FileText/></div><p className="mt-4 text-sm font-semibold text-slate-400">Your summary will appear here</p><p className="mt-2 text-xs text-slate-600">Add source text and generate a summary.</p></div></div>}
      </Card>
    </div>
  </div>
}
