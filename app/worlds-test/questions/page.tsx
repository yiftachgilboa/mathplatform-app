'use client'
import { useState } from 'react'
import { figureSvg, makeQuestion, speech, type BankQuestion, type Figure, type Question } from '@/lib/worlds/questions'
import { getWorld } from '@/lib/worlds/content'
import fill from '@/public/practices/questions/g2-line-fill.json'
import given from '@/public/practices/questions/g2-per-given.json'
import './questions.css'

/** זמני: כל השאלות והשרטוטים של מ4 לצפייה ולניסיון. בלי כניסה ובלי שמירה. להסיר לפני השקה. */
const BANKS = [fill, given] as { topic: string; questions: BankQuestion[] }[]
const LEVELS = ['צעד אחד ומספרים קלים', 'הרמה של הכיתה', 'שני צעדים או נתון מיותר']
const FIGURES: { name: string; list: Figure[] }[] = [
  { name: 'ישר מספרים', list: [
    { type: 'line', from: 37, to: 44, step: 1, ask: [41] },
    { type: 'line', from: 500, to: 1000, step: 100, ask: [800] },
    { type: 'line', from: 20, to: 45, step: 5, ask: [30, 40], labels: [20, 25, 35] },
  ] },
  { name: 'מלבן, וגם מלבן עם פינה חתוכה', list: [
    { type: 'rect', w: 8, h: 3, unit: 'ס״מ' },
    { type: 'rect', w: 20, h: 5, unit: 'מטרים' },
    { type: 'rect', w: 11, h: 8, cut: [4, 3], unit: 'מטרים' },
  ] },
  { name: 'מצולע לפי אורכי הצלעות', list: [
    { type: 'poly', sides: [5, 6, 8], unit: 'ס״מ' },
    { type: 'poly', sides: [12, 17, 15, 24], unit: 'מטרים' },
    { type: 'poly', sides: [4, 5, 6, 5, 7], unit: 'מטרים' },
  ] },
]
const nameOf = (topic: string) => getWorld(2)!.stations.find(s => s.id === topic)!.name
/** הגרלה קבועה, כדי שהשרת והדפדפן יציגו את אותם מספרים */
const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647

export default function QuestionsTestPage() {
  const [tab, setTab] = useState(0)
  const bank = BANKS[tab]
  return (
    <main className="q-page">
      <h1 className="q-h1">השאלות והשרטוטים הראשונים</h1>
      <nav className="q-tabs">
        {[...BANKS.map(b => nameOf(b.topic)), 'שרטוטים'].map((t, i) => (
          <button key={t} type="button" className="press q-tab" aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>
        ))}
      </nav>
      {bank ? LEVELS.map((about, l) => (
        <section key={bank.topic + l}>
          <h2 className="q-h2">רמה {l + 1}: {about}</h2>
          <div className="q-grid">{bank.questions.filter(q => q.level === l + 1).map(q => <Card key={q.id} source={q} />)}</div>
        </section>
      )) : FIGURES.map(g => (
        <section key={g.name}>
          <h2 className="q-h2">{g.name}</h2>
          <div className="q-grid">{g.list.map((f, i) => <div key={i} className="q-card"><Drawing figure={f} /></div>)}</div>
        </section>
      ))}
    </main>
  )
}

function Drawing({ figure }: { figure: Figure }) {
  return <div className="q-figure" dangerouslySetInnerHTML={{ __html: figureSvg(figure) }} />
}

function Card({ source }: { source: BankQuestion }) {
  const [q, setQ] = useState<Question>(() => makeQuestion(source, seeded(Number(source.id.slice(-2)) * 7919)))
  const [tried, setTried] = useState<(string | number)[]>([])
  const done = tried.includes(q.answer)
  return (
    <article className="q-card">
      <div className="q-top">
        <span className="q-id" dir="ltr">{q.id}</span>
        <button type="button" className="press q-round" aria-label="הקראה" onClick={() => { speechSynthesis.cancel(); speechSynthesis.speak(speech(q.text)) }}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /></svg>
        </button>
      </div>
      <p className="q-text">{q.text}</p>
      {q.figure && <Drawing figure={q.figure} />}
      <div className="q-answers">
        {q.choices.map(c => (
          <button key={c} type="button" className="press q-ans" data-state={tried.includes(c) ? (c === q.answer ? 'yes' : 'no') : undefined}
            disabled={done || tried.includes(c)} onClick={() => setTried([...tried, c])}>{c} {q.unit}</button>
        ))}
      </div>
      <p className="q-hint">רמז: {q.hint}</p>
      <button type="button" className="press c-light q-again" onClick={() => { setQ(makeQuestion(source)); setTried([]) }}>מספרים אחרים</button>
    </article>
  )
}
