import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { endTree } from '@/lib/program'
import { toHtml } from '@/lib/report'
import { isOwnPage } from '@/lib/youtube'

const TIMEOUT_MS = 60_000

/** Prints the report with Microsoft Edge, which every Windows PC has. */
export async function POST(request: Request) {
  if (!isOwnPage(request.headers.get('origin'), request.headers.get('host')))
    return Response.json({ error: 'Not allowed.' }, { status: 403 })
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
    .map((folder) => join(folder ?? '', 'Microsoft', 'Edge', 'Application', 'msedge.exe')).find(existsSync)
  if (!edge) return Response.json({ error: 'The PDF needs Microsoft Edge, which was not found.' }, { status: 500 })

  const folder = await mkdtemp(join(tmpdir(), 'youtube-insights-pdf-'))
  try {
    const [page, pdf] = [join(folder, 'report.html'), join(folder, 'report.pdf')]
    await writeFile(page, toHtml(await request.json()))
    const printing = promisify(execFile)(edge, ['--headless', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer',
      `--user-data-dir=${join(folder, 'profile')}`, `--print-to-pdf=${pdf}`, pathToFileURL(page).href], { windowsHide: true })
    const timer = setTimeout(() => endTree(printing.child), TIMEOUT_MS)
    await printing.finally(() => clearTimeout(timer))
    return new Response(await readFile(pdf), { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error(error)
    return Response.json({ error: 'The PDF could not be made. Try again.' }, { status: 500 })
  } finally {
    // Edge can hold its files for a moment after it ends
    await rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(console.error)
  }
}
