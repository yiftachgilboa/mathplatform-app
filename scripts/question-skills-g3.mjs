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

/* 1. קריאה וכתיבה */
const says = n => c => fromWords(String(c).replace(/^ו/, '')) === n
rule('g3-read-words', [
  [/מה אומרים אחרי/, n => c => /^ו/.test(c) && fromWords(c.slice(1)) === n[0] % 1000],
  [/מה אומרים ראשון/, n => says(1000 * digit(n[0], 1000))],
  [/שבא מיד אחרי/, n => says(n[0] + 1)],
  [/ספרת האלפים היא/, n => says(1000 * n[0] + 10 * n[1])],
  [/הקטן מהם/, n => says(Math.min(...n))],
  [/איך|קוראים/, n => says(n[0])],
], (b, n, need) => { need(!b.figure, 'בתחנה הזו המספר כתוב בטקסט'); need(b.say && !/\d/.test(b.say), 'ההקראה תגלה את התשובה: צריך say בלי מספרים'); need(n.some(x => x > 999) || /ספרת האלפים/.test(b.text), 'צריך מספר בן ארבע ספרות') })
rule('g3-read-digits', [
  [/כמה אפסים/, (_n, b) => String(inWords(b.text)[0]).split('0').length - 1],
  [/מה המספר הגדול/, (_n, b) => Math.max(...inWords(b.text))],
  [/מוסיפים עוד אחד/, (_n, b) => inWords(b.text)[0] + 1],
  [/./, (_n, b) => inWords(b.text)[0]],
], (b, n, need) => { need(!n.length, 'בתחנה הזו אין ספרות בשאלה'); need(inWords(b.text)[0] > 999, 'צריך מספר בן ארבע ספרות במילים') })
const zeros = n => digits(n).filter(x => !x).length
const arranged = list => { const out = []; const go = (at, rest) => rest.length ? rest.forEach((x, i) => go([...at, x], rest.filter((_, j) => j !== i))) : at[0] && out.push(+at.join('')); go([], list); return out }
rule('g3-zero-digit', [
  [/ספרת העשרות היא 0/, () => c => c > 999 && digit(c, 10) === 0],
  [/ואין בו מאות/, n => 1000 * n[0] + 10 * n[1] + n[2]],
  [/איזו ספרה מסתתרת/, (_n, b, need) => { const w = inWords(b.text)[0]; need(w === b.figure.n, 'המספר בטבלה שונה מהמספר במילים'); return digit(w, b.figure.hide[0]) }],
  [/כמה פעמים/, n => zeros(n[1])],
  [/מוחקים את ה־0/, n => +String(n[1]).replace('0', '')],
  [/כותבים 0 בין/, ([n, , b, c]) => +String(n).replace(`${b}${c}`, `${b}0${c}`)],
  [/ארגזים של 1000/, n => n[0] * 1000 + n[2]],
  [/הקטן ביותר/, n => Math.min(...arranged(n))],
  [/הגדול ביותר/, n => Math.max(...arranged(n))],
  [/קטן מ־.*ספרת המאות/, n => c => c < n[0] && c > 999 && digit(c, 100) === 0],
  [/מחליפים בין הספרות 0/, ([n, , b]) => +String(n).replace(/./g, x => +x === b ? '0' : x === '0' ? b : x)],
  [/במקום ה־0/, ([n, x]) => +String(n).replace('0', x) - n],
], (b, n, need) => need(/0/.test(b.text) || /אפס|אין בו/.test(b.text) || String(b.figure?.n ?? '').includes('0') || String(b.answer).includes('0'), 'בתחנת האפס צריך 0'))
spoil('g3-read-words', 'מאות במקום עשרות', 1, q => { q.answer = '{@1000*a+100*b}'; q.wrong[1] = '{@1000*a+b}' })
spoil('g3-read-digits', 'שכחו את האפסים', 2, q => { q.answer = '100*a+b'; q.wrong[1] = '1000*a+b' })
spoil('g3-zero-digit', 'ה־0 במקום הלא נכון', 6, q => { q.answer = '1000*a+10*b+c'; q.wrong[0] = '1000*a+100*b+c' })

