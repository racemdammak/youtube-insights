'use client'

import { useState } from 'react'
import { ANSWERED_BY, basis, clock, likes, NO_COMMENTS, type Quote, type Theme, type Viewers as Data } from '@/lib/insights'

const LONG_QUOTE = 170 // characters, about two lines

function Said({ comment: { quote, likes: count } }: { comment: Quote }) {
  const [open, setOpen] = useState(false)
  const long = quote.length > LONG_QUOTE
  return (
    <div className="said">
      <p className={long && !open ? 'short' : undefined}>“{quote}”</p>
      {count > 0 && <small>{likes(count)}</small>}
      {long && <button onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read more'}</button>}
    </div>
  )
}

function Count({ n }: { n: number }) {
  return <p className="count"><b>{n}</b> {n === 1 ? 'person' : 'people'}</p>
}

function Themes({ themes }: { themes: Theme[] }) {
  const counted = themes[0].people > 1
  return (
    <ol className={counted ? 'ranked' : undefined}>
      {themes.map((theme, i) => (
        <li key={i} className={counted && i === 0 ? 'card top' : undefined}>
          {counted && <Count n={theme.people} />}
          <p className="point">{theme.point}</p><Said comment={theme} />
        </li>
      ))}
    </ol>
  )
}

function Tried({ good, list }: { good: boolean; list: Quote[] }) {
  return (
    <>
      <h3>What {good ? 'worked' : 'didn’t work'} for people who tried it</h3>
      <ul className="tried">{list.map((comment, i) => (
        <li key={i}><details>
          <summary>
            <svg className={good ? 'good' : 'bad'} viewBox="0 0 20 20" aria-hidden="true"><path d={good ? 'm4 10.5 4 4 8-9' : 'm5 5 10 10M15 5 5 15'} /></svg>
            <span>{comment.point}</span><i className="chevron" />
          </summary>
          <Said comment={comment} />
        </details></li>
      ))}</ul>
    </>
  )
}

const pick = (viewers: Data, negative: boolean) => ({
  themes: viewers.themes.filter((theme) => theme.negative === negative),
  tried: negative ? viewers.failed : viewers.worked,
})

function Switch({ viewers, negative, onChange }: { viewers: Data; negative: boolean; onChange: (negative: boolean) => void }) {
  return (
    <div className="sides" role="group" aria-label="Which comments to show">
      {[false, true].map((side) => {
        const { themes, tried } = pick(viewers, side)
        const points = themes.length || tried.length
        return (
          <button key={String(side)} aria-pressed={side === negative} onClick={() => onChange(side)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3a4 4 0 0 0 4-4V6a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1-2 2h-7a3 3 0 0 1-3-3" /></svg>
            {side ? 'Negative' : 'Positive'} <span>{points}<i className="sr">{points === 1 ? ' point' : ' points'}</i></span>
          </button>
        )
      })}
    </div>
  )
}

function Side({ viewers, negative }: { viewers: Data; negative: boolean }) {
  const { themes, tried } = pick(viewers, negative)
  if (!themes.length && !tried.length) return <p className="empty">No {negative ? 'negative' : 'positive'} points in these comments.</p>
  return (
    <>
      {themes.length > 0 && <Themes themes={themes} />}
      {tried.length > 0 && <Tried good={!negative} list={tried} />}
    </>
  )
}

function Asked({ asked, onPlay }: { asked: Data['asked']; onPlay: (t: number) => void }) {
  return (
    <>
      <h3>What viewers asked</h3>
      <ul className="asked">
        {[...asked.filter((q) => q.answer), ...asked.filter((q) => !q.answer)].map((q, i) => (
          <li key={i}>
            <Count n={q.people} />
            <p className="point">{q.question}</p>
            <div className="said">
              <p>{q.answer || 'No answer yet'}</p>
              {q.answer && <small>{ANSWERED_BY[q.source]}</small>}
              {q.t !== null && <button onClick={() => onPlay(q.t!)}>Play from {clock(q.t)}</button>}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function Viewers({ viewers, onPlay }: { viewers: Data; onPlay: (t: number) => void }) {
  const { verdict, read, asked } = viewers
  const [negative, setNegative] = useState(false)
  return (
    <section className="block">
      <h2>What viewers say</h2>
      {!read ? <p className="empty">{NO_COMMENTS}</p> : (
        <div className="comments">
          {verdict && <p className="verdict">{verdict}</p>}
          <Switch viewers={viewers} negative={negative} onChange={setNegative} />
          <Side key={String(negative)} viewers={viewers} negative={negative} />
          {asked.length > 0 && <Asked asked={asked} onPlay={onPlay} />}
          <p className="basis">{basis(viewers)}</p>
        </div>
      )}
    </section>
  )
}
