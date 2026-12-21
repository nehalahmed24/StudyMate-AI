import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MessageSquareText, NotebookPen, Minus, Plus, Target } from 'lucide-react'
import { Card, PageHeader, StatePanel } from '../../components/ui'
import { listConversations, listNotes, type Conversation, type StudyNote } from '../../lib/api'
import { useUser } from '../profile/useUser'

export function DashboardPage() {
  const { profile, updateProfile } = useUser()
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const activity: number[] = []
  const firstName = profile.name.trim().split(/\s+/)[0] || 'Student'
  const goalProgress = Math.min(100, Math.round((profile.completedMinutes / profile.studyGoalMinutes) * 100))
  const minutesRemaining = Math.max(0, profile.studyGoalMinutes - profile.completedMinutes)
  const adjustGoal = (amount: number) => {
    const studyGoalMinutes = Math.max(10, profile.studyGoalMinutes + amount)
    updateProfile({ studyGoalMinutes, completedMinutes: Math.min(profile.completedMinutes, studyGoalMinutes) })
  }
  const logMinutes = () => updateProfile({ completedMinutes: Math.min(profile.studyGoalMinutes, profile.completedMinutes + 5) })
  useEffect(() => {
    void Promise.all([listNotes(), listConversations()])
      .then(([noteResult, conversationResult]) => {
        setNotes(noteResult.items)
        setConversations(conversationResult.items.filter(
          conversation => conversation.title.trim().toLowerCase() !== 'new study chat',
        ))
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Your dashboard could not be loaded.'))
      .finally(() => setLoading(false))
  }, [])
  return <div className="animate-rise">
    <PageHeader eyebrow="Learning overview" title={`Welcome back, ${firstName}`} description="Your learning workspace is ready." action={<Link to="/app/chat" className="inline-flex items-center gap-2 rounded-xl bg-electric px-4 py-2.5 text-sm font-semibold hover:bg-blue-500">Start a study chat <ArrowRight size={16}/></Link>} />
    {error && <div className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</div>}
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
      <Card className="min-h-[330px] p-6"><div><h2 className="font-semibold">Weekly learning activity</h2><p className="mt-1 text-xs text-slate-500">Minutes studied this week</p></div>{activity.length ? <div className="mt-8 flex h-48 items-end gap-2 sm:gap-3">{activity.map((minutes,i)=><div key={i} className="flex h-full flex-1 flex-col justify-end gap-2"><div className="group relative w-full rounded-t-lg bg-gradient-to-t from-electric/30 to-cyan/80 transition hover:opacity-80" style={{height:`${Math.max(8, (minutes / Math.max(...activity)) * 100)}%`}}><span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 opacity-0 group-hover:opacity-100">{minutes}</span></div><span className="text-center text-[10px] text-slate-600">{['M','T','W','T','F','S','S'][i]}</span></div>)}</div> : <StatePanel type="empty" title="No activity yet" description="Your study minutes will appear here after you log a session." />}</Card>
      <Card className="min-h-[330px] p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Study goal</h2><Target className="text-cyan" size={20}/></div><div className="mt-7 flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row"><div className="grid size-28 shrink-0 place-items-center rounded-full border-[10px] border-electric/20 border-t-cyan"><div className="text-center"><b className="text-2xl">{goalProgress}%</b><p className="text-[10px] text-slate-500">complete</p></div></div><div className="text-center sm:text-left xl:text-center 2xl:text-left"><p className="text-sm font-semibold">{profile.completedMinutes} of {profile.studyGoalMinutes} minutes</p><p className="mt-2 text-xs leading-5 text-slate-500">{minutesRemaining ? `${minutesRemaining} minutes left today.` : 'Daily goal complete.'}</p><div className="mt-4 flex items-center justify-center gap-2 sm:justify-start xl:justify-center 2xl:justify-start"><button aria-label="Decrease goal" onClick={()=>adjustGoal(-10)} className="grid size-8 place-items-center rounded-lg border border-slate-700 text-slate-400 hover:border-cyan/40"><Minus size={14}/></button><button onClick={logMinutes} disabled={minutesRemaining===0} className="rounded-lg bg-electric/15 px-3 py-2 text-xs font-semibold text-cyan disabled:opacity-40">Log 5 min</button><button aria-label="Increase goal" onClick={()=>adjustGoal(10)} className="grid size-8 place-items-center rounded-lg border border-slate-700 text-slate-400 hover:border-cyan/40"><Plus size={14}/></button></div></div></div></Card>
    </div>
    {!loading && (notes.length > 0 || conversations.length > 0) && <div className="mt-6 grid gap-6 lg:grid-cols-2">
      {notes.length > 0 && <Card className="h-full p-6"><h2 className="font-semibold">Recent notes</h2><div className="mt-5 space-y-3">{notes.slice(0, 3).map(note => <Link key={note.id} to={`/app/notes/${note.id}`} className="flex items-center gap-3 rounded-xl border border-slate-800/70 p-3 hover:border-slate-600"><div className="grid size-9 place-items-center rounded-lg bg-cyan/10 text-cyan"><NotebookPen size={17}/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{note.title}</p><p className="mt-1 text-xs text-slate-600">Updated {new Date(note.updated_at).toLocaleDateString()}</p></div><ArrowRight size={15} className="text-slate-600"/></Link>)}</div></Card>}
      {conversations.length > 0 && <Card className="h-full p-6"><h2 className="font-semibold">Continue learning</h2><div className="mt-5 space-y-3">{conversations.slice(0, 3).map(conversation => <Link key={conversation.id} to="/app/chat" className="flex items-center gap-3 rounded-xl border border-electric/20 bg-electric/5 p-4"><div className="grid size-10 place-items-center rounded-xl bg-electric/15 text-blue-300"><MessageSquareText size={19}/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{conversation.title}</p><p className="mt-1 text-xs text-slate-500">Continue your conversation</p></div><ArrowRight size={16}/></Link>)}</div></Card>}
    </div>}
  </div>
}
