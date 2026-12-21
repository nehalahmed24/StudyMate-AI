import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Grid2X2, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, StatePanel } from '../../components/ui'
import { createNote, deleteNote, listNotes, type StudyNote } from '../../lib/api'

export function NotesPage(){
 const navigate=useNavigate()
 const [query,setQuery]=useState('')
 const [notes,setNotes]=useState<StudyNote[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [creating,setCreating]=useState(false)
 const [title,setTitle]=useState('')
 const [content,setContent]=useState('')
 const visible=notes.filter(n=>n.title.toLowerCase().includes(query.toLowerCase()))
 useEffect(()=>{void listNotes().then(result=>setNotes(result.items)).catch(err=>setError(err instanceof Error?err.message:'Notes could not be loaded.')).finally(()=>setLoading(false))},[])
 function closeCreate(){
  setCreating(false)
  setTitle('')
  setContent('')
 }
 async function createNoteSubmit(event: FormEvent<HTMLFormElement>){
  event.preventDefault()
  const cleanTitle=title.trim()
  const cleanContent=content.trim()
  if(!cleanTitle || !cleanContent) return
  setError('')
  try {
   const created=await createNote(cleanTitle,cleanContent)
   setNotes(current=>[created,...current])
   closeCreate()
   navigate(`/app/notes/${created.id}`)
  } catch(err) {
   setError(err instanceof Error?err.message:'The note could not be created.')
  }
 }
 async function removeNote(note: StudyNote){
  if(!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) return
  setError('')
  try {
   await deleteNote(note.id)
   setNotes(current=>current.filter(item=>item.id!==note.id))
  } catch(err) {
   setError(err instanceof Error?err.message:'The note could not be deleted.')
  }
 }
 return <div className="animate-rise"><PageHeader eyebrow="Knowledge library" title="My notes" description="Organize, search, and revisit everything you're learning." action={<Button onClick={()=>setCreating(true)}><Plus size={16}/> New note</Button>} />
 <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="relative w-full sm:max-w-sm"><Search size={17} className="absolute left-4 top-3.5 text-slate-500"/><Input className="pl-11" placeholder="Search notes..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="flex items-center gap-2"><Badge tone="blue">{visible.length} notes</Badge><button className="rounded-lg border border-slate-700 p-2 text-slate-400"><Grid2X2 size={16}/></button></div></div>
 {error && <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</div>}
 {loading ? <StatePanel type="loading" title="Loading notes" description="Restoring your saved notes." /> : visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((n,i)=><Card key={n.id} className="group p-5 transition hover:-translate-y-1 hover:border-cyan/25"><div className="flex items-start justify-between"><div className="grid size-11 place-items-center rounded-xl bg-electric/10 text-cyan"><FileText size={20}/></div><button aria-label={`Delete ${n.title}`} onClick={()=>void removeNote(n)} className="rounded-lg p-2 text-slate-600 hover:bg-red-400/10 hover:text-red-300"><Trash2 size={18}/></button></div><button type="button" className="w-full text-left" onClick={()=>navigate(`/app/notes/${n.id}`)}><h2 className="mt-5 font-semibold">{n.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{n.content}</p><div className="mt-5 flex items-center justify-between border-t border-slate-800/70 pt-4"><Badge tone={i===0?'cyan':'blue'}>{n.summary?'Summary saved':'Study note'}</Badge><span className="text-xs text-slate-600">{new Date(n.updated_at).toLocaleDateString()}</span></div></button><button onClick={()=>navigate(`/app/notes/${n.id}`)} className="mt-4 flex items-center gap-2 text-xs font-semibold text-cyan"><Sparkles size={14}/> Open and summarize</button></Card>)}</div> : <Card><StatePanel type="empty" title="No notes found" description="Try another search or create a new note." action={<Button onClick={()=>setQuery('')} variant="secondary">Clear search</Button>} /></Card>}
 {creating && <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget) closeCreate()}}>
  <div className="glass w-full max-w-lg rounded-2xl p-6" role="dialog" aria-modal="true" aria-labelledby="new-note-title">
   <div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-cyan">Knowledge library</p><h2 id="new-note-title" className="mt-2 text-xl font-semibold">Create a new note</h2></div><button type="button" aria-label="Close" onClick={closeCreate} className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white"><X size={19}/></button></div>
   <form className="mt-6 space-y-5" onSubmit={createNoteSubmit}>
    <label className="block text-sm font-medium text-slate-300">Title<Input className="mt-2" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Photosynthesis review" required autoFocus/></label>
    <label className="block text-sm font-medium text-slate-300">Note content<textarea className="mt-2 h-40 w-full resize-none rounded-xl border border-slate-700/70 bg-navy-950/60 p-4 text-sm leading-6 text-white outline-none placeholder:text-slate-600 focus:border-cyan/60 focus:ring-2 focus:ring-cyan/10" value={content} onChange={e=>setContent(e.target.value)} placeholder="Write or paste your study notes..." required/></label>
    <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={closeCreate}>Cancel</Button><Button type="submit"><Plus size={16}/> Create note</Button></div>
   </form>
  </div>
 </div>}
 </div>
}
