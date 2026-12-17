import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clock, type Insights, playLabel, savedOn, splitTimes } from './insights.ts'
import { openLibrary } from './library.ts'
import { fileName, toHtml, toMarkdown } from './report.ts'
import { readLines } from './stream.ts'
import { isOwnPage, isOwnRead, videoId } from './youtube.ts'

test('accepts YouTube video links', () => {
  for (const url of ['https://www.youtube.com/watch?v=arj7oStGLkU', 'https://www.youtube.com/watch?list=PL1&v=arj7oStGLkU&t=10s',
    'youtu.be/arj7oStGLkU?si=abc', ' https://m.youtube.com/shorts/arj7oStGLkU '])
    assert.equal(videoId(url), 'arj7oStGLkU')
})

test('rejects other links', () => {
  for (const url of ['', 'https://example.com/watch?v=arj7oStGLkU', 'https://www.youtube.com/@TED',
    'https://evil.com/?u=youtube.com/watch?v=arj7oStGLkU', 'https://youtu.be/arj7oStGLkU-extra'])
    assert.equal(videoId(url), null)
})

test('only the app itself can start an analysis', () => {
  assert.ok(isOwnPage('http://127.0.0.1:3210', '127.0.0.1:3210'))
  assert.ok(!isOwnPage('https://evil.com', '127.0.0.1:3210'))
  assert.ok(!isOwnPage('http://evil.com:3210', 'evil.com:3210'))
  assert.ok(!isOwnPage(null, '127.0.0.1:3210'))
})

test('shows hours only when needed', () => {
  assert.deepEqual([clock(5), clock(754), clock(3725)], ['0:05', '12:34', '1:02:05'])
})

test('names the best part by its length', () => {
  assert.equal(playLabel(629, 812, 844), 'Play the best 3 minutes')
  assert.equal(playLabel(10, 55, 400), 'Play the best 45 seconds')
  assert.equal(playLabel(0, 19, 19), 'Play the video')
})

const VIDEO: Insights = {
  id: 'arj7oStGLkU', title: 'Talk', duration: 844, cover: '', headline: 'Start now.', lesson: 'L', verdict: 'Skip it', verdict_reason: 'R',
  best_start: 629, best_end: 812, summary: { intro: 'I', points: [{ title: 'P', text: 'T' }] },
  insights: [{ t: 106, title: 'M', line: 'N', image: '' }], 
  viewers: {
    verdict: 'Mixed.', read: 200, adverts: 1, worked: [], failed: [{ point: 'F', quote: 'G', likes: 0 }],
    themes: [{ point: 'Q', quote: '<script>alert(1)</script> [x](http://evil.com) & "y"', likes: 1, people: 9, negative: true }],
    asked: [{ question: 'How?', people: 1, answer: 'So', source: 'video', t: 629 }],
  },
  questions: [], transcript: [{ t: 0, text: 'Hello' }],
}

test('turns only real video times into buttons', () => {
  assert.deepEqual(splitTimes('See 7:26, not 99:59 or 1:2:3:4.', 844), ['See ', { t: 446, label: '7:26' }, ', not ', '99:59', ' or 1:2:3:4.'])
  assert.deepEqual(splitTimes('At 1:02:05', 4000), ['At ', { t: 3725, label: '1:02:05' }, ''])
})

test('makes a file name Windows accepts', () => {
  assert.equal(fileName('What? A/B: "test"...'), 'What A B test')
  assert.equal(fileName('???'), 'YouTube insights')
})

test('reports hold every section and keep comments as plain text', () => {
  const [markdown, html] = [toMarkdown(VIDEO), toHtml(VIDEO)]
  for (const text of ['Start now.', 'Summary', 'https://youtu.be/arj7oStGLkU?t=106', 'Mixed.', 'Negative', '9 people, 1 like', 'What did not work', '(From the video, 10:29)',
    'Based on 200 top comments. 1 advert left out.', 'Transcript', 'Hello'])
    for (const report of [markdown, html]) assert.ok(report.includes(text), text)
  assert.ok(!html.includes('<script'))
  assert.ok(markdown.includes('\\<script\\>') && !markdown.includes('[x](http'))
})

test('reads JSON lines split anywhere, even inside a letter', async () => {
  const bytes = new TextEncoder().encode('{"text":"é"}\n\n{"text":"b"}')
  const stream = new ReadableStream<Uint8Array>({ start(c) { for (const byte of bytes) c.enqueue(Uint8Array.of(byte)); c.close() } })
  assert.deepEqual(await Array.fromAsync(readLines(stream)), [{ text: 'é' }, { text: 'b' }])
})

test('keeps one analysis per video, newest first, until it is deleted', () => {
  const library = openLibrary(':memory:')
  library.save(VIDEO, 1)
  library.save({ ...VIDEO, id: 'Unzc731iCUY', title: "It's" }, 2)
  library.save({ ...VIDEO, headline: 'Newer' }, 3)
  assert.deepEqual(library.list().map(({ id, saved }) => [id, saved]), [['arj7oStGLkU', 3], ['Unzc731iCUY', 2]])
  assert.deepEqual(library.get('arj7oStGLkU'), { ...VIDEO, headline: 'Newer' })
  library.remove('arj7oStGLkU')
  assert.equal(library.get('arj7oStGLkU'), null)
  assert.equal(library.list().length, 1)
})

test('names the day a video was saved', () => {
  const now = new Date(2026, 0, 1, 9)
  assert.equal(savedOn(+new Date(2026, 0, 1, 0, 1), now), 'Today')
  assert.equal(savedOn(+new Date(2025, 11, 31, 23, 59), now), 'Yesterday')
  assert.equal(savedOn(+new Date(2025, 11, 30), now), '30 December 2025')
})

test('only the app itself can read the saved videos', () => {
  assert.ok(isOwnRead('same-origin', '127.0.0.1:3210'))
  for (const [site, host] of [['cross-site', '127.0.0.1:3210'], [null, '127.0.0.1:3210'], ['same-origin', 'evil.com:3210']])
    assert.ok(!isOwnRead(site, host))
})

test('opens videos saved before comments were grouped', () => {
  const library = openLibrary(':memory:')
  const { viewers: _, ...rest } = VIDEO
  const [useful, against] = [{ point: 'U', quote: 'V', likes: 2 }, { point: 'W', quote: 'X', likes: 0 }]
  library.save({ ...rest, moods: { positive: 4, neutral: 1, critical: 0 }, added: [useful], pushback: [against], caution: [] } as unknown as Insights)
  assert.deepEqual(library.get(VIDEO.id)?.viewers, {
    verdict: '', read: 5, adverts: 0, themes: [{ ...useful, people: 0, negative: false }, { ...against, people: 0, negative: true }], worked: [], failed: [], asked: [],
  })
})
