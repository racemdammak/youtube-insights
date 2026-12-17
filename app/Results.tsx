'use client'

import { useEffect, useRef, useState } from 'react'
import { clock, type Insights, playLabel } from '@/lib/insights'
import Chat from './Chat'
import Download from './Download'
import Viewers from './Viewers'

// a new key restarts the player when the same moment is chosen again
type Clip = { start: number; end?: number; key: number }

function Player({ data, clip, onPlay }: { data: Insights; clip: Clip | null; onPlay: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => frame.current?.focus({ preventScroll: true }), [clip])
  return (
    <div className="player">
      {clip ? (
        <iframe ref={frame} key={clip.key} title={data.title} allow="autoplay; fullscreen" referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.youtube-nocookie.com/embed/${data.id}?autoplay=1&start=${clip.start}${clip.end ? `&end=${clip.end}` : ''}`} />
      ) : (
        <>
          {data.cover && <img src={data.cover} alt={`Cover of ${data.title}`} />}
          <button aria-label="Play the video" onClick={onPlay}>
            <span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3.2v17.6c0 .9 1 1.5 1.8 1L21 13c.8-.5.8-1.500 0-2L6.800 2.200C6 1.700 5 2.300 5 3.200z" /></svg></span>
          </button>
        </>
      )}
    </div>
  )
}

function Transcript({ lines, onPlay }: { lines: Insights['transcript']; onPlay: (t: number) => void }) {
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const found = lines.filter((line) => line.text.toLowerCase().includes(wanted))
  function highlight(text: string) {
    if (!wanted) return text
    const at = text.toLowerCase().indexOf(wanted)
    return <>{text.slice(0, at)}<mark>{text.slice(at, at + wanted.length)}</mark>{text.slice(at + wanted.length)}</>
  }
  return (
    <details className="script">
      <summary>Transcript<span className="chevron" /></summary>
      <label className="sr" htmlFor="find">Search the transcript</label>
      <input id="find" type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ol>
        {found.map((line) => (
          <li key={line.t}><button aria-label={`Play from ${clock(line.t)}`} onClick={() => onPlay(line.t)}>{clock(line.t)}</button><span>{highlight(line.text)}</span></li>
        ))}
      </ol>
      {!found.length && <p>No matches</p>}
    </details>
  )
}

export default function Results({ data }: { data: Insights }) {
  const [clip, setClip] = useState<Clip | null>(null)
  function play(start: number, end?: number) {
    setClip((previous) => ({ start, end, key: (previous?.key ?? 0) + 1 }))
    scrollTo({ top: 0 })
  }

  return (
    <div className="wrap">
      <Player data={data} clip={clip} onPlay={() => play(0)} />
      <div className="lead">
        <h1>{data.headline}</h1>
        <p>{data.lesson}</p>
        <div className="actions">
          <button className="btn" onClick={() => play(data.best_start, data.best_end)}>{playLabel(data.best_start, data.best_end, data.duration)}</button>
          <Download data={data} />
        </div>
        <small><b>{data.verdict}.</b> {data.verdict_reason}</small>
      </div>
      <section className="block summary">
        <h2>Summary</h2>
        <p className="intro">{data.summary.intro}</p>
        {data.summary.points.map((point, i) => <div key={i}><h3>{point.title}</h3><p>{point.text}</p></div>)}
      </section>
      <section className="block">
        <h2>Key moments</h2>
        <ol className="moments">
          {data.insights.map((moment, i) => (
            <li key={i}>
              <button aria-current={clip?.start === moment.t && !clip.end ? 'true' : undefined} onClick={() => play(moment.t)}>
                <span className="picture">{moment.image && <img loading="lazy" src={moment.image} alt="" />}<time>{clock(moment.t)}</time></span>
                <strong>{moment.title}</strong>
                <span className="line">{moment.line}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <Viewers viewers={data.viewers} onPlay={play} />
      <Transcript lines={data.transcript} onPlay={play} />
      <Chat data={data} onPlay={play} />
    </div>
  )
}
