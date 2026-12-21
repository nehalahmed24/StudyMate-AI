import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Sparkles } from 'lucide-react'
import { Button, Card, Input, PageHeader, StatePanel } from '../../components/ui'
import {
  getNote,
  summarizeNote,
  updateNote,
  type StudyNote,
  type SummaryResult,
} from '../../lib/api'

export function NoteEditorPage() {
  const { noteId } = useParams()
  const navigate = useNavigate()
  const [note, setNote] = useState<StudyNote | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [summary, setSummary] = useState<SummaryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!noteId) return
    void getNote(noteId).then(current => {
      setNote(current)
      setTitle(current.title)
      setContent(current.content)
      if (current.summary) {
        setSummary({
          summary: current.summary,
          key_points: current.key_points ?? [],
          study_questions: [],
        })
      }
    }).catch(err => setError(err instanceof Error ? err.message : 'The note could not be opened.'))
      .finally(() => setLoading(false))
  }, [noteId])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!noteId || !title.trim() || !content.trim()) return
    setSaving(true)
    setError('')
    try {
      const updated = await updateNote(noteId, { title: title.trim(), content: content.trim() })
      setNote(updated)
      setSummary(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The note could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  async function generateSummary() {
    if (!noteId) return
    setSummarizing(true)
    setError('')
    try {
      setSummary(await summarizeNote(noteId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The summary could not be generated.')
    } finally {
      setSummarizing(false)
    }
  }

  if (loading) return <StatePanel type="loading" title="Opening note" description="Loading your saved note." />
  if (!note) return <StatePanel type="error" title="Note unavailable" description={error} action={<Button onClick={() => navigate('/app/notes')}>Back to notes</Button>} />

  return <div className="animate-rise">
    <PageHeader eyebrow="Knowledge library" title="Edit note" description="Save your content and generate a persistent AI summary." action={<Button variant="secondary" onClick={() => navigate('/app/notes')}><ArrowLeft size={16}/> Back to notes</Button>} />
    {error && <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</div>}
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="p-6">
        <form onSubmit={save} className="space-y-5">
          <label className="block text-sm font-medium text-slate-300">Title<Input className="mt-2" value={title} onChange={e => setTitle(e.target.value)} required /></label>
          <label className="block text-sm font-medium text-slate-300">Note content<textarea className="mt-2 h-[420px] w-full resize-none rounded-xl border border-slate-700/70 bg-navy-950/60 p-4 text-sm leading-7 text-white outline-none focus:border-cyan/60" value={content} onChange={e => setContent(e.target.value)} required /></label>
          <Button type="submit" disabled={saving}><Save size={16}/>{saving ? 'Saving...' : 'Save note'}</Button>
        </form>
      </Card>
      <Card className="p-6">
        <div className="flex items-center justify-between"><div><h2 className="font-semibold">Saved summary</h2><p className="mt-1 text-xs text-slate-500">Generated from this note and stored in Supabase.</p></div><Button variant="secondary" onClick={() => void generateSummary()} disabled={summarizing}><Sparkles size={16}/>{summarizing ? 'Generating...' : 'Generate summary'}</Button></div>
        {summary ? <div className="mt-6"><div className="rounded-xl border border-cyan/15 bg-cyan/5 p-5 text-sm leading-7 text-slate-300">{summary.summary}</div><h3 className="mt-6 text-sm font-semibold">Key points</h3><ul className="mt-3 space-y-3">{summary.key_points.map(point => <li key={point} className="flex gap-3 text-sm text-slate-400"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cyan"/>{point}</li>)}</ul></div> : <StatePanel type="empty" title="No summary yet" description="Generate a summary to save it with this note." />}
      </Card>
    </div>
  </div>
}
