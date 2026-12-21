import { useState } from 'react'
import { CheckCircle2, ChevronRight, Circle, Sparkles, X } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, StatePanel } from '../../components/ui'
import {
  generateQuiz,
  getQuiz,
  submitQuiz,
  type QuizSubmission,
  type SafeQuiz,
} from '../../lib/api'

export function MCQPage() {
  const [topic, setTopic] = useState('')
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [quiz, setQuiz] = useState<SafeQuiz | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submission, setSubmission] = useState<QuizSubmission | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const generate = async () => {
    if (!topic.trim()) {
      setStatus('error')
      setError('Add a topic or source text before generating a quiz.')
      return
    }
    setStatus('loading')
    setError('')
    try {
      const created = await generateQuiz({
        title: `${topic.slice(0, 50)} practice`,
        topic,
        difficulty,
        question_count: questionCount,
      })
      const generated = await getQuiz(created.id)
      setQuiz(generated)
      setAnswers({})
      setSubmission(null)
      setStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The quiz could not be generated.')
      setStatus('error')
    }

  }

  const submit = async () => {
    if (!quiz || Object.keys(answers).length !== quiz.questions.length) {
      setError('Answer every question before submitting.')
      setStatus('error')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      setSubmission(await submitQuiz(quiz.id, answers))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The quiz could not be submitted.')
      setStatus('error')
    } finally {
      setSubmitting(false)
    }
  }

  return <div className="animate-rise">
    <PageHeader eyebrow="Practice engine" title="MCQ Generator" description="Create focused practice questions from any topic or note." />
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <Card className="h-fit p-5">
        <h2 className="font-semibold">Quiz setup</h2>
        <div className="mt-5 space-y-4">
          <label className="block text-xs font-medium text-slate-400">Topic or source text<textarea value={topic} onChange={e=>setTopic(e.target.value)} className="mt-2 h-28 w-full resize-none rounded-xl border border-slate-700/70 bg-navy-950/60 p-3 text-sm outline-none focus:border-cyan/60" placeholder="Enter a topic or paste source text..." /></label>
          <label className="block text-xs font-medium text-slate-400">Number of questions<Input className="mt-2" type="number" min="1" max="25" value={questionCount} onChange={e=>setQuestionCount(Math.min(25, Math.max(1, Number(e.target.value))))}/></label>
          <label className="block text-xs font-medium text-slate-400">Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')} className="mt-2 w-full rounded-xl border border-slate-700/70 bg-navy-950/60 p-3 text-sm outline-none"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
          <Button className="w-full" onClick={()=>void generate()} disabled={status==='loading'}><Sparkles size={16}/> {status==='loading'?'Generating...':'Generate quiz'}</Button>
        </div>
      </Card>
      <div>
        {status==='loading' ? <Card><StatePanel type="loading" title="Preparing your quiz" description="Organizing questions and answer choices." /></Card> :
          status==='error' ? <Card><StatePanel type="error" title="Quiz unavailable" description={error} action={<Button variant="secondary" onClick={()=>void generate()}>Try again</Button>} /></Card> :
          status==='success' && quiz ? <div className="animate-rise space-y-4">
            <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold">{quiz.title}</h2><p className="mt-1 text-xs text-slate-500">{quiz.question_count} questions · {quiz.difficulty} difficulty</p></div><Badge tone={submission?'green':'blue'}>{submission?'Submitted':'Ready'}</Badge></div>
            {submission && <Card className="p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan">Your result</p><p className="mt-2 text-3xl font-bold">{submission.correct_count} / {submission.total} marks</p><p className="mt-1 text-sm text-slate-400">{submission.score}% score · {submission.wrong_count} wrong</p></div><div className="flex gap-2"><Badge tone="green">{submission.correct_count} correct</Badge><Badge tone="amber">{submission.wrong_count} wrong</Badge></div></div></Card>}
            {quiz.questions.map(question=> <Card key={question.id} className="p-5">
              <div className="flex gap-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-electric/10 text-xs font-bold text-cyan">{question.position}</span><div className="flex-1"><p className="text-sm font-semibold">{question.prompt}</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{question.options.map((option,index)=>{
                const result=submission?.results.find(item=>item.question_id===question.id)
                const isSelected=answers[question.id]===index
                const isCorrect=result?.correct_option_index===index
                const isWrong=result && isSelected && !result.is_correct
                return <button key={option} disabled={Boolean(submission)} onClick={()=>setAnswers(current=>({...current,[question.id]:index}))} className={`flex items-center gap-2 rounded-lg border p-3 text-left text-xs ${isCorrect?'border-emerald-400/40 bg-emerald-400/10 text-emerald-300':isWrong?'border-red-400/40 bg-red-400/10 text-red-300':isSelected?'border-cyan/40 bg-cyan/10 text-cyan':'border-slate-800 text-slate-400 hover:border-slate-600'}`}>{isCorrect?<CheckCircle2 size={15}/>:isWrong?<X size={15}/>:isSelected?<CheckCircle2 size={15}/>:<Circle size={15}/>} {option}</button>
              })}</div>{submission && <p className={`mt-4 text-xs ${submission.results.find(item=>item.question_id===question.id)?.is_correct?'text-emerald-300':'text-red-300'}`}>{submission.results.find(item=>item.question_id===question.id)?.explanation}</p>}</div></div>
            </Card>)}
            {!submission && <div className="flex justify-end"><Button onClick={()=>void submit()} disabled={submitting}><CheckCircle2 size={16}/>{submitting?'Submitting...':'Submit answers'}</Button></div>}
          </div> :
          <Card className="grid min-h-[560px] place-items-center p-8 text-center"><div><div className="mx-auto grid size-16 place-items-center rounded-2xl bg-electric/10 text-cyan"><Sparkles size={28}/></div><h2 className="mt-5 text-lg font-semibold">Ready to generate</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">Configure your quiz and StudyMate will prepare a focused set of multiple-choice questions.</p><p className="mt-5 inline-flex items-center gap-1 text-xs text-cyan">AI-powered generation <ChevronRight size={14}/></p></div></Card>}
      </div>
    </div>
  </div>
}
