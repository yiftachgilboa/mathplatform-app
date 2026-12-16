'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import CoordinateGrid from './CoordinateGrid'
import { chapters, formatPoint, questions, samePoint, skills, type Point, type Question } from './content'

type Skill = typeof skills[number]['id']
const progressKey = 'mathplatform-grade-seven-solved'
const progressEvent = 'mathplatform-grade-seven-progress'

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener)
  window.addEventListener(progressEvent, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(progressEvent, listener)
  }
}

function readProgress() {
  try {
    return localStorage.getItem(progressKey) ?? ''
  } catch {
    return ''
  }
}

function recordSolved(id: string) {
  const solved = new Set(readProgress().split(',').filter(Boolean))
  solved.add(id)
  try {
    localStorage.setItem(progressKey, [...solved].join(','))
    window.dispatchEvent(new Event(progressEvent))
  } catch {
    // Practice remains available when browser storage is disabled.
  }
}

export default function GradeSeven() {
  const [view, setView] = useState<'map' | 'chapter' | Skill>('map')
  const solved = useSyncExternalStore(subscribe, readProgress, () => '').split(',')
  const total = Object.values(questions).flat()
  const numSolved = total.filter(question => solved.includes(question.id)).length
  const skillIndex = skills.findIndex(skill => skill.id === view)
  const skill = skills[skillIndex]
  const nextSkill = skills[skillIndex + 1]?.id

  function go(next: typeof view) {
    setView(next)
    window.scrollTo(0, 0)
  }

  return (
    <main className="course grade-seven" dir="rtl">
      <div className="g7-wrap">
        <header className="g7-header">
          {view === 'map'
            ? <Link className="g7-back" href="/start?choose=1" aria-label="חזרה לבחירת פרויקט">→</Link>
            : <button className="g7-back" type="button" onClick={() => go(view === 'chapter' ? 'map' : 'chapter')} aria-label={view === 'chapter' ? 'חזרה למפת הפרקים' : 'חזרה לפרק א׳'}>→</button>}
          <span>מתמטיקה לכיתה ז׳</span>
        </header>
        {view === 'map' && (
          <>
            <h1>מפת הלימוד</h1>
            <ol className="g7-chapters">
              {chapters.map(([letter, name, months], i) => (
                <li key={letter}>
                  {i === 0 ? (
                    <button className="g7-tile g7-chapter g7-active" type="button" onClick={() => go('chapter')}>
                      <span className="g7-letter">{letter}׳</span>
                      <span><strong>{name}</strong><small>{months} · {numSolved} מתוך {total.length} נפתרו</small></span>
                      <span aria-hidden="true">←</span>
                    </button>
                  ) : (
                    <div className="g7-tile g7-chapter">
                      <span className="g7-letter">{letter}׳</span>
                      <span><strong>{name}</strong><small>{months} · בהכנה</small></span>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
        {view === 'chapter' && (
          <>
            <h1>פרק א׳ · מערכת צירים ברביע הראשון</h1>
            <details className="g7-panel" open>
              <summary>דגשים ודוגמה פתורה</summary>
              <div className="g7-example">
                <div>
                  <p>זוג שיעורים נכתב בסדר <bdi dir="ltr">(x, y)</bdi>.</p>
                  <p>מתחילים בראשית <bdi dir="ltr">(0, 0)</bdi>. קוראים את המרחק האופקי ואז את הגובה.</p>
                  <p>לדוגמה, כדי לסמן <bdi dir="ltr">(3, 2)</bdi>, מתקדמים 3 ימינה ו־2 למעלה.</p>
                </div>
                <CoordinateGrid correct={[3, 2]} />
              </div>
            </details>
            <ul className="g7-chapters">
              {skills.map(item => (
                <li key={item.id}>
                  <button type="button" className="g7-tile g7-chapter g7-active" onClick={() => go(item.id)}>
                    <span><strong>{item.title}</strong><small>{questions[item.id].filter(question => solved.includes(question.id)).length} מתוך {questions[item.id].length} נפתרו</small></span>
                    <span aria-hidden="true">←</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {skill && (
          <Practice key={skill.id} skill={skill} onFinish={() => go('chapter')} onContinue={nextSkill ? () => go(nextSkill) : undefined} />
        )}
      </div>
    </main>
  )
}

function Practice({ skill, onFinish, onContinue }: {
  skill: typeof skills[number]
  onFinish: () => void
  onContinue?: () => void
}) {
  const items = questions[skill.id]
  const [index, setIndex] = useState(0)

  function advance() {
    setIndex(index + 1)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <h1>{skill.title}</h1>
      {index < items.length ? (
        <>
          <p className="g7-counter">שאלה {index + 1} מתוך {items.length}</p>
          <Exercise key={items[index].id} question={items[index]} advance={advance} />
        </>
      ) : (
        <section className="g7-panel g7-finish">
          <h2>הגעתם לסוף המקבץ</h2>
          {onContinue && <button className="g7-tile g7-primary" type="button" onClick={onContinue}>למיומנות הבאה</button>}
          <button className="g7-tile" type="button" onClick={onFinish}>חזרה לפרק א׳</button>
          <button className="g7-tile" type="button" onClick={() => setIndex(0)}>תרגול חוזר</button>
        </section>
      )}
    </>
  )
}

function Exercise({ question, advance }: { question: Question; advance: () => void }) {
  const [attempt, setAttempt] = useState<Point>()
  const [wrong, setWrong] = useState<number[]>([])
  const [feedback, setFeedback] = useState('')
  const [hint, setHint] = useState(false)
  const [step, setStep] = useState(0)
  const correct = attempt !== undefined && samePoint(attempt, question.answer)
  const [x, y] = question.answer
  const steps = question.steps ?? [
    'השיעור האופקי הוא ' + x + '.',
    'השיעור האנכי הוא ' + y + '.',
  ]

  function answer(point: Point, choice?: number) {
    if (correct) return
    setAttempt(point)
    if (samePoint(point, question.answer)) {
      setFeedback('')
      setStep(1)
      recordSolved(question.id)
      return
    }
    if (choice !== undefined) {
      setWrong([...wrong, choice])
      setFeedback(question.feedback?.[choice] ?? '')
      return
    }
    const [px, py] = point
    setFeedback(px === x
      ? 'העמודה נכונה. בדקו את הגובה.'
      : py === y
        ? 'הגובה נכון. בדקו את העמודה.'
        : 'בדקו את מספר המשבצות מהראשית בכל אחד מהכיוונים.')
  }

  return (
    <section className="g7-panel">
      <h2>{question.prompt.split(/(\(\d+, \d+\))/).map((part, i) => i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part)}</h2>
      <div className="g7-exercise">
        <CoordinateGrid shown={question.shown} selected={attempt} correct={correct ? question.answer : undefined} onSelect={question.choices || correct ? undefined : answer} />
        <div className="g7-response">
          {question.choices && !correct && (
            <div className="g7-choices">
              {question.choices.map((point, i) => (
                <button key={formatPoint(point)} type="button" className="g7-tile" disabled={wrong.includes(i)} onClick={() => answer(point, i)}>
                  <bdi dir="ltr">{formatPoint(point)}</bdi>
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            {feedback && <p className="g7-feedback">{feedback}</p>}
            {correct && (
              <div className="g7-solution">
                <p>נכון · <bdi dir="ltr">{formatPoint(question.answer)}</bdi></p>
                <ol>{steps.slice(0, step).map(line => <li key={line}>{line}</li>)}</ol>
              </div>
            )}
          </div>
          {!correct && (
            <>
              <button type="button" className="g7-tile" aria-expanded={hint} onClick={() => setHint(!hint)}>רמז</button>
              {hint && <p className="g7-hint">{question.hint}</p>}
              <button type="button" className="g7-skip" onClick={advance}>דילוג לשאלה הבאה</button>
            </>
          )}
          {correct && (step < steps.length
            ? <button className="g7-tile g7-primary" type="button" onClick={() => setStep(step + 1)}>השלב הבא בהסבר</button>
            : <button className="g7-tile g7-primary" type="button" onClick={advance}>המשך</button>)}
        </div>
      </div>
    </section>
  )
}
