'use client';

import { exerciseStatus, sectionsFor, worksheetScore } from './answers.js';
import { highlights } from './highlights.js';
import { useEffect, useRef, useState } from 'react';
import '../../course/course.css';
import './styles.css';

import worksheet0 from './content/angle-bisectors.json';
import worksheet1 from './content/internal-external-bisectors.json';
import worksheet2 from './content/quadratic-parameters.json';

const worksheets = [worksheet0, worksheet1, worksheet2]
  .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
const progressKey = 'kidodo.worksheets.progress.v2';
const legacyProgressKey = 'kidodo.worksheets.progress.v1';
const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'long', timeZone: 'UTC' });

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    const legacy = JSON.parse(localStorage.getItem(legacyProgressKey)) ?? {};
    return Object.fromEntries(worksheets.map(sheet => [sheet.id, Object.fromEntries(
      sheet.exercises.filter(exercise => Array.isArray(legacy[sheet.id]) && legacy[sheet.id].includes(exercise.number))
        .map(exercise => [exercise.number, sectionsFor(sheet, exercise).map(() => ({ done: true, helped: true }))])
    )]));
  } catch {
    return {};
  }
}

function routeFor(sheet, exercise) {
  return '#' + (sheet ? '/' + sheet.id + (exercise ? '/' + exercise.number : '') : '');
}

function useRoute() {
  const [hash, setHash] = useState('');
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    update();
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return hash.slice(2).split('/');
}

function MathText({ text }) {
  return text.split('|').map((part, index) =>
    index % 2 ? <bdi dir="ltr" className="formula" key={index}>{part}</bdi> : part);
}

function Diagram({ diagram, active = [], title }) {
  const selected = new Set(active);
  return <svg className="diagram" viewBox="0 0 320 200" role="img" aria-label={title} dir="ltr">
    {diagram.edges.map(edge => {
      const [[x1, y1], [x2, y2]] = [...edge].map(point => diagram.points[point]);
      return <line key={edge} {...{ x1, y1, x2, y2 }} className={selected.has(edge) ? 'highlight' : ''} />;
    })}
    {diagram.right && <path d={`M ${diagram.right[0] - 11},${diagram.right[1]} v -11 h 11`} />}
    {Object.entries(diagram.points).map(([label, [x, y]]) =>
      <text key={label} x={x} y={y + (y > 130 ? 19 : -8)} textAnchor="middle">{label}</text>)}
    {diagram.marks?.map(([label, x, y]) => <text key={label} className="angle-label" x={x} y={y}>{label}</text>)}
  </svg>;
}

function RuleIllustration({ variant }) {
  if (!variant) return null;
  const example = {
    points: { A: [95, 26], B: [33, 161], C: [285, 161], D: [131, 161] },
    edges: ['AB', 'AC', 'AD', 'BD', 'DC']
  };
  if (variant === 'area') {
    example.edges = ['AB', 'AC', 'AD', 'BD', 'DC'];
    example.points.A = [131, 26];
    example.right = [131, 161];
  }
  return <Diagram diagram={example} active={variant === 'area' ? ['BD', 'DC'] : ['AD']}
    title={variant === 'area' ? 'שני משולשים בעלי גובה משותף' : 'חוצה זווית מקודקוד A אל נקודה D'} />;
}

function Rules({ sheet, current, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const isHighlights = current === 'highlights';
  const isOverview = isHighlights || current === 'all';
  const notes = highlights[sheet.id];
  const entries = isOverview ? Object.entries(sheet.rules) : [[current, sheet.rules[current]]];
  const title = isHighlights ? 'דגשים' : isOverview ? 'דף נוסחאות ומשפטים' : entries[0][1][0];
  return <dialog ref={dialog} className="rules" aria-labelledby="rules-title" onClose={onClose}>
    <div className="row spread">
      <h2 id="rules-title">{title}</h2>
      <button onClick={() => dialog.current.close()} aria-label="סגירה">✕</button>
    </div>
    {isHighlights && notes?.tips.length > 0 && <ul className="study-tips">
      {notes.tips.map(tip => <li key={tip}><MathText text={tip} /></li>)}
    </ul>}
    {entries.map(([id, [name, description, formula, illustration]]) => <section key={id}>
      {isOverview && <h3>{name}</h3>}
      <p>{description}</p>
      {formula && <p><MathText text={formula} /></p>}
      {isHighlights && notes?.examples[id] && <p className="rule-example">
        <strong>דוגמה</strong> <MathText text={notes.examples[id]} />
      </p>}
      {!isOverview && <RuleIllustration variant={illustration} />}
    </section>)}
  </dialog>;
}

function Celebration() {
  return <div className="burst" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => {
    const angle = i * Math.PI / 9;
    return <i key={i} style={{
      '--x': `${Math.cos(angle) * (66 + i % 4 * 14)}px`,
      '--y': `${Math.sin(angle) * (66 + i % 4 * 14)}px`,
      background: ['#ffd565', '#6ed2b1', '#b29ee8'][i % 3]
    }} />;
  })}</div>;
}

