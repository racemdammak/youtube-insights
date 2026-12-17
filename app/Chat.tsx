'use client'

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { type ChatMessage, type Insights, type Message, splitTimes } from '@/lib/insights'
import { toMarkdown } from '@/lib/report'
import { readLines } from '@/lib/stream'

const PHONE_WIDTH = 700

function Icon({ path }: { path: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

export default function Chat({ data, onPlay }: { data: Insights; onPlay: (t: number) => void }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const running = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => { if (open) input.current?.focus() }, [open])
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'instant' }) }, [messages, error, open])
  useEffect(() => () => running.current?.abort(), [])

  function close() {
    setOpen(false)
    opener.current?.focus()
  }

  function play(t: number) {
    if (innerWidth <= PHONE_WIDTH) close() // the chat covers the video there
    onPlay(t)
  }

  async function ask(text: string) {
    if (!text.trim() || busy) return
    const controller = new AbortController()
    running.current = controller
    const asked: ChatMessage[] = [...messages, { role: 'user', text: text.trim() }]
    let answer = ''
    setMessages(asked)
    setQuestion('')
    setError('')
    setBusy(true)
    input.current?.focus()
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', body: JSON.stringify({ notes: toMarkdown(data), messages: asked }),
        headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      })
      for await (const message of readLines<Message>(response.body!)) {
        if (message.error) throw new Error(message.error)
        answer += message.text ?? ''
        setMessages([...asked, { role: 'assistant', text: answer }])
      }
      if (!answer) throw new Error('Claude sent an empty answer. Try again.')
    } catch (problem) {
      if (!answer) {
        setMessages(messages)
        setQuestion((typed) => typed || text)
      }
      if (!controller.signal.aborted) setError(problem instanceof TypeError ? 'The app stopped answering. Is its window still open?' : (problem as Error).message)
    }
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    ask(question)
  }

  return (
    <div onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Escape' && open) close() }}>
      <button className="opener" ref={opener} aria-label="Ask about this video" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <Icon path={open ? 'M6 9l6 6 6-6' : 'M21 12a8.500 8.500 0 0 1-12.300 7.600L3 21l1.500-5.300A8.500 8.500 0 1 1 21 12z'} />
      </button>
      {open && (
        <section className="chat" aria-label="Ask about this video">
          <div className="top"><h2>Ask about this video</h2><button aria-label="Close" onClick={close}><Icon path="M6 6l12 12M18 6L6 18" /></button></div>
          <div className="log" role="log" aria-busy={busy} ref={log} tabIndex={0} aria-label="Conversation">
            {!messages.length && data.questions.map((q) => <button key={q} className="idea" onClick={() => ask(q)}>{q}</button>)}
            {messages.map((m, i) => (
              <p key={i} className={m.role}>
                {m.role === 'user' ? m.text : splitTimes(m.text, data.duration).map((part, j) =>
                  typeof part === 'string' ? part : <button key={j} aria-label={`Play from ${part.label}`} onClick={() => play(part.t)}>{part.label}</button>)}
              </p>
            ))}
            {busy && messages.at(-1)?.role === 'user' && <p className="wait">Thinking…</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
          <form onSubmit={submit}>
            <label className="sr" htmlFor="question">Your question</label>
            <input id="question" ref={input} placeholder="Ask anything" autoComplete="off" maxLength={2000} value={question} onChange={(e) => setQuestion(e.target.value)} />
            <button type={busy ? 'button' : 'submit'} aria-label={busy ? 'Stop' : 'Send'} onClick={busy ? () => running.current?.abort() : undefined}><Icon path={busy ? 'M7 7h10v10H7z' : 'M12 19V5M6 11l6-6 6 6'} /></button>
          </form>
        </section>
      )}
    </div>
  )
}
