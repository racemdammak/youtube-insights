export type Quote = { point: string; quote: string; likes: number }
export type Question = { question: string; people: number; answer: string; source: 'creator' | 'viewer' | 'video' | 'none'; t: number | null }
export type Theme = Quote & { people: number; negative: boolean } // people is 0 when it was not counted
export type Viewers = {
  verdict: string; read: number; adverts: number
  themes: Theme[]
  worked: Quote[]; failed: Quote[]; asked: Question[]
}
export type Insights = {
  id: string; title: string; duration: number; cover: string
  headline: string; lesson: string; verdict: string; verdict_reason: string
  best_start: number; best_end: number
  summary: { intro: string; points: { title: string; text: string }[] }
  insights: { t: number; title: string; line: string; image: string }[]
  viewers: Viewers
  questions: string[]
  transcript: { t: number; text: string }[]
}
export type SavedVideo = { id: string; title: string; duration: number; saved: number }
export type Message = { step?: number; note?: string; error?: string; result?: Insights; text?: string }
export type ChatMessage = { role: 'user' | 'assistant'; text: string }

export const NO_COMMENTS = 'This video has no comments to read.'
export const ANSWERED_BY = { creator: 'Answered by the creator', viewer: 'Answered by another viewer', video: 'From the video', none: 'No answer in the video or these comments' }
export const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`
export const likes = (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'like' : 'likes'}`

/** How much was read, such as "Based on 200 top comments. 14 adverts left out." */
export function basis({ read, adverts }: Viewers): string {
  return `Based on ${read} top ${read === 1 ? 'comment' : 'comments'}.${adverts ? ` ${adverts} ${adverts === 1 ? 'advert' : 'adverts'} left out.` : ''}`
}

export function clock(seconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds % 60)]
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** The day a video was saved: Today, Yesterday, or a date. */
export function savedOn(saved: number, now = new Date()): string {
  const day = new Date(saved)
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (day.toDateString() === now.toDateString()) return 'Today'
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: day.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
}

/** Label for the main button: no "best part" when it is nearly the whole video. */
export function playLabel(start: number, end: number, duration: number): string {
  const length = end - start
  if (length >= duration * 0.9) return 'Play the video'
  return `Play the best ${length < 90 ? `${length} seconds` : `${Math.round(length / 60)} minutes`}`
}

/** Splits a chat answer so times inside the video can become buttons. */
export function splitTimes(text: string, duration: number): (string | { t: number; label: string })[] {
  return text.split(/(?<![\d:])((?:\d{1,2}:)?\d{1,2}:[0-5]\d)(?![\d:])/).map((part, i) => {
    const t = part.split(':').reduce((total, n) => total * 60 + Number(n), 0)
    return i % 2 && t <= duration ? { t, label: part } : part
  })
}
