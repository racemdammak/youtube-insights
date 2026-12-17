import { ANSWERED_BY, basis, clock, type Insights, likes, NO_COMMENTS, people, type Quote } from './insights.ts'

const link = (data: Insights, t = 0) => `https://youtu.be/${data.id}${t ? `?t=${t}` : ''}`

/** The viewers' section as plain groups, so both reports say the same. */
function viewerGroups({ viewers: v }: Insights) {
  const quotes = (list: (Quote & { people?: number })[]) => list.map((c) => (
    { point: c.point, note: [c.people ? people(c.people) : '', likes(c.likes)].filter(Boolean).join(', '), text: c.quote }))
  return [
    { title: 'Positive', items: quotes(v.themes.filter((c) => !c.negative)) },
    { title: 'What worked for people who tried it', items: quotes(v.worked) },
    { title: 'Negative', items: quotes(v.themes.filter((c) => c.negative)) },
    { title: 'What did not work for people who tried it', items: quotes(v.failed) },
    { title: 'What viewers asked', items: v.asked.map((q) => (
      { point: q.question, note: people(q.people), text: `${q.answer} (${ANSWERED_BY[q.source]}${q.t === null ? '' : `, ${clock(q.t)}`})`.trim() })) },
  ].filter((group) => group.items.length)
}

/** A Windows-safe file name from the video's title. */
export function fileName(title: string): string {
  return title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 100).replace(/[. ]+$/, '') || 'YouTube insights'
}

export function toMarkdown(data: Insights): string {
  const md = (text: string) => text.replace(/[\\`*_[\]<>#]/g, '\\$&')
  const viewers = viewerGroups(data).map(({ title, items }) =>
    `### ${title}\n\n${items.map((c) => `- ${md(c.point)} (${c.note})\n  > ${md(c.text)}`).join('\n')}`)
  return [
    `# ${md(data.headline)}`,
    md(data.lesson),
    `Video: [${md(data.title)}](${link(data)}) (${clock(data.duration)})`,
    `**${data.verdict}.** ${md(data.verdict_reason)} Best part: [${clock(data.best_start)}](${link(data, data.best_start)}) to ${clock(data.best_end)}.`,
    '## Summary', md(data.summary.intro),
    ...data.summary.points.map((p) => `### ${md(p.title)}\n\n${md(p.text)}`),
    '## Key moments',
    data.insights.map((m) => `- [${clock(m.t)}](${link(data, m.t)}) **${md(m.title)}**: ${md(m.line)}`).join('\n'),
    '## What viewers say', ...(data.viewers.read ? [md(data.viewers.verdict), ...viewers, basis(data.viewers)].filter(Boolean) : [NO_COMMENTS]),
    '## Transcript',
    ...data.transcript.map((line) => `**${clock(line.t)}** ${md(line.text)}`),
  ].join('\n\n') + '\n'
}

/** The page that is printed to PDF. Its policy blocks scripts and network access, as the text comes from strangers. */
export function toHtml(data: Insights): string {
  const h = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  const image = (src: string) => src ? `<img src="${h(src)}" alt="">` : ''
  const viewers = viewerGroups(data).map(({ title, items }) =>
    `<h3>${title}</h3>${items.map((c) => `<div class="keep"><p>${h(c.point)} <span class="soft">${c.note}</span></p><blockquote>${h(c.text)}</blockquote></div>`).join('')}`)
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>${h(data.title)}</title><style>
@page{size:A4;margin:18mm 18mm 20mm}
*{box-sizing:border-box}
body{margin:0;color:#1d1d1f;font:11pt/1.55 "Segoe UI",system-ui,sans-serif}
h1,h2,h3{font-weight:600;line-height:1.2;letter-spacing:-.015em;break-after:avoid}
h1{font-size:25pt;margin:22pt 0 8pt}h2{font-size:17pt;margin:30pt 0 10pt}h3{font-size:12pt;margin:14pt 0 3pt}
p{margin:0 0 6pt;orphans:3;widows:3}a{color:inherit}
img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8pt}
.soft,blockquote,.moments p{color:#6e6e73}.lead{font-size:14pt;line-height:1.45}
.moments{display:grid;grid-template-columns:1fr 1fr;gap:16pt 14pt}.moments h3{margin-top:7pt}
.keep,.moments div{break-inside:avoid}blockquote{margin:0 0 10pt;padding-left:10pt;border-left:2pt solid #e5e5ea;overflow-wrap:anywhere}
.script p{display:grid;grid-template-columns:44pt 1fr;font-size:9.5pt}
</style></head><body>
${image(data.cover)}
<h1>${h(data.headline)}</h1><p class="lead soft">${h(data.lesson)}</p>
<p><b>${h(data.verdict)}.</b> ${h(data.verdict_reason)} Best part: <a href="${link(data, data.best_start)}">${clock(data.best_start)}</a> to ${clock(data.best_end)}.</p>
<p class="soft"><a href="${link(data)}">${h(data.title)}</a>, ${clock(data.duration)}</p>
<h2>Summary</h2><p>${h(data.summary.intro)}</p>
${data.summary.points.map((p) => `<h3>${h(p.title)}</h3><p>${h(p.text)}</p>`).join('')}
<h2>Key moments</h2><div class="moments">
${data.insights.map((m) => `<div>${image(m.image)}<h3><a href="${link(data, m.t)}">${clock(m.t)}</a> ${h(m.title)}</h3><p>${h(m.line)}</p></div>`).join('')}</div>
<h2>What viewers say</h2>${data.viewers.read ? `<p>${h(data.viewers.verdict)}</p>${viewers.join('')}<p class="soft">${basis(data.viewers)}</p>` : `<p>${NO_COMMENTS}</p>`}
<h2>Transcript</h2><div class="script">${data.transcript.map((line) => `<p><span class="soft">${clock(line.t)}</span><span>${h(line.text)}</span></p>`).join('')}</div>
</body></html>`
}
