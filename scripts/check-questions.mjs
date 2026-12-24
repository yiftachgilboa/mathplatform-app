// בודק מאגר השאלות של העולמות: public/practices/questions/<תחנה>.json (docs/worlds/README.md ← ״מאגר השאלות״)
//   node scripts/check-questions.mjs                 כל הקבצים
//   node scripts/check-questions.mjs g2-per-given    תחנה אחת
//   node scripts/check-questions.mjs --self-test     מקלקל שאלות בכוונה ומוודא שכל קלקול נתפס
// עובר על כל צירופי המספרים; מעל MAX_COMBOS על מדגם קבוע.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, join } from 'node:path'

const root = join(import.meta.dirname, '..'), dir = join(root, 'public', 'practices', 'questions')
const require = createRequire(import.meta.url)
const Q = require('../public/practices/kidodo-questions.js'), F = require('../public/practices/kidodo-figures.js')

const PER_LEVEL = 4, LEVELS = [1, 2, 3], MAX_COMBOS = 5000, MIN_COMBOS = 5
const MAX_TEXT = 92, MAX_HINT = 70, MAX_CHOICE = 14   // 3 שורות, 2 שורות ורוחב כפתור ב-360
// תחום המספרים: בתחנות של מספרים עד 1,000, ובפעולות ובמדידות עד 100
const RANGE = { 2: { num: 1000, other: 100 } }
const FIELDS = ['id', 'level', 'text', 'vars', 'let', 'where', 'choices', 'answer', 'wrong', 'unit', 'then', 'hint', 'figure']

const numbers = s => (String(s).match(/\d+/g) ?? []).map(Number)
const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i])

/* המיומנות של כל תחנה: פותרים מהשרטוט, בלי להסתכל על answer. תחנה חדשה מוסיפה כאן כלל */
const SKILLS = {
  'g2-line-fill': (b, _q, _v, bad) => {
    if (b.figure?.type !== 'line') return bad('צריך ישר מספרים')
    if (!same(numbers(b.answer), b.figure.ask)) bad(`התשובה ${b.answer} לא המספר שחסר על הישר (${b.figure.ask})`)
    const shown = F.labels(b.figure)
    for (const c of b.choices) for (const n of numbers(c)) if (shown.includes(n)) bad(`התשובה ${c} כבר כתובה על הישר`)
  },
  'g2-per-given': (b, q, v, bad) => {
    if (!['rect', 'poly'].includes(b.figure?.type)) return bad('צריך צורה עם אורכי צלעות')
    const p = F.sides(b.figure).reduce((s, x) => s + x.label, 0), right = q.then ? Q.calc(q.then, { ...v, p }) : p
    if (b.answer !== right) bad(`התשובה ${b.answer}, ולפי הצלעות בשרטוט ${right}`)
    if (!b.unit) bad('חסרה יחידת מידה')
    if (b.text.includes(b.unit === 'ס״מ' ? 'מטרים' : 'ס״מ')) bad('היחידה בטקסט שונה מהיחידה בתשובה')
  },
}

