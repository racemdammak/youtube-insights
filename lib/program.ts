import { type ChildProcess, spawn } from 'node:child_process'
import { Readable } from 'node:stream'
import type { Message } from './insights'
import { readLines } from './stream'

type Options<T> = { input?: string; cwd?: string; read: (line: T) => Message | undefined; failed: string }

/** Ends a program and everything it started: uv, Python, Claude and Edge all run helpers of their own. */
export function endTree({ pid, exitCode }: ChildProcess) {
  if (pid && exitCode === null) spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }).on('error', console.error)
}

/** Runs a program and streams each JSON line it prints to the page. Leaving the page ends the program. */
export function streamProgram<T>(command: string, args: string[], { input = '', cwd, read, failed }: Options<T>): Response {
  const child = spawn(command, args, { cwd, windowsHide: true })
  const stop = () => endTree(child)
  const ended = new Promise<number | Error | null>((resolve) => child.on('error', resolve).on('close', resolve))
  let log = ''
  child.stderr.on('data', (data) => { log = (log + data).slice(-4000) })
  child.stdin.on('error', () => {}) // the program ended early: "ended" reports why
  child.stdin.end(input)

  let open = true
  const stream = new ReadableStream({
    async start(controller) {
      const send = (message?: Message) => {
        if (open && message) controller.enqueue(new TextEncoder().encode(JSON.stringify(message) + '\n'))
      }
      let problem: unknown
      try {
        for await (const line of readLines<T>(Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>)) send(read(line))
      } catch (error) {
        problem = error
        stop()
      }
      const result = await ended
      if (open && (problem || result !== 0)) {
        console.error(result instanceof Error ? result : log || problem)
        send({ error: result instanceof Error ? `Could not start ${command}. Is it installed?` : failed })
      }
      if (open) controller.close()
      open = false
    },
    cancel() {
      open = false
      stop()
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } })
}
