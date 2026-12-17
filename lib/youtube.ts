export function videoId(url: string): string | null {
  const match = url.trim().match(
    /^(?:https?:\/\/)?(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/,
  )
  return match?.[1] ?? null
}

/** Only this app's own page, opened on this PC, may start work or change anything. */
export function isOwnPage(origin: string | null, host: string | null): boolean {
  return /^(localhost|127\.0\.0\.1):\d+$/.test(host ?? '') && origin === `http://${host}`
}

/** The same check for reading: browsers send no Origin then, but do say where the request came from. */
export function isOwnRead(site: string | null, host: string | null): boolean {
  return site === 'same-origin' && isOwnPage(`http://${host}`, host)
}