/* 2. המבנה העשרוני */
const PLACE = { יחידות: 1, עשרות: 10, מאות: 100, אלפים: 1000 }
const at4 = n => [1000, 100, 10, 1].map(p => digit(n, p) * p)
const swap = (n, x, y) => +String(n).replace(/./g, c => +c === x ? y : +c === y ? x : c)
const swapAt = (n, p, q) => n + (digit(n, q) - digit(n, p)) * p + (digit(n, p) - digit(n, q)) * q
const where = (n, d) => [1, 10, 100, 1000].filter(p => digit(n, p) === d && p <= n)
const only1 = (n, d, need) => { const w = where(n, d); need(w.length === 1, `הספרה ${d} כתובה ב־${n} יותר מפעם אחת`); return w[0] }
rule('g3-place-value', [
  [/^כמה שווה הספרה \d/, ([d, n], _b, need) => d * only1(n, d, need)],
  [/הצהובה/, (_n, b) => digit(b.figure.n, b.figure.mark[0]) * b.figure.mark[0]],
  [/באיזה מקום/, ([d, n], _b, need) => Object.keys(PLACE).find(k => PLACE[k] === only1(n, d, need))],
  [/במקום המאות/, ([n]) => digit(n, 100)],
  [/באיזה מספר הספרה/, ([d, v]) => c => where(c, d).some(p => p * d === v)],
  [/מה ההבדל/, ([d, n], _b, need) => { const w = where(n, d); need(w.length === 2, 'צריך אותה ספרה פעמיים'); return (w[1] - w[0]) * d }],
  [/שווה יותר מכל/, ([n], _b, need) => { need(digit(n, 1000) < Math.max(...digits(n)), 'ספרת האלפים צריכה להיות לא הגדולה'); return digit(n, 1000) }],
  [/מסתתרת/, (_n, b, need) => { const w = inWords(b.text)[0]; need(w === b.figure.n, 'המספר בטבלה שונה מהמילים'); return digit(w, 10) }],
  [/באיזה מהם היא שווה יותר/, ([d, x, y], _b, need) => only1(x, d, need) > only1(y, d, need) ? x : y],
  [/פי כמה/, ([, d, v]) => v / d],
  [/ספרת האלפים וספרת העשרות/, ([n]) => at4(n)[0] + at4(n)[2]],
  [/מחקו ממנו/, ([n, d], _b, need) => d * only1(n, d, need)],
])
rule('g3-decompose', [
  [/איזה פירוק מתאים|מתאים ל־/, ([n]) => c => sum(numbers(c)) === n && numbers(c).every(x => /^[1-9]0*$/.test(x))],
  [/חלק העשרות/, ([n]) => at4(n)[2]],
  [/כמה מאות/, ([n]) => digit(n, 100)],
  [/לא שייך/, ([n]) => c => !at4(n).includes(c)],
  [/צריך לתקן/, ([n, ...p]) => c => p.includes(c) && !at4(n).includes(c)],
  [/מורידים מ־/, ([n]) => n % 100],
])
rule('g3-compose', [
  [/^במספר \d אלפים/, n => 1000 * n[0] + 100 * n[1] + 10 * n[2] + n[3]],
  [/קלפים של 1000/, n => n[0] * n[1] + n[2] * n[3]],
  [/^יש \d מאות/, n => 100 * n[0] + 1000 * n[1] + n[2]],
  [/שטרות של 100/, n => n[0] * n[1] + n[2] * n[3]],
  [/^קופסה: 1000/, n => n[0] * n[2] + n[1] * n[3] + n[4]],
  [/מאות כמו מספר היחידות/, n => 1000 * n[0] + 10 * n[1] + 101 * n[2]],
  [/ארונות של 1000/, n => n[0] * n[1] + n[2] * n[3]],
])
const inUnits = c => sum([...String(c).matchAll(/(\d+) (אלפים|מאות|עשרות|יחידות)/g)].map(m => m[1] * PLACE[m[2]]))
rule('g3-two-forms', [
  [/^כמה הם|עשרות הן כמה|^\d+ מאות ועוד/, (_n, b) => inUnits(b.text) ],
  [/הם כמה מאות/, ([n], _b, need) => { need(n % 100 === 0, 'מאות שלמות'); return n / 100 }],
  [/ועוד כמה יחידות/, ([n, k]) => n - 100 * k],
  [/ועוד כמה עשרות/, ([n, k]) => (n - 1000 * k) / 10],
  [/^מה שווה ל־/, ([k]) => c => inUnits(c) === 100 * k],
  [/קופסאות מלאות/, ([n]) => Math.floor(n / 100)],
  [/אלפים ו־\d+ מאות/, ([a, k]) => 1000 * a + 100 * k],
  [/שטרות של 100/, n => n[0] * n[1] + n[2] * n[3]],
  [/לא שווה/, ([n]) => c => inUnits(c) !== n],
])
rule('g3-digit-change', [
  [/ספרת המאות של \d+ הופכת ל־/, ([n, x]) => n + 100 * (x - digit(n, 100))],
  [/ספרת האלפים של \d+ הופכת ל־/, ([n, x]) => n + 1000 * (x - digit(n, 1000))],
  [/ספרת העשרות של \d+ גדלה/, ([n, x], _b, need) => { need(digit(n, 10) + x < 10, 'ספרה לא עוברת את 9'); return 10 * x }],
  [/הצהובה/, ([x], b) => { const { n, mark: [p] } = b.figure; return n + p * (x - digit(n, p)) }],
  [/משתנה מ־/, ([, x, y]) => `גדל ב־${100 * (y - x)}`],
  [/איזו ספרה השתנתה/, ([n, m], _b, need) => { const w = [1, 10, 100, 1000].filter(p => digit(n, p) !== digit(m, p)); need(w.length === 1, 'השתנתה יותר מספרה אחת'); return 'ספרת ה' + Object.keys(PLACE).find(k => PLACE[k] === w[0]) }],
  [/ספרת האלפים של \d+ קטנה/, ([n, x], _b, need) => { need(digit(n, 1000) > x, 'ספרה לא יורדת מתחת ל־0'); return n - 1000 * x }],
  [/לאיזו ספרה משנים/, ([n, m], _b, need) => { need(Math.abs(n - m) % 10 === 0 && Math.floor(n / 100) === Math.floor(m / 100), 'רק ספרת העשרות משתנה'); return digit(m, 10) }],
  [/מחליפים כל/, ([n, x]) => +String(n).replaceAll(x, '0')],
  [/גדלה ב־.*קטנה ב־/, ([n, x, y], _b, need) => { need(digit(n, 100) + x < 10 && digit(n, 1) >= y, 'ספרה מחוץ לתחום'); return n + 100 * x - y }],
  [/התאפסה/, ([n]) => at4(n)[0]],
  [/ששינו ספרה אחת/, ([x, n], _b, need) => { need(digit(n, 100) + x / 100 < 10, 'השתנתה יותר מספרה אחת'); return n + x }],
])
rule('g3-digit-move', [
  [/מחליפים בין הספרות|החליפו בו בין הספרות/, ([n, x, y]) => swap(n, x, y)],
  [/בין ספרת העשרות לספרת היחידות/, ([n]) => swapAt(n, 10, 1)],
  [/אותן ספרות/, (n, _b, need) => { need([...String(n[0])].sort().join() === [...String(n[1])].sort().join(), 'לא אותן ספרות'); return Math.max(...n) }],
  [/ממקום המאות למקום האלפים/, ([x]) => 1000 * x],
  [/לספרת המאות\. מה קורה/, ([n]) => swapAt(n, 1000, 100) > n ? 'גדל' : swapAt(n, 1000, 100) < n ? 'קטן' : 'לא משתנה'],
  [/הגדול ביותר/, n => Math.max(...arranged(n))],
  [/הקטן ביותר/, n => Math.min(...arranged(n))],
  [/ובמקומה 0/, ([x, , n], _b, need) => { need(digit(n, 10) === x && !digit(n, 100), 'הספרה לא במקום העשרות'); return 100 * x - 10 * x }],
  [/בין ספרת האלפים לספרת היחידות/, ([n]) => swapAt(n, 1000, 1)],
  [/אילו ספרות החלפנו/, ([n, m]) => c => swap(n, ...numbers(c)) === m],
  [/נהיה קטן יותר/, () => c => swapAt(c, 100, 10) < c],
])
const riddles = [
  [/שאר הספרות שלי הן/, n => c => digit(c, 1000) === n[0] && [1, 10, 100].every(p => digit(c, p) === n[1])],
  [/אני גדול מ־\d+, וספרת המאות/, n => c => c > n[0] && digit(c, 100) === n[1]],
  [/כל הספרות שלי שוות/, n => c => new Set(digits(c)).size === 1 && c > n[0] && c < n[1]],
  [/ספרת האלפים שלי זוגית/, () => c => digit(c, 1000) % 2 === 0 && c % 10 === 0],
  [/גדולה ב־\d מספרת האלפים/, n => c => digit(c, 100) === digit(c, 1000) + n[0]],
  [/^סכום הספרות/, n => c => sum(digits(c)) === n[0] && digit(c, 1000) === n[1]],
  [/אין לי ספרות זהות/, n => c => new Set(digits(c)).size === String(c).length && c > n[0]],
  [/ספרת העשרות שלי היא 0/, n => c => digit(c, 10) === 0 && c < n[1]],
  [/פי 2 מספרת העשרות/, () => c => c % 10 === 2 * digit(c, 10)],
  [/הקטן ביותר/, n => 1000 * n[0] + 10 * n[1]],
  [/הגדול ביותר/, n => 1000 * n[0] + 100 * n[1] + 99],
  [/אני זוגי/, n => c => c % 2 === 0 && c > n[0] && sum(digits(c)) === n[1]],
]
rule('g3-clues', riddles)
spoil('g3-place-value', 'הספרה במקום הערך שלה', 1, q => { q.answer = 'b'; q.wrong[1] = '100*b' })
spoil('g3-decompose', 'חלק ששייך לפירוק', 9, q => { q.answer = '100*b'; q.wrong[0] = '10*b' })
spoil('g3-compose', 'האפס נשכח', 2, q => { q.answer = '1000*a+10*b+e'; q.wrong[1] = '1000*a+100*b+e' }, /לא פותרת|לפי מה שרואים/)
spoil('g3-two-forms', 'מאות כאילו הן עשרות', 5, q => { q.answer = '10*k+r'; q.wrong[0] = '100*k+r' })
spoil('g3-digit-change', 'בכמה הספרה גדלה, ולא המספר', 3, q => { q.answer = 'x'; q.wrong[0] = '10*x' })
spoil('g3-digit-move', 'החליפו מקומות אחרים', 2, q => { q.answer = '1000*a+100*c+10*b+e'; q.wrong[0] = '1000*a+100*b+10*e+c' })
spoil('g3-clues', 'שתי תשובות מתאימות לרמז', 2, q => { q.wrong[0] = '1000*a+1000+100*b+10*c+e' })
