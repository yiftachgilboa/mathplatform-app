// בודק מאגר השאלות של העולמות: public/practices/questions/<תחנה>.json (docs/worlds/README.md ← ״מאגר השאלות״)
//   node scripts/check-questions.mjs                 כל הקבצים
//   node scripts/check-questions.mjs g2-per-given    תחנה אחת
//   node scripts/check-questions.mjs --places g3-x   כמה פעמים הנכונה היא הקטנה, האמצעית והגדולה
//   node scripts/check-questions.mjs --self-test g3-  רק הקלקולים של תחנות שהמזהה שלהן מתחיל כך
//   node scripts/check-questions.mjs --self-test     מקלקל שאלות ושרטוטים בכוונה ומוודא שכל קלקול נתפס
// _examples.json: שאלה לדוגמה לכל סוג שרטוט (docs/worlds/figures.md). נבדק כמו השאר, בלי תחנה ובלי 4 לכל רמה.
// עובר על כל צירופי המספרים; מעל MAX_COMBOS על מדגם קבוע.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, join } from 'node:path'
import { SKILLS as STATIONS } from './question-skills.mjs'
import { CASES as CASES_G3, SKILLS as STATIONS_G3 } from './question-skills-g3.mjs'

const root = join(import.meta.dirname, '..'), dir = join(root, 'public', 'practices', 'questions')
const require = createRequire(import.meta.url)
const Q = require('../public/practices/kidodo-questions.js'), F = require('../public/practices/kidodo-figures.js')

const PER_LEVEL = 4, LEVELS = [1, 2, 3], MAX_COMBOS = 5000, MIN_COMBOS = 5
const MAX_TEXT = 92, MAX_HINT = 70, MAX_STEP = 62, MAX_CHOICE = 14   // 3 שורות, 2 שורות, 2 שורות ורוחב כפתור ב-360
const MAX_WORDS = 30, MAX_WORD = 9   // תשובה במילים בלבד נשברת לשורות בתוך הכפתור
// תחום המספרים. כיתה ב׳: בתחנות של מספרים עד 1,000, ובפעולות ובמדידות עד 100. כיתה ג׳: עד 10,000 בכל התחומים
const RANGE = { 2: { num: 1000, other: 100 }, 3: { num: 10000, other: 10000 } }
// כללים שנוספו אחרי הביקורת של כיתה ב׳, ונבדקים מכיתה ג׳
const STRICT_FROM = 3, MIN_PLACE = .2, MIN_NUMERIC = 5, BUTTON = 95   // רוחב הטקסט בכפתור ב-360
const FIELDS = ['id', 'level', 'text', 'say', 'vars', 'let', 'where', 'choices', 'pick', 'answer', 'wrong', 'unit', 'then', 'hint', 'explain', 'figure']

const numbers = s => (String(s).match(/\d+/g) ?? []).map(Number)
const same = (a, b = []) => a.length === b.length && a.every((n, i) => n === b[i])

/* רוחב משוער של תשובה בלי עברית, בגודל שהקרב נותן לה (wordSize ב-magicduel.html) */
const textWide = s => [...s].reduce((w, c) => w + (/[ .:()]/.test(c) ? .3 : /[+−×=<>≈]/.test(c) ? .62 : .6), 0)
const onButton = (c, all) => { const n = Math.max(...all.map(x => String(x).length)); return textWide(String(c)) * (n < 5 ? 30 : n < 8 ? 22 : 17) <= BUTTON }
const isFigure = v => !!v && typeof v === 'object'
const looks = c => { try { return isFigure(c) ? F.svg(c, 'answer') : String(c) } catch { return JSON.stringify(c) } }
/* תרגיל עם מקום ריק: שמים בו מספר ובודקים אם יוצא נכון */
const holds = (text, n) => !!Q.calc(text.replaceAll('?', n).replace(/×/g, '*').replace(/[:÷]/g, '/').replace(/−/g, '-').replace(/(?<![<>!=])=(?!=)/g, '=='), {})

/*
 * then: מה שהשרטוט אומר, מול התשובה. השמות באים מ-KidodoFigures.facts, ובשאלה עם תשובות מצוירות מכל תשובה (q_… = השרטוט שבשאלה).
 *   מספר או טקסט עם {}  ← חייב להיות שווה לתשובה
 *   תנאי (hour==h)       ← חייב להתקיים. בתשובות מצוירות: מתקיים בתשובה הנכונה, ובשתי האחרות לא
 */
function checkThen(q, b, v, bad) {
  const f = b.figure, math = f?.type === 'math' && (f.lines ?? [f.text]).filter(s => s.includes('?'))
  if (math?.length) {
    for (const c of b.choices) if (typeof c === 'number' && math.every(s => holds(s, c)) !== (c === b.answer)) bad(c === b.answer ? `התשובה ${c} לא פותרת את התרגיל` : `גם ${c} פותר את התרגיל`)
    return
  }
  const drawn = isFigure(b.answer)
  if (!q.then && (drawn || (f && !['line', 'rect', 'poly'].includes(f.type)))) bad('חסר then: איך מגיעים מהשרטוט לתשובה')
  if (!q.then) return
  const facts = f ? F.facts(f) : {}
  if (drawn) {
    const all = { ...v, ...Object.fromEntries(Object.entries(facts).map(([k, n]) => [`q_${k}`, n])) }
    for (const c of b.choices) {
      let ok
      try { ok = !!Q.calc(q.then, { ...all, ...F.facts(c) }) } catch (e) { if (c === b.answer) throw e; ok = false }   // לגוף עגול אין edges, ולכן הוא לא התשובה
      if (ok !== (c === b.answer)) bad(ok ? 'גם תשובה שגויה מתאימה לשאלה' : 'השרטוט של התשובה לא מתאים לשאלה')
    }
    return
  }
  for (const k in facts) if (k in v && k !== 'p') bad(`השם ${k} תפוס: כך נקרא מה שרואים בשרטוט`)
  const all = { ...v, ...facts }, right = q.then.includes('{') ? Q.build({ text: q.then, choices: [] }, all).text : Q.calc(q.then, all)
  if (typeof right === 'boolean' ? !right : String(right) !== String(b.answer)) bad(typeof right === 'boolean' ? `מה שרואים בשרטוט לא מתאים לתשובה: ${q.then}` : `התשובה ${b.answer}, ולפי השרטוט ${right}`)
}

/*
 * explain: 2 או 3 צעדים. לכל הגרלה:
 *   1. כל חישוב (במשפט או ב-math) נכון, ומתחיל ממספרים שהילד כבר מכיר.
 *   2. כל מספר במשפט ובשרטוט כבר ידוע: כתוב בשאלה, מצויר, או חושב. שרטוט חדש מתחיל ממספר ידוע, או מהשכן שלו בספירה.
 *   3. אף צעד לא מגלה את התשובה.
 *   4. מה שנשאר לילד בצעד האחרון (ה-? או then) הוא התשובה, ורק היא.
 */
