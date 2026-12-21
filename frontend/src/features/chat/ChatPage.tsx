import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Plus, Send, Sparkles, User } from 'lucide-react'
import { Button, Input, PageHeader, StatePanel } from '../../components/ui'
import {
  createConversation,
  getConversation,
  listConversations,
  streamChat,
  type Conversation,
} from '../../lib/api'

type Message = { role: 'user' | 'assistant'; content: string }

function conversationTitle(message: string) {
  const normalized = message.replace(/\s+/g, ' ').trim()
  return normalized.length > 60
    ? `${normalized.slice(0, 57).trimEnd()}...`
    : normalized
}

function isPlaceholderConversation(conversation: Conversation) {
  return conversation.title.trim().toLowerCase() === 'new study chat'
}

export function ChatPage() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState('')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const loaded = useRef(false)

  const startConversation = () => {
    setLoading(false)
    setError('')
    setMessages([])
    setConversationId('')
  }

  useEffect(() => {
    if (loaded.current) return
    loaded.current = true
    void listConversations().then(async result => {
      const saved = result.items.filter(conversation => !isPlaceholderConversation(conversation))
      setConversations(saved)
      if (saved.length > 0) {
        const latest = saved[0]
        setConversationId(latest.id)
        const detail = await getConversation(latest.id)
        setMessages(detail.messages.map(item => ({ role: item.role, content: item.content })))
      }
      setLoading(false)
    }).catch(err => {
      setError(err instanceof Error ? err.message : 'Chats could not be loaded.')
      setLoading(false)
    })
  }, [])

  const openConversation = async (id: string) => {
    setLoading(true)
    setError('')
    setConversationId(id)
    try {
      const detail = await getConversation(id)
      setMessages(detail.messages.map(item => ({ role: item.role, content: item.content })))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The chat could not be opened.')
    } finally {
      setLoading(false)
    }
  }

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const content = message.trim()
    if (!content || streaming) return
    setMessage('')
    setMessages(current => [...current, { role: 'user', content }, { role: 'assistant', content: '' }])
    setStreaming(true)
    setError('')

    let activeConversationId = conversationId
    if (!activeConversationId) {
      try {
        const conversation = await createConversation(conversationTitle(content))
        activeConversationId = conversation.id
        setConversationId(conversation.id)
        setConversations(current => [
          conversation,
          ...current.filter(item => item.id !== conversation.id),
        ])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save the chat.')
        setStreaming(false)
        return
      }
    }

    await streamChat(activeConversationId, content, {
      onDelta: text => setMessages(current => {
        const next = [...current]
        const last = next[next.length - 1]
        if (last?.role === 'assistant') next[next.length - 1] = { ...last, content: last.content + text }
        return next
      }),
      onDone: () => setStreaming(false),
      onError: message => {
        setError(message)
        setStreaming(false)
      },
    })
  }

  return <div className="animate-rise">
    <PageHeader eyebrow="AI tutor" title="Study chat" description="Ask questions, explore concepts, and get clear explanations." />
    <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-800/70 bg-navy-900/60 lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-slate-800/70 p-4 lg:block">
        <Button className="w-full" onClick={() => void startConversation()}><Plus size={16}/> New chat</Button>
        <p className="mb-3 mt-6 px-2 text-[10px] font-bold uppercase tracking-[.18em] text-slate-600">Recent chats</p>
        {conversations.length === 0
          ? <p className="px-2 text-xs leading-5 text-slate-600">Your saved conversations will appear here.</p>
          : <div className="space-y-1">{conversations.map(conversation => <button key={conversation.id} onClick={() => void openConversation(conversation.id)} className={`w-full rounded-xl px-3 py-3 text-left text-sm transition ${conversation.id === conversationId ? 'bg-electric/10 text-cyan' : 'text-slate-400 hover:bg-white/5'}`}><span className="block truncate">{conversation.title}</span><span className="mt-1 block text-[10px] text-slate-600">{new Date(conversation.updated_at).toLocaleDateString()}</span></button>)}</div>}
      </aside>
      <div className="flex min-h-[620px] flex-col">
        <div className="flex items-center justify-between border-b border-slate-800/70 p-4">
          <div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-xl bg-electric/10 text-cyan"><Bot size={19}/></div><div><p className="text-sm font-semibold">StudyMate AI tutor</p><p className="text-xs text-emerald-400">● Connected</p></div></div>
          <button aria-label="New chat" className="text-slate-500 lg:hidden" onClick={() => void startConversation()}><Plus size={18}/></button>
        </div>
        <div className="flex-1 space-y-6 p-5 sm:p-8">
          {loading ? <StatePanel type="loading" title="Loading your chats" description="Restoring your saved conversations." /> :
            error ? <StatePanel type="error" title="Chat unavailable" description={error} action={<Button variant="secondary" onClick={() => void startConversation()}>Try again</Button>} /> :
            messages.length === 0 ? <StatePanel type="empty" title="Ask your first question" description="Your conversation is ready. Ask about a concept, assignment, or topic." /> :
            messages.map((item, index) => <div key={index} className="flex gap-3">
              <div className={`grid size-8 shrink-0 place-items-center rounded-full ${item.role === 'user' ? 'bg-slate-700' : 'bg-gradient-to-br from-electric to-cyan'}`}>{item.role === 'user' ? <User size={15}/> : <Sparkles size={15}/>}</div>
              <div className={`max-w-2xl rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-7 ${item.role === 'user' ? 'bg-slate-800/80' : 'border border-electric/15 bg-electric/5 text-slate-300'}`}>{item.content || 'Thinking...'}</div>
            </div>)}
        </div>
        <div className="border-t border-slate-800/70 p-4">
          <form className="flex gap-2" onSubmit={send}><Input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Ask anything about your studies..." disabled={streaming}/><Button aria-label="Send message" className="size-11 shrink-0 px-0" disabled={streaming}><Send size={17}/></Button></form>
          <p className="mt-2 text-center text-[10px] text-slate-600">AI can make mistakes. Verify important information.</p>
        </div>
      </div>
    </div>
  </div>
}
