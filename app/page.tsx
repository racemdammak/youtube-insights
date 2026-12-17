'use client'

import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import type { Insights, Message } from '@/lib/insights'
import { readLines } from '@/lib/stream'
import { videoId } from '@/lib/youtube'
import Library from './Library'
import Results from './Results'

const STEPS = ['reading the comments', 'reading what’s said', 'finding what matters']
const STEP_WIDTHS = [0.15, 0.35, 0.6]

export default function Page() {
  const [view, setView] = useState<'start' | 'loading' | 'results'>('start')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [progress, setProgress] = useState({ step: 0, note: '' })
  const [data, setData] = useState<Insights | null>(null)
  const running = useRef<AbortController | null>(null)
  const main = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    scrollTo({ top: 0, behavior: 'instant' })
    if (view === 'start') input.current?.focus()
    else main.current?.focus({ preventScroll: true })
  }, [view])
  useEffect(() => () => running.current?.abort(), [])

  function goToStart(message = '') {
    running.current?.abort()
    setError(message)
    setView('start')
    scrollTo({ top: 0, behavior: 'instant' })
  }

  function begin() {
    running.current?.abort()
    running.current = new AbortController()
    setError('')
    return running.current.signal
  }

  async function open(id: string) {
    const signal = begin()
    try {
      const response = await fetch(`/api/videos/${id}`, { signal })
      const saved = await response.json()
      if (signal.aborted) return
      if (!response.ok) return goToStart(saved.error)
      setData(saved)
      setUrl('')
      setView('results')
    } catch (problem) {
      if (signal.aborted) return
      console.error(problem)
      goToStart('This video could not be opened. Try again.')
    }
  }

  function type(event: ChangeEvent<HTMLInputElement>) {
    setUrl(event.target.value)
    setError('')
  }

  async function analyze(event: FormEvent) {
    event.preventDefault()
    if (!videoId(url)) {
      setError('That isn’t a YouTube video link.')
      return document.getElementById(view === 'start' ? 'url' : 'url2')?.focus()
    }
    const signal = begin()
    setProgress({ step: 0, note: '' })
    setView('loading')
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST', body: JSON.stringify({ url }), headers: { 'Content-Type': 'application/json' }, signal,
      })
      for await (const message of readLines<Message>(response.body!)) {
        if (signal.aborted) return
        if (message.error) return goToStart(message.error)
        if (message.step !== undefined) setProgress({ step: message.step, note: message.note ?? '' })
        if (message.result) {
          setData(message.result)
          setError(message.note ?? '')
          setUrl('')
          return setView('results')
        }
      }
      throw new Error('The analysis ended without a result.')
    } catch (problem) {
      if (signal.aborted) return
      console.error(problem)
      goToStart('The analysis stopped before it finished. Try again.')
    }
  }

  return (
    <>
      <a className="skip" href="#main">Skip to the content</a>
      <header>
        <div className="wrap">
          <button className="home" onClick={() => goToStart()}>YouTube Insights</button>
          {view === 'results' && (
            <form onSubmit={analyze} noValidate>
              <label className="sr" htmlFor="url2">YouTube link</label>
              <input id="url2" type="url" placeholder="Paste a link" autoComplete="off" aria-describedby="error"
                aria-invalid={!!error} value={url} onChange={type} onBlur={() => setError('')} />
              <button aria-label="Get insights">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              <p className="error" id="error" role="alert">{error}</p>
            </form>
          )}
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        {view === 'start' && (<>
          <section className="start">
            <h1>Get the point.<br />Skip the video.</h1>
            <p>Paste a link. Read what matters in a minute.</p>
            <form onSubmit={analyze} noValidate>
              <label className="sr" htmlFor="url">YouTube link</label>
              <input id="url" ref={input} type="url" placeholder="YouTube link" autoComplete="off" aria-describedby="error"
                aria-invalid={!!error} value={url} onChange={type} />
              <button className="btn">Get insights</button>
            </form>
            <p className="error" id="error" role="alert">{error}</p>
          </section>
          <Library onOpen={open} />
        </>)}
        {view === 'loading' && (
          <section className="loading">
            <h1>One moment</h1>
            <div className="bar"><i style={{ transform: `scaleX(${STEP_WIDTHS[progress.step]})` }} /></div>
            <p role="status">Step {progress.step + 1} of {STEPS.length}: {STEPS[progress.step]}</p>
            <small>{progress.note || 'Usually about a minute'}</small>
            <button className="quiet" onClick={() => goToStart()}>Cancel</button>
          </section>
        )}
        {view === 'results' && data && <Results data={data} />}
      </main>
    </>
  )
}
