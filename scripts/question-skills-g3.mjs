// הכלל של כל תחנה בכיתה ג׳ (scripts/check-questions.mjs ← SKILLS), וקלקול לכל תחנה (CASES).
// כמו ב-question-skills.mjs: פתרון שני, רק ממה שהילד רואה (הטקסט, השרטוט והתשובות), בלי vars, בלי answer ובלי then.
//   rule(מזהה, [[תבנית בטקסט, פתרון], …], מיומנות)
//   פתרון(מספרים שבטקסט, b) מחזיר את התשובה, או תנאי שרק התשובה הנכונה מקיימת. בלי תבנית מתאימה: תרגיל עם ? נפתר בהצבה.
//   מיומנות(b, מספרים, need) מוודאת שזו המיומנות של התחנה, למשל שאין המרה בתחנה ״ללא שבירת עשר״.

export const SKILLS = {}, CASES = []

const numbers = s => (String(s).match(/\d+/g) ?? []).map(Number)
const sum = list => list.reduce((s, x) => s + x, 0)
const digit = (n, at) => Math.floor(n / at) % 10   // at: 1, 10, 100, 1000
const digits = n => String(n).split('').map(Number)
const up = list => [...list].sort((x, y) => x - y), down = list => up(list).reverse()
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
/* ערך של תרגיל, לפי סדר הפעולות של JavaScript. לא המחשבון של המנוע, כדי שטעות שם תיתפס */
function value(text) {
  const js = String(text).replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-').replace(/([<>])=/g, '$1=').replace(/(?<![<>])=/g, '===')
  if (!/^[\d\s+\-*/()<>=.]+$/.test(js)) return NaN
  return Function(`return (${js.replace(/\b0+(?=\d)/g, '')})`)()
}
/* תרגיל עם ≈ או בלי: שני הצדדים */
const mathLines = f => f.lines ?? [f.text]
const fits = (f, c) => mathLines(f).filter(l => l.includes('?')).every(l => value(l.replaceAll('?', typeof c === 'number' || /^\d+$/.test(c) ? c : `(${c})`)) === true)

/* מילים ← מספר, עד 10,000. נכתב בנפרד מ-words שבמנוע */
const UNIT = { אחת: 1, שתיים: 2, שתים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9 }
const TEN = { עשר: 10, עשרים: 20, שלושים: 30, ארבעים: 40, חמישים: 50, שישים: 60, שבעים: 70, שמונים: 80, תשעים: 90 }
const THOUSAND = { שלושת: 3, ארבעת: 4, חמשת: 5, ששת: 6, שבעת: 7, שמונת: 8, תשעת: 9, עשרת: 10 }
export function fromWords(text) {
  const w = String(text).trim().split(/\s+/), bare = i => (w[i] ?? '').replace(/^ו/, '')
  let n = 0, i = 0, parts = 0, last = 0
  const took = (k, size) => { n += size; last = i; i += k; parts++ }
  if (w[0] === 'אפס' && w.length === 1) return 0
  if (w[0] === 'אלף') took(1, 1000); else if (w[0] === 'אלפיים') took(1, 2000); else if (THOUSAND[w[0]] && w[1] === 'אלפים') took(2, 1000 * THOUSAND[w[0]])
  if (bare(i) === 'מאה') took(1, 100); else if (bare(i) === 'מאתיים') took(1, 200); else if (UNIT[bare(i)] >= 3 && w[i + 1] === 'מאות') took(2, 100 * UNIT[bare(i)])
  if (w[i + 1] === 'עשרה' && UNIT[bare(i)]) took(2, 10 + UNIT[bare(i)])
  else { if (TEN[bare(i)]) took(1, TEN[bare(i)]); if (UNIT[bare(i)]) took(1, UNIT[bare(i)]) }
  // ו׳ החיבור: בדיוק לפני החלק האחרון
  if (i !== w.length || !n || (parts > 1) !== /^ו/.test(w[last]) || w.some((x, j) => j !== last && /^ו/.test(x))) return NaN
  return n
}
const inWords = text => [...text.matchAll(/״([^״]+)״/g)].map(m => fromWords(m[1])).filter(n => !Number.isNaN(n))

const LETTERS = ['א', 'ב', 'ג', 'ד']
const letter = i => LETTERS[i]   // 0 = א
/* חיבור וחיסור: האם יש המרה באחד המקומות */
const carries = list => { let c = 0, any = false; for (const at of [1, 10, 100, 1000]) { const s = sum(list.map(n => digit(n, at))) + c; if (s > 9) any = true; c = Math.floor(s / 10) } return any }
const borrows = (a, b) => [1, 10, 100, 1000].some(at => digit(a, at) < digit(b, at))
const round = (n, to) => Math.floor((n + to / 2) / to) * to

export function rule(id, table, skill) {
  SKILLS[id] = (b, _q, _v, bad) => {
    const n = numbers(b.text), need = (ok, m) => { if (!ok) bad(m) }, hit = table.find(([re]) => re.test(b.text))
    skill?.(b, n, need)
    const open = b.figure?.type === 'math' && mathLines(b.figure).some(l => l.includes('?'))
    if (!hit && !open) return bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
    const right = hit ? hit[1](n, b, need) : c => fits(b.figure, c)
    if (typeof right !== 'function') { if (String(b.answer) !== String(right)) bad(`התשובה ${JSON.stringify(b.answer)}, ולפי מה שרואים ${right}`); return }
    const good = b.choices.filter(c => { const r = right(c); return r === true })
    if (good.length !== 1 || good[0] !== b.answer) bad(`לפי מה שרואים מתאימות: ${good.map(c => typeof c === 'object' ? JSON.stringify(c) : c).join(' | ') || 'אף אחת'}, והתשובה ${JSON.stringify(b.answer)}`)
  }
}
const spoil = (id, name, n, edit, expect = /לפי מה שרואים/) => CASES.push([name, id, n, edit, expect])
/* מחליפים בין התשובה לשגויה הראשונה */
const flip = q => { if (q.choices) { q.choices = [q.choices[1], q.choices[0], q.choices[2]]; if (!q.pick) q.answer = q.choices[0] } else [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] }

/* ==== התחנות, לפי הסדר ב-curriculum.md ==== */
