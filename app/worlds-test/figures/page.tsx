import type { Metadata } from 'next'
import type { BankQuestion, Figure } from '@/lib/worlds/questions'
import list from '@/content/worlds/figure-examples.json'
import bank from '@/public/practices/questions/_examples.json'
import { Card, Drawing } from '../questions/Card'
import '../questions/questions.css'

export const metadata: Metadata = { title: 'שרטוטים' }

/** זמני: כל סוגי השרטוטים של כיתה ב׳, ושאלה לדוגמה לכל סוג. בלי כניסה ובלי שמירה. להסיר לפני השקה. השדות: docs/worlds/figures.md */
type Example = { type: string; name: string; sizes: Figure[]; more: Figure[]; answers: Figure[] }
type Written = BankQuestion & { figure?: Figure; answer: unknown }
const typeOf = (q: Written) => q.figure?.type ?? (q.answer as Figure).type

export default function FiguresTestPage() {
  const questions = bank.questions as unknown as Written[]
  return (
    <main className="q-page">
      <h1 className="q-h1">השרטוטים של כיתה ב׳</h1>
      {(list as unknown as Example[]).map(g => (
        <section key={g.type} id={g.type}>
          <h2 className="q-h2">{g.name} <span className="q-id" dir="ltr">{g.type}</span></h2>
          <div className="q-grid">{[...g.sizes, ...g.more].map((f, i) => <div key={i} className="q-card"><Drawing figure={f} /></div>)}</div>
          {g.answers.length > 0 && <>
            <h3 className="q-h3">בגודל של תשובה</h3>
            <div className="q-small">{g.answers.map((f, i) => <div key={i} className="q-chip"><Drawing figure={f} size="answer" /></div>)}</div>
          </>}
          {questions.some(q => typeOf(q) === g.type) && <>
            <h3 className="q-h3">בתוך שאלה</h3>
            <div className="q-grid">{questions.filter(q => typeOf(q) === g.type).map(q => <Card key={q.id} source={q} />)}</div>
          </>}
        </section>
      ))}
    </main>
  )
}
