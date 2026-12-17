import type { Message } from '@/lib/insights'
import { library } from '@/lib/library'
import { streamProgram } from '@/lib/program'
import { isOwnPage, videoId } from '@/lib/youtube'

const COMMAND = ['run', '--no-project', '--with-requirements', 'requirements.txt', 'python', '-B', 'analyze.py']

export async function POST(request: Request) {
  if (!isOwnPage(request.headers.get('origin'), request.headers.get('host')))
    return Response.json({ error: 'Not allowed.' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const id = typeof body?.url === 'string' ? videoId(body.url) : null
  if (!id) return Response.json({ error: 'Paste a link to one YouTube video.' }, { status: 400 })
  return streamProgram<Message>('uv', [...COMMAND, id], {
    read: (message) => {
      try {
        if (message.result) library().save(message.result)
      } catch (problem) {
        console.error('This video could not be saved:', problem)
        return { ...message, note: 'This video could not be saved to your videos.' }
      }
      return message
    },
    failed: 'Something went wrong with this video. The details are in the app window.',
  })
}
