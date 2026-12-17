'use client'

import { useEffect, useRef, useState } from 'react'
import { clock, savedOn, type SavedVideo } from '@/lib/insights'

export default function Library({ onOpen }: { onOpen: (id: string) => void }) {
  const [videos, setVideos] = useState<SavedVideo[] | null>(null)
  const [asking, setAsking] = useState('')
  const [note, setNote] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    fetch('/api/videos').then((response) => {
      if (!response.ok) throw new Error(`The list of videos failed with ${response.status}`)
      return response.json()
    }).then(setVideos).catch((problem) => {
      console.error(problem)
      setNote('Your videos could not be loaded. Reload the page to try again.')
    })
  }, [])

  function keep(id: string) {
    setAsking('')
    requestAnimationFrame(() => document.getElementById(`video-${id}`)?.focus())
  }

  async function remove({ id, title }: SavedVideo) {
    const response = await fetch(`/api/videos/${id}`, { method: 'DELETE' }).catch(() => null)
    setAsking('')
    heading.current?.focus()
    if (!response?.ok) return setNote('This video could not be deleted. Try again.')
    setVideos((all) => all && all.filter((video) => video.id !== id))
    setNote(`Deleted “${title}”`)
  }

  return (
    <section className="wrap library">
      <h2 ref={heading} tabIndex={-1}>Your videos</h2>
      <p role="status">{videos?.length === 0 ? 'Videos you analyze will appear here' : note || (videos && 'Newest first')}</p>
      <ul>
        {videos?.map((video) => {
          const { id, title, duration, saved } = video
          return <li key={id}>
            {asking === id ? (
              <div className="ask" role="group" aria-label={`Delete ${title}?`} onKeyDown={(event) => { if (event.key === 'Escape') keep(id) }}>
                <p>Delete this video?</p>
                <div><button className="btn" onClick={() => remove(video)}>Delete</button><button className="btn light" autoFocus onClick={() => keep(id)}>Keep</button></div>
              </div>
            ) : (
              <>
                <button className="open" id={`video-${id}`} onClick={() => onOpen(id)}>
                  <span className="picture"><img loading="lazy" src={`/api/videos/${id}/cover?${saved}`} alt="" /><time>{clock(duration)}</time></span>
                  <strong>{title}</strong>
                  <small>{savedOn(saved)}</small>
                </button>
                <button className="bin" aria-label={`Delete ${title}`} onClick={() => setAsking(id)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                </button>
              </>
            )}
          </li>
        })}
      </ul>
    </section>
  )
}
