import { library } from '@/lib/library'
import { isOwnPage, isOwnRead } from '@/lib/youtube'

type Video = { params: Promise<{ id: string }> }

export async function GET({ headers }: Request, { params }: Video) {
  if (!isOwnRead(headers.get('sec-fetch-site'), headers.get('host'))) return Response.json({ error: 'Not allowed.' }, { status: 403 })
  const data = library().get((await params).id)
  if (!data) return Response.json({ error: 'This video is no longer saved.' }, { status: 404 })
  return Response.json(data, { headers: { 'Cache-Control': 'no-store' } })
}

export async function DELETE({ headers }: Request, { params }: Video) {
  if (!isOwnPage(headers.get('origin'), headers.get('host'))) return Response.json({ error: 'Not allowed.' }, { status: 403 })
  library().remove((await params).id)
  return new Response(null, { status: 204 })
}
