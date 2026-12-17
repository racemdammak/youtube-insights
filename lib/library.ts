import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Insights, Quote, SavedVideo } from './insights.ts'

const BUSY_MS = 5000 // another program, such as a backup, can hold the file for a moment

type OldComments = { moods: Record<string, number>; added: Quote[]; pushback: Quote[] }

/** Videos saved before comments were grouped keep their quotes, without counts. */
function upgrade(data: Insights & OldComments): Insights {
  if (data.viewers) return data
  const { moods, added, pushback, ...rest } = data
  const themes = [...added.map((quote) => ({ ...quote, people: 0, negative: false })), ...pushback.map((quote) => ({ ...quote, people: 0, negative: true }))]
  const read = Object.values(moods).reduce((total, n) => total + n, 0)
  return { ...rest, viewers: { verdict: '', read, adverts: 0, themes, worked: [], failed: [], asked: [] } }
}

export function openLibrary(file: string) {
  const db = new DatabaseSync(file, { timeout: BUSY_MS })
  db.exec('CREATE TABLE IF NOT EXISTS videos (id TEXT PRIMARY KEY, title TEXT NOT NULL, duration INTEGER NOT NULL, saved INTEGER NOT NULL, data TEXT NOT NULL) STRICT')
  return {
    /** Saves an analysis. A newer one of the same video replaces the older one. */
    save(data: Insights, saved = Date.now()) {
      db.prepare('INSERT OR REPLACE INTO videos VALUES (?, ?, ?, ?, ?)').run(data.id, data.title, Math.round(data.duration), saved, JSON.stringify(data))
    },
    list: () => db.prepare('SELECT id, title, duration, saved FROM videos ORDER BY saved DESC').all() as SavedVideo[],
    get(id: string): Insights | null {
      const row = db.prepare('SELECT data FROM videos WHERE id = ?').get(id)
      return row ? upgrade(JSON.parse(row.data as string)) : null
    },
    remove(id: string) {
      db.prepare('DELETE FROM videos WHERE id = ?').run(id)
    },
  }
}

let opened: ReturnType<typeof openLibrary> | undefined
/** This person's saved videos. They stay out of the app's folder, so sharing the app never shares them. */
export function library() {
  if (opened) return opened
  const folder = join(homedir(), '.youtube-insights')
  mkdirSync(folder, { recursive: true })
  return opened = openLibrary(join(folder, 'videos.db'))
}
