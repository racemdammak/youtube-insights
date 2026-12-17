'use client'

import { useRef, useState } from 'react'
import type { Insights } from '@/lib/insights'
import { fileName, toMarkdown } from '@/lib/report'

const FORMATS = [['PDF', 'to read or print', ['pdf']], ['Markdown', '.md for notes', ['md']], ['Both', 'two files', ['md', 'pdf']]] as const

function save(file: Blob, name: string) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

async function makePdf(data: Insights): Promise<Blob> {
  const response = await fetch('/api/pdf', { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })
  if (!response.ok) throw new Error((await response.json()).error)
  return response.blob()
}

export default function Download({ data }: { data: Insights }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const menu = useRef<HTMLDivElement>(null)

  async function download(types: readonly ('md' | 'pdf')[]) {
    menu.current?.hidePopover()
    setError('')
    setBusy(true)
    try {
      const files = await Promise.all(types.map((type) => type === 'md' ? new Blob([toMarkdown(data)], { type: 'text/markdown' }) : makePdf(data)))
      files.forEach((file, i) => save(file, `${fileName(data.title)}.${types[i]}`))
    } catch (problem) {
      console.error(problem)
      setError(problem instanceof TypeError ? 'The app stopped answering. Is its window still open?' : (problem as Error).message)
    }
    setBusy(false)
  }

  return (
    <>
      <button className="btn light" popoverTarget={busy ? undefined : 'download'} aria-disabled={busy}>{busy ? 'Preparing…' : 'Download'}</button>
      <div id="download" className="menu" popover="auto" ref={menu}>
        {FORMATS.map(([name, hint, types]) => <button key={name} onClick={() => download(types)}>{name}<span>{hint}</span></button>)}
      </div>
      <p className="error" role="alert">{error}</p>
    </>
  )
}
