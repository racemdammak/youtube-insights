import { library } from '@/lib/library'
import { isOwnRead } from '@/lib/youtube'

export async function GET({ headers }: Request) {
  if (!isOwnRead(headers.get('sec-fetch-site'), headers.get('host'))) return Response.json({ error: 'Not allowed.' }, { status: 403 })
  return Response.json(library().list(), { headers: { 'Cache-Control': 'no-store' } })
}
