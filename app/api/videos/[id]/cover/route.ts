import { library } from '@/lib/library'
import { isOwnRead } from '@/lib/youtube'

// the page adds the save time to the address, so a kept copy is never out of date
export async function GET({ headers }: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isOwnRead(headers.get('sec-fetch-site'), headers.get('host'))) return new Response(null, { status: 403 })
  const cover = library().get((await params).id)?.cover // a data: URL, or empty when YouTube sent no picture
  if (!cover) return new Response(null, { status: 404 })
  return new Response(Buffer.from(cover.slice(cover.indexOf(',') + 1), 'base64'), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' } })
}