function Exercise({ sheet, exercise, section, part, result, status, onAnswer, onHelp, onRetry, onNext, nextLabel }) {
  const complete = !!result.done;
  const wrong = result.wrong ?? [];
  const rotation = (exercise.number + part) % 3;
  const options = section.options?.map((_, index) => (rotation + index) % 3);
  const [mode, setMode] = useState('');
  const [revealed, setRevealed] = useState(0);
  const [focus, setFocus] = useState(-1);
  const [rule, setRule] = useState('');
  const [celebrate, setCelebrate] = useState(false);
  const active = mode === 'solution' ? section.steps[focus]?.[3] : [];
  function reveal(count) {
    setMode('solution');
    setRevealed(count);
    setFocus(count - 1);
  }
  return <>
    <div className="row spread chapter">
      <a className="press c-light" href={routeFor(sheet)}>כל התרגילים</a>
      <button onClick={() => { onHelp(); setRule('all'); }}>דף נוסחאות</button>
    </div>
    <div className="practice">
      <section className="surface question">
        <h2>תרגיל {exercise.number}</h2>
        {exercise.prompt.map(line => {
          const label = ['א.', 'ב.', 'ג.'][part];
          return !/^[א-ג]\. /.test(line) || line.startsWith(label)
            ? <p key={line}><MathText text={line} /></p> : null;
        })}
        {options && <div className="answer-options" role="group" aria-label="בחירת תשובה">
          {options.map(index => <button key={index}
            className={complete && index === 0 ? 'answer-correct' : wrong.includes(index) ? 'answer-wrong' : ''}
            disabled={complete || wrong.includes(index)} onClick={() => {
              onAnswer(index);
              if (index === 0 && !result.helped && !wrong.length) setCelebrate(true);
            }}>
            <MathText text={section.options[index]} />
            {complete && index === 0 && <span aria-label="תשובה נכונה"> ✓</span>}
          </button>)}
        </div>}
        {options && (complete || wrong.length > 0) && <p role="status" className="answer-feedback">
          {complete ? 'תשובה נכונה!' : 'נסו שוב.'}
        </p>}
        <div className="row practice-actions">
          <button aria-pressed={mode === 'think'} onClick={() => setMode('think')}>לחשוב</button>
          <button aria-pressed={mode === 'hint'} onClick={() => { onHelp(); setMode('hint'); }}>רמז</button>
          <button aria-pressed={mode === 'solution'} onClick={() => { onHelp(); reveal(Math.max(revealed, 1)); }}>הסבר</button>
        </div>
        {mode === 'think' && <textarea aria-label="מקום לטיוטה" autoFocus placeholder="מה נתון? מה צריך למצוא או להוכיח?" />}
        {mode === 'hint' && <p className="hint"><MathText text={exercise.hint} /></p>}
      </section>
      {exercise.diagram && <section className="surface figure">
        <Diagram diagram={exercise.diagram} active={active} title={`שרטוט גאומטרי לתרגיל ${exercise.number}`} />
      </section>}
    </div>
    {mode === 'solution' && <section className="surface solution">
      <h2>{section.proof ? 'הוכחה' : 'פתרון'}</h2>
      <table>
        <thead><tr><th scope="col">טענה</th><th scope="col">נימוק</th></tr></thead>
        <tbody>{section.steps.slice(0, revealed).map(([claim, reason, theorem], i) =>
          <tr key={i} className={i === focus ? 'focused' : ''}>
            <td>{exercise.diagram
              ? <button className="claim" aria-pressed={i === focus} onClick={() => setFocus(i)}><MathText text={claim} /></button>
              : <MathText text={claim} />}</td>
            <td><MathText text={reason} /> {theorem && <button className="theorem" onClick={() => setRule(theorem)}>{sheet.rules[theorem][0]}</button>}</td>
          </tr>)}</tbody>
      </table>
      {revealed < section.steps.length && <div className="row practice-actions">
        <button onClick={() => reveal(revealed + 1)}>השלב הבא</button>
        <button onClick={() => reveal(section.steps.length)}>פתרון מלא</button>
      </div>}
    </section>}
    <div className="row spread chapter">
      <div className="completion row">
        {!options && <button className="done" disabled={complete} onClick={() => onAnswer(0)}>
          {complete ? 'סעיף הושלם' : 'סיימתי את ההוכחה'}
        </button>}
        {status === 'independent' && <span className="independent">✓ פתרת עצמאית</span>}
        {status === 'retry' && <button className="retry" onClick={onRetry}>↻ כדאי לפתור שוב</button>}
        {celebrate && <Celebration />}
      </div>
      {complete && <button className="press c-primary next" onClick={onNext}>{nextLabel}</button>}
    </div>
    {rule && <Rules sheet={sheet} current={rule} onClose={() => setRule('')} />}
  </>;
}

