'use client'
import { useState } from 'react'
import { figureSvg, makeQuestion, speech, textParts, type BankQuestion, type Choice, type Figure, type Question } from '@/lib/worlds/questions'

/** הגרלה קבועה, כדי שהשרת והדפדפן יציגו את אותם מספרים */
const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const isDrawn = (c: Choice): c is Figure => typeof c === 'object'

export function Drawing({ figure, size }: { figure: Figure; size?: 'answer' | 'step' }) {
  return <div className={size === 'answer' ? 'q-pic' : 'q-figure'} dangerouslySetInnerHTML={{ __html: figureSvg(figure, size) }} />
}
function Words({ text }: { text: string }) {
  return <>{textParts(text).map((p, i) => p.ltr ? <bdi key={i} dir="ltr">{p.s}</bdi> : p.s)}</>
}

/** שאלה אחת לצפייה ולניסיון */
export function Card({ source }: { source: BankQuestion }) {
  const [q, setQ] = useState<Question>(() => makeQuestion(source, seeded(Number(source.id.slice(-2)) * 7919)))
  const [tried, setTried] = useState<Choice[]>([])
  const done = tried.includes(q.answer)
  return (
    <article className="q-card">
      <div className="q-top">
        <span className="q-id" dir="ltr">{q.id}</span>
        <button type="button" className="press q-round" aria-label="הקראה" onClick={() => { speechSynthesis.cancel(); speechSynthesis.speak(speech(q.say || q.text)) }}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /></svg>
        </button>
      </div>
      <p className="q-text"><Words text={q.text} /></p>
      {q.figure && <Drawing figure={q.figure} />}
      <div className="q-answers">
        {q.choices.map((c, i) => (
          <button key={i} type="button" className="press q-ans" data-state={tried.includes(c) ? (c === q.answer ? 'yes' : 'no') : undefined}
            dir={isDrawn(c) || /[א-ת]/.test(`${c}${q.unit}`) ? undefined : 'ltr'} disabled={done || tried.includes(c)} onClick={() => setTried([...tried, c])}>
            {isDrawn(c) ? <Drawing figure={c} size="answer" /> : <>{c} {q.unit}</>}
          </button>
        ))}
      </div>
      {q.hint && <p className="q-hint">רמז: {q.hint}</p>}
      {q.explain && <ol className="q-steps">{q.explain.map((s, i) => <li key={i}><Words text={s.text} />{s.figure && <Drawing figure={s.figure} size="step" />}</li>)}</ol>}
      <button type="button" className="press c-light q-again" onClick={() => { setQ(makeQuestion(source)); setTried([]) }}>מספרים אחרים</button>
    </article>
  )
}