function checkQuestion(q, topic, max, min) {
  const found = new Set(), bad = m => found.add(m)
  if (!new RegExp(`^${topic}-\\d\\d$`).test(q.id ?? '')) bad('מזהה צריך להיות <תחנה>-NN')
  for (const k in q) if (!FIELDS.includes(k)) bad(`שדה לא מוכר: ${k}`)
  if (!LEVELS.includes(q.level)) bad('רמה לא מוכרת')
  if (!q.text) return [...found, 'חסר טקסט']
  if (!q.hint) bad('חסר רמז')
  else if (q.hint.length > MAX_HINT) bad(`רמז ארוך: ${q.hint.length} תווים`)
  if (/["']|\s-|-\s|[א-ת]-/.test(q.text + ' ' + q.hint)) bad('מרכאות או מקף לא עבריים')
  if (!q.choices && q.wrong?.length !== 2) bad('צריך שתי תשובות שגויות')
  const body = JSON.stringify({ ...q, vars: undefined })
  for (const k of Object.keys(q.vars ?? {})) if (!new RegExp(`\\b${k}\\b`).test(body.replace(/"\w+":/g, ''))) bad(`המשתנה ${k} לא בשימוש`)
  try {
    const size = Object.values(q.vars ?? {}).reduce((n, r) => n * (r.in?.length ?? r[1] - r[0] + 1), 1)
    let seed = 7
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const all = size > MAX_COMBOS ? Array.from({ length: MAX_COMBOS }, () => Q.draw(q, rnd)) : Q.combos(q)
    if (!all.length || !all[0]) return [...found, 'אין אף צירוף מספרים שמתאים לתנאים']
    if (q.vars && all.length < MIN_COMBOS) bad(`רק ${all.length} צירופי מספרים`)
    for (const v of all) {
      const b = Q.build(q, v), at = m => bad(`${m}   [${Object.entries(v).map(e => e.join('=')).join(' ')}]`)
      if (b.choices.length !== 3 || new Set(b.choices.map(String)).size !== 3) at(`לא שלוש תשובות שונות: ${b.choices.join(' | ')}`)
      if (!b.choices.includes(b.answer)) at('התשובה הנכונה לא בין האפשרויות')
      if (b.text.length > MAX_TEXT) at(`טקסט ארוך: ${b.text.length} תווים`)
      for (const c of b.choices) {
        if (`${c} ${b.unit}`.trim().length > MAX_CHOICE) at(`תשובה ארוכה: ${c} ${b.unit}`)
        if (typeof c === 'number' && (!Number.isInteger(c) || c < min || c > max)) at(`תשובה מחוץ לתחום: ${c}`)
        else for (const n of numbers(c)) if (n > max) at(`תשובה מחוץ לתחום: ${c}`)
      }
      for (const n of numbers(b.text)) if (n > max) at(`מספר מחוץ לתחום בטקסט: ${n}`)
      if (b.figure) {
        const f = b.figure
        for (const p of F.problems(f)) at(p)
        for (const n of f.type === 'line' ? [f.from, f.to] : F.sides(f).map(s => s.label)) if (!Number.isInteger(n) || n < 0 || n > max) at(`מספר מחוץ לתחום בשרטוט: ${n}`)
        if (/NaN|undefined/.test(F.svg(f))) at('השרטוט לא מצטייר')
      }
      SKILLS[topic]?.(b, q, v, at)
      if (found.size > 40) break
    }
  } catch (e) { bad(e.message) }
  return [...found]
}

function checkBank(bank, name, seen) {
  const out = [], { topic, questions = [] } = bank
  const grade = Number(topic?.match(/^g([1-6])-/)?.[1]), file = join(root, 'content', 'worlds', `g${grade}.json`)
  const station = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).stations.find(s => s.id === topic)
  if (topic !== name) out.push(`השדה topic (${topic}) שונה משם הקובץ`)
  if (!station) return [...out, `אין תחנה ${topic} ב-content/worlds`]
  if (!station.games?.includes('wordduel')) out.push('לתחנה אין wordduel ב-games, ולכן הקרב לא נפתח')
  if (!RANGE[grade]) return [...out, `אין תחום מספרים לכיתה ${grade} (RANGE)`]
  if (!SKILLS[topic]) out.push('אין כלל שבודק את המיומנות של התחנה (SKILLS)')
  for (const l of LEVELS) { const n = questions.filter(q => q.level === l).length; if (n !== PER_LEVEL) out.push(`רמה ${l}: ${n} שאלות במקום ${PER_LEVEL}`) }
  const max = station.domain === 'num' ? RANGE[grade].num : RANGE[grade].other, min = station.domain === 'num' ? 0 : 1
  for (const q of questions) {
    for (const k of [q.id, q.text]) { if (seen.has(k)) out.push(`${q.id}: חוזר פעמיים: ${k}`); seen.add(k) }
    const p = checkQuestion(q, topic, max, min)
    for (const m of p.slice(0, 4)) out.push(`${q.id}: ${m}`)
    if (p.length > 4) out.push(`${q.id}: ועוד ${p.length - 4}`)
  }
  return out
}

const load = name => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'))

if (process.argv.includes('--self-test')) {
  const change = (topic, n, edit) => { const b = load(topic); edit(b.questions[n - 1], b); return checkBank(b, topic, new Set()) }
  const L = 'g2-line-fill', P = 'g2-per-given'
  const CASES = [
    ['תשובה שגויה על הישר', L, 2, q => { q.answer = 's+20'; q.wrong = ['s+21', 's+40'] }, /לא המספר שחסר/],
    ['תשובה שגויה בהיקף', P, 5, q => { q.answer = '2*a+b+1' }, /לפי הצלעות/],
    ['שכחו צעד שני', P, 11, q => { q.answer = '3*(a+b)' }, /לפי הצלעות/],
    ['שתי תשובות זהות בחלק מהמספרים', P, 4, q => { q.where = q.where.slice(1) }, /שלוש תשובות שונות/],
    ['תשובה שאינה שלמה', P, 2, q => { q.wrong[0] = '(a+b)/2' }, /מחוץ לתחום/],
    ['תשובה שלילית', P, 2, q => { q.wrong[0] = 'b-a' }, /מחוץ לתחום/],
    ['מספר גדול מ-1,000', L, 3, q => { q.vars.a = [0, 9] }, /מחוץ לתחום/],
    ['היקף גדול מ-100', P, 8, q => { q.where = []; q.vars.d = [21, 60] }, /מחוץ לתחום/],
    ['התשובה כתובה על הישר', L, 2, q => { q.figure.labels.push('s+30') }, /כתובה על הישר/],
    ['תשובה שגויה שכבר על הישר', L, 2, q => { q.wrong[0] = 's+20' }, /כבר כתובה/],
    ['מספר חסר בין שנתות', L, 2, q => { q.figure.ask = ['s+35'] }, /לא על שנתה/],
    ['ישר שלא מתחלק', L, 2, q => { q.figure.to = 's+65' }, /לא מתחלק/],
    ['משולש שלא קיים', P, 1, q => { q.where = []; q.vars.c = [12, 14] }, /אין מצולע/],
    ['אורכים שעולים זה על זה', P, 9, q => { q.vars.y = [1, 2] }, /צפופים/],
    ['טקסט ארוך', P, 1, q => { q.text += ' ' + q.text }, /טקסט ארוך/],
    ['יחידה לא תואמת', P, 3, q => { q.unit = 'מטרים' }, /היחידה בטקסט/],
    ['מזהה שחוזר', P, 2, q => { q.id = `${P}-01` }, /חוזר פעמיים/],
    ['משתנה בלי ערך', P, 1, q => { q.text += '{z}' }, /לא מוכר/],
    ['משתנה מיותר', P, 1, q => { q.vars.z = [1, 2] }, /לא בשימוש/],
    ['חסר רמז', P, 1, q => { delete q.hint }, /חסר רמז/],
    ['מרכאות אנגליות', P, 1, q => { q.text = q.text.replace('״', '"') }, /לא עבריים/],
    ['רמה עם 3 שאלות', P, 1, (q, b) => { b.questions.shift() }, /במקום 4/],
    ['תחנה שלא קיימת', P, 1, (q, b) => { b.topic = 'g2-nope' }, /אין תחנה/],
  ]
  let missed = 0
  for (const [name, topic, n, edit, expect] of CASES) {
    const hit = change(topic, n, edit).find(m => expect.test(m))
    if (!hit) missed++
    console.log(`${hit ? 'נתפס ' : 'לא נתפס'}  ${name}${hit ? `  ←  ${hit}` : ''}`)
  }
  console.log(`\n${CASES.length - missed} מתוך ${CASES.length} קלקולים נתפסו`)
  process.exit(missed ? 1 : 0)
}

const only = process.argv.slice(2).filter(a => !a.startsWith('--'))
const names = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => basename(f, '.json')).filter(n => !only.length || only.includes(n))
if (!names.length) { console.error('לא נמצא מאגר'); process.exit(1) }
const seen = new Set()
let failed = false
for (const name of names) {
  const bank = load(name), out = checkBank(bank, name, seen)
  if (out.length) failed = true
  console.log(out.length ? `✗ ${name}\n  ${out.join('\n  ')}` : `✓ ${name}: ${bank.questions.length} שאלות`)
}
// תחנה עם קרב ובלי מאגר: הקרב נפתח וחוזר מיד לאזור
for (const f of readdirSync(join(root, 'content', 'worlds')).filter(f => /^g\d\.json$/.test(f)))
  for (const s of JSON.parse(readFileSync(join(root, 'content', 'worlds', f), 'utf8')).stations)
    if (s.games?.includes('wordduel') && !existsSync(join(dir, `${s.id}.json`))) { failed = true; console.log(`✗ ${s.id}: יש wordduel ב-games ואין מאגר שאלות`) }
process.exitCode = failed ? 1 : 0
