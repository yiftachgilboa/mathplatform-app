'use client'
import { useState } from 'react'
import type { BankQuestion } from '@/lib/worlds/questions'
import { Card } from './Card'

const LEVELS = ['צעד אחד ומספרים קלים', 'הרמה של הכיתה', 'שני צעדים או נתון מיותר']
export function Banks({ banks }: { banks: { topic: string; name: string; questions: BankQuestion[] }[] }) {
  const [tab, setTab] = useState(0)
  const bank = banks[tab]
  return (
    <main className="q-page">
      <h1 className="q-h1">מאגר השאלות</h1>
      <nav className="q-tabs">
        {banks.map((b, i) => (
          <button key={b.topic} type="button" className="press q-tab" data-topic={b.topic} aria-pressed={tab === i} onClick={() => setTab(i)}>{b.name}</button>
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