function WorksheetProgress({ score }) {
  return <div className="row worksheet-progress" aria-live="polite">
    <span>{score.finished} מתוך {score.total} סעיפים הושלמו</span>
    {score.finished === score.total
      ? <strong>ציון סופי: {score.percent}%</strong>
      : <span>{score.independent} נפתרו עצמאית</span>}
  </div>;
}

export default function Worksheets() {
  const [sheetId, exerciseNumber, sectionNumber] = useRoute();
  const [retryVersion, setRetryVersion] = useState(0);
  const [progress, setProgress] = useState({});
  const [openHighlightsFor, setOpenHighlightsFor] = useState('');
  const sheet = worksheets.find(item => item.id === sheetId);
  const exercise = sheet?.exercises.find(item => String(item.number) === exerciseNumber);
  const resultsFor = item => progress[item.id] ?? {};
  const score = sheet ? worksheetScore(sheet, resultsFor(sheet)) : null;
  const sections = exercise ? sectionsFor(sheet, exercise) : [];
  const attempt = exercise ? resultsFor(sheet)[exercise.number] ?? [] : [];
  const firstPending = sections.findIndex((_, index) => !attempt[index]?.done);
  const requestedPart = Number(sectionNumber) - 1;
  const part = sections[requestedPart] ? requestedPart : Math.max(firstPending, 0);
  const result = attempt[part] ?? {};
  const status = exercise ? exerciseStatus(sections, attempt) : '';
  const next = exercise && sheet.exercises[sheet.exercises.indexOf(exercise) + 1];
  const sectionRoute = index => routeFor(sheet, exercise) + '/' + (index + 1);

  useEffect(() => {
    setProgress(readProgress());
    const sync = event => { if (event.key === progressKey) setProgress(readProgress()); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [sheetId, exerciseNumber, sectionNumber]);
  useEffect(() => { setOpenHighlightsFor(''); }, [sheetId, exerciseNumber, sectionNumber]);

  function saveAttempt(change) {
    const updated = { ...progress, ...readProgress() };
    const worksheet = updated[sheet.id] ?? {};
    const previous = worksheet[exercise.number] ?? [];
    updated[sheet.id] = { ...worksheet, [exercise.number]: change(previous) };
    try { localStorage.setItem(progressKey, JSON.stringify(updated)); } catch { /* Keep progress for this visit. */ }
    setProgress(updated);
  }
  function updateSection(change) {
    saveAttempt(previous => {
      const updated = [...previous];
      const current = updated[part] ?? {};
      if (!current.done) updated[part] = change(current);
      return updated;
    });
  }
  function answer(index) {
    updateSection(current => index === 0
      ? { ...current, done: true }
      : { ...current, wrong: [...new Set([...(current.wrong ?? []), index])] });
    // Keep the completed section displayed until the learner chooses to continue.
    if (!sectionNumber) {
      history.replaceState(null, '', sectionRoute(part));
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  }
  function markHelpUsed() {
    if (exercise && !result.done) updateSection(current => ({ ...current, helped: true }));
  }
  function retry() {
    saveAttempt(() => []);
    history.replaceState(null, '', sectionRoute(0));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    setRetryVersion(version => version + 1);
  }
  function advance() {
    const pending = sections.findIndex((_, index) => !attempt[index]?.done);
    location.hash = pending >= 0 ? sectionRoute(pending) : routeFor(sheet, next);
  }
  function randomExercise() {
    const choices = sheet.exercises.filter(item => item !== exercise);
    const random = choices[Math.floor(Math.random() * choices.length)] ?? sheet.exercises[0];
    location.hash = routeFor(sheet, random);
  }
  return <div className="course worksheet-app" dir="rtl"><main>
    <header className="c-header worksheet-header">
      <a className="press c-light bagrut-back" href="/bagrut" aria-label="חזרה לבחירת מסלול" title="חזרה לבחירת מסלול">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </a>
      <img className="worksheet-logo" src="/course/blocki-logo.svg" alt="blocki" />
    </header>
    <section className="worksheet-title">
      <div>
        <h1>{sheet ? sheet.topic : 'דפי עבודה'}</h1>
        {sheet && <div className="row hero-actions">
          <a className="press c-light" href={routeFor()}>כל דפי העבודה</a>
          <button className="press c-light" onClick={() => { markHelpUsed(); setOpenHighlightsFor(sheet.id); }}>דגשים</button>
          <button className="press c-light" onClick={randomExercise} aria-label="תרגיל אקראי" title="תרגיל אקראי">⚄</button>
        </div>}
      </div>
    </section>
    {!sheet && <div className="sheet-list">
      {sheetId && <p role="status">דף העבודה המבוקש לא נמצא.</p>}
      {worksheets.map(item => <a className="surface worksheet-card" href={routeFor(item)} key={item.id}>
        <span className="eyebrow">{item.subject}</span>
        <h2>{item.topic}</h2>
        <p><time dateTime={item.uploadedAt}>{dateFormat.format(new Date(item.uploadedAt))}</time> · {item.exercises.length} תרגילים</p>
        <div className="row">
          <WorksheetProgress score={worksheetScore(item, resultsFor(item))} />
        </div>
      </a>)}
    </div>}
    {sheet && !exercise && <section className="surface chapter selection">
      <div className="row spread"><h2>בחירת תרגיל</h2><WorksheetProgress score={score} /></div>
      {exerciseNumber && <p role="status">התרגיל המבוקש לא נמצא בדף הזה.</p>}
      <div className="exercise-links">{sheet.exercises.map(item => {
        const badge = exerciseStatus(sectionsFor(sheet, item), resultsFor(sheet)[item.number] ?? []);
        return <a href={routeFor(sheet, item)} key={item.number}>
          <bdi>{item.number}</bdi>
          {badge === 'independent' && <span className="independent" aria-label="פתרון עצמאי">✓</span>}
          {badge === 'retry' && <span className="retry" aria-label="כדאי לפתור שוב" title="כדאי לפתור שוב">↻</span>}
        </a>;
      })}</div>
    </section>}
    {exercise && <>
      <div className="row spread chapter">
        <WorksheetProgress score={score} />
        {sections.length > 1 && <nav className="row section-links" aria-label="סעיפי התרגיל">
          {sections.map((_, index) => <a key={index} href={sectionRoute(index)} aria-current={index === part ? 'step' : undefined}>
            סעיף {['א׳', 'ב׳', 'ג׳'][index]}{attempt[index]?.done ? ' ✓' : ''}
          </a>)}
        </nav>}
      </div>
      <Exercise key={sheet.id + '/' + exercise.number + '/' + part + '/' + retryVersion}
        sheet={sheet} exercise={exercise} section={sections[part]} part={part} result={result} status={status}
        onAnswer={answer} onHelp={markHelpUsed} onRetry={retry} onNext={advance}
        nextLabel={sections.some((_, index) => !attempt[index]?.done) ? 'לסעיף הבא ←' : next ? 'לתרגיל הבא ←' : 'לסיכום הדף'} />
    </>}
    {sheet && openHighlightsFor === sheet.id && <Rules sheet={sheet} current="highlights"
      onClose={() => setOpenHighlightsFor('')} />}
  </main></div>;
}

