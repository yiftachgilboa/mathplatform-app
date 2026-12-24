'use client'
import { useState } from 'react'
import type { BankQuestion } from '@/lib/worlds/questions'
import { getWorld } from '@/lib/worlds/content'
import fill from '@/public/practices/questions/g2-line-fill.json'
import given from '@/public/practices/questions/g2-per-given.json'
import { Card } from './Card'
import './questions.css'

/** זמני: כל השאלות של מ4 לצפייה ולניסיון. השרטוטים: /worlds-test/figures. בלי כניסה ובלי שמירה. להסיר לפני השקה. */
const BANKS = [fill, given] as { topic: string; questions: BankQuestion[] }[]
const LEVELS = ['צעד אחד ומספרים קלים', 'הרמה של הכיתה', 'שני צעדים או נתון מיותר']
const nameOf = (topic: string) => getWorld(2)!.stations.find(s => s.id === topic)!.name
export default function QuestionsTestPage() {
  const [tab, setTab] = useState(0)
  const bank = BANKS[tab]
  return (
    <main className="q-page">
      <h1 className="q-h1">השאלות הראשונות</h1>
      <nav className="q-tabs">
        {BANKS.map(b => nameOf(b.topic)).map((t, i) => (
          <button key={t} type="button" className="press q-tab" aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>
        ))}
      </nav>
      {LEVELS.map((about, l) => (
        <section key={bank.topic + l}>
          <h2 className="q-h2">רמה {l + 1}: {about}</h2>
          <div className="q-grid">{bank.questions.filter(q => q.level === l + 1).map(q => <Card key={q.id} source={q} />)}</div>
        </section>
      ))}
    </main>
  )
}