const LANDS = /^([a-d]_)?(ask|land)/   // עובדות שהן מה ששואלים עליו
const SUMS = /(\d+(?: [+−×:] \d+)+) ([=<>]) (\d+|\?)/g
function checkExplain(q, b, v, bad) {
  const steps = b.explain, last = steps.length - 1
  const facts = f => Object.entries(F.facts(f)).filter(([k]) => !LANDS.test(k)).map(e => e[1])
  const known = new Set([1, 10, 100, ...numbers(b.text), ...(b.figure ? [...facts(b.figure), ...F.numbers(b.figure)] : [])])
  for (const c of b.choices) if (!isFigure(c) && numbers(c).length > 1) for (const n of numbers(c)) known.add(n)   // מספרים בתוך אפשרויות כמו ״198, 199 ו־200״
  const given = new Set([...numbers(b.text), ...(b.figure ? F.numbers(b.figure) : [])])
  const secret = isFigure(b.answer) ? [] : numbers(b.answer).filter(n => !given.has(n) && !b.choices.every(c => numbers(c).includes(n)))
  steps.forEach((s, i) => {
    const at = m => bad(`צעד ${i + 1}: ${m}`), f = s.figure
    if (s.text.length > MAX_STEP) at(`טקסט ארוך: ${s.text.length} תווים`)
    if (/["']|\s-|-\s|[א-ת]-/.test(s.text)) at('מרכאות או מקף לא עבריים')
    if (/\d: [\d?]/.test(s.text)) at('נקודתיים בין שני מספרים מוצגות כתרגיל חילוק')
    const broken = f ? F.problems(f, 'step') : []
    for (const m of broken) at(`שרטוט: ${m}`)
    if (broken.length) return
    const shown = f ? F.numbers(f, 'step') : [], found = new Set()
    for (const [all, left, , right] of [s.text, ...(f?.type === 'math' ? f.lines ?? [f.text] : [])].flatMap(t => [...t.matchAll(SUMS)])) {
      for (const n of numbers(left)) if (!known.has(n) && !found.has(n)) at(`החישוב ${all} מתחיל ממספר שעוד לא הופיע: ${n}`)
      if (right === '?') continue
      if (!holds(all, 0)) at(`חישוב שגוי: ${all}`)
      found.add(Number(right))
    }
    if (f && f.type !== 'math') {
      const start = ['blocks', 'digits'].includes(f.type) ? [F.facts(f).n] : shown.filter(n => n > 10)
      if (start.length && !start.some(n => known.has(n) || known.has(n - 1) || known.has(n + 1))) at(`השרטוט לא קשור למספרים של השאלה: ${start.join(', ')}`)
      for (const n of [...shown, ...facts(f)]) found.add(n)
    }
    for (const n of found) known.add(n)
    for (const n of numbers(s.text)) if (!known.has(n)) at(`המספר ${n} לא מופיע בשאלה ולא חושב`)
    for (const n of secret) if (numbers(s.text).includes(n) || shown.includes(n)) at(`מגלה את התשובה: ${n}`)
    if (!isFigure(b.answer) && !secret.length && /[א-ת]/.test(b.answer) && s.text.includes(b.answer)) at(`מגלה את התשובה: ${b.answer}`)
    if (i < last) { if (q.explain[i].then) at('then נכתב רק בצעד האחרון'); return }
    const then = q.explain[i].then, open = f?.type === 'math' && (f.lines ?? [f.text]).some(t => t.includes('?'))
    if (then) checkThen({ then }, { ...b, figure: open ? undefined : f }, v, at)
    else if (open && b.choices.every(c => typeof c === 'number')) checkThen({}, { ...b, figure: f }, v, at)
    else if (f?.ask?.length === 1 && ['line', 'numbers'].includes(f.type)) { if (String(b.answer) !== String(f.ask[0])) at(`מוביל ל-${f.ask[0]}, והתשובה ${b.answer}`) }
    else at('הצעד האחרון צריך להיגמר ב-? או ב-then שמוביל לתשובה')
  })
}

/*
 * טקסט ושרטוט שמספרים אותו סיפור (docs/worlds/figures.md ← ״השרטוט והטקסט״). הקוד בודק רק מה שאפשר לקבוע לפי מילים:
 *   1. טקסט, רמז או צעד שמדבר על משהו מצויר (הישר, אות א, הספרה הצהובה) ← יש שרטוט.
 *   2. שאלה עם ישר מספרים ← הטקסט קורא בשם למה שמצויר: הישר, קו, אות, סרט מדידה, או ״שבציור״.
 *   3. חפצים מצוירים (item) ← הטקסט אומר מה הם.
 *   4. סרט מדידה או שביל בטקסט ← הישר מצויר ב-look המתאים, ולהפך. גם בצעד של הסבר.
 * אם הסיפור מתאים לציור הוא עניין של שיקול דעת: ״מספרי העמודים כתובים על הישר״ עובר כאן, והוא מנותק.
 */
const POINTS = /שבציור|(?<![א-ת])[הב]?ישר(?![א-ת]|־זווי)|(?<![א-ת])(?:ש?ב|ש?ה|ל|מה)?אות [א-ד](?![א-ת])|הצהובה?(?![א-ת])/
const ON_LINE = /שבציור|סרט מדידה|(?<![א-ת])[הבל]?ישר(?![א-ת])|(?<![א-ת])[הבלמ]?קו(?:וים)?(?![א-ת])|(?<![א-ת])(?:ש?ב|ש?ה|ל|מה)?אות(?:יות)?(?![א-ת])/
const LOOK_WORDS = { tape: ['סרט מדידה', /(?<![א-ת])[הבלמ]?סרט ה?מדידה(?![א-ת])/], path: ['שביל, מסלול או שלט', /(?<![א-ת])ש?[הבלמ]{0,2}(?:שביל|מסלול|שלט|כביש)(?:ים)?(?![א-ת])/] }
const ITEM_NAMES = { circle: 'עיגול', square: 'ריבוע', triangle: 'משולש', star: 'כוכב', apple: 'תפוח', cookie: 'עוגי', flower: 'פרח', fish: 'דג', cup: 'כוס', sock: 'גרב', child: 'ילד', cube: 'קובי' }
const parts = f => isFigure(f) ? f.type === 'row' ? f.of.flatMap(parts) : [f] : []
function checkStory(q, bad) {
  const drawn = [q.figure, q.answer, ...(q.wrong ?? [])].flatMap(parts)
  if (!drawn.length) for (const t of [q.text, q.hint ?? '']) if (POINTS.test(t)) bad(`הטקסט מדבר על שרטוט שאין: ${t.match(POINTS)[0]}`)
  for (const s of q.explain ?? []) if (!s.figure && !drawn.length && POINTS.test(s.text)) bad(`צעד שמדבר על שרטוט שאין: ${s.text}`)
  if (parts(q.figure).some(f => f.type === 'line' && !f.look) && !ON_LINE.test(q.text)) bad('ישר מספרים שהטקסט לא מזכיר: לדבר על הישר, על קו או על אות')
  for (const [figure, text] of [[q.figure, q.text], ...(q.explain ?? []).map(s => [s.figure, s.text])]) for (const f of parts(figure)) if (f.type === 'line') for (const [look, [name, words]] of Object.entries(LOOK_WORDS)) {
    if (words.test(text) && !f.look) bad(`הטקסט על ${text.match(words)[0]}, והציור הוא ישר רגיל: חסר look "${look}"`)
    if (f.look === look && ![text, q.text].some(t => words.test(t))) bad(`מצויר look "${look}", והטקסט לא מזכיר ${name}`)
    if (words.test(text) && f.look && f.look !== look && !LOOK_WORDS[f.look]?.[1].test(text)) bad(`הטקסט על ${name}, ומצויר look "${f.look}"`)
  }
  for (const f of drawn) { const name = ITEM_NAMES[String(f.item ?? '').split(':')[0]]; if (name && !q.text.includes(name)) bad(`מצויר ${name}, והטקסט לא מזכיר אותו`) }
}

/* המיומנות של כל תחנה: פותרים מהשרטוט, בלי להסתכל על answer. תחנה חדשה מוסיפה כלל ב-question-skills.mjs */
const SKILLS = {
  ...STATIONS, ...STATIONS_G3,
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

/* שעוני המחוגים בשרטוט של השאלה */
const dials = f => !f ? [] : f.of ? f.of.flatMap(dials) : f.type === 'clock' && !f.digital ? [f] : []
function checkQuestion(q, topic, max, min) {
  const found = new Set(), bad = m => found.add(m)
  if (!new RegExp(`^${topic}-\\d\\d$`).test(q.id ?? '')) bad('מזהה צריך להיות <תחנה>-NN')
  for (const k in q) if (!FIELDS.includes(k)) bad(`שדה לא מוכר: ${k}`)
  if (!LEVELS.includes(q.level)) bad('רמה לא מוכרת')
  if (!q.text) return [...found, 'חסר טקסט']
  if (q.hint && q.explain) bad('או explain או hint, לא שניהם')
  if (q.explain && ![2, 3].includes(q.explain.length)) return [...found, 'הסבר הוא 2 או 3 צעדים']
  if (q.explain?.some(s => !s.text || Object.keys(s).some(k => !['text', 'figure', 'then'].includes(k)))) return [...found, 'צעד בהסבר: text, ואפשר גם figure ו-then']
  if (q.hint?.length > MAX_HINT) bad(`רמז ארוך: ${q.hint.length} תווים`)
  if (/["']|\s-|-\s|[א-ת]-/.test(`${q.text} ${q.hint ?? ''}`)) bad('מרכאות או מקף לא עבריים')
  if (!q.choices && q.wrong?.length !== 2) bad('צריך שתי תשובות שגויות')
  if (q.pick && (!q.choices || q.answer != null)) bad('pick נכתב עם choices ובלי answer')
  if (q.choices?.some(isFigure)) bad('תשובות מצוירות נכתבות ב-answer וב-wrong, לא ב-choices')
  const pics = [q.answer, ...(q.wrong ?? [])].filter(isFigure).length
  if (pics && pics !== 3) return [...found, 'או ששלוש התשובות מצוירות או שאף אחת']
  checkStory(q, bad)
  if (q.figure && !q.figure.grid && /״ר$/.test(q.figure.unit ?? q.unit ?? '')) bad('יחידת שטח ליד צלע: לשרטוט צריך unit של אורך')
  if (pics && q.unit) bad('unit לא נכתב ליד תשובה מצוירת. לשרטוט יש unit משלו')
  const body = JSON.stringify({ ...q, vars: undefined })
  for (const k of Object.keys(q.vars ?? {})) if (!new RegExp(`\\b${k}\\b`).test(body.replace(/"\w+":/g, ''))) bad(`המשתנה ${k} לא בשימוש`)
  try {
    const size = Object.values(q.vars ?? {}).reduce((n, r) => n * (r.in?.length ?? r[1] - r[0] + 1), 1)
    let seed = 7
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const all = size > MAX_COMBOS ? Array.from({ length: MAX_COMBOS }, () => Q.draw(q, rnd)) : Q.combos(q)
    if (size <= MAX_COMBOS && all.length && all.length < size / 100) bad(`${size} צירופים ורק ${all.length} מותרים: ההגרלה במשחק לא תמצא`)
    if (!all.length || !all[0]) return [...found, 'אין אף צירוף מספרים שמתאים לתנאים']
    if (q.vars && all.length < MIN_COMBOS) bad(`רק ${all.length} צירופי מספרים`)
    for (const v of all) {
      const b = Q.build(q, v), at = m => bad(`${m}   [${Object.entries(v).map(e => e.join('=')).join(' ')}]`)
      if (b.choices.length !== 3 || new Set(b.choices.map(looks)).size !== 3) at(`לא שלוש תשובות שונות: ${b.choices.map(c => isFigure(c) ? JSON.stringify(c) : c).join(' | ')}`)
      if (!b.choices.includes(b.answer)) at('התשובה הנכונה לא בין האפשרויות')
      if (Number(topic[1]) >= STRICT_FROM) for (const c of [b.figure, b.answer].flatMap(dials)) { const d = ((60 * c.hour - 11 * (c.min ?? 0)) % 720 + 720) % 720; if (Math.min(d, 720 - d) < 28) at('שני המחוגים של השעון כמעט חופפים') }
      if (b.text.length > MAX_TEXT) at(`טקסט ארוך: ${b.text.length} תווים`)
      for (const c of b.choices) {
        if (isFigure(c)) {
          const p = F.problems(c, 'answer')
          for (const m of p) at(`תשובה מצוירת: ${m}`)
          if (!p.length) for (const n of F.numbers(c, 'answer')) if (n > max || n < 0) at(`מספר מחוץ לתחום בתשובה מצוירת: ${n}`)
          continue
        }
        const inWords = (/^[א-ת ]+$/.test(c) || Number(topic[1]) >= STRICT_FROM && /[א-ת]/.test(c) && /^[א-ת\d ,־:]+$/.test(c)) && !b.unit && c.length <= MAX_WORDS && c.split(/ |(?<=־)/).every(w => w.length <= MAX_WORD)
        if (!inWords && `${c} ${b.unit}`.trim().length > MAX_CHOICE) at(`תשובה ארוכה: ${c} ${b.unit}`)
        if (typeof c === 'number' && (!Number.isInteger(c) || c < min || c > max)) at(`תשובה מחוץ לתחום: ${c}`)
        else for (const n of numbers(c)) if (n > max) at(`תשובה מחוץ לתחום: ${c}`)
      }
      for (const n of numbers(b.text)) if (n > max) at(`מספר מחוץ לתחום בטקסט: ${n}`)
      if (Number(topic[1]) >= STRICT_FROM && b.choices.every(c => typeof c !== 'object')) {
        for (const c of b.choices) if (!/[א-ת]/.test(c) && !onButton(c, b.choices)) at(`תשובה שנשברת לשתי שורות בכפתור: ${c}`)
        if (/(?<![\d−+×:.] ?)(?<!\d)1 (?!מתוך)[א-ת]+(ים|ות)(?![א-ת])/.test(b.text)) at('״1״ לפני שם עצם ברבים')
      }
      if (/(?<!\d)1 (קוביות|מוטות|לוחות|מאות|עשרות|יחידות|מדפים|ארונות|ארגזים|חבילות|בלונים|קופסאות|שקיות|שטרות|מטבעות|ערימות)(?![א-ת])/.test(b.text)) at('״1״ לפני שם עצם ברבים')
      if (/\d: [\d?]/.test(b.text)) at('נקודתיים בין שני מספרים מוצגות כתרגיל חילוק, משמאל לימין')
      if (b.figure) {
        const f = b.figure, p = F.problems(f)
        for (const m of p) at(m)
        if (F.types.includes(f.type) && !p.some(m => /שדה|ערך שאינו|לא מוכר/.test(m))) for (const n of F.numbers(f)) if (n < 0 || n > max) at(`מספר מחוץ לתחום בשרטוט: ${n}`)
        if (!p.length && /NaN|undefined/.test(F.svg(f))) at('השרטוט לא מצטייר')
      }
      if (![...found].some(m => /שרטוט|שדה|מצויר/.test(m))) checkThen(q, b, v, at)
      if (b.explain) checkExplain(q, b, v, at)
      SKILLS[topic]?.(b, q, v, at)
      if (found.size > 40) break
    }
  } catch (e) { bad(e.message) }
  return [...found]
}

/* אי אפשר לנחש לפי הגודל: בשאלות שהתשובות בהן מספרים, הנכונה היא הקטנה, האמצעית והגדולה, כל אחת לפחות ב-20% מהמקרים */
function places(questions) {
  const share = [0, 0, 0]; let count = 0
  for (const q of questions) {
    let list, seed = 7
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, size = Object.values(q.vars ?? {}).reduce((n, r) => n * (r.in?.length ?? r[1] - r[0] + 1), 1)
    try { list = (size > 400 ? Array.from({ length: 400 }, () => Q.draw(q, rnd)) : Q.combos(q)).map(v => Q.build(q, v)) } catch { return [] }
    const nums = list.map(b => [b.answer, b.choices].flat().every(c => /^\d+$/.test(String(c))) && b.choices.map(Number).sort((a, z) => a - z).indexOf(Number(b.answer)))
    if (!nums.length || nums.some(n => n === false || n < 0)) continue
    count++; for (const n of nums) share[n] += 1 / nums.length
  }
  const part = share.map(n => n / count)
  places.last = count ? { count, part } : null
  return count >= MIN_NUMERIC && part.some(p => p < MIN_PLACE - 1e-9) ? [`אפשר לנחש לפי הגודל: הנכונה היא הקטנה, האמצעית או הגדולה ב-${part.map(p => Math.round(100 * p) + '%').join(', ')} (${count} שאלות במספרים)`] : []
}

function checkBank(bank, name, seen) {
  const out = [], { topic, questions = [] } = bank, examples = name === '_examples'
  const grade = Number(topic?.match(/^g([1-6])-/)?.[1]), file = join(root, 'content', 'worlds', `g${grade}.json`)
  const station = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).stations.find(s => s.id === topic)
  if (topic !== name) out.push(`השדה topic (${topic}) שונה משם הקובץ`)
  if (!station && !examples) return [...out, `אין תחנה ${topic} ב-content/worlds`]
  if (!examples && !station.games?.includes('wordduel')) out.push('לתחנה אין wordduel ב-games, ולכן הקרב לא נפתח')
  if (!examples && !RANGE[grade]) return [...out, `אין תחום מספרים לכיתה ${grade} (RANGE)`]
  if (!examples && !SKILLS[topic]) out.push('אין כלל שבודק את המיומנות של התחנה (SKILLS)')
  if (!examples) for (const l of LEVELS) { const n = questions.filter(q => q.level === l).length; if (n !== PER_LEVEL) out.push(`רמה ${l}: ${n} שאלות במקום ${PER_LEVEL}`) }
  if (grade >= STRICT_FROM && !bank.touched) out.push(...places(questions))
  const range = RANGE[examples ? 3 : grade], num = examples || station.domain === 'num', max = num ? range.num : range.other, min = num ? 0 : 1
  for (const q of questions) {
    for (const k of [q.id, q.text]) { if (seen.has(k)) out.push(`${q.id}: חוזר פעמיים: ${k}`); seen.add(k) }
    if (bank.touched && q !== bank.touched) continue   // --self-test: השאר נבדקו בהרצה הרגילה
    const p = checkQuestion(q, topic, max, min)
    for (const m of p.slice(0, 4)) out.push(`${q.id}: ${m}`)
    if (p.length > 4) out.push(`${q.id}: ועוד ${p.length - 4}`)
  }
  return out
}

const load = name => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'))

if (process.argv.includes('--self-test')) {
  const change = (topic, n, edit) => { const b = load(topic); b.touched = b.questions[n - 1]; edit(b.touched, b); if (topic === '_examples') b.questions = [b.questions[n - 1]]; return checkBank(b, topic, new Set()) }
  const L = 'g2-line-fill', P = 'g2-per-given', E = '_examples', C = 'g2-count-up', of = q => q.figure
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
    ['מרכאות אנגליות', P, 1, q => { q.text = q.text.replace('״', '"') }, /לא עבריים/],
    ['רמה עם 3 שאלות', P, 1, (q, b) => { b.questions.shift() }, /במקום 4/],
    // שרטוטים
    ['שעון שמראה שעה אחרת', E, 18, q => { of(q).hour = 'h%12+1' }, /לפי השרטוט/],
    ['קפיצה אחת חסרה', E, 1, q => { of(q).jumps[2] = 'n-1' }, /לפי השרטוט/],
    ['קפיצות מחוץ לישר', E, 1, q => { of(q).to = '(n-1)*k' }, /יוצאות מהישר/],
    ['אות על המקום הלא נכון', E, 2, q => { of(q).dots.reverse() }, /לפי השרטוט/],
    ['נקודה כמעט על שנתה', E, 2, q => { of(q).dots = of(q).dots.map(d => d + '+1') }, /קרובה מדי לשנתה/],
    ['אות שמכסה אות', E, 2, q => { of(q).dots = ['n', 'n+4', 'n+7'] }, /עולים זה על זה/],
    ['צלע מוסתרת אחרת', E, 3, q => { of(q).hide = [1, 3] }, /לפי השרטוט/],
    ['משולש עם צלעות אחרות', E, 4, q => { of(q).sides[2] = 'a' }, /לא מתאים לתשובה/],
    ['אורך עם יחידה ארוכה מדי', E, 4, q => { of(q).sides = [1, 'a*10', 'a*10'] }, /שטוחה|צפופים/],
    ['שתי תשובות מצוירות נכונות', E, 5, q => { q.wrong[0].kind = 'hexagon'; q.wrong[0].turn = 't+5' }, /גם תשובה שגויה/],
    ['צורה שלא קיימת', E, 5, q => { q.answer.kind = 'heptagon' }, /אין צורה כזו/],
    ['חיתוך אחר', E, 6, q => { of(q).cut = [1.5, 3.5] }, /לא מתאים לתשובה/],
    ['זווית כמעט ישרה', E, 7, q => { q.wrong[0].deg = 84 }, /כמעט ישרה/],
    ['קו שחוצה את עצמו', E, 8, q => { of(q).sides = [5, 4, 3, 6]; of(q).dirs = [0, 90, 180, 270] }, /חוצה את עצמו/],
    ['קטע באורך אחר', E, 9, q => { of(q).segs[1] = 's+n+1' }, /לפי השרטוט/],
    ['קטע שיוצא מהסרגל', E, 9, q => { of(q).to = 8 }, /יוצא מהסרגל/],
    ['סרגל ארוך מדי', E, 9, q => { of(q).to = 40 }, /עולים זה על זה/],
    ['עשרת חסרה בבדידים', E, 10, q => { of(q).tens = 't-1' }, /לפי השרטוט/],
    ['יותר מדי בדידים', E, 10, q => { of(q).tens = 't+20' }, /עד 10 מאות/],
    ['תשובות מצוירות שחוזרות', E, 11, q => { q.wrong[1].ones = 'o' }, /שלוש תשובות שונות/],
    ['ספרה צבועה אחרת', E, 12, q => { q.then = '10*ones' }, /לפי השרטוט/],
    ['סדרה עם תשובה אחרת', E, 14, q => { q.answer.list = ['star'] }, /לא מתאים לשאלה/],
    ['קבוצות שאינן שוות', E, 15, q => { of(q).counts = ['e', 'e', 'e-1']; delete of(q).groups; delete of(q).each }, /לפי השרטוט/],
    ['חפצים קטנים מדי', E, 15, q => { of(q).groups = 12; of(q).each = 20 }, /יותר מ-100/],
    ['מערך הפוך', E, 16, q => { q.answer.rows = 'c'; q.answer.cols = 'r' }, /לא מתאים לשאלה/],
    ['שטר שלא קיים', E, 17, q => { of(q).pieces[0] = 25 }, /אין שטר/],
    ['שני שעונים בסדר הפוך', E, 20, q => { of(q).of.reverse() }, /לפי השרטוט/],
    ['טבלה עם מספר אחר', E, 21, q => { of(q).rows[2][1] = 'c+1' }, /לפי השרטוט/],
    ['שורה קצרה בטבלה', E, 21, q => { of(q).rows[2].pop() }, /אותו מספר תאים/],
    ['טבלה רחבה מדי', E, 21, q => { of(q).heads = ['שם של חיה שאוהבים', 'כמה ילדים בחרו בה בכיתה ב׳'] }, /רחבה מדי/],
    ['עמודה בין הקווים', E, 22, q => { of(q).step = 5; of(q).max = 15 }, /אי אפשר לקרוא/],
    ['יותר מדי קווים', E, 22, q => { of(q).step = 1; of(q).max = 40 }, /יותר מדי קווים/],
    ['ערך שלא מתחלק בציורים', E, 23, q => { of(q).each = 4 }, /שלמים ובחצאים/],
    ['מספר חסר אחר בלוח', E, 24, q => { of(q).ask = ['k+2'] }, /לפי השרטוט/],
    ['תרגיל אחר במאונך', E, 25, q => { of(q).minus = 1; of(q).top = 'a+50' }, /לפי השרטוט/],
    ['תרגיל שהתשובה לא פותרת', E, 26, q => { of(q).text = '{a} + ? = {a+b+1}' }, /לא פותרת/],
    ['אי־שוויון ששתי תשובות פותרות', E, 26, q => { of(q).text = '{a} + ? < {a+b+15}' }, /גם .* פותר/],
    ['גוף אחר', E, 28, q => { of(q).kind = 'cube' }, /לפי השרטוט/],
    ['פאות של גוף עגול', E, 28, q => { of(q).kind = 'cylinder' }, /לא מוכר: faces/],
    ['קוביות נסתרות', E, 29, q => { delete of(q).w; delete of(q).d; delete of(q).h; of(q).map = [[1, 1], [1, 5]] }, /שלא רואים/],
    ['שכבה חסרה', E, 29, q => { of(q).h = 'h-1' }, /לפי השרטוט/],
    ['התיבה הגדולה באות אחרת', E, 30, q => { of(q).of.reverse() }, /לפי השרטוט/],
    ['שדה עם שגיאת כתיב', E, 18, q => { of(q).minute = 30 }, /שדה לא מוכר/],
    ['סוג שלא קיים', E, 18, q => { of(q).type = 'watch' }, /סוג שרטוט לא מוכר/],
    ['שרטוט בלי then', E, 18, q => { delete q.then }, /חסר then/],
    ['משתנה בשם תפוס', E, 9, q => { q.vars.len1 = [1, 2]; q.text += ' {len1}' }, /תפוס/],
    ['מספר מחוץ לתחום בשרטוט', E, 25, q => { of(q).top = 'a+9980' }, /מחוץ לתחום|שלמים/],
    ['זווית שטוחה שהפכה לקהה', E, 31, q => { of(q).deg = 130 }, /לא מתאים לתשובה/],
    ['זווית בין קהה לשטוחה', E, 31, q => { of(q).deg = 170 }, /בין 25 ל-155, או 180/],
    ['קודקוד אחר מסומן', E, 32, q => { of(q).angle = 3 }, /לא מתאים לתשובה/],
    ['דקה בלי שנתות', E, 33, q => { delete of(q).ticks }, /צריכה ticks/],
    ['הסדרה הלא נכונה', E, 34, q => { q.then = 'v2' }, /לפי השרטוט/],
    ['דיאגרמה כפולה בלי מקרא', E, 34, q => { delete of(q).series }, /שם לכל אחת משתי הסדרות/],
    ['כתם בגודל אחר', E, 35, q => { of(q).cover[2] = 'a+1'; of(q).cover[0] = 'w-a-2' }, /לפי השרטוט/],
    ['כתם שמכסה שורה שלמה', E, 35, q => { of(q).cover = [0, 1, 'w', 'b'] }, /שורה וטור שלמים/],
    ['קו במקום אחר', E, 36, q => { of(q).split = 4 }, /לפי השרטוט/],
    ['קו מחוץ למלבן', E, 36, q => { of(q).split = '5+a' }, /בתוך המלבן/],
    ['אריח חסר', E, 37, q => { of(q).cells[1] = '##.' }, /לפי השרטוט/],
    ['צורה בשני חלקים', E, 37, q => { of(q).cells = ['c#d', '...', 'b#a'] }, /לא מחוברת/],
    ['שורה ארוכה מדי', E, 38, q => { of(q).rows[2][1] = 'b+1' }, /לפי השרטוט/],
    ['המלבן הצהוב הוא הגדול', E, 39, q => { [of(q).a, of(q).b] = [of(q).b, of(q).a] }, /לא מתאים לתשובה/],
    ['שתי פריסות נסגרות', E, 40, q => { q.wrong[0].map = ['#...', '####', '.#..'] }, /גם תשובה שגויה/],
    ['פריסה עם פאה חסרה', E, 40, q => { q.answer.map = ['.#..', '####'] }, /לא מתאים לשאלה|שלוש תשובות/],
    ['פאה סמוכה במקום נגדית', E, 41, q => { q.answer = 'ב'; q.choices = ['ב', 'א', 'ג'] }, /לפי השרטוט/],
    ['פאה במידה שגויה שאינה בקצה', E, 41, q => { of(q).odd = [3, 9] }, /פאה שבקצה/],
    ['ספרה חסרה ששתי תשובות מתאימות לה', E, 42, q => { q.wrong[1] = 'a+2' }, /גם .* פותר/],
    ['תחנה שלא קיימת', P, 1, (q, b) => { b.topic = 'g2-nope' }, /אין תחנה/],
    // הכלל של כל תחנה (question-skills.mjs): תשובה או שאלה שגויה
    ['מילים של מספר אחר', 'g2-read-words', 5, q => { q.answer = '{@n+1}' }, /והמספר בטקסט/],
    ['הקראה שמגלה את התשובה', 'g2-read-words', 1, q => { delete q.say }, /תגלה את התשובה/],
    ['ספרות שלא מתאימות למילים', 'g2-read-digits', 1, q => { q.answer = 'n+1' }, /לפי מה שרואים/],
    ['ה־0 במקום הלא נכון', 'g2-zero-digit', 9, q => { q.answer = '100*a+10*b' }, /לפי מה שרואים/],
    ['שאלת אפס בלי אפס', 'g2-zero-digit', 1, q => { q.figure.tens = 1; q.answer = '100*h+10+u'; q.then = 'n' }, /לכלול 0/],
    ['מספר בתור ספרה', 'g2-digit-number', 1, q => { q.answer = '10*t+d'; q.wrong[0] = 'd' }, /לפי מה שרואים/],
    ['סוג מספר שגוי', 'g2-digits-count', 6, q => { q.answer = 'דו־ספרתי' }, /לפי מה שרואים/],
    ['ספרה ממקום אחר', 'g2-place-names', 5, q => { q.answer = 'u'; q.wrong = ['h', 't'] }, /לפי מה שרואים/],
    ['עשרות במקום יחידות', 'g2-place-tens', 2, q => { q.answer = 'u'; q.wrong = ['t', '10*t'] }, /לפי מה שרואים/],
    ['מאות במקום עשרות', 'g2-place-hundreds', 7, q => { q.answer = 'h'; q.wrong = ['t', 'u'] }, /לפי מה שרואים/],
    ['פירוק שלא לפי המקום', 'g2-decompose', 6, q => { q.answer = '{100*h} + {10*t+u}'; q.wrong[0] = '{100*h+10*t} + {u}' }, /לפי מה שרואים/],
    ['הרכבה שגויה', 'g2-compose', 8, q => { q.answer = '100*h+10*u+t'; q.wrong[1] = '100*h+10*t+u' }, /לפי מה שרואים/],
    ['ייצוג בלי עשרת להמרה', 'g2-two-forms', 1, q => { q.vars.o = [1, 9]; q.wrong = ['100*t+o', 't+o'] }, /ייצוג שני/],
    ['שינוי בספרה הלא נכונה', 'g2-digit-change', 1, q => { q.answer = '10*x+u'; q.wrong[0] = '10*t+x' }, /לפי מה שרואים/],
    ['החלפה של מקומות אחרים', 'g2-digit-move', 6, q => { q.answer = '100*h+10*u+t'; q.wrong[0] = '100*u+10*t+h' }, /לפי מה שרואים/],
    ['סכום שגוי בכסף', 'g2-money', 1, q => { q.answer = 'c+10+a'; q.wrong[1] = 'c+10+a+b'; delete q.then }, /לפי מה שרואים/],
    ['המספר שאחרי במקום שלפני', 'g2-sequence', 2, q => { q.answer = 'n+1'; q.wrong[0] = 'n-1' }, /לפי מה שרואים/],
    ['מי שיש לו פחות', 'g2-compare2', 1, q => { q.pick = '1+(a>b)' }, /לפי מה שרואים/],
    ['מספר תלת־ספרתי בתחנה של שתי ספרות', 'g2-compare2', 6, q => { q.vars.t = [8, 9] }, /בני 2 ספרות/],
    ['מספר קטן במקום גדול', 'g2-compare3', 5, q => { q.answer = '100*h+10*(t-1)+u+1'; q.wrong[1] = '100*h+10*(t+1)+u-2' }, /לפי מה שרואים/],
    ['סימן הפוך', 'g2-signs', 1, q => { q.pick = '1+(a<b)' }, /לפי מה שרואים/],
    ['שתי שורות נכונות', 'g2-signs', 7, q => { q.answer = '{x} {<x:z} {z}' }, /אף אחת/],
    ['סדר הפוך', 'g2-order-up', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] }, /לפי מה שרואים/],
    ['סידור בכיוון של תחנה אחרת', 'g2-order-down', 2, q => { q.text = q.text.replace('מהגדול לקטן', 'מהקטן לגדול'); q.answer = 'a'; q.wrong = ['b', 'c'] }, /לא של התחנה/],
    ['מקום שני במקום ראשון', 'g2-order-down', 2, q => { q.answer = 'b'; q.wrong = ['a', 'c'] }, /לפי מה שרואים/],
    ['מספר מחוץ לתחום ששואלים עליו', 'g2-between', 1, q => { [q.answer, q.wrong[1]] = [q.wrong[1], q.answer] }, /לפי מה שרואים/],
    ['קו אחד הלאה על הישר', 'g2-line-exact', 2, q => { q.answer = '10*k+10'; q.wrong[0] = '10*k'; delete q.then }, /לפי מה שרואים/],
    ['אות בין הקווים בתחנה של מיקום מדויק', 'g2-line-exact', 2, q => { q.figure.dots = ['10*k+5']; q.answer = '10*k+5'; q.wrong[1] = '10*k' }, /כל אות על קו/],
    ['אות על קו בתחנה של מיקום מקורב', 'g2-line-approx', 6, q => { q.vars.u = [0, 0] }, /אף אות לא על קו/],
    ['תשובה קרובה מדי לנקודה', 'g2-line-approx', 6, q => { q.wrong[0] = 'n+3' }, /קרובה מדי לנקודה/],
    ['העשרות שלפני', 'g2-line-tens', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] }, /לפי מה שרואים/],
    ['המאות שאחרי', 'g2-line-hundreds', 1, q => { [q.answer, q.wrong[1]] = [q.wrong[1], q.answer] }, /לפי מה שרואים/],
    ['האות הקטנה במקום הגדולה', 'g2-line-compare', 1, q => { q.let.w = '(4-p)%3+1'; delete q.then }, /לפי מה שרואים/],
    ['אי־זוגי במקום זוגי', 'g2-even', 2, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] }, /לפי מה שרואים/],
    ['ספרת היחידות בתחנה של זוגות', 'g2-even', 2, q => { q.hint = 'מסתכלים על ספרת היחידות.' }, /שייכת לתחנה אחרת/],
    ['זוגי במקום אי־זוגי', 'g2-odd', 5, q => { q.answer = 'n+2-n%2'; q.wrong[0] = 'n+1+n%2' }, /לפי מה שרואים/],
    ['זוגיות לפי ספרת המאות', 'g2-parity-digit', 7, q => { q.pick = '1+h%2' }, /לפי מה שרואים/],
    ['ספרת היחידות מוסתרת ויש תשובה', 'g2-parity-digit', 9, q => { q.pick = '1+x%2' }, /אי אפשר לדעת/],
    ['דילוג של 3', 'g2-skip2', 2, q => { q.answer = 's+7' }, /לפי מה שרואים/],
    ['נקודתיים שנראות כמו חילוק', 'g2-skip2', 2, q => { q.text = q.text.replace(' ואומרים', ':') }, /תרגיל חילוק/],
    ['pick יחד עם answer', 'g2-compare2', 1, q => { q.answer = 'לנועה' }, /pick נכתב/],
    ['ניסוח שהכלל לא מכיר', 'g2-money', 4, q => { q.text = 'כמה זה {a}?' }, /לא יודע לפתור/],
    ['1 לפני שם עצם ברבים', 'g2-place-hundreds', 5, q => { q.vars.t = [1, 9] }, /ברבים/],
    // טקסט ושרטוט שמספרים אותו סיפור
    ['סיפור שלא מזכיר את הישר', L, 3, q => { q.text = 'בספרייה מסמנים את המדפים בדילוגים של 100. איזה מספר חסר?' }, /שהטקסט לא מזכיר/],
    ['סרט מדידה מעל ישר רגיל', L, 5, q => { delete q.figure.look }, /הציור הוא ישר רגיל/],
    ['שביל מעל ישר רגיל', L, 11, q => { delete q.figure.look }, /הציור הוא ישר רגיל/],
    ['שביל עם ציור של סרט', 'g2-line-exact', 11, q => { q.figure.look = 'tape' }, /ומצויר look|לא מזכיר סרט/],
    ['סרט בציור ולא בטקסט', L, 3, q => { q.figure.look = 'tape' }, /לא מזכיר סרט/],
    ['מסלול בצעד מעל ישר רגיל', C, 2, q => { q.explain[1].text = 'במסלול, הצעד הראשון נוחת על {s+1}.' }, /הציור הוא ישר רגיל/],
    ['טקסט על ישר שלא מצויר', 'g2-line-tens', 6, q => { q.text = 'על הישר, ' + q.text }, /שרטוט שאין/],
    ['רמז על ישר שלא מצויר', 'g2-line-tens', 1, q => { q.hint = 'מסתכלים על הישר.' }, /שרטוט שאין/],
    ['חפצים אחרים בציור', 'g2-odd', 4, q => { q.figure.item = 'apple' }, /מצויר תפוח/],
    ['חפצים אחרים בתשובה מצוירת', 'g2-odd', 1, q => { q.wrong[0].item = 'star' }, /מצויר כוכב/],
    // ההסברים (explain)
    ['חישוב שגוי בצעד', C, 12, q => { q.explain[0].figure.lines[1] = '{s+1} + 1 = {s+12}' }, /חישוב שגוי/],
    ['חישוב שגוי במשפט', C, 7, q => { q.explain[1].text = '{100*h+99} + 1 = {100*h+101}' }, /חישוב שגוי/],
    ['צעד אחרון שמוביל לתשובה אחרת', C, 1, q => { q.explain[2].figure.text = '{10*t+8} + 1 = ?' }, /לא פותרת|גם .* פותר/],
    ['ישר שנוחת על מספר אחר', C, 2, q => { q.explain[2].figure.ask = ['s+k-1'] }, /מוביל ל-/],
    ['then אחר בצעד האחרון', C, 9, q => { q.explain[1].figure.cols = 'k' }, /צעד 2: .*לפי השרטוט/],
    ['הסבר שמגלה את התשובה במשפט', C, 4, q => { q.explain[1].text = 'סופרים עד {s+k}.' }, /מגלה את התשובה/],
    ['הסבר שמגלה את התשובה בציור', C, 2, q => { q.explain[2].figure = { type: 'line', from: 's', to: 's+k', step: 1 }; q.explain[2].then = 'to' }, /מגלה את התשובה/],
    ['מספר שלא קשור לשאלה', C, 4, q => { q.explain[0].text = 'מתחילים ב־{s+20}.' }, /לא מופיע בשאלה/],
    ['ציור של מספרים אחרים', C, 5, q => { q.explain[0].figure.n = '100*h+79' }, /לא קשור|לא מופיע/],
    ['כמות אחרת במשפט', C, 9, q => { q.explain[0].text = 'בין המספרים יש {k+20} קפיצות.' }, /לא מופיע בשאלה/],
    ['ציור מקולקל בצעד', C, 2, q => { q.explain[1].figure.to = 's' }, /שרטוט: /],
    ['צעד ארוך', C, 1, q => { q.explain[0].text += q.explain[0].text + q.explain[0].text }, /טקסט ארוך/],
    ['צעד אחרון בלי שאלה', C, 1, q => { delete q.explain[2].figure }, /צריך להיגמר/],
    ['צעד אחד', C, 1, q => { q.explain.length = 1 }, /2 או 3 צעדים/],
    ['גם הסבר וגם רמז', C, 1, q => { q.hint = 'סופרים.' }, /לא שניהם/],
    ['סופרים פעמיים את הראשון', C, 10, q => { q.answer = 's+k'; q.wrong[0] = 's+k-1' }, /לפי מה שרואים/],
    ['ספירה שלא עוברת עשרת', C, 4, q => { q.where = []; q.vars.u = [1, 3]; q.wrong[1] = 's+k+1' }, /לא עוברים/],
    ['שבירת עשר בתחנה בלי שבירה', 'g2-add20', 1, q => { q.where = [] }, /יש שבירת עשר/],
    ['נתון מיותר שנכנס לחשבון', 'g2-add20', 10, q => { q.answer = 'a+b+c'; q.wrong[0] = 'a+b' }, /לפי מה שרואים/],
    ['חיבור בלי שבירה בתחנת השבירה', 'g2-add20-break', 1, q => { q.where = []; q.vars = { a: [1, 4], b: [1, 5] }; q.wrong = ['a+b+2', 'a+b+1'] }, /אין שבירת עשר/],
    ['השלמה ל־10 במקום מה שנשאר', 'g2-add20-break', 6, q => { q.answer = '10-a'; q.wrong[0] = 'a+b-10' }, /לפי מה שרואים/],
    ['חיסור עם שבירה בתחנה בלי שבירה', 'g2-sub20', 1, q => { q.where = ['b<=9']; q.wrong = ['a+b', 'a-b+1'] }, /יש שבירת עשר/],
    ['חיסור בתחנת חיסור שנפתר בחיבור', 'g2-sub20', 7, q => { q.answer = 'a+b'; q.wrong[0] = 'a-b' }, /לפי מה שרואים/],
    ['חיסור בלי שבירה בתחנת השבירה', 'g2-sub20-break', 1, q => { q.where = ['b<=u'] }, /אין שבירת עשר/],
    ['חיסור הפוך של היחידות', 'g2-sub20-break', 8, q => { q.answer = '10+b-u'; q.wrong[0] = 'a-b' }, /לפי מה שרואים/],
    ['מספר שאינו עשרות שלמות', 'g2-add-tens', 1, q => { q.let.b = '10*y+1'; q.let.s = '10*(x+y)+1' }, /רק עשרות שלמות/],
    ['נתון מיותר בעשרות ומספר', 'g2-add-tens-num', 10, q => { q.answer = 's+c'; q.wrong[0] = 's' }, /לפי מה שרואים/],
    ['שבירה בחיבור חד־ספרתי בלי שבירה', 'g2-add-one', 1, q => { q.where = ['u+b>=10', 't+b<=8'] }, /יש שבירת עשר/],
    ['חיבור חד־ספרתי בלי שבירה בתחנת השבירה', 'g2-add-one-break', 1, q => { q.where = ['u+b<=9'] }, /אין שבירת עשר/],
    ['שבירה בחיבור דו־ספרתי בלי שבירה', 'g2-add-two', 1, q => { q.where = ['u+w>=10', 't+r<=7'] }, /יש שבירת עשר/],
    ['חיבור דו־ספרתי בלי שבירה בתחנת השבירה', 'g2-add-two-break', 1, q => { q.where = ['u+w<=9', 't+r<=8'] }, /אין שבירת עשר/],
    ['שני מחוברים בתחנה של יותר משניים', 'g2-add-many', 1, q => { q.figure.text = '{a} + {b} = ?'; q.answer = 'a+b'; q.wrong = ['a+b-10', 'a+b+10'] }, /יותר משני מחוברים/],
    ['חיסור של מספר שאינו עשרות שלמות', 'g2-sub-tens', 1, q => { q.let.b = '10*y+1'; q.let.d = '10*(x-y)-1' }, /רק עשרות שלמות/],
    ['מוטות שלא הוצאו בציור', 'g2-sub-num-tens', 3, q => { q.answer = 'a-y'; q.wrong[0] = 'd'; delete q.then }, /לפי מה שרואים/],
    ['עשרות פחות עשרות בתחנת עשרות פחות מספר', 'g2-sub-tens-num', 1, q => { q.let.b = '10*t'; q.let.d = '10*(x-t)'; q.let.e = '10*(x-t)+5'; q.where = ['t<x'] }, /המספרים לא של התחנה/],
    ['שבירה בחיסור חד־ספרתי בלי שבירה', 'g2-sub-one', 3, q => { q.where = ['b>u'] }, /יש שבירת עשר/],
    ['חיסור חד־ספרתי בלי שבירה בתחנת השבירה', 'g2-sub-one-break', 1, q => { q.where = ['b<u'] }, /אין שבירת עשר/],
    ['שבירה בחיסור דו־ספרתי בלי שבירה', 'g2-sub-two', 4, q => { q.where = ['r<t-1', 'w>u'] }, /יש שבירת עשר/],
    ['הפיכת היחידות בחיסור דו־ספרתי', 'g2-sub-two-break', 4, q => { q.answer = 'e'; q.wrong[0] = 'd' }, /לפי מה שרואים/],
    ['שבירה בחיבור במאונך בלי שבירה', 'g2-vadd', 1, q => { q.where = ['u+w>=10', 't+r<=7'] }, /יש שבירת עשר/],
    ['ספרת עשרות בלי העשרת שעברה', 'g2-vadd-break', 5, q => { q.answer = 't+r'; q.wrong[0] = 't+r+1'; delete q.then }, /לפי מה שרואים/],
    ['חיבור בתחנת החיסור במאונך', 'g2-vsub', 1, q => { delete q.figure.minus; q.then = 'top-bottom' }, /מחסרים/],
    ['ספרה חסרה בלי תוצאה כתובה', 'g2-vsub-break', 7, q => { delete q.figure.result; delete q.then }, /התוצאה כתובה/],
    ['חיסור בשאלת הוספה', 'g2-q-add', 1, q => { q.answer = 'a-b'; q.wrong[0] = 's' }, /לפי מה שרואים/],
    ['שאלת איסוף בלי מילה של ביחד', 'g2-q-join', 2, q => { q.text = 'לדנה {a} עפרונות ולשירה {b}. כמה עפרונות?' }, /לא של התחנה/],
    ['הנתון המיותר בשאלת גריעה', 'g2-q-take', 10, q => { q.answer = 'd-c'; q.wrong[0] = 'd' }, /לפי מה שרואים/],
    ['הפרדה שנפתרת בחיבור', 'g2-q-part', 1, q => { q.answer = 'a+b'; q.wrong[0] = 'd' }, /לפי מה שרואים/],
    ['השוואה שעונה רק על ההפרש', 'g2-q-compare-add', 1, q => { q.answer = 'c'; q.wrong[0] = 's' }, /לפי מה שרואים/],
    ['הפרש בין הקבוצות בלי הציור', 'g2-q-compare-sub', 1, q => { q.figure.counts = ['a', 'b+1']; q.then = 'group1-group2+1' }, /לפי מה שרואים/],
    ['עודף שלא מהשטר', 'g2-q-shop', 8, q => { q.answer = 'q-p-10'; q.wrong[0] = 'q-p' }, /לפי מה שרואים/],
    ['שוויון בלי תרגיל מימין', 'g2-equal-sign', 6, q => { q.figure.text = '{a} + {b} + {c} = ?'; q.answer = 'a+b+c'; q.wrong = ['a+b+c-1', 'a+b'] }, /אין תרגיל מימין/],
    ['משוואת חיסור בתחנת חיבור', 'g2-eq-add', 1, q => { q.figure.text = '{c} − ? = {a}' }, /לא של התחנה/],
    ['שתי תשובות שפותרות משוואת חיסור', 'g2-eq-sub', 2, q => { q.wrong[1] = 'b' }, /שלוש תשובות שונות|מתאימות/],
    ['אי־שוויון ששתי תשובות מקיימות', 'g2-ineq-add', 1, q => { q.wrong = ['k-1', 'k+2'] }, /מתאימות|פותר/],
    ['סימן הפוך בין תרגילי חיסור', 'g2-ineq-sub', 10, q => { q.pick = '1+(b>d)' }, /מתאימות/],
    ['אומדן שאינו העשרת הקרובה', 'g2-est-sum', 1, q => { q.answer = 'e+10'; q.wrong[1] = 'e' }, /לפי מה שרואים/],
    ['אומדן לא חד בהפרש', 'g2-est-diff', 1, q => { q.where = [] }, /לא חד|שלוש תשובות/],
    ['בדיקה בלי חיסור', 'g2-inverse-add', 1, q => { q.figure.lines[1] = '{a} + {b} = ?'; q.answer = 's'; q.wrong = ['s+1', 's-1'] }, /אחד מהם חיסור/],
    ['חיבור בלי 0 בתחנת האפס', 'g2-zero-add', 1, q => { q.figure.text = '{a} + 1 = ?'; q.answer = 'a+1'; q.wrong = ['a', 'a+10'] }, /אין חיבור עם 0/],
    ['חיסור רגיל בתחנת האפס', 'g2-zero-sub', 1, q => { q.figure.text = '{a} − 1 = ?'; q.answer = 'a-1'; q.wrong = ['a', 'a+1'] }, /אין חיסור של 0/],
    ['המחובר הלא נכון בצד השני', 'g2-commut-add', 1, q => { q.answer = 'b'; q.wrong = ['a+b', 'a'] }, /לא פותרת|מתאימות/],
    ['שלושה מחוברים בלי עשרת שלמה', 'g2-assoc-add', 1, q => { q.let.c = '11-b'; q.let.s = 'a+11'; q.wrong = ['s-10', 's+10'] }, /משלימים לעשרת/],
    ['כיוון הפוך של שינוי הסכום', 'g2-change-sum', 4, q => { q.text = 'בכמה קטן הסכום בתרגיל השני?' }, /הכיוון/],
    ['מחסרים יותר והתוצאה גדלה', 'g2-change-diff', 1, q => { q.answer = 'd+k'; q.wrong[0] = 'd-k' }, /פותר|לא פותרת|מתאימות/],
    ['כפל מחוץ ללוחות', 'g2-mult-repeat', 1, q => { q.vars.t = { in: [3, 6] } }, /מחוץ ללוחות/],
    ['קבוצות לא שוות בתחנת הכפל', 'g2-mult-groups', 3, q => { q.figure = { type: 'groups', counts: ['t', 't+1'], item: 'fish' }; q.then = 'total-1'; q.vars.n = [2, 2] }, /לא שוות|לפי מה שרואים/],
    ['שורות במקום טורים', 'g2-mult-array', 4, q => { q.answer = 'r'; q.wrong = ['c', 'r*c'] }, /לפי מה שרואים/],
    ['קפיצות שלא מתחילות ב־0', 'g2-mult-line', 12, q => { q.figure.jumps[0] = 't'; q.figure.to = '(n+2)*t'; q.then = 'land-jump' }, /שמתחילות ב־0/],
    ['כפל בסיפור לא כפלי', 'g2-mult-spot', 5, q => { q.answer = 'בשקית אחת חמש ובשנייה שלוש'; q.choices = ['בכל שקית חמש סוכריות', 'בשקית אחת חמש ובשנייה שלוש', 'חמש סוכריות ואכלו שתיים'] }, /מתאימות/],
    ['כפל שלא ב־2 בתחנת ה־2', 'g2-table2', 1, q => { q.figure.text = '{n} × 3 = ?'; q.let.p = 'n*3'; q.wrong = ['p-3', 'p+3'] }, /לא בלוח של 2/],
    ['מערך שאינו של 10', 'g2-table10', 2, q => { q.figure.cols = 4; q.let.p = 'n*4'; q.wrong = ['p+4', 'p+n'] }, /לא כפל ב־10/],
    ['המספר הבא בלי קפיצה שלמה', 'g2-table5', 11, q => { q.answer = 'c+1'; q.wrong = ['c+5', 'c-1'] }, /לפי מה שרואים/],
    ['כפולה שאינה של 4', 'g2-table4', 12, q => { q.answer = 'p+2'; q.wrong = ['p+1', 'p+3'] }, /לא אחת|רק אחת|אף אחת|נכונות/],
    ['חלוקה עם שארית', 'g2-div-share', 3, q => { q.let.p = 'n*t+1' }, /לא מתחלק/],
    ['מספר הקבוצות במקום הגודל שלהן', 'g2-div-fit', 2, q => { q.answer = 't'; q.wrong = ['n', 'p']; q.then = 'each' }, /לפי מה שרואים/],
    ['חילוק ב־3 בתחנת ה־2', 'g2-div2', 1, q => { q.figure.text = '{p} : 3 = ?'; q.let.p = 'n*3' }, /לא בחילוק ב־2/],
    ['חילוק ב־5 בתחנת ה־10', 'g2-div10', 4, q => { q.text = '{p} שקלים מחלקים שווה בשווה בין 5 ילדים. כמה יקבל כל ילד?'; q.let.p = 'n*5'; q.where = ['p-5>n+1']; q.wrong = ['p-5', 'n+1'] }, /לא חילוק ב־10/],
    ['קבוצות של 4 בתחנת ה־5', 'g2-div5', 3, q => { q.figure.each = 4; q.let.p = 'n*4' }, /לא חילוק ב־5/],
    ['שורות של 5 בתחנת ה־4', 'g2-div4', 10, q => { q.text = q.text.replace('של 4', 'של 5'); q.let.p = 'n*5' }, /לא חילוק ב־4/],
    ['חצי של מספר אי־זוגי', 'g2-half', 4, q => { q.let.p = '2*n+1' }, /אין חצי שלם/],
    ['תרגיל כפל לא נכון לבדיקה', 'g2-inverse-mult', 5, q => { q.answer = '{n} × {t} = {p+t}'; q.wrong = ['{n} × {t} = {p}', '{n} + {t} = {p}'] }, /לפי מה שרואים|מתאימות/],
    ['כפל באפס שנותן את המספר', 'g2-zero-mult', 1, q => { q.answer = '{n} × 0 = {n}'; q.wrong = ['{n} × 0 = 0', '0 × {n} = {n}'] }, /מתאימות/],
    ['כפל ב־1 שמוסיף 1', 'g2-one-mult', 4, q => { q.answer = 'n+1'; q.wrong = ['n-1', 'n'] }, /לפי מה שרואים|מתאימות/],
    ['חילוק של 0 שנותן את המחלק', 'g2-zero-div', 1, q => { q.answer = '0 : {t} = {t}'; q.wrong = ['0 : {t} = 0', '{t} : {t} = 0'] }, /מתאימות/],
    ['מספר חלקי עצמו שווה 0', 'g2-one-div', 4, q => { q.answer = '{n} : 1'; q.wrong = ['{n} : {n}', '{n} − 1'] }, /מתאימות/],
    ['ציורים שאינם הפוכים', 'g2-commut-mult', 3, q => { q.figure.of[1].rows = 'b+1'; q.let.p = '(b+1)*a'; q.then = 'b_total' }, /לא הפוכים/],
    ['זוג שלא משלים לעשר', 'g2-assoc-mult', 2, q => { q.answer = '2 × {b}'; q.wrong = ['{2} × {5}', '{b} × 5'] }, /מתאימות/],
    ['משוואת כפל שפתרונה לא הגורם', 'g2-eq-mult', 3, q => { q.answer = 'n-1'; q.wrong = ['n', 't'] }, /מתאימות/],
    ['מספר מחולק שלא מתאים לתוצאה', 'g2-eq-div', 1, q => { q.answer = 'p+t'; q.wrong = ['p', 'n+t'] }, /מתאימות/],
    ['אי־שוויון עם שתי תשובות', 'g2-ineq-mult', 1, q => { q.wrong = ['m+1', 'm-1'] }, /מתאימות/],
    ['אומדן בלי עיגול', 'g2-est-mult', 1, q => { q.answer = 'x*t'; q.wrong = ['10*r*t', '10*r*t+10*t'] }, /לפי מה שרואים/],
    ['עיגול כמצולע', 'g2-polygon', 3, q => { q.answer = { type: 'shape', kind: 'circle' }; q.wrong = [{ type: 'shape', kind: 'pentagon' }, { type: 'shape', kind: 'curvy' }]; q.then = 'polygon==0' }, /מתאימות|לא מתאים/],
    ['חיתוך שלא נותן משולשים', 'g2-poly-split', 1, q => { q.figure.cut = [1.5, 3.5]; q.then = 'piece1==4 && piece2==4'; q.answer = 'שני ריבועים'; q.choices = ['שני משולשים', 'שני ריבועים', 'משולש ומרובע'] }, /לפי מה שרואים/],
    ['חלקים שלא מרכיבים את הצורה', 'g2-poly-join', 1, q => { q.figure.of[1] = { type: 'shape', kind: 'square' } }, /מתאימות|לא מתאים/],
    ['קריאת הסוף במקום האורך', 'g2-len-cm', 2, q => { q.answer = 's+n'; q.wrong = ['n', 'n+1']; q.then = 'end1' }, /לפי מה שרואים/],
    ['קטע באורך הלא נכון', 'g2-len-draw', 1, q => { q.figure.segs[1] = 'n+3' ; q.figure.segs[3] = 'n+3'; q.figure.segs[5] = 'n+3' }, /מתאימות|לפי השרטוט/],
    ['קטע שנגמר על שנתה', 'g2-len-about', 1, q => { q.figure.segs[1] = 'n' }, /על שנתה|לפי השרטוט|מתאים/],
    ['חבל בסנטימטרים', 'g2-len-meter', 1, q => { q.answer = 'אורך של עיפרון'; q.choices = ['אורך של חדר', 'אורך של עיפרון', 'אורך של מחק'] }, /לפי מה שרואים/],
    ['סדר הפוך', 'g2-len-order', 3, q => { q.answer = 'א, ג, ב'; q.choices = ['ב, ג, א', 'א, ג, ב', 'ג, ב, א']; q.then = 'len1>len3 && len3>len2' }, /לפי מה שרואים/],
    ['קו שבור בלי קטע אחד', 'g2-broken-measure', 1, q => { q.answer = 'a+c'; q.wrong = ['a+b+c', 'a+b']; q.then = 'total-b' }, /לפי מה שרואים/],
    ['קטע חסר שלא משלים לאורך', 'g2-broken-total', 4, q => { q.let.t = 'a+b+c+1' }, /לפי מה שרואים/],
    ['ריבוע כמשולש', 'g2-triangle', 1, q => { q.answer = { type: 'shape', kind: 'square' }; q.wrong = [{ type: 'shape', kind: 'tri-iso' }, { type: 'shape', kind: 'curvy' }]; q.then = 'sides==4' }, /מתאימות|לא מתאים/],
    ['שווה־צלעות עם שתי צלעות שוות', 'g2-tri-equal', 1, q => { q.figure.sides = ['a', 'a', 'a+1'] }, /לפי מה שרואים|מתאים/],
    ['שווה־שוקיים בלי צלעות שוות', 'g2-tri-iso', 1, q => { q.figure.sides = ['a', 'a+1', 'b'] ; q.where = [...q.where, 'b!=a+1', 'b<2*a'] }, /לפי מה שרואים|מתאים/],
    ['אורכים שלא סוגרים משולש', 'g2-tri-scalene', 4, q => { q.where = ['a<b', 'b<c']; q.vars = { a: [2, 3], b: [4, 5], c: [9, 10] } }, /לא סוגרים|אין מצולע/],
    ['שונה־צלעות שנקרא שווה־שוקיים', 'g2-tri-sort', 3, q => { q.pick = '2'; q.then = 'equal==0' }, /לפי מה שרואים/],
    ['קו קיפול שאינו סימטרייה', 'g2-tri-sym', 1, q => { q.figure.fold = [1, 2.5] }, /לפי מה שרואים|מתאים/],
    ['זווית חדה שנקראת ישרה', 'g2-right', 2, q => { q.figure.deg = 50; q.then = 'deg<90' }, /לפי מה שרואים/],
    ['מעוין עם 4 זוויות ישרות', 'g2-right-poly', 3, q => { q.answer = { type: 'shape', kind: 'rhombus' }; q.wrong = [{ type: 'shape', kind: 'square' }, { type: 'shape', kind: 'trapezoid' }] }, /מתאימות|לא מתאים/],
    ['צלחת עם זווית ישרה', 'g2-right-life', 1, q => { q.answer = 'פרוסה של פיצה'; q.choices = ['פינה של ספר', 'קצה של עיפרון מחודד', 'פרוסה של פיצה'] }, /מתאימות/],
    ['שטח במקום היקף', 'g2-per-measure', 2, q => { q.answer = 'w*h'; q.wrong = ['2*(w+h)', '2*(w+h)+4']; q.then = 'side1*side2' }, /לפי מה שרואים/],
    ['כפל במספר צלעות לא נכון', 'g2-per-equal', 2, q => { q.answer = '4*a'; q.wrong = ['5*a', '6*a'] }, /לפי מה שרואים/],
    ['צלע חסרה בלי דרך לדעת אותה', 'g2-per-missing', 3, q => { q.text = 'מה ההיקף של המשולש?'; q.figure.sides = ['a', 'a+1', 'b']; q.answer = '2*a+1+b'; q.wrong = ['a+b', '2*a+2*b'] }, /אין דרך|לא שווה/],
    ['צלע מהיקף בלי להוריד את הידוע', 'g2-per-side', 2, q => { q.answer = 'p'; q.wrong = ['c', 'c+1'] }, /לפי מה שרואים/],
    ['תיבה שנקראת קובייה', 'g2-box', 1, q => { q.answer = { type: 'solid', kind: 'box', w: 'a+1', h: 'a', d: 'a-1' }; q.wrong = [{ type: 'solid', kind: 'box', w: 'a', h: 'a', d: 'a' }, { type: 'solid', kind: 'prism3' }]; q.then = 'faces==6 && w>h' }, /מתאימות|לא מתאים/],
    ['פאות של מנסרה כמו של פירמידה', 'g2-prism', 3, q => { q.answer = '4'; q.wrong = ['5', '6'] }, /לפי מה שרואים/],
    ['פירמידה עם קודקודים של מנסרה', 'g2-pyramid', 4, q => { q.answer = '8'; q.wrong = ['5', '10'] }, /לפי מה שרואים/],
    ['גליל במקום חרוט', 'g2-round', 4, q => { q.figure.kind = 'cylinder' }, /לפי מה שרואים/],
    ['פאות של פירמידה במנסרה', 'g2-faces', 4, q => { q.figure.kind = 'pyramid5' }, /לפי מה שרואים/],
    ['מקצועות של קובייה בפירמידה', 'g2-edges', 2, q => { q.answer = '12'; q.wrong = ['8', '16'] }, /לפי מה שרואים/],
    ['קודקודים של פירמידה במנסרה', 'g2-vertices', 3, q => { q.figure.kind = 'pyramid3' }, /לפי מה שרואים/],
    ['בסיס משושה למחומשת', 'g2-bases', 11, q => { q.answer = 'משושה'; q.choices = ['מחומש', 'מלבן', 'משושה'] }, /לפי מה שרואים/],
    ['מנסרה שנספרת כפירמידה', 'g2-solids-sort', 5, q => { q.figure.of[1] = { type: 'solid', kind: 'pyramid6' } }, /לפי מה שרואים/],
    ['התיבה הקטנה במקום הגדולה', 'g2-vol-direct', 1, q => { q.figure = { ...q.figure, of: q.figure.of.map(f => ({ ...f, w: f.w.replace('a+', 'a+5-'), h: f.h.replace('b+', 'b+5-'), d: f.d.replace('c+', 'c+5-') })) } }, /לפי מה שרואים|לפי השרטוט/],
    ['כמות בלי הערך של כל ציור', 'g2-vol-between', 5, q => { q.answer = 'y'; q.wrong = ['b', 'b+2'] }, /לפי מה שרואים/],
    ['מבנה בלי מגדל אחד', 'g2-cubes-build', 1, q => { q.answer = 'a+b'; q.wrong = ['a+b+c', 'b+c'] }, /לפי מה שרואים/],
    ['שכבה אחת במקום כל התיבה', 'g2-cubes-box', 3, q => { q.answer = 'w*d'; q.wrong = ['w*d*h', 'w+d+h'] }, /לפי מה שרואים/],
    ['המחוג הקצר על המספר הבא', 'g2-clock-hour', 4, q => { q.answer = 'h+1'; q.wrong = ['h', '12'] }, /לפי מה שרואים/],
    ['חצי שעה כשהשעון עגול', 'g2-clock-half', 1, q => { q.figure.min = 0 }, /לפי מה שרואים/],
    ['שעה אחת יותר מבין השעונים', 'g2-digital-hour', 7, q => { q.answer = 'd+1'; q.wrong = ['d', 'd-1'] }, /לפי מה שרואים/],
    ['שעה עגולה בשעון של חצי', 'g2-digital-half', 2, q => { q.answer = '{h}:00'; q.wrong = ['{h+1}:30', '{h}:30'] }, /לפי מה שרואים/],
    ['השעה הדיגיטלית בלי להוריד 12', 'g2-clock-24', 5, q => { q.answer = 'h'; q.wrong = ['h-12', 'h-10'] }, /לפי מה שרואים/],
    ['משך שסופר את שעת ההתחלה', 'g2-time-hours', 1, q => { q.answer = 'd+1'; q.wrong = ['d', 'h+d'] }, /לפי מה שרואים/],
    ['וחצי כשהסוף עגול', 'g2-time-half', 1, q => { q.figure.of[1].min = 0 }, /לפי מה שרואים/],
    ['כל הקפיצות במקום אלה שאחרי 12', 'g2-time-noon', 10, q => { q.answer = 'd'; q.wrong = ['h+d-12', 'h+d-13'] }, /לפי מה שרואים/],
    ['קורא את השורה של התפוח', 'g2-table-read', 1, q => { q.answer = 'a'; q.wrong = ['b', 'c'] }, /לפי מה שרואים/],
    ['ספירה של כל הצורות במקום העיגולים', 'g2-table-build', 1, q => { q.answer = '9'; q.wrong = ['3', '4'] }, /לפי מה שרואים/],
    ['כל קו כאילו הוא ילד אחד', 'g2-bar-read', 3, q => { q.answer = 'a/2'; q.wrong = ['a', 'b'] }, /לפי מה שרואים/],
    ['דיאגרמה שהעמודות בה הפוכות', 'g2-bar-build', 2, q => { q.figure.of[0].values = ['b', 'a', 'c']; q.figure.of[1].values = ['b', 'a', 'c']; q.figure.of[2].values = ['b', 'a', 'c'] }, /לא בדיוק שרטוט אחד|לפי מה שרואים/],
    ['כל ציור כאילו הוא כוכב אחד', 'g2-picto-read', 1, q => { q.answer = 'b/2'; q.wrong = ['b', 'a'] }, /לפי מה שרואים/],
    ['ציור לכל כוכב', 'g2-picto-build', 1, q => { q.answer = 'x'; q.wrong = ['x/2', 'x/2+1'] }, /לפי מה שרואים/],
    ['שני נתונים לא מתאימים', 'g2-data-convert', 1, q => { q.figure.of[1].values = ['a+1', 'b+1', 'c'] }, /יותר מנתון אחד|לפי מה שרואים/],
  ]
  let missed = 0
  const only = process.argv.slice(2).filter(a => !a.startsWith('--')), cases = [...CASES, ...CASES_G3].filter(c => !only.length || only.some(o => c[1].startsWith(o)))
  for (const [name, topic, n, edit, expect] of cases) {
    const hit = change(topic, n, edit).find(m => expect.test(m))
    if (!hit) missed++
    console.log(`${hit ? 'נתפס ' : 'לא נתפס'}  ${name}${hit ? `  ←  ${hit}` : ''}`)
  }
  /* בכל שאלה של כיתה ג׳: מחליפים בין התשובה לשגויה הראשונה, והכלל של התחנה לבדו צריך לתפוס */
  let swapped = 0, blind = 0, seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (const topic of Object.keys(STATIONS_G3).filter(t => (!only.length || only.some(o => t.startsWith(o))) && existsSync(join(dir, `${t}.json`)))) for (const q of load(topic).questions) {
    let caught = 0
    for (let i = 0; i < 4; i++) { const v = Q.draw(q, rnd), b = Q.build(q, v); b.answer = b.choices.find(c => c !== b.answer); let hit = false; STATIONS_G3[topic](b, q, v, m => { hit ||= /לפי מה שרואים/.test(m) }); caught += hit }
    swapped++
    if (caught < 4) { blind++; missed++; console.log(`לא נתפס  ${q.id}: תשובה שגויה במקום הנכונה`) }
  }
  if (swapped) console.log(`\n${swapped - blind} מתוך ${swapped} החלפות של תשובה נתפסו`)
  console.log(`\n${cases.length - (missed - blind)} מתוך ${cases.length} קלקולים נתפסו`)
  process.exit(missed ? 1 : 0)
}

