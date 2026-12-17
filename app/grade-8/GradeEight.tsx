'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import chapters from './questions.json'

type Skill = typeof chapters[number]['skills'][number]
type Question = Skill['items'][number]
const progressKey = 'mathplatform-grade-eight-solved'
const progressEvent = 'mathplatform-grade-eight-progress'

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


function rich(value: string) {
  return value.split('$').map((part,i) => i%2 ? (
    <bdi key={i} dir="ltr">{part.split(/(\\frac\{[^}]+\}\{[^}]+\})/).map((chunk,j)=>{
      const match = chunk.match(/^\\frac\{([^}]+)\}\{([^}]+)\}$/)
      return match ? <span className="g8-frac" key={j}><span>{match[1]}</span><span>{match[2]}</span></span> : chunk
    })}</bdi>
  ) : part)
}

export default function GradeEight(){
  const [unit,setUnit] = useState(-1)
  const [group,setGroup] = useState(-1)
  const solved = useSyncExternalStore(subscribe, readProgress, () => '').split(',')
  const chapter = chapters[unit]
  const skill = chapter?.skills[group]
  function go(u:number,g = -1){
    setUnit(u)
    setGroup(g)
    window.scrollTo(0,0)
  }
  function completion(items:Question[]){
    return items.filter(q=>solved.includes(q.id)).length + ' מתוך ' + items.length + ' נפתרו'
  }
  return <main className="course grade-seven g8" dir="rtl">
    <div className="g7-wrap">
      <header className="g7-header">
        {!chapter ? <Link className="g7-back" href="/start?choose=1" aria-label="בחירת פרויקט">→</Link>
          : <button className="g7-back" aria-label={skill?'חזרה לפרק':'חזרה למפה'} onClick={()=>go(skill?unit:-1)}>→</button>}
        <span>מתמטיקה לכיתה ח׳</span>
      </header>
      {!chapter ? <>
        <h1>מפת הלימוד</h1>
        <ol className="g7-chapters">
          {chapters.map((c,i)=><li key={c.title}>
            <button className="g7-tile g7-chapter g7-active" onClick={()=>go(i)}>
              <span className="g7-letter">{'אבגדהוזחט'[i]}׳</span>
              <span><strong>{c.title}</strong><small>סבב {1+Math.floor(i/3)} · {completion(c.skills.flatMap(s=>s.items))}</small></span>
              <span aria-hidden="true">←</span>
            </button>
          </li>)}
        </ol>
      </> : !skill ? <>
        <h1>{chapter.title}</h1>
        <details className="g7-panel" open><summary>דגשים ודוגמה פתורה</summary><p>{rich(chapter.example)}</p></details>
        <ul className="g7-chapters">
          {chapter.skills.map((s,i)=><li key={s.title}>
            <button className="g7-tile g7-chapter g7-active" onClick={()=>go(unit,i)}>
              <span><strong>{s.title}</strong><small>{completion(s.items)}</small></span>
              <span aria-hidden="true">←</span>
            </button>
          </li>)}
        </ul>
      </> : <Practice key={group} skill={skill} onFinish={()=>go(unit)}
        onContinue={chapter.skills[group+1]?()=>go(unit,group+1):undefined} />}
    </div>
  </main>
}
function Practice({ skill, onFinish, onContinue }: {
  skill: Skill
  onFinish: () => void
  onContinue?: () => void
}) {
  const items = skill.items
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
          <button className="g7-tile" type="button" onClick={onFinish}>חזרה לפרק</button>
          <button className="g7-tile" type="button" onClick={() => setIndex(0)}>תרגול חוזר</button>
        </section>
      )}
    </>
  )
}

function Exercise({ question, advance }: { question: Question; advance: () => void }) {

  const [wrong,setWrong] = useState<string[]>([])
  const [step,setStep] = useState(0)
  const [hint,setHint] = useState(false)
  const correct = step > 0
  const {steps} = question
  function answer(value:string){
    if(value!==question.answer) return setWrong([...wrong,value])
    recordSolved(question.id)
    setStep(1)
  }
  return (
    <section className="g7-panel">
      <h2>{rich(question.prompt)}</h2>
      <div>
        <div className="g7-response">
          {!correct && <div className="g7-choices">
            {question.choices.map(value=><button type="button" key={value} className="g7-tile" disabled={wrong.includes(value)} onClick={()=>answer(value)}>
              <bdi dir={/[א-ת]/.test(value)?"rtl":"ltr"}>{value}</bdi>
            </button>)}
          </div>}
          <div aria-live="polite">
            {!correct && wrong.length>0 && <p className="g7-feedback">נסו שוב{wrong.length>1?' · כדאי לפתוח את הרמז':''}</p>}
            {correct && (
              <div className="g7-solution">
                <p>נכון · <bdi dir={/[א-ת]/.test(question.answer)?"rtl":"ltr"}>{question.answer}</bdi></p>
                <ol>{steps.slice(0, step).map(line => <li key={line}>{rich(line)}</li>)}</ol>
              </div>
            )}
          </div>
          {!correct && (
            <>
              <button type="button" className="g7-tile" aria-expanded={hint} onClick={() => setHint(!hint)}>רמז</button>
              {hint && <p className="g7-hint">{rich(question.hint)}</p>}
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
