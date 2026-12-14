import type { Metadata } from 'next'
import { getCourse } from '@/lib/course/content'
import scripts from '@/content/videos/scripts.json'

export const metadata: Metadata = { title: 'blocki · תסריטים' }

type Line = { id: string; say: string; cap?: string }
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))

/** זמני — תסריטי סרטוני ההסבר לבדיקה של יפתח (מ-kidodo-videos/narration, דרך scripts/video-scripts.mjs). להסיר לפני השקה. */
export default function ScriptsPage() {
  const course = getCourse('kidodo-g1')!
  const t = course.ui.scripts
  const lessons = course.lessons.map((l, i) => {
    const dir = l.stages.interactive?.page?.match(/\/practices\/([\w-]+?)(?:-learn)?\.html/)?.[1] ?? ''
    const lines = (scripts as Record<string, Line[]>)[dir]
    return { id: l.id, n: i + 1, key: l.key, dir, lines: l.stages.video?.src ? lines : undefined }
  })

  return (
    <main className="sc">
      <a className="sc-map" href="/course">{t.toMap}</a>
      <h1>{t.title}</h1>
      <p className="sc-sub">{t.sub}</p>
      <nav className="sc-nav">
        {lessons.map(l => <a key={l.id} href={`#${l.id}`} className="press c-light">{l.n} · {l.key}</a>)}
      </nav>
      {lessons.map(l => (
        <section key={l.id} id={l.id} className="sc-lesson">
          <h2><span>{fill(t.lesson, { n: l.n })}</span> {fill(t.key, { key: l.key })}</h2>
          {l.lines ? (
            <ol>
              {l.lines.map(x => (
                <li key={x.id}>
                  <p>{x.say}</p>
                  <code dir="ltr">{fill(t.file, { dir: l.dir })}{x.id}.mp3</code>
                </li>
              ))}
            </ol>
          ) : <p className="sc-none">{t.none}</p>}
        </section>
      ))}
    </main>
  )
}