const only = process.argv.slice(2).filter(a => !a.startsWith('--'))
const names = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => basename(f, '.json')).filter(n => !only.length || only.includes(n))
if (!names.length) { console.error('לא נמצא מאגר'); process.exit(1) }
const seen = new Set()
let failed = false
for (const name of names) {
  const bank = load(name), out = process.argv.includes('--places') ? [] : checkBank(bank, name, seen)
  if (out.length) failed = true
  if (process.argv.includes('--places')) { places(bank.questions); if (places.last) console.log(`| \`${name}\` | ${places.last.part.map(p => Math.round(100 * p) + '%').join(' | ')} | ${places.last.count} |`); continue }   // לטבלה שבהערות
  console.log(out.length ? `✗ ${name}\n  ${out.join('\n  ')}` : `✓ ${name}: ${bank.questions.length} שאלות`)
}
// תחנה עם קרב ובלי מאגר: הקרב נפתח וחוזר מיד לאזור
for (const f of readdirSync(join(root, 'content', 'worlds')).filter(f => /^g\d\.json$/.test(f)))
  for (const s of JSON.parse(readFileSync(join(root, 'content', 'worlds', f), 'utf8')).stations)
    if (s.games?.includes('wordduel') && !existsSync(join(dir, `${s.id}.json`))) { failed = true; console.log(`✗ ${s.id}: יש wordduel ב-games ואין מאגר שאלות`) }
process.exitCode = failed ? 1 : 0
