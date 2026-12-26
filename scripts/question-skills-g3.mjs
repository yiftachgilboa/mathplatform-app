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

/* 3. חיבור במאוזן. addends: המחוברים שבשאלה, בלי נתון מיותר */
const isRound = x => x % 10 === 0, oneDigit = x => /^[1-9]0+$/.test(x), three = x => x > 99 && x < 1000 && !isRound(x)
const KIND = {
  round: l => l.every(isRound) || 'כל המחוברים עגולים',
  numRound: l => l.filter(x => !isRound(x)).length === 1 && l.filter(isRound).every(oneDigit) || 'מספר אחד כלשהו, והשאר עשרות, מאות או אלפים שלמים',
  three: l => l.every(three) && !carries(l) || 'מספרים תלת־ספרתיים בלי המרה',
  threeBreak: l => l.filter(three).length >= 2 && carries(l) || 'מספרים תלת־ספרתיים עם המרה',
  near: l => l.some(x => x > 50 && [1, 2, 3, 97, 98, 99].includes(x % 100)) || 'מחובר שקרוב למאות שלמות',
}
const plus = (kind, list, need) => { const ok = KIND[kind](list); need(ok === true, `לא המיומנות של התחנה (${ok}): ${list.join(' + ')}`); return sum(list) }
const mathNums = b => numbers(mathLines(b.figure)[0].split('=')[0])
const onMath = kind => [/./, (_n, b, need) => plus(kind, b.figure ? mathNums(b) : numbers(b.text), need)]
const twice = kind => ([x, y], _b, need) => x + plus(kind, [x, y], need)   // הראשון, והשני גדול ממנו ב־y
const sameValue = kind => ([n], b, need) => { plus(kind, numbers(b.answer), need); return c => value(c) === n }
rule('g3-add-round', [
  [/כמה מאות יש בתוצאה/, (n, _b, need) => plus('round', n, need) / 100],
  [/אוהדים במשחק/, (n, _b, need) => plus('round', n.slice(0, 2), need)],
  [/בשני הימים יחד/, twice('round')],
  [/איזה תרגיל שווה/, sameValue('round')],
  onMath('round'),
])
rule('g3-add-num-round', [
  [/קנו עוד/, (n, _b, need) => plus('numRound', n.slice(0, 2), need)],
  [/ספרת מאות/, (n, _b, need) => digit(plus('numRound', n, need), 100)],
  onMath('numRound'),
])
rule('g3-add-three', [
  [/^כיתה ג׳1/, (n, _b, need) => plus('three', [n[1], n[3]], need)],
  [/גיל בן/, (n, _b, need) => plus('three', n.slice(0, 2), need)],
  [/איזה תרגיל שווה/, sameValue('three')],
  [/ספרת העשרות בתוצאה/, (n, _b, need) => digit(plus('three', n, need), 10)],
  onMath('three'),
])
rule('g3-add-three-break', [
  [/^(היחידות|העשרות) מתחברות/, (_n, b, need) => { const l = mathNums(b), at = /^היחידות/.test(b.text) ? 1 : 10; need(sum(l.map(x => digit(x, at))) > 10, 'ההמרה לא במקום שכתוב'); return plus('threeBreak', l, need) }],
  [/בשני המדפים יחד/, twice('threeBreak')],
  [/שרשראות/, (n, _b, need) => plus('threeBreak', n.slice(0, 2), need)],
  [/באיזה תרגיל התוצאה/, sameValue('threeBreak')],
  onMath('threeBreak'),
])
rule('g3-add-near', [
  [/מה עושים אחר כך/, ([near, full]) => { const d = near - full; return `${d < 0 ? 'מחסרים' : 'מוסיפים'} ${Math.abs(d)}` }],
  [/הם \d+\. כמה הם/, (n, _b, need) => { need(n[0] + n[1] === n[2] && n[3] === n[0], 'התרגיל שכתוב לא נכון'); return plus('near', n.slice(3), need) }],
  [/כדי ששני הצדדים/, (_n, b, need) => { plus('near', numbers(b.figure.text.split('=')[1]), need); return c => fits(b.figure, c) }],
  [/תנורים/, (n, _b, need) => plus('near', n.slice(0, 2), need)],
  [/התוצאה הנכונה/, (n, _b, need) => { need(n[2] !== n[0] + n[1], 'התוצאה שכתובה צריכה להיות שגויה'); return plus('near', n.slice(0, 2), need) }],
  onMath('near'),
])
spoil('g3-add-round', 'מחובר לא עגול', 1, q => { q.vars.c = [2, 4]; q.figure.text = '{1000*a+100*b+1} + {100*c-1} = ?' }, /לא המיומנות/)
spoil('g3-add-num-round', 'שכחו את האלף החדש', 5, q => { q.answer = 'm+100*c-1000'; q.wrong[0] = 'm+100*c' })
spoil('g3-add-three', 'יש המרה', 1, q => { q.vars.c = [6, 9]; q.vars.g = [6, 9] }, /לא המיומנות/)
spoil('g3-add-three-break', 'אין המרה', 2, q => { q.vars.b = [1, 3]; q.vars.e = [1, 3]; q.where = [] }, /לא המיומנות/)
spoil('g3-add-near', 'שכחו לתקן את ה־1', 5, q => { q.answer = 'x+100*k'; q.wrong[0] = 'x+100*k-1' })

/* 4. השוואה וסדר */
const within = (lo, hi) => c => c > lo && c < hi
rule('g3-sequence', [
  [/^סופרים אחד קדימה|הבית הבא|נכנס/, ([n]) => n + 1],
  [/^סופרים אחד אחורה/, ([n]) => n - 1],
  [/איזה מספר חסר|מסתתר/, (_n, b, need) => { need((b.figure.step ?? 1) === 1, 'קפיצות של 1'); return b.figure.ask[0] }],
  [/בדיוק באמצע/, ([x, y], _b, need) => { need(y - x === 2, 'רק מספר אחד באמצע'); return x + 1 }],
  [/סופרת אחורה/, ([x, y, z], _b, need) => { need(x - 1 === y && y - 1 === z, 'סדרה של 1 אחורה'); return z - 1 }],
  [/^מיד אחרי המספר שלי/, ([n]) => n - 2],
  [/^כמה מספרים יש בין/, ([x, y]) => y - x - 1],
  [/צעדים קדימה/, ([k, n]) => n + k],
  [/התלת־ספרתי הגדול ביותר/, () => 1000],
])
const signRight = (b, need) => c => { const [x, y] = mathLines(b.figure)[0].split('?'); const l = value(x), r = value(y); return c === (l < r ? '<' : l > r ? '>' : '=') }
rule('g3-compare', [
  [/^איזה סימן/, (_n, b, need) => signRight(b, need)],
  [/באיזה אתר/, ([x, y]) => x > y ? 'בראשון' : x < y ? 'בשני' : 'אותו מספר'],
  [/גדול מ־\d+\?/, ([n]) => c => c > n],
  [/קטן מ־\d+\?/, ([n]) => c => c < n],
  [/הגדול מבין/, (_n, b) => Math.max(...b.choices)],
  [/הקטן מבין/, (_n, b) => Math.min(...b.choices)],
  [/שני מספרים: /, ([x, y]) => x > y ? 'הראשון' : x < y ? 'השני' : 'הם שווים'],
  [/למי יש הכי הרבה/, ([x, k, y]) => ['לדנה', 'לרון', 'לגיל'][[x, x + k, y].indexOf(Math.max(x, x + k, y))]],
  [/לשתי השורות/, (_n, b) => c => fits(b.figure, c)],
  [/ההר השני/, ([x, k]) => x - k],
  [/לפי איזו ספרה/, ([x, y], _b, need) => { need(digit(x, 1000) === digit(y, 1000) && digit(x, 100) !== digit(y, 100), 'ההבדל בספרת המאות'); return 'המאות' }],
])
rule('g3-order', [
  [/לאן ייכנס/, ([x, y, z, n], _b, need) => { need(x < y && y < z, 'השורה לא מסודרת'); return n < x ? `לפני ${x}` : n > z ? `אחרי ${z}` : n > y ? `אחרי ${y}` : `אחרי ${x}` }],
  [/במקום הראשון/, n => ['גל', 'שי', 'מור'][n.indexOf(Math.max(...n))]],
  [/לא במקום/, n => c => { const r = n.filter(x => x !== c); return same(r, up(r)) }],
  [/כמה יעמדו לפני/, n => n.slice(0, -1).filter(x => x < n.at(-1)).length],
  [/המרחק האמצעי/, n => up(n)[1]],
  [/מה יכול להיות המספר/, ([x, y], _b, need) => { need(x > y, 'השורה לא יורדת'); return c => c < y }],
  [/^מסדרים/, (n, b) => { const s = /מהקטן לגדול/.test(b.text) ? up(n) : down(n), at = /ראשון/.test(b.text) ? 0 : /שני\?/.test(b.text) ? 1 : /שלישי/.test(b.text) ? 2 : /באמצע/.test(b.text) ? (s.length - 1) / 2 : s.length - 1; return s[at] }],
])
rule('g3-between', [
  [/איזו אות/, ([x, y], b) => letter(b.figure.dots.findIndex(within(x, y)))],
  [/בשתי השורות/, (_n, b) => c => fits(b.figure, c)],
  [/^כמה מספרים שלמים/, ([x, y]) => y - x - 1],
  [/לא נמצא בין/, ([x, y]) => c => !within(x, y)(c)],
  [/ספרת היחידות שלי/, ([x, y, e]) => c => within(x, y)(c) && c % 10 === e],
  [/העגול במאות/, ([x, y]) => { for (let c = x + 1; c < y; c++) if (c % 100 === 0) return c }],
  [/מספר זוגי/, ([x, y]) => c => within(x, y)(c) && c % 2 === 0],
  [/קרוב יותר ל־/, ([x, y]) => c => within(x, y)(c) && c - x < y - c],
  [/בין|גדול מ־.* וקטן מ־/, ([x, y]) => within(x, y)],
])
const hidden = b => { const { n, hide: [at] } = b.figure; return d => n + at * (d - digit(n, at)) }   // המספר עם ספרה אחרת במקום המוסתר
rule('g3-missing-digit', [
  [/הספרה הקטנה ביותר/, ([m], b) => digits('0123456789').find(d => hidden(b)(d) > m)],
  [/הספרה הגדולה ביותר/, ([m], b) => digits('9876543210').find(d => hidden(b)(d) < m)],
  [/כמה ספרות שונות/, ([m], b) => digits('0123456789').filter(d => hidden(b)(d) > m).length],
  [/ספרת המאות זוגית/, ([m], b) => c => hidden(b)(c) < m && c % 2 === 0],
], (b, _n, need) => need(b.figure?.type === 'digits' || /\d\?|\?\d/.test(mathLines(b.figure).join()), 'צריך ספרה חסרה בתוך מספר'))
spoil('g3-sequence', 'עשרת במקום אחד', 1, q => { q.answer = '1000*a+110'; q.wrong[1] = '1000*a+100' })
spoil('g3-compare', 'הסימן ההפוך', 7, q => { q.figure.text = '{1000*a+100*b} + {c} ? {1000*a+100*b+c+1}' })
spoil('g3-order', 'הגדול במקום הקטן', 1, q => { q.text = q.text.replace('מהקטן לגדול', 'מהגדול לקטן') })
spoil('g3-between', 'גם מספר שני נמצא ביניהם', 1, q => { q.wrong[0] = '1000*a+100*b+c+1'; q.vars.c = [1, 5] })
spoil('g3-missing-digit', 'שתי ספרות מתאימות', 3, q => { q.wrong[0] = 'c+2' })

/* 5. זוויות. סוג לפי המעלות, ומצולעים לפי טבלה: [חדות, ישרות, קהות] */
const NAMES = ['חדה', 'ישרה', 'קהה', 'שטוחה'], kindOf = deg => deg < 90 ? 0 : deg === 90 ? 1 : deg < 180 ? 2 : 3
const POLY = { square: [0, 4, 0], rect: [0, 4, 0], 'tri-equal': [3, 0, 0], 'tri-iso': [3, 0, 0], 'tri-scalene': [2, 0, 1], 'tri-right': [2, 1, 0], 'tri-right-iso': [2, 1, 0], parallelogram: [2, 0, 2], rhombus: [2, 0, 2], trapezoid: [2, 0, 2], pentagon: [0, 0, 5], hexagon: [0, 0, 6], octagon: [0, 0, 8] }
/* הזוויות של צורה מנקודות, במעלות */
const corners = p => p.map((v, i) => { const a = p.at(i - 1), z = p[(i + 1) % p.length], u = Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(z[1] - v[1], z[0] - v[0]); let d = Math.abs(u * 180 / Math.PI) % 360; if (d > 180) d = 360 - d; return Math.round(d * 10) / 10 })
const pairs = list => list.length ? [[list[0], list[1]], ...pairs(list.slice(2))] : []
const polyKinds = f => { if (f.points) { const k = corners(pairs(f.points)).map(kindOf); return [0, 1, 2].map(i => k.filter(x => x === i).length) } return POLY[f.kind] }
const clockAngle = f => { const d = Math.abs((f.hour % 12) * 30 + (f.min ?? 0) / 2 - (f.min ?? 0) * 6) % 360; return Math.min(d, 360 - d) }
const isAngle = f => f.type === 'angle' && !f.kind
const looksLike = i => c => c.type === 'angle' ? isAngle(c) && kindOf(c.deg) === i : c.type === 'clock' ? kindOf(clockAngle(c)) === i : polyKinds(c)[i] > 0
/* הזווית שבציור: זווית, שעון, או קודקוד מסומן במצולע */
const TRIANGLES = { 'tri-equal': [60, 60, 60], 'tri-scalene': [44, 106, 30], 'tri-right': [57, 90, 33], parallelogram: [116, 64, 116, 64], hexagon: Array(6).fill(120), rect: Array(4).fill(90) }
const seen = b => { const f = b.figure; return kindOf(f.type === 'angle' ? f.deg : f.type === 'clock' ? clockAngle(f) : TRIANGLES[f.kind][f.angle - 1]) }
const turnTo = n => kindOf(30 * n)   // המחוג הארוך מ־12 למספר n
const degs = b => b.figure.of.map(f => f.type === 'clock' ? clockAngle(f) : f.deg)
const biggest = (b, small) => { const [x, y] = degs(b); return x === y ? 'הן שוות' : (x > y) !== !!small ? 'א' : 'ב' }
rule('g3-angle', [
  [/הוא זווית\?|איזה ציור מתאים/, () => isAngle],
  [/הוא לא זווית\?$/, (_n, b, need) => { if (b.figure) { need(b.figure.kind === 'curve', 'הקו עקום'); return 'יש קו עקום' } return c => !isAngle(c) }],
  [/בכתום/, (_n, b) => ({ corner: 'הקודקוד', side: 'שוק' })[b.figure.part]],
  [/כמה שוקיים/, () => 2],
  [/כמה קודקודים/, () => 'קודקוד אחד'],
  [/מה חסר/, (_n, b, need) => { need(b.figure.kind === 'gap', 'הקווים לא נפגשים'); return 'קודקוד' }],
  [/כמה זוויות יש בתוך/, (_n, b) => sum(polyKinds(b.figure))],
  [/האריכו/, (_n, b) => { const [x, y] = degs(b); return x === y ? 'לא השתנתה' : x < y ? 'גדלה' : 'קטנה' }],
  [/בכמה מהציורים/, (_n, b) => b.figure.of.filter(isAngle).length],
])
rule('g3-angle-compare', [
  [/^איזו זווית גדולה יותר, |הנייר בלט|השוקיים של א ארוכות/, (_n, b) => biggest(b)],
  [/קטנה יותר, א או ב/, (_n, b) => biggest(b, true)],
  [/באיזה שעון/, (_n, b) => biggest(b)],
  [/השוקיים של ב ארוכות/, (_n, b, need) => { need(b.figure.of[0].arms, 'השוקיים באורך שונה'); return biggest(b) }],
  [/הגדולה מבין/, (_n, b) => c => c.deg === Math.max(...b.choices.map(x => x.deg))],
  [/הקטנה מבין/, (_n, b) => c => c.deg === Math.min(...b.choices.map(x => x.deg))],
  [/לעומת הפינה/, (_n, b) => ['קטנה ממנה', 'שווה לה', 'גדולה ממנה'][kindOf(b.figure.deg)]],
  [/מה הסדר/, (_n, b) => degs(b).map((d, i) => [d, letter(i)]).sort((x, y) => x[0] - y[0]).map(x => x[1]).join(', ')],
  [/שווה לזווית שבציור/, (_n, b) => c => c.deg === b.figure.deg],
  [/אחת גדולה מפינה.*שנייה קטנה/, () => 'הראשונה'],
])
rule('g3-angle-right', [
  [/משולש יש זווית ישרה אחת/, () => c => polyKinds(c)[1] === 1],
  [/אינה זווית ישרה/, () => c => c.deg !== 90],
  [/אין אף זווית ישרה/, () => c => polyKinds(c)[1] === 0],
  [/האם/, (_n, b) => [/במשולש/.test(b.text) ? 'לא, היא חדה' : 'לא, היא קטנה', 'כן', /במשולש/.test(b.text) ? 'לא, היא קהה' : 'לא, היא גדולה'][seen(b)]],
  [/רואים עכשיו/, (_n, b) => NAMES[seen(b)]],
  [/איפה יש תמיד/, () => 'בפינה של דף'],
  [/כמה זוויות ישרות/, (_n, b) => polyKinds(b.figure)[1]],
  [/כמה מהזוויות/, (_n, b) => degs(b).filter(d => d === 90).length],
  [/המחוג הארוך זז/, n => NAMES[turnTo(n[1])]],
  [/./, () => looksLike(1)],
])
const about = (i, extra = []) => [
  ...extra,
  [/אינה (חדה|קהה)/, () => c => !looksLike(i)(c)],
  [/כמה זוויות/, (_n, b) => polyKinds(b.figure)[i]],
  [/כמה מהזוויות/, (_n, b) => degs(b).filter(d => kindOf(d) === i).length],
  [/המחוג הארוך זז/, n => NAMES[turnTo(n[1])]],
  [/באיזה|באיזו|איזו זווית היא/, () => looksLike(i)],
  [/./, (_n, b) => NAMES[seen(b)]],
]
rule('g3-angle-acute', about(0, [[/זווית חדה היא/, () => 'קטנה מישרה'], [/חתכו זווית ישרה/, () => 'שתיהן חדות']]))
rule('g3-angle-obtuse', about(2, [[/לזווית קהה יש/, () => 'גדולה מישרה'], [/ישרה וזווית חדה/, () => 'קהה'], [/בין המחוגים/, (_n, b) => NAMES[seen(b)]]]))
rule('g3-angle-sort', [
  [/היא זווית שטוחה/, () => looksLike(3)],
  [/מתאימה לשם/, () => looksLike(1)],
  [/לאיזו קבוצה/, (_n, b) => ['חדות', 'ישרות', 'קהות', 'שטוחות'][seen(b)]],
  [/לא מתאימה/, (_n, b) => { const k = degs(b).map(kindOf); return letter(k.findIndex(x => k.filter(y => y === x).length === 1)) }],
  [/מה הסדר/, () => 'חדה, ישרה, קהה'],
  [/גדולה מישרה וקטנה משטוחה/, () => 'קהה'],
  [/שתי זוויות ישרות/, () => 'שטוחה'],
  [/עברו בדרך/, () => 'ישרה וקהה'],
  [/כמה מהזוויות גדולות/, (_n, b) => degs(b).filter(d => d > 90).length],
  [/./, (_n, b) => NAMES[seen(b)]],
])
rule('g3-angle-poly', [
  [/מסומנת/, (_n, b) => NAMES[seen(b)]],
  [/כמה זוויות ישרות/, (_n, b) => ['אף אחת', 'אחת', 'שתיים'][polyKinds(b.figure)[1]]],
  [/כל הזוויות קהות/, () => c => { const [x, y, z] = polyKinds(c); return !x && !y && z > 0 }],
  [/כמה זוויות קהות/, (_n, b) => polyKinds(b.figure)[2]],
  [/אילו זוויות/, (_n, b) => { const [x, , z] = polyKinds(b.figure); return x && z ? 'חדות וקהות' : x ? 'רק חדות' : 'רק קהות' }],
  [/לאורך האלכסון/, (_n, b, need) => { need(b.figure.kind === 'rect' && b.figure.cut, 'מלבן עם אלכסון'); return POLY['tri-right'][0] }],
  [/כמה זוויות חדות/, (_n, b) => polyKinds(b.figure)[0]],
  [/גם זווית ישרה וגם זווית קהה/, () => c => polyKinds(c)[1] > 0 && polyKinds(c)[2] > 0],
  [/אינן ישרות/, (_n, b) => { const k = polyKinds(b.figure); return k[0] + k[2] }],
  [/כמה זוויות יש לצורה/, (_n, b) => sum(polyKinds(b.figure))],
  [/יותר זוויות קהות/, () => c => polyKinds(c)[2] > polyKinds(c)[0]],
])
spoil('g3-angle', 'גם השגויה היא זווית', 1, q => { delete q.wrong[0].kind })
spoil('g3-angle-compare', 'הזוויות לא שוות', 3, q => { q.figure.of[1].deg = 65; q.then = 'b_deg==65'; q.vars.d = { in: [40, 120, 90, 125, 140] } })
spoil('g3-angle-right', 'זווית מסומנת אחרת', 11, q => { q.figure.angle = 3; q.then = 'angle1==1' })
spoil('g3-angle-acute', 'זווית קהה במקום חדה', 3, q => { q.vars.a = { in: [115, 125, 135, 145] }; q.then = 'size==3' })
spoil('g3-angle-obtuse', 'שעון עם זווית חדה', 12, q => { q.pick = '1' })
spoil('g3-angle-sort', 'זווית קהה בשם שטוחה', 3, q => { q.figure.deg = 150; q.then = 'size==3' })
spoil('g3-angle-poly', 'צורה אחרת מהטקסט', 5, q => { q.figure.kind = 'hexagon'; q.then = 'corners-1' })

/* 6. חיסור במאוזן */
const MINUS = {
  round: l => l.every(isRound) || 'כל המספרים עגולים',
  numRound: l => !isRound(l[0]) && l.slice(1).every(oneDigit) || 'מספר כלשהו פחות עשרות, מאות או אלפים שלמים',
  fromRound: l => l[0] % 100 === 0 && l.slice(1).some(x => x % (l[0] % 1000 ? 100 : 1000)) || 'חיסור ממאות או מאלפים שלמים',
  three: l => l.every(three) && l.slice(1).reduce(([x, ok], y) => [x - y, ok && !borrows(x, y)], [l[0], true])[1] || 'מספרים תלת־ספרתיים בלי המרה',
  threeBreak: l => l.slice(0, 2).every(x => three(x) || x > 99) && borrows(l[0], l[1]) || 'מספרים תלת־ספרתיים עם המרה',
  near: l => l.slice(1).some(x => [1, 2, 3, 97, 98, 99].includes(x % 100)) || 'מחסר שקרוב למאות שלמות',
}
const minus = (kind, list, need) => { const ok = MINUS[kind](list); need(ok === true, `לא המיומנות של התחנה (${ok}): ${list.join(' − ')}`); return list.slice(1).reduce((r, x) => r - x, list[0]) }
const lessMath = kind => [/./, (_n, b, need) => minus(kind, b.figure ? mathNums(b) : numbers(b.text), need)]
const pick = (kind, ...at) => (n, _b, need) => minus(kind, at.map(i => n[i]), need)
const sameMinus = kind => ([n], b, need) => { minus(kind, numbers(b.answer), need); return c => value(c) === n }
rule('g3-sub-round', [
  [/מתוך/, pick('round', 1, 0)],
  [/כמה מאות יש בתוצאה/, (n, _b, need) => minus('round', n, need) / 100],
  [/ברווזים/, pick('round', 0, 2)],
  [/ואחר כך קיבל/, (n, _b, need) => minus('round', n.slice(0, 2), need) + n[2]],
  [/תרגיל חיסור שווה/, sameMinus('round')],
  lessMath('round'),
])
rule('g3-sub-num-round', [
  [/איזה מספר קטן ב־/, pick('numRound', 1, 0)],
  [/שחקנים/, pick('numRound', 0, 2)],
  [/התוצאה הנכונה/, (n, _b, need) => { need(n[1] - n[0] !== n[2], 'התוצאה שכתובה צריכה להיות שגויה'); return minus('numRound', [n[1], n[0]], need) }],
  [/ספרת מאות/, (n, _b, need) => digit(minus('numRound', n, need), 100)],
  lessMath('numRound'),
])
rule('g3-sub-from-round', [
  [/כמה חסר ל־/, pick('fromRound', 1, 0)],
  [/איזה מספר חסר\?/, (_n, b, need) => { const n = numbers(b.figure.text); return minus('fromRound', [n[1], n[0]], need) }],
  [/היחידות ב־/, (n, b, need) => { need(mathNums(b)[0] === n[0], 'המספר בטקסט שונה מהתרגיל'); return minus('fromRound', mathNums(b), need) }],
  [/סוכר/, pick('fromRound', 0, 2)],
  [/איזה תרגיל שווה/, sameMinus('fromRound')],
  lessMath('fromRound'),
])
rule('g3-sub-three', [
  [/מגדלורים/, pick('three', 0, 2)],
  [/ועלו/, (n, _b, need) => { const r = minus('three', n.slice(0, 2), need); need(!carries([r, n[2]]), 'אין המרה גם בחיבור'); return r + n[2] }],
  [/תרגיל חיסור נותן/, sameMinus('three')],
  [/ספרת העשרות בתוצאה/, (n, _b, need) => digit(minus('three', n, need), 10)],
  lessMath('three'),
])
rule('g3-sub-three-break', [
  [/^אין מספיק/, (_n, b, need) => { const l = mathNums(b), at = /יחידות/.test(b.text) ? 1 : 10; need(digit(l[0], at) < digit(l[1], at), 'ההמרה לא במקום שכתוב'); return minus('threeBreak', l, need) }],
  [/מהם אדומים/, pick('threeBreak', 0, 2)],
  [/תרגיל חיסור התוצאה/, sameMinus('threeBreak')],
  [/מספר סודי/, pick('threeBreak', 1, 0)],
  lessMath('threeBreak'),
])
rule('g3-sub-near', [
  [/מה עושים אחר כך/, ([near, full]) => { const d = full - near; return `${d > 0 ? 'מוסיפים' : 'מחסרים'} ${Math.abs(d)}` }],
  [/כדי ששני הצדדים/, (_n, b, need) => { minus('near', numbers(b.figure.text.split('=')[1]), need); return c => fits(b.figure, c) }],
  [/הם \d+\. כמה הם/, (n, _b, need) => { need(n[0] - n[1] === n[2] && n[3] === n[0], 'התרגיל שכתוב לא נכון'); return minus('near', n.slice(3), need) }],
  [/טרקטורים/, pick('near', 0, 2)],
  [/התוצאה הנכונה/, (n, _b, need) => { need(n[0] - n[1] !== n[2], 'התוצאה שכתובה צריכה להיות שגויה'); return minus('near', n.slice(0, 2), need) }],
  lessMath('near'),
])
spoil('g3-sub-round', 'חיבור במקום חיסור', 4, q => { q.answer = '1000*(a+b)'; q.where = ['a+b<11'] })
spoil('g3-sub-num-round', 'המחסר לא עגול', 1, q => { q.figure.text = '{m} − {100*c+5} = ?' }, /לא המיומנות/)
spoil('g3-sub-from-round', 'המחוסר לא עגול', 4, q => { q.text = q.text.replace('{100*a}', '{100*a+30}'); q.answer = '100*a+30-10*c' }, /לא המיומנות/)
spoil('g3-sub-three', 'צריך לפרוט', 2, q => { q.vars.g = [6, 9]; q.vars.c = [1, 5] }, /לא המיומנות/)
spoil('g3-sub-three-break', 'אין מה לפרוט', 4, q => { q.vars.c = [5, 9]; q.vars.g = [1, 4] }, /לא המיומנות/)
spoil('g3-sub-near', 'חיסרו עוד 1 במקום להוסיף', 5, q => { q.answer = 'x-100*k-1'; q.wrong[1] = 'x-100*k+1' })

/* 7. ישר המספרים. קוראים את המקום מהשנתות */
const dotAt = (b, n) => letter(b.figure.dots.indexOf(n))
const onTick = f => x => (x - f.from) % f.step === 0
const between2 = to => ([n]) => { const lo = Math.floor(n / to) * to; return `${lo} ו־${lo + to}` }
rule('g3-line-fill', [
  [/הגדול מביניהם/, (_n, b) => Math.max(...b.figure.ask)],
  [/מה ההפרש/, (_n, b) => b.figure.step],
  [/יש \d+\.|קפיצות של \d+/, (n, b, need) => { need(b.figure.step === n[0], 'הקפיצה בטקסט שונה מהישר'); return b.figure.ask[0] }],
  [/עובר אלף שלם/, (_n, b, need) => { const x = b.figure.ask[0]; need(x % 1000 === 0 && b.figure.from < x && b.figure.to > x, 'הישר לא עובר אלף שלם'); return x }],
  [/על הישר/, (_n, b) => b.figure.ask[0]],
], (b, _n, need) => need(b.figure?.type === 'line', 'צריך ישר מספרים'))
const exact = (b, _n, need) => need(b.figure?.type === 'line' && b.figure.dots.every(onTick(b.figure)), 'הנקודות צריכות לשבת על שנתות')
rule('g3-line-exact', [
  [/המרחק בין/, (_n, b) => Math.abs(b.figure.dots[1] - b.figure.dots[0])],
  [/גדול ב־\d+ מ־/, ([k, s], b) => dotAt(b, s + k)],
  [/הישר מתחיל ב־/, ([s, n], b, need) => { need(s === b.figure.from, 'הישר לא מתחיל שם'); return dotAt(b, n) }],
  [/קווים ימינה/, ([k], b) => b.figure.dots[0] + k * b.figure.step],
  [/גדול ממנו ב־1000/, (_n, b) => b.figure.dots[0] + 1000],
  [/יש 20\. איפה/, ([k, n], b, need) => { need(k === b.figure.step, 'הקפיצה בטקסט שונה מהישר'); return dotAt(b, n) }],
  [/מסומן באות|מה המספר שלה|השלט/, (_n, b) => b.figure.dots[0]],
  [/./, ([n], b) => dotAt(b, n)],
], exact)
rule('g3-line-approx', [
  [/האות א היא/, ([n], b, need) => { need(b.figure.dots[0] === n, 'האות א במקום אחר'); return b.figure.dots[1] }],
  [/הכי קרובה ל־/, ([n], b) => letter(b.figure.dots.map(x => Math.abs(x - n)).reduce((m, x, i, l) => x < l[m] ? i : m, 0))],
  [/מספר קרוב ל־/, ([n], b) => letter(b.figure.dots.map(x => Math.abs(x - n)).reduce((m, x, i, l) => x < l[m] ? i : m, 0))],
  [/הכי קרוב/, (_n, b) => { const { from, to, dots: [x] } = b.figure; return x - from < to - x ? from : to }],
  [/באיזו אות/, (n, b) => dotAt(b, n[0])],
  [/יכול להיות|בערך המספר|בערך באמצע/, (_n, b, need) => { const gaps = b.choices.filter(c => c !== b.answer).map(c => Math.abs(c - b.figure.dots[0]) / (b.figure.to - b.figure.from)); need(gaps.every(g => g > .04), 'שגויה קרובה מדי למקום שמצויר'); return b.figure.dots[0] }],
  [/./, ([n], b) => dotAt(b, n)],
], (b, _n, need) => need(b.figure?.type === 'line' && b.figure.dots.some(x => !onTick(b.figure)(x)), 'הנקודה צריכה להיות בין שנתות'))
rule('g3-line-between', [
  [/מאות שלמות\. מה הן/, between2(100)], [/עשרות שלמות\. מה הן/, between2(10)], [/אילו אלפים שלמים/, between2(1000)],
  [/המאה השלמה שבאה מיד אחרי/, ([n]) => Math.floor(n / 100) * 100 + 100],
  [/העשרת השלמה שבאה מיד לפני/, ([n]) => Math.floor(n / 10) * 10],
  [/האלף השלם שאחריו/, ([n]) => Math.floor(n / 1000) * 1000 + 1000],
  [/קרוב יותר ל־\d+\?/, ([x, y]) => c => within(x, y)(c) && y - c < c - x],
  [/לאיזה מהם הוא קרוב/, ([n, x, y]) => n - x < y - n ? x : y],
  [/שתי מאות שלמות/, (_n, b) => between2(100)([b.figure.dots[0]])],
  [/כמה מאות שלמות/, ([x, y]) => Math.floor(y / 100) - Math.floor(x / 100)],
  [/עד האלף השלם הבא/, ([n]) => Math.floor(n / 1000) * 1000 + 1000 - n],
  [/וגם בין/, ([x, y, z, w]) => c => within(x, y)(c) && within(z, w)(c)],
])
spoil('g3-line-fill', 'הקפיצה בטקסט אחרת', 1, q => { q.text = q.text.replace('10', '5') }, /שונה מהישר/)
spoil('g3-line-exact', 'הנקודה לא על שנתה', 2, q => { q.figure.dots = ['s+100*k+50']; q.answer = 's+100*k+50' }, /על שנתות/)
spoil('g3-line-approx', 'שגויה קרובה מדי', 3, q => { q.wrong[0] = 's+520' }, /קרובה מדי/)
spoil('g3-line-between', 'המאה הקודמת', 4, q => { q.answer = 's'; q.wrong[0] = 's+100' })

/* 8. חיבור וחיסור במאונך. המספרים מהתרגיל המצויר, ואם אין שרטוט מהסיפור */
const COLS = [[1, 'יחידות'], [10, 'עשרות'], [100, 'מאות'], [1000, 'אלפים']]
const converts = (x, y, minus) => { let c = 0, k = 0; for (const [at] of COLS) { const s = minus ? digit(x, at) - c - digit(y, at) : digit(x, at) + digit(y, at) + c; c = minus ? +(s < 0) : +(s > 9); k += c } return k }
const TIMES = { 'אף פעם': 0, 'פעם אחת': 1, פעמיים: 2, '3 פעמים': 3, 'המרה אחת': 1, '2 המרות': 2, '3 המרות': 3 }
const vertical = (id, { minus = 0, times, size, zero }) => {
  const go = (x, y, need) => {
    const k = converts(x, y, minus)
    need(times ? k > 0 : k === 0, times ? 'בתחנה הזו צריך להמיר' : 'אין המרה בתחנה הזו')
    need(Math.max(x, y) > (size === 3 ? 99 : zero ? 99 : 999) && (size !== 3 || Math.max(x, y, minus ? 0 : x + y) <= 1000), 'המספרים מחוץ לתחום של התחנה')
    if (zero) need(String(x).slice(1).includes('0'), 'צריך 0 במספר העליון')
    return minus ? x - y : x + y
  }
  const fig = (b, need) => go(b.figure.top, b.figure.bottom, need)
  const gap = (b, at) => minus ? digit(b.figure.top, at) - digit(b.figure.bottom, at) : digit(b.figure.top, at) + digit(b.figure.bottom, at)
  rule(id, [
    [/כוכבי ים|ספסלים/, (n, _b, need) => go(n[0], n[2], need)],
    [/מנופים|שיחים|ו־\d+ דגים/, (n, _b, need) => go(n[0], n[2], need)],
    [/עוגות|מרוץ|בשחור־לבן/, (n, _b, need) => go(n[0], n[1], need)],
    [/באיזה טור/, (_n, b, need) => { fig(b, need); const g = COLS.slice(0, 3).map(([at]) => gap(b, at)); return COLS[g.indexOf(Math.max(...g))][1] }],
    [/כמה פעמים|סופרים את ההמרות/, (_n, b, need) => { fig(b, need); const k = converts(b.figure.top, b.figure.bottom, minus); return c => TIMES[c] === k }],
    [/איזו ספרה כותבים שם/, (n, b, need) => { need(n[0] === gap(b, 1), 'הסכום ביחידות לא נכון'); fig(b, need); return n[0] % 10 }],
    [/כמה יחידות יש עכשיו/, (_n, b, need) => { fig(b, need); need(gap(b, 1) < 0, 'אין מה לפרוט ביחידות'); return digit(b.figure.top, 1) + 10 }],
    [/אי אפשר לחסר/, (_n, b, need) => { fig(b, need); need(gap(b, 1) < 0, 'אין מה לפרוט ביחידות'); return 'פורטים עשרת' }],
    [/מעל טור העשרות/, (_n, b, need) => { need(b.figure.top % 1000 === 0 && b.figure.bottom % 10 > 0, 'צריך אלף שלם פחות מספר עם יחידות'); return 9 }],
    [/המספר העליון גדל ב־/, (n, b, need) => fig(b, need) + n[0]],
    [/המספר התחתון גדל ב־/, (n, b, need) => fig(b, need) - n[0]],
    [/טעות|שכח|הפך|העתיק/, (n, b, need) => { const r = fig(b, need); need(n[0] !== r, 'התוצאה שכתובה צריכה להיות שגויה'); return r }],
    [/המרה אחת, ב|פורטים פעם אחת, ב|אין מספיק|ביחידות יוצא יותר|בעשרות יוצא יותר/, (_n, b, need) => {
      const r = fig(b, need), at = /ביחידות|יחידות למעלה/.test(b.text) ? 1 : /במאות/.test(b.text) ? 100 : 10
      need(converts(b.figure.top, b.figure.bottom, minus) === 1 && (minus ? gap(b, at) < 0 : gap(b, at) > 9), 'ההמרה לא במקום שכתוב'); return r
    }],
    [/./, (n, b, need) => {
      const r = fig(b, need), f = b.figure, big = n.filter(x => x > 99)
      need(big.every(x => x === f.top || x === f.bottom), 'המספרים בטקסט שונים מהתרגיל')
      return f.hide ? digit([f.top, f.bottom, r][f.hide[0] - 1], f.hide[1]) : r
    }],
  ], (b, _n, need) => need(!b.figure || b.figure.type === 'column' && !!b.figure.minus === !!minus, 'צריך תרגיל במאונך של הפעולה הזו'))
}
vertical('g3-vadd', { size: 4 }); vertical('g3-vadd3-break', { times: 1, size: 3 }); vertical('g3-vadd4-break', { times: 1, size: 4 })
vertical('g3-vsub', { minus: 1, size: 4 }); vertical('g3-vsub3-break', { minus: 1, times: 1, size: 3 }); vertical('g3-vsub4-break', { minus: 1, times: 1, size: 4 })
vertical('g3-vsub-zero', { minus: 1, times: 1, size: 4, zero: 1 })
spoil('g3-vadd', 'יש המרה', 1, q => { q.vars.d = [6, 9]; q.vars.h = [5, 9] }, /אין המרה/)
spoil('g3-vadd3-break', 'שכחו את ההמרה', 1, q => { q.answer = 's-10'; q.wrong[0] = 's'; delete q.then })
spoil('g3-vadd4-break', 'אין המרה', 4, q => { Object.assign(q.vars, { b: [1, 4], f: [1, 4], d: [1, 4], h: [1, 4] }) }, /צריך להמיר/)
spoil('g3-vsub', 'חיבור במקום חיסור', 1, q => { delete q.figure.minus; q.then = 'top-bottom' }, /של הפעולה הזו/)
spoil('g3-vsub3-break', 'ההמרה בטור אחר', 1, q => { Object.assign(q.vars, { c: [1, 4], g: [5, 9], d: [5, 9], h: [1, 4], f: [1, 3] }) }, /במקום שכתוב/)
spoil('g3-vsub4-break', 'שכחו מה שפרטו', 5, q => { q.answer = 'a-e'; q.wrong[0] = 'a-e-1'; delete q.then })
spoil('g3-vsub-zero', 'אין 0 למעלה', 3, q => { q.vars.b = [3, 9]; q.vars.c = [2, 9]; q.vars.d = [1, 9]; q.where = ['s>900', 'h>d'] }, /צריך 0/)

/* 9. ספירה קדימה ואחורה. מהסדרה, מהלוח או מהקפיצות */
const jumpsLand = f => f.jumps[0] + f.jumps[1] * f.jumps[2]
const ones1 = (list, by, need) => need(list.slice(1).every((x, i) => x - list[i] === by), `הספירה לא ב־${by}`)
const crosses = (x, y, need) => need(Math.floor(x / 100) !== Math.floor(y / 100), 'הספירה צריכה לעבור מאה או אלף')
rule('g3-count-up', [
  [/ממשיכים לספור/, (n, _b, need) => { ones1(n, 1, need); crosses(n[0], n[2] + 1, need); return n[2] + 1 }],
  [/הכרטיסים|חסר בלוח/, (_n, b, need) => { need(!b.figure.step || b.figure.step === 1, 'הלוח לא באחדות'); return b.figure.ask[0] }],
  [/מיד אחרי/, n => n[0] + 1],
  [/על הישר/, (_n, b, need) => { need(b.figure.step === 1, 'הישר לא באחדות'); return b.figure.ask[0] }],
  [/סופרים עוד|על המסך/, (n, _b, need) => { crosses(n[0], n[0] + n[1], need); return n[0] + n[1] }],
  [/רועי/, (n, _b, need) => { ones1(n.slice(0, 2), 1, need); need(n[2] === n[3] && n[2] !== n[1] + 1, 'צריך טעות'); return n[1] + 1 }],
  [/כמה מספרים אומרים/, n => n[1] - n[0] + 1],
  [/שקד/, n => n[1] + n[0] - 1],
  [/מד הקילומטרים/, n => n[1] - n[0]],
  [/מספר סודי/, n => n[1] - n[0]],
])
rule('g3-count-down', [
  [/ממשיכים לספור/, (n, _b, need) => { ones1(n, -1, need); crosses(n[0], n[2] - 1, need); return n[2] - 1 }],
  [/הכרטיסים/, (n, _b, need) => { need(n[0] === n[1] && n[2] === n[1] - 1 && n[3] === n[1] - 3, 'הסדרה לא נכונה'); return n[2] - 1 }],
  [/לפני \d+/, n => n[0] - 1],
  [/על הישר/, (_n, b, need) => { need(b.figure.jumps[1] === -1, 'הקפיצות לא אחורה באחדות'); return jumpsLand(b.figure) }],
  [/מתחילים ב־|לשיגור/, n => n[0] - n[1]],
  [/נטע/, (n, _b, need) => { need(n[2] === n[3] && n[2] !== n[1] - 1, 'צריך טעות'); return n[1] - 1 }],
  [/לא נגיד/, n => c => c > n[0]],
  [/כמה מספרים אומרים/, n => n[0] - n[1] + 1],
  [/מספר סודי/, n => n[0] + n[1]],
  [/המעלית/, n => n[0] - n[1]],
  [/בלי שניהם/, n => n[0] - n[1] - 1],
])
const skipping = (id, steps) => {
  const read = (b, need) => { const m = b.text.match(/של (\d+)/) ?? b.text.match(/(?:מדלגים|יורדים|נושרים|מוסיפים|שילמו|עולים|לוקחות ממנו) (\d+)|(\d+) בכל|(\d+) ליטרים כל/) ?? [], K = +(m[1] ?? m[2] ?? m[3]); need(steps.includes(K), `הדילוג ${K} לא של התחנה`); return [K, numbers(b.text.replace(m[0], ''))] }
  const on = f => (_n, b, need) => { const [K, n] = read(b, need); return f(K, n, b, need) }
  const figStep = (K, f, need) => need(Math.abs(f.jumps ? f.jumps[1] : f.step) === K, 'הדילוג בשרטוט שונה מהטקסט')
  rule(id, [
    [/ממשיכים בדילוגים/, on((K, n, _b, need) => { ones1(n, K, need); return n[2] + K })],
    [/מה בא אחר כך/, on((K, n, _b, need) => { ones1(n, -K, need); return n[2] - K })],
    [/על הישר/, on((K, _n, b, need) => { figStep(K, b.figure, need); need((b.figure.jumps[1] < 0) === /אחורה/.test(b.text), 'הכיוון שונה מהטקסט'); return jumpsLand(b.figure) })],
    [/הכרטיס החסר|מסתתר/, on((K, _n, b, need) => { figStep(K, b.figure, need); return b.figure.ask[0] })],
    [/לא יבוא בספירה/, on((K, n) => c => (c - n[0]) % K !== 0)],
    [/איזה מספר שגוי/, on((K, n) => c => n.includes(c) && n.filter(x => x !== c).every(x => (x - n[0]) % K === 0) && (c - n[0]) % K !== 0)],
    [/מאיזה מספר התחלנו/, on((K, n) => n[1] - n[0] * K)],
    [/חרוזים ו־/, on((K, n) => n[0] + n[2] * K)],
    [/יישארו|יורדים|נושרים/, on((K, n) => n[0] - n[1] * K)],
    [/./, on((K, n) => n[0] + n[1] * K)],
  ])
}
skipping('g3-skip-place', [2, 10, 100, 1000]); skipping('g3-skip20', [20]); skipping('g3-skip25', [25]); skipping('g3-skip50', [50]); skipping('g3-skip200', [200, 500])
const steps = (from, to, by, need) => { need((to - from) % by === 0, 'מספר הדילוגים לא שלם'); return Math.abs(to - from) / by }
const passes = (from, to, by) => Math.floor(Math.abs(to - from) / by) + 1
rule('g3-skip-many', [
  [/על הישר/, (n, b, need) => { need(b.figure.step === n[2] && b.figure.from === n[0] && b.figure.to === n[1], 'הישר שונה מהטקסט'); return steps(n[0], n[1], n[2], need) }],
  [/בלוח/, (_n, b) => b.figure.cols - 1],
  [/של כמה כל דילוג/, n => (n[1] - n[0]) / n[2]],
  [/סופרים בעשרות/, n => passes(n[0], n[1], 10)], [/סופרים במאות/, n => passes(n[0], n[1], 100)],
  [/מתחת ל־/, n => passes(n[1], n[2], n[0])],
  [/^מ־\d+ עד/, (n, _b, need) => { need((n[1] - n[0]) / n[3] === n[2], 'מספר הדילוגים שכתוב לא נכון'); return steps(n[0], n[1], n[4], need) }],
  [/^מ־\d+ קופצים/, (n, _b, need) => steps(n[0] + n[1] * n[2], n[4], n[3], need)],
  [/חוסך/, (n, _b, need) => steps(n[0], n[2], n[1], need)],
  [/בכל דקה נוספים/, (n, _b, need) => steps(n[1], n[3], n[2], need)],
  [/./, (n, _b, need) => steps(n[1], n[2], n[0], need)],
])
spoil('g3-count-up', 'אין מעבר מאה', 1, q => { q.let.s = '1000*a+100*b+52' }, /לעבור מאה/)
spoil('g3-count-down', 'ספרו קדימה', 5, q => { q.answer = 's+k'; q.wrong = ['s-k', 's-k-1'] })
spoil('g3-skip-place', 'דילוג של תחנה אחרת', 6, q => { q.text = q.text.replace('100 בכל', '50 בכל'); q.answer = 's+50*n'; q.wrong = ['s+n', 's+20*n'] }, /לא של התחנה/)
for (const id of ['g3-skip20', 'g3-skip25', 'g3-skip50', 'g3-skip200']) spoil(id, 'דילוג אחד פחות', 6, q => { const w = q.wrong[0]; q.wrong[0] = q.answer; q.answer = w })
spoil('g3-skip-many', 'ספרו את המספרים ולא את הדילוגים', 1, q => { q.answer = 'k+1'; q.wrong[0] = 'k'; delete q.then })

/* 10. עיגול */
const TO = { 'לעשרות שלמות': 10, 'למאות שלמות': 100, 'לאלפים שלמים': 1000 }
const near = (n, to, need) => { need(n % to !== to / 2, 'המספר בדיוק באמצע'); return round(n, to) }
const rounding = (id, to) => rule(id, [
  [/על הישר/, (_n, b, need) => { const { from, to: end, dots: [x] } = b.figure; need(end - from === to, 'הישר לא בין שני עיגולים'); return near(x, to, need) }],
  [/בדיוק באמצע/, (n, _b, need) => { need(n[0] % to === to / 2, 'המספר לא באמצע'); return n[0] + to / 2 }],
  [/איזו ספרה קובעת/, () => ({ 10: 'יחידות', 100: 'עשרות', 1000: 'מאות' })[to]],
  [/עיגלה/, (n, _b, need) => { const r = near(n[0], to, need); need(r !== n[1], 'צריך טעות'); return r }],
  [/הספרה הצהובה/, (_n, b, need) => { need(b.figure.mark[0] === to / 10, 'הספרה הצהובה לא קובעת'); return near(b.figure.n, to, need) }],
  [/מחברים/, (n, _b, need) => near(n[0], to, need) + near(n[1], to, need)],
  [/בכמה גדול/, (n, _b, need) => near(n[0], to, need) - n[0]],
  [/לא מתעגל/, (n) => c => round(c, to) !== n[0]],
  [/ או /, (n, _b, need) => { need(n[2] === Math.min(Math.max(n[0], n[2]), n[1]), 'המספר לא בין השניים'); return near(n[2], to, need) }],
  [/./, (n, _b, need) => near(n[0], to, need)],
], (b, _n, need) => need({ 10: /עשר/, 100: /מא[הו]/, 1000: /אל[פף]/ }[to].test(b.text), 'לא כתוב לְמה מעגלים'))
rounding('g3-round-tens', 10); rounding('g3-round-hundreds', 100); rounding('g3-round-thousands', 1000)
const toOf = b => TO[Object.keys(TO).find(k => b.text.includes(k))]
rule('g3-round-back', [
  [/איך עיגלו/, ([n, r]) => c => round(n, TO[c]) === r],
  [/אות על הישר/, ([r], b) => letter(b.figure.dots.findIndex(x => round(x, 1000) === r))],
  [/הקטן ביותר/, ([r], b) => c => round(c, toOf(b)) === r && round(c - 1, toOf(b)) !== r],
  [/הגדול ביותר/, ([r], b) => c => round(c, toOf(b)) === r && round(c + 1, toOf(b)) !== r],
  [/יכולה להסתתר/, ([r], b, need) => { need(b.figure.hide[0] === 10, 'הספרה המוסתרת לא קובעת'); return c => round(Math.floor(b.figure.n / 100) * 100 + 10 * c + b.figure.n % 10, 100) === r }],
  [/לא מתעגל/, ([r], b) => c => round(c, toOf(b)) !== r],
  [/מי אני/, ([x, y, r]) => c => within(x, y)(c) && round(c, 100) === r],
  [/יוצא \d+, ובעיגול/, ([r, t]) => c => round(c, 100) === r && round(c, 10) === t],
  [/./, ([r], b) => c => round(c, toOf(b)) === r],
])
for (const id of ['g3-round-tens', 'g3-round-hundreds', 'g3-round-thousands']) spoil(id, 'עיגלו לצד השני', 1, q => { const w = q.wrong[0]; q.wrong[0] = q.answer; q.answer = w })
spoil('g3-round-back', 'השגויה מתעגלת גם היא', 1, q => { q.wrong[0] = 'R-i' })

/* 11. שאלות מילוליות: כל סיפור לפי מה שקורה בו, מהמספרים שבטקסט לפי הסדר */
const add2 = n => n[0] + n[1], take2 = n => n[0] - n[1], all = n => sum(n)
const story = (id, table, fallback) => rule(id, [...table, [/./, fallback]], (b, n, need) => { need(!b.figure, 'סיפור בלי שרטוט'); need(n.length > 1, 'צריך לפחות שני מספרים') })
story('g3-q-add', [
  [/אחרי שנכנסו/, n => n[1] - n[0]], [/כיסאות\. תרמו/, n => n[0] + n[2]], [/יותר מביום א׳/, n => 2 * n[0] + n[1]],
  [/בצבע כחול/, add2], [/מ־2 תחנות/, n => n[0] + 2 * n[2]],
], all)
story('g3-q-take', [
  [/כמה אנשים היו שם בהתחלה/, add2], [/ליד הנחל/, n => n[0] - n[2]], [/וחזר/, n => n[0] - n[1] + n[2]],
  [/לאולם אחר/, n => n[0] - n[1] - (n[1] - n[2])],
], n => n[0] - sum(n.slice(1)))
story('g3-q-compare', [
  [/תושבים יותר|מבספר האדום/, add2], [/^איזה מספר הוא|נמוך ב־|כמה ק״ג פחות/, n => n[1] - n[0]],
  [/מוסיפים/, n => n[0] + n[1] - n[2]], [/מבמדף ג/, n => n[0] - n[2]], [/לאלה/, n => n[0] - n[1] + n[2]], [/לשניהם ביחד/, n => n[0] + n[0] - n[1]],
], take2)
story('g3-q-shop', [
  [/האם הכסף מספיק/, ([m, p]) => m > p ? 'כן, ויישאר עודף' : m < p ? 'לא, חסר כסף' : 'כן, בדיוק'],
  [/קסדה/, add2], [/שטרות של 200/, n => 2 * n[2] - n[0] - n[1]], [/חסרים לעידו/, n => n[1] - n[0]], [/ושני ילדים/, n => n[0] + 2 * n[1]],
  [/הרוויח/, n => n[1] - n[0]], [/רשת/, n => n[0] + n[2]], [/כמה עוד צריך לשלם/, n => n[0] - n[1] - n[2]],
], take2)
story('g3-q-two', [
  [/חניון|קופסה|כוסות|לאיל/, n => n[0] - n[1] + n[2]], [/אפו|לנועה/, n => n[0] + n[1] - n[2]], [/בסרט|ארגזים/, n => n[0] - n[1] - n[2]],
  [/בכפר/, n => n[0] + n[0] - n[1]], [/יותר בערב/, n => n[2] - n[1]], [/בכמה גדל/, n => n[1] - n[2]], [/קטפו/, n => n[0] + n[0] - n[1] - n[2]],
], () => NaN)
/* סיפור או תרגיל ← צורה אחת, למשל 450-120 או 300+?=650 */
const canon = s => {
  const [x, y] = numbers(s)
  if (/באו עוד, /.test(s)) return `${x}+?=${y}`
  if (/הלכו, /.test(s)) return `${x}-?=${y}`
  if (/באו עוד \d/.test(s)) return `${x}+${y}`
  if (/הלכו \d/.test(s)) return `${x}-${y}`
  if (/מתוך/.test(s)) return `${x}-?=${y}`
  return s.replace(/−/g, '-').replace(/\s/g, '')
}
const fitsStory = want => () => c => canon(c) === want
const sameAs = f => n => c => canon(c) === f(n)
rule('g3-q-match', [
  [/^איזה סיפור|^לאיזה סיפור/, (_n, b, need) => fitsStory(canon(b.text.replace(/^[^\d]*/, '').replace(/\?$/, '')))(need)],
  [/מבוגרים|פחות ממרחק/, sameAs(([x, y]) => `${x}+${y}`)],
  [/לקחו|יותר מלגיל|חשבתי/, (n, b) => c => canon(c) === (/חשבתי/.test(b.text) ? `${n[1]}-${n[0]}` : `${n[0]}-${n[1]}`)],
  [/לרון/, (n, b) => b.text.includes('−') ? 'בכמה יותר?' : 'כמה לשניהם?'],
  [/ביום א׳/, (n, b) => b.text.includes('+') ? 'כמה ביחד?' : 'בכמה פחות?'],
  [/נשרו/, sameAs(n => `${n[0]}-${n[1]}+${n[2]}`)],
])
spoil('g3-q-add', 'חיסרו במקום לחבר', 6, q => { q.answer = 'a+b'; q.wrong[0] = 'a-b' })
spoil('g3-q-take', 'חיברו במקום לחסר', 6, q => { q.answer = 'a-b'; q.wrong[0] = 'a+b' })
spoil('g3-q-compare', '״יותר״ בכיוון ההפוך', 2, q => { q.answer = 'a+b'; q.wrong[0] = 'a-b' })
spoil('g3-q-shop', 'הכסף לא מספיק', 4, q => { q.let.m = 'p-20' })
spoil('g3-q-two', 'רק הצעד הראשון', 1, q => { q.answer = 'a-b'; q.wrong[0] = 'a-b+c' })
spoil('g3-q-match', 'תרגיל הפוך', 4, q => { q.text = q.text.replace('לקחו', 'הוסיפו') }, /./)

/* 12. משולשים: לכל משולש [כמה צלעות שוות, הזווית הגדולה: 0 חדה, 1 ישרה, 2 קהה] */
const TRI = { 'tri-equal': [3, 0], 'tri-iso': [2, 0], 'tri-scalene': [0, 2], 'tri-right': [0, 1], 'tri-right-iso': [2, 1] }
const eqOf = l => { const m = Math.max(...l.map(x => l.filter(y => Math.abs(x - y) < 1e-6).length)); return m > 1 ? m : 0 }
const tri = f => {
  if (f.kind) return TRI[f.kind] ?? [NaN, NaN]
  const d = f.sides ?? [0, 1, 2].map(i => { const p = pairs(f.points), [x, y] = p[i], [z, w] = p[(i + 1) % 3]; return Math.hypot(x - z, y - w) })
  const [p, q, r] = up(d), k = p * p + q * q - r * r
  return [eqOf(d), Math.abs(k) < 1e-6 ? 1 : k > 0 ? 0 : 2]
}
const BY_ANGLE = ['חד־זוויות', 'ישר־זווית', 'קהה־זווית'], BY_SIDE = { 0: 'שונה־צלעות', 2: 'שווה־שוקיים', 3: 'שווה־צלעות' }
const full = ([e, a]) => `${BY_ANGLE[a]} ו${BY_SIDE[e]}`
const isTri = f => f && (f.type === 'row' ? f.of.every(isTri) : f.type === 'poly' ? f.sides.length === 3 : (f.kind ?? '').startsWith('tri') || f.points?.length === 6)
const triSkill = (b, _n, need) => { if (b.figure && !/ריבוע/.test(b.text)) need(isTri(b.figure), 'צריך משולש') }
const which = (b, ok, need) => { const i = b.figure.of.map(f => !!ok(tri(f))); need(i.filter(Boolean).length === 1, 'צריך משולש מתאים אחד'); return letter(i.indexOf(true)) }
rule('g3-tri-right', [
  [/הוא ישר־זווית\?$/, () => c => tri(c)[1] === 1], [/אינו ישר־זווית/, () => c => tri(c)[1] !== 1],
  [/^האם המשולש הזה/, (_n, b) => ['לא, כל הזוויות חדות', 'כן, יש בו זווית ישרה', 'לא, יש בו זווית קהה'][tri(b.figure)[1]]],
  [/^כמה זוויות ישרות/, () => 1],
  [/מסומנת/, (_n, b, need) => { need(tri(b.figure)[1] === 1, 'המשולש לא ישר־זווית'); return NAMES[kindOf(TRIANGLES[b.figure.kind][b.figure.angle - 1])] }],
  [/כמה מהמשולשים/, (_n, b) => b.figure.of.filter(f => tri(f)[1] === 1).length],
  [/שתי הזוויות האחרות/, (_n, b, need) => { need(tri(b.figure)[1] === 1, 'המשולש לא ישר־זווית'); return 'שתיהן חדות' }],
  [/חותכים ריבוע/, (_n, b, need) => { need(b.figure.kind === 'square' && b.figure.cut?.join() === '1,3', 'ריבוע חתוך לאורך האלכסון'); return 'ישרי־זווית' }],
  [/פינה של דף/, () => 'ישר־זווית'], [/מצמידים/, () => 'מלבן'], [/גם זווית קהה/, () => 'לא, אף פעם'],
  [/א, ב או ג/, (_n, b, need) => which(b, t => t[1] === 1, need)],
], triSkill)
rule('g3-tri-angles', [
  [/^איזה משולש הוא קהה־זווית|גדולה מישרה\?/, () => c => tri(c)[1] === 2], [/^איזה משולש הוא חד־זוויות/, () => c => tri(c)[1] === 0],
  [/במשולש זווית ישרה אחת/, () => 'ישר־זווית'], [/מה יש בכל/, () => 'זווית קהה אחת'],
  [/שתי הזוויות האחרות/, (_n, b, need) => { need(tri(b.figure)[1] === 2, 'המשולש לא קהה־זווית'); return 'שתיהן חדות' }],
  [/כמה מהמשולשים/, (_n, b) => b.figure.of.filter(f => tri(f)[1] === 0).length],
  [/שונה מהאחרים/, (_n, b, need) => { const k = b.figure.of.map(f => tri(f)[1]); return which(b, t => k.filter(x => x === t[1]).length === 1, need) }],
  [/סובבו/, (_n, b) => 'עדיין ' + BY_ANGLE[tri(b.figure)[1]]],
  [/קטנות מישרה/, (_n, b, need) => { need(tri(b.figure)[1] === 0, 'לא כל הזוויות חדות'); return BY_ANGLE[0] }],
  [/./, (_n, b) => BY_ANGLE[tri(b.figure)[1]]],
], triSkill)
const sideList = c => eqOf(numbers(c))
rule('g3-tri-sides', [
  [/אילו אורכים מתאימים למשולש (\S+)\?/, (_n, b) => { const k = b.text.match(/למשולש (\S+)\?/)[1]; return c => BY_SIDE[sideList(c)] === k }],
  [/^אורכי הצלעות|מאריכים כל צלע/, n => BY_SIDE[eqOf(n.slice(0, 3))]],
  [/סימן השאלה/, (_n, b, need) => { need(tri(b.figure)[0] === 2 && b.figure.sides[0] === b.figure.sides[1], 'צריך שווה־שוקיים'); return b.figure.sides[1] }],
  [/איזה משולש הוא שונה־צלעות/, () => c => tri(c)[0] === 0],
  [/כמה צלעות של/, () => 2], [/מאריכים צלע אחת/, () => 'שווה־שוקיים'],
  [/./, (_n, b, need) => { const e = tri(b.figure)[0]; need(!/אותו אורך/.test(b.text) || e === 3, 'הצלעות לא שוות'); need(!/שתי צלעות שוות/.test(b.text) || e === 2, 'אין בדיוק שתי צלעות שוות'); return BY_SIDE[e] }],
], triSkill)
rule('g3-tri-double', [
  [/^איזה משולש הוא גם (\S+) וגם (\S+)\?/, (_n, b) => { const m = b.text.match(/גם (\S+) וגם (\S+)\?/); return c => full(tri(c)) === `${m[1]} ו${m[2]}` }],
  [/המשולש שווה־צלעות/, (_n, b, need) => { need(tri(b.figure)[0] === 3, 'המשולש לא שווה־צלעות'); return BY_ANGLE[tri(b.figure)[1]] }],
  [/והזווית ביניהן ישרה/, () => 'ישר־זווית ושווה־שוקיים'], [/אי אפשר לצייר/, () => c => /שווה־צלעות/.test(c) && !/חד/.test(c)],
  [/כמה מהמשולשים/, (_n, b) => b.figure.of.filter(f => full(tri(f)) === 'ישר־זווית ושווה־שוקיים').length],
  [/א, ב או ג/, (_n, b, need) => which(b, t => full(t) === 'קהה־זווית ושווה־שוקיים', need)],
  [/מה משותף/, (_n, b) => c => { const t = b.figure.of.map(tri); return t.every(x => /ישרה/.test(c) ? x[1] === 1 : /קהה/.test(c) ? x[1] === 2 : x[0] >= 2) }],
  [/./, (_n, b) => full(tri(b.figure))],
], triSkill)
const perim = f => sum(f.sides)
rule('g3-tri-per', [
  [/ליד סימן השאלה/, (n, b, need) => { need(n[0] === perim(b.figure), 'ההיקף שכתוב לא נכון'); const h = b.figure.hide[0] - 1; return n[0] - sum(b.figure.sides.filter((_x, i) => i !== h)) }],
  [/היקף של משולש שווה־צלעות/, n => n[0] / 3], [/שוק אחת/, n => 2 * n[0] + n[1]], [/כמה ס״מ כל שוק/, n => (n[0] - n[1]) / 2],
  [/משולש א גדול/, (_n, b) => perim(b.figure.of[0]) - perim(b.figure.of[1])],
  [/מאריכים כל צלע/, n => 3 * n[0]], [/פעמיים/, (_n, b) => 2 * perim(b.figure)], [/באותו היקף/, n => sum(n.slice(0, 3)) / 3],
  [/./, (_n, b, need) => { const h = b.figure.hide ?? [], e = tri(b.figure)[0]; need(!h.length || /שוות/.test(b.text) && e === 3 || /שווה־שוקיים/.test(b.text) && e === 2, 'אי אפשר לדעת את הצלע המוסתרת'); return perim(b.figure) }],
], triSkill)
spoil('g3-tri-right', 'גם השגויה ישרת־זווית', 1, q => { q.wrong[0] = { type: 'shape', kind: 'tri-right-iso', turn: '17*t' } })
spoil('g3-tri-angles', 'משולש חד במקום קהה', 1, q => { q.figure = { type: 'shape', kind: 'tri-equal', turn: '17*t' }; q.then = 'obtuse==0' })
spoil('g3-tri-sides', 'הצלעות לא שוות', 1, q => { q.figure.sides = ['a', 'a', 'a+2']; q.then = 'equal==2' })
spoil('g3-tri-double', 'רק לפי הזוויות', 1, q => { q.figure.kind = 'tri-right'; q.then = 'right==1' })
spoil('g3-tri-per', 'שכחו שוק אחת', 3, q => { q.answer = 'a+b'; q.wrong[0] = '2*a+b'; delete q.then }, /לפי מה שרואים|לפי השרטוט/)

/* 13. משוואות, אי־שוויונות ואומדן. משוואה עם ? נפתרת בהצבה של כל תשובה */
const signs = f => mathLines(f).join(' ')
const eqSkill = (b, op) => (_n, need) => need(b.figure?.type !== 'math' || op(signs(b.figure)), 'לא סוג המשוואה של התחנה')
const equation = (id, op, table) => rule(id, table, (b, n, need) => eqSkill(b, op)(n, need))
const missing = f => { const t = mathLines(f)[0]; for (let x = 0; x <= 10000; x++) if (value(t.replaceAll('?', x)) === true) return x; return NaN }
equation('g3-eq-add', s => /\+/.test(s) && !/−|[<>]/.test(s), [
  [/מוסיפים ל־\d+ כדי|במסיבה/, n => n[1] - n[0]], [/מספר סודי/, n => n[1] - n[0]], [/והוסיפו לו 100/, (_n, b) => missing(b.figure) + 100],
  [/חיבר\. מה/, (n, b, need) => { need(fits(b.figure, n[0]) === false, 'צריך טעות'); return c => fits(b.figure, c) }],
])
equation('g3-eq-sub', s => /−/.test(s) && !/\+|[<>]/.test(s), [
  [/מאיזה מספר מחסרים|מסמרים/, add2], [/והחסירו ממנו 100/, (_n, b) => missing(b.figure) - 100],
])
equation('g3-eq-both', s => /[+−].*=.*[+−]/.test(s), [
  [/אותה תוצאה כמו/, n => c => value(c) === n[0] + n[1]], [/מאזניים/, n => n[0] + n[1] - n[2]],
])
/* זוג: שמים את המספר הראשון ב-? הראשון ואת השני בשני */
const putPair = (text, c) => { const [x, y] = numbers(c); return value(text.replace('?', x).replace('?', y)) === true }
const pairText = b => b.figure ? mathLines(b.figure) : []
rule('g3-eq-many', [
  [/איזה לא\?/, (_n, b) => c => !putPair(pairText(b)[0], c)],
  [/מאות שלמות/, (_n, b) => c => numbers(c).every(x => x % 100 === 0) && putPair(pairText(b)[0], c)],
  [/גדול ב־100/, n => c => { const [x, y] = up(numbers(c)); return x + y === n[1] && y - x === n[0] }],
  [/פעמיים אותו מספר/, (_n, b) => numbers(pairText(b)[0])[0] / 2], [/בקבוקים/, n => c => sum(numbers(c)) === n[0]],
  [/הוסיפו 10/, n => { return n[0] - (n[1] + n[3]) }], [/כמה חיסרנו/, take2],
  [/./, (_n, b, need) => { const l = pairText(b); need(l.length > 0, 'אין משוואה עם שני מקומות'); return c => l.every(t => putPair(t, c)) }],
])
equation('g3-ineq', s => /[<>]/.test(s) || /\d \? \d/.test(s), [
  [/המאה השלמה הגדולה/, (_n, b) => c => c % 100 === 0 && fits(b.figure, c) && !fits(b.figure, +c + 100)],
  [/לא מתאים/, (_n, b) => c => !fits(b.figure, c)], [/לאורי/, n => c => n[0] - c > n[1]],
  [/איזה סימן/, (_n, b) => c => value(b.figure.text.replace(' ? ', ` ${c} `)) === true],
])
const r100 = n => round(n, 100), r1000 = n => round(n, 1000)
const apart = (b, need) => { const l = b.choices.filter(c => typeof c === 'number'); need(l.length < 3 || l.every((x, i) => l.every((y, j) => i === j || Math.abs(x - y) >= 100)), 'השגויות קרובות מדי לאומדן') }
rule('g3-est-add', [
  [/ההפרש/, n => r100(n[0]) - r100(n[1])], [/תרגיל קל/, n => `${r100(n[0])} + ${r100(n[1])}`],
  [/עוגלו למעלה/, (n, _b, need) => { need(r100(n[0]) > n[0] && r100(n[1]) > n[1], 'לא עוגלו למעלה'); return `קטן מ־${r100(n[0]) + r100(n[1])}` }],
  [/נותן בערך/, n => c => Math.abs(value(c) - n[0]) < 50], [/מה מספר הסימן/, () => 'בערך שווה'],
  [/תושבים/, n => r1000(n[0]) - r100(n[1])], [/בערך בכמה/, n => r100(n[0]) - r100(n[1])],
  [/האם הכסף/, n => { const s = r100(n[1]) + r100(n[2]); return `${s < n[0] ? 'כן' : 'לא'}, בערך ${s}` }],
  [/./, n => sum(n.map(x => x > 900 && n.length < 3 ? r1000(x) : r100(x)))],
], (b, _n, need) => apart(b, need))
const judge = (got, est, words) => Math.abs(got - est) < 100 ? words[0] : got < est ? words[1] : words[2]
rule('g3-est-error', [
  [/לא יכולה להיות/, n => c => Math.abs(c - sum(n)) > 100], [/בטוח טעה/, n => c => Math.abs(numbers(c)[0] - sum(n)) > 100],
  [/האם זה הגיוני/, n => judge(n[2], r100(n[0]) + r100(n[1]), ['כן, זה קרוב', 'לא, קטן מדי', 'לא, גדול מדי'])],
  [/הקופאי/, n => judge(n[2], n[0] + n[1], ['זה הגיוני', 'זה מעט מדי', 'זה הרבה מדי'])],
  [/לאיזו מאה/, n => r100(n[0]) + r100(n[1])], [/למה זה לא ייתכן/, (n, _b, need) => { const s = r100(n[0]) + r100(n[1]); need(n[0] < r100(n[0]) && n[1] < r100(n[1]) && n[2] > s, 'ההסבר לא מתאים'); return `היא גדולה מ־${s}` }],
  [/בטוח לא נותן/, n => c => Math.abs(value(c) - n[0]) > 100], [/ − |ולקחו/, take2],
  [/ספרת היחידות/, n => c => c % 10 === n[2] && Math.abs(c - n[0] - n[1]) < 100], [/מה קרה/, (n, _b, need) => { need(n[0] + n[2] === n[3], 'לא שכחו את האמצעי'); return 'שכחו מספר אחד' }],
  [/./, n => c => Math.abs(c - n[0] - n[1]) < 100],
])
spoil('g3-eq-add', 'חיסור בתחנת החיבור', 1, q => { q.figure.text = '{a+x} − ? = {a}' }, /לא סוג המשוואה/)
spoil('g3-eq-sub', 'חיסרו במקום לחבר', 3, q => { q.answer = 'x'; q.wrong[0] = 'a+x' })
spoil('g3-eq-both', 'התוצאה של צד אחד', 8, q => { q.answer = '{a+b} + {c+10}' })
spoil('g3-eq-many', 'שני זוגות מתאימים', 1, q => { q.wrong[0] = '{1000*k+100} ו־{1000*(a-k)+100*b-100}' })
spoil('g3-ineq', 'הסימן ההפוך', 3, q => { q.choices = ['>', '<', '='] })
spoil('g3-est-add', 'שגויה קרובה מדי', 1, q => { q.wrong[0] = 's-20' }, /קרובות מדי/)
spoil('g3-est-error', 'גם השגויה הגיונית', 1, q => { q.wrong[0] = 'x+y-30' })

/* 14. תכונות של חיבור וחיסור. שני תרגילים: העליון חייב להיות נכון */
const topTrue = (b, need) => { const l = b.figure?.lines; if (l) need(l.filter(x => !x.includes('?')).every(x => value(x) === true), 'התרגיל הפתור שגוי') }
rule('g3-inverse-add', [
  [/^איזה חיסור/, ([s, x, y]) => c => /−/.test(c) && [x, y].includes(value(c)) && numbers(c)[0] === s],
  [/^איזה חיבור/, ([s, y, x]) => c => /\+/.test(c) && value(c) === s && numbers(c).includes(x) && numbers(c).includes(y)],
  [/גיא/, ([s, y, w, , , t], _b, need) => { need(w + y === t, 'הבדיקה לא נכונה'); return t === s ? 'הוא צדק' : 'הוא טעה' }],
  [/ואז מחסרים/, ([x, y, z]) => x + y - z], [/ואז מוסיפים/, ([x, y, z]) => x - y + z],
  [/לא מתאים/, l => c => !l.includes(value(c))], [/מחזירה/, n => `לחסר ${n[0]}`],
  [/^לפי .*−.*כמה/, ([s, x, d, t, y], _b, need) => { need(s - x === d && t === s && y === d, 'התרגיל לא מתאים'); return x }],
  [/^לפי .*כמה/, ([x, y, s, t, z], _b, need) => { need(x + y === s && z === y, 'התרגיל לא מתאים'); return x + t - s }],
], (b, _n, need) => topTrue(b, need))
rule('g3-zero-addsub', [
  [/התוצאה של איזה תרגיל/, () => c => value(c) === 0], [/לא משנה/, n => c => value(c) === n[0]], [/במכל/, n => n[0] + n[1] - n[2]],
], (b, _n, need) => need(/(?<!\d)0(?!\d)/.test(b.text + signs(b.figure ?? { text: '' })) || /עצמו|שווים|אותו מספר|לא משנה|לא השתנה/.test(b.text), 'אין 0 בשאלה'))
rule('g3-laws-add', [
  [/אילו שני מספרים/, () => c => sum(numbers(c)) === 100], [/אותה תוצאה/, n => c => value(c) === sum(n)], [/בסל/, all], [/בסדר אחר\. מה קרה/, () => 'היא לא השתנתה'],
])
rule('g3-change-sum', [
  [/אחד גדל ב־\d+ והשני קטן/, n => n[0] + n[1] - n[2]], [/מספר אחד גדל ב־/, n => n[0] + n[1] - n[2]],
  [/מה אולי קרה/, n => `אחד מהם גדל ב־${n[1] - n[0]}`], [/בכמה גדל המספר השני/, n => n[0] + n[1]],
  [/שלושה מספרים/, n => n[0] + 3 * n[1]], [/כל אחד מהם|בכל אחד/, n => n[0] + 2 * n[1]], [/מגדילים אחד/, add2], [/מקטינים אחד/, take2],
], (b, _n, need) => topTrue(b, need))
rule('g3-change-diff', [
  [/מה אולי קרה/, n => `מחסרים ${n[0]} יותר`], [/ממספר שגדול|לבר/, add2], [/ומחסרים 5 יותר/, n => n[0] + n[1] - n[2]], [/מחסרים \d+ יותר/, take2],
  [/סבתא/, n => n[0]], [/שני המספרים בתרגיל/, n => n[1]],
], (b, _n, need) => topTrue(b, need))
rule('g3-same-sum', [
  [/וקל יותר/, n => c => value(c) === n[0] + n[1] && numbers(c).some(x => x % 100 === 0)], [/מה קורה לסכום/, () => 'הוא לא משתנה'],
  [/בשניהם ביחד/, n => n[0] + n[1]], [/כמה יהיו בשני\?/, n => n[1] + n[2]], [/^לאילו שני מספרים/, n => c => sum(numbers(c)) === n[0] + n[1]],
  [/תוצאה אחרת/, n => c => value(c) !== n[0] + n[1]], [/כדי שיהיו שווים/, n => (n[1] - n[0]) / 2],
], (b, _n, need) => topTrue(b, need))
const oddEven = n => n % 2 ? 'אי־זוגי' : 'זוגי'
rule('g3-parity-sum', [
  [/שני מספרים (אי־)?זוגיים|מחברים מספר לעצמו/, () => 'תמיד זוגי'], [/מספר זוגי ומספר אי־זוגי|שלושה מספרים אי־זוגיים/, () => 'תמיד אי־זוגי'],
  [/^בלי לחשב/, n => oddEven(sum(n))], [/^לאיזה תרגיל יש סכום/, (_n, b) => c => oddEven(value(c)) === b.text.match(/סכום (\S+)\?/)[1]],
  [/יכול להיות השני/, n => c => (n[0] + +c) % 2 === 1], [/בטוח שגויה/, n => c => (c - n[0] - n[1]) % 2 !== 0],
  [/בזוגות/, n => sum(n) % 2 ? 'לא, אחד יישאר' : 'כן, כולם'], [/מוסיפים 1/, () => 'אי־זוגי'],
])
spoil('g3-inverse-add', 'התרגיל העליון שגוי', 1, q => { q.figure.lines[0] = '{a} + {b} = {s+10}' }, /שגוי/)
spoil('g3-zero-addsub', 'אין 0', 11, q => { q.text = 'איזה מספר משלים?'; q.figure.text = '{a} + 1 = {b} + ?'; q.answer = 'a-b+1' }, /אין 0/)
spoil('g3-laws-add', 'הזוג לא נותן מאה', 2, q => { q.answer = '{100-c} ו־{c+5}' })
spoil('g3-change-sum', 'שינוי אחד במקום שניים', 5, q => { q.answer = 's+k'; q.wrong[0] = 's+2*k' })
spoil('g3-change-diff', 'כיוון הפוך', 5, q => { q.answer = 'd+k'; q.wrong[0] = 'd-k' })
spoil('g3-same-sum', 'הסכום השתנה', 7, q => { q.answer = '{a+10} ו־{100*h+10}'; q.wrong[0] = '{a-10} ו־{100*h+10}' })
spoil('g3-parity-sum', 'זוגי במקום אי־זוגי', 5, q => { q.answer = '{2*a+2} + {2*b}' })

/* 15. לוח הכפל, ו-17. חילוק. K: הכפולה של התחנה, וחייבים לראות אותה בשאלה */
const mult = n => n[0] * n[1]
const uses = (b, Ks) => numbers(b.text + ' ' + (b.figure ? signs(b.figure.lines || b.figure.text ? b.figure : { text: `${b.figure.each ?? ''}` }) : '') + ' ' + b.choices.join(' ')).some(x => Ks.includes(x))
const kSkill = Ks => (b, _n, need) => { need(uses(b, Ks) || /שלשות/.test(b.text), `לא רואים כפולה של ${Ks.join(', ')}`); topTrue(b, need) }
const timesTable = (id, ...Ks) => rule(id, [
  [/כמה הם \d+ כפול/, mult], [/^בכל קבוצה \d+ עיגולים/, (n, b, need) => { need(n[0] === b.figure.each, 'המספר בטקסט שונה מהציור'); return b.figure.groups * b.figure.each }],
  [/שייך לכפולות/, n => c => c % n[0] === 0], [/^\d+ × \d+ = /, (n, _b, need) => { need(mult(n) === n[2] && n[1] === n[4], 'התרגיל שכתוב שגוי'); return n[3] * n[4] }],
  [/איזה תרגיל מתאים/, n => c => value(c) === n[0]], [/איזה סימן/, (_n, b) => c => value(b.figure.text.replace(' ? ', ` ${c} `)) === true],
  [/אלון/, (n, _b, need) => { need(mult(n) !== n[2], 'צריך טעות'); return mult(n) }],
  [/כדי לקבל/, (n, b) => c => c * n[0] === n[1] && fits(b.figure, c)], [/ועוד \d+ (?:בקלמר|אצל|בקבוקים|על|טושים|פרחים)/, n => mult(n) + n[2]], [/מה התוצאה למטה/, (_n, b) => c => fits(b.figure, c)], [/./, mult],
], kSkill(Ks))
timesTable('g3-table-old', 2, 4, 5, 10); timesTable('g3-table3', 3); timesTable('g3-table6', 6); timesTable('g3-table9', 9); timesTable('g3-table8', 8); timesTable('g3-table7', 7)
rule('g3-table-all', [
  [/מכפלה של איזה תרגיל/, n => c => value(c) === n[0]], [/גם כפולה/, n => c => c % n[0] === 0 && c % n[1] === 0], [/בכרם/, mult], [/מה השני/, n => n[0] / n[1]],
  [/איזה סימן/, (_n, b) => c => value(b.figure.text.replace(' ? ', ` ${c} `)) === true], [/גדולה מ־/, n => c => value(c) > n[0]], [/מדבקות/, n => mult(n) - n[2]],
  [/בעצמו/, n => c => c * c === n[0]], [/ועוד פעם אחת/, n => mult(n) + n[2]], [/שולחנות/, n => mult(n) + n[2] * n[3]],
])
const jumpsMult = f => `${f.jumps[2]} × ${Math.abs(f.jumps[1])}`
rule('g3-table-models', [
  [/תרגיל כפל\. איזה|תרגיל עוד/, (n, b) => { const s = [`${b.figure.rows} × ${b.figure.cols}`, `${b.figure.cols} × ${b.figure.rows}`]; return /עוד/.test(b.text) ? s[1] : s[0] }],
  [/איזה תרגיל כפל מתאים לקפיצות/, (_n, b) => jumpsMult(b.figure)], [/כמה ריבועים יש בציור/, (_n, b) => b.figure.rows * b.figure.cols],
  [/עוד קפיצה/, (_n, b) => jumpsLand(b.figure) + b.figure.jumps[1]], [/בקפיצה האחרונה/, (_n, b) => jumpsLand(b.figure)],
  [/שורות של/, n => c => c.rows === n[0] && c.cols === n[1]], [/כמה קפיצות/, (n, b, need) => { need(b.figure.jumps[1] === n[0], 'הקפיצה בטקסט שונה מהישר'); return b.figure.jumps[2] }],
  [/עוד שורה/, (_n, b) => (b.figure.rows + 1) * b.figure.cols], [/בכל הקבוצות/, (_n, b) => `${b.figure.groups} × ${b.figure.each}`], [/טור אחד/, (_n, b) => b.figure.rows * (b.figure.cols - 1)],
  [/סידרו/, n => n[0] / n[1]],
])
const quot = n => n[0] / n[1]
rule('g3-div-mean', [
  [/כמו בציור/, (n, b, need) => { need(n[0] === b.figure.groups * b.figure.each, 'המספר שונה מהציור'); return b.figure.each }], [/כמה קבוצות יצאו/, (n, b, need) => { need(n[1] === b.figure.groups * b.figure.each && n[0] === b.figure.each, 'המספר שונה מהציור'); return b.figure.groups }],
  [/סוכריות/, n => `${n[0]} : ${n[1]}`], [/ב־\d+ סלים שווים/, n => `${n[4]} תפוחים בכל סל`], [/תפוחים בכל סל, ו/, n => `${n[3]} סלים`],
  [/כמה בכל שורה/, (_n, b) => `${b.figure.rows * b.figure.cols} : ${b.figure.rows}`], [/קופצים/, (n, b, need) => { need(b.figure.jumps[1] === -n[1] && jumpsLand(b.figure) === 0, 'הקפיצות לא מגיעות ל־0'); return n[2] / n[1] }],
  [/החילוק שווה/, (_n, b) => { const [x, y, z] = b.figure.counts; return x === y && y === z ? 'כן, בכולן אותו מספר' : z < x ? 'לא, יש קבוצה קטנה' : 'לא, יש קבוצה גדולה' }],
  [/קבוצות של/, quot], [/שני אחים/, n => n[0] / 2], [/ליותר ילדים/, () => 'הוא מקבל פחות'], [/חרוזים/, n => `כמה שרשראות של ${n[2]}`],
])
const dividing = (id, ...Ks) => rule(id, [
  [/חלקי/, quot], [/כמה פעמים נכנס/, n => n[1] / n[0]], [/נותן \d+\?/, n => c => value(c) === n[1]], [/בלי שיישאר/, n => c => c % n[0] === 0],
  [/אורי/, (n, _b, need) => { need(quot(n) !== n[2], 'צריך טעות'); return quot(n) }], [/^\d+ : \d+ = /, (n, _b, need) => { need(quot(n) === n[2] && n[1] === n[4], 'התרגיל שכתוב שגוי'); return n[3] / n[4] }],
  [/למטה|מה היה המספר/, (_n, b) => c => fits(b.figure, c)], [/שלשות/, n => n[0] / 3], [/הוסיפו (\d+)/, n => quot(n) + n[2]], [/(?:אכלו|לקחו|הניח) (\d+)/, n => quot(n) - n[2]],
  [/ ו־\d+ (?:מטבעות|צופים|עציצים|נגנים|גפרורים)/, n => n[0] / n[2]], [/^(?:לכל|בכל|בשבוע)/, n => n[1] / n[0]], [/./, quot],
], kSkill(Ks))
dividing('g3-div-old', 2, 4, 5, 10); dividing('g3-div3', 3); dividing('g3-div6', 6); dividing('g3-div9', 9); dividing('g3-div8', 8); dividing('g3-div7', 7)
rule('g3-div-all', [
  [/תרגיל חילוק מתאים/, n => c => value(c) === n[0]], [/תזמורת/, quot], [/איזה סימן/, (_n, b) => c => value(b.figure.text.replace(' ? ', ` ${c} `)) === true], [/מתחלק גם/, n => c => c % n[0] === 0 && c % n[1] === 0],
  [/אותו מספר שוב/, n => c => c * c === n[0]], [/ריקים/, n => quot(n) + n[2]], [/כופלים ב־2/, n => 2 * quot(n)], [/הגדולה ביותר/, (_n, b) => c => value(c) === Math.max(...b.choices.map(value))], [/נשארו בבית/, n => (n[0] - n[1]) / n[2]],
])
rule('g3-inverse-mult', [
  [/^איזה כפל/, ([p, x, y]) => c => /×/.test(c) && value(c) === p && numbers(c).includes(x) && numbers(c).includes(y)], [/^איזה חילוק/, ([x, y, p]) => c => /:/.test(c) && [x, y].includes(value(c)) && numbers(c)[0] === p],
  [/מאיה/, ([p, x, w, , , t], _b, need) => { need(w * x === t, 'הבדיקה לא נכונה'); return t === p ? 'היא צדקה' : 'היא טעתה' }], [/ואז מחלקים/, n => n[0] * n[1] / n[2]], [/לא מתאים/, l => c => !l.includes(value(c))],
  [/מחזירה/, n => `לחלק ב־${n[0]}`], [/חשבתי/, mult], [/^לפי \d+ :/, ([p, x, q, , y], _b, need) => { need(p / x === q && y === q, 'התרגיל לא מתאים'); return p / y }], [/^לפי \d+ ×/, ([x, y, p, q], _b, need) => { need(x * y === p, 'התרגיל לא מתאים'); return q / y }],
], (b, _n, need) => topTrue(b, need))
for (const id of ['g3-table-old', 'g3-table3', 'g3-table6', 'g3-table9', 'g3-table8', 'g3-table7']) spoil(id, 'שורה אחת פחות', 4, q => { q.text = q.text.replace('{n}', '{n+1}') })
spoil('g3-table-all', 'כופלים פעם אחת פחות', 5, q => { q.answer = 'a*b-b'; q.wrong[0] = 'a*b' })
spoil('g3-table-models', 'הטורים במקום השורות', 5, q => { q.answer.rows = 'b'; q.answer.cols = 'a'; q.wrong[0].rows = 'a'; q.wrong[0].cols = 'b'; q.then = 'rows==b' })
spoil('g3-div-mean', 'כמה קבוצות במקום כמה בקבוצה', 1, q => { q.answer = 'g'; q.wrong[0] = 'e'; q.then = 'groups' })
for (const id of ['g3-div-old', 'g3-div3', 'g3-div6', 'g3-div9', 'g3-div8', 'g3-div7']) spoil(id, 'המנה גדולה באחד', 1, q => { q.answer = 'n+1'; q.wrong[1] = 'n' })
spoil('g3-div-all', 'הסימן ההפוך', 6, q => { q.choices = ['>', '<', '='] })
spoil('g3-inverse-mult', 'התרגיל העליון שגוי', 1, q => { q.figure.lines[0] = '{a} × {b} = {a*b+1}' }, /שגוי/)

/* 16. שטחים. שטח של אריחים: סופרים משבצות, חצי משבצת היא 0.5 */
const cellsOf = f => f.cells ?? f.rows.map(([x, n]) => '.'.repeat(x) + '#'.repeat(n))
const areaOf = f => f.type === 'rect' ? f.w * f.h : sum(cellsOf(f).flatMap(r => [...r].map(c => c === '#' ? 1 : c === '.' ? 0 : .5)))
const perOf = f => { if (f.type === 'rect') return 2 * (f.w + f.h); const c = cellsOf(f), at = (x, y) => c[y]?.[x] === '#'; let p = 0; c.forEach((r, y) => [...r].forEach((s, x) => { if (s === '#') for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!at(x + i, y + j)) p++ })); return p }
const areas = b => b.figure.of.map(areaOf)
const overs = f => { const inIt = (p, q) => p[0] <= q[0] && p[1] <= q[1]; return inIt(f.a, f.b) && inIt(f.b, f.a) ? 3 : inIt(f.b, f.a) ? 1 : inIt(f.a, f.b) ? 2 : 0 }   // 1 הכחול גדול, 2 הצהוב גדול, 3 שווים
const ovNeed = (b, k, need) => need(overs(b.figure) === k, 'הציור לא מראה את מה שכתוב')
rule('g3-surface-direct', [
  [/^הניחו מלבן/, (_n, b, need) => { ovNeed(b, 1, need); return 'לכחול' }], [/ובולט החוצה/, (_n, b, need) => { ovNeed(b, 2, need); return 'לצהוב' }], [/בלי שום שוליים/, (_n, b, need) => { ovNeed(b, 3, need); return 'השטחים שווים' }],
  [/מפית/, () => 'לשולחן'], [/מה רואים כאן/, (_n, b) => ['', 'הכחול גדול יותר', 'הצהוב גדול יותר', 'השטחים שווים'][overs(b.figure)]], [/איך משווים/, (_n, b, need) => { ovNeed(b, 0, need); return 'סופרים משבצות' }],
  [/דף א/, () => 'לדף א'], [/סובבו/, () => 'הוא לא השתנה'], [/לא מכוסות/, (_n, b, need) => { ovNeed(b, 1, need); return b.figure.a[0] * b.figure.a[1] - b.figure.b[0] * b.figure.b[1] }],
  [/קיפלו/, () => 'חצי ממה שהיה'], [/לפי המשבצות/, (_n, b, need) => { ovNeed(b, 0, need); const x = mult(b.figure.a), y = mult(b.figure.b); return x > y ? 'לכחול' : x < y ? 'לצהוב' : 'הם שווים' }], [/כשגוזרים/, () => 'השטחים שווים'],
])
rule('g3-surface-parts', [
  [/בנויות מאותם/, (_n, b) => { const [x, y] = areas(b); return x === y ? 'הם שווים' : x > y ? 'לצורה א גדול יותר' : 'לצורה ב גדול יותר' }], [/לאיזו צורה שטח גדול/, (_n, b) => { const [x, y] = areas(b); return x === y ? 'הן שוות' : x > y ? 'א' : 'ב' }],
  [/לשני משולשים/, () => 'הוא לא השתנה'], [/כמה ריבועים שלמים/, (_n, b) => areaOf(b.figure)], [/אותו שטח כמו/, (_n, b) => c => areaOf(c) === areaOf(b.figure)], [/מחברים צורה/, add2], [/גזרו \d+/, take2], [/משולשים קטנים/, n => 2 * n[0]],
  [/חלק אחד נשאר/, () => 'הוא קטן'], [/מכולם צורה/, () => 'שווה לקודם'], [/^בכמה/, (_n, b) => areas(b)[0] - areas(b)[1]], [/זהות/, n => n[0] / 2],
])
const tilesOf = f => areaOf(f) * (f.tile === 'triangle' ? 2 : 1)
rule('g3-surface-units', [
  [/^כמה אריחים מכסים את הצורה|^כל אריח/, (_n, b, need) => { need(/משולש/.test(b.text) === (b.figure.tile === 'triangle'), 'האריח בטקסט שונה מהציור'); return tilesOf(b.figure) }], [/ב־\d+ ריבועים\. בכמה משולשים/, n => 2 * n[0]], [/ב־\d+ משולשים\. בכמה ריבועים/, n => n[0] / 2],
  [/מחברות/, () => 'המחברת גדולה יותר'], [/אותו קיר/, () => 'כשהם קטנים'], [/שורות/, mult], [/הדביקו/, take2], [/אריחים יותר/, (_n, b) => tilesOf(b.figure.of[0]) - tilesOf(b.figure.of[1])], [/איך מודדים/, () => 'בלי רווחים ובלי חפיפה'], [/חדר א/, () => 'לחדר א'],
  [/החליפו/, (_n, b, need) => { need(b.figure.tile === 'triangle', 'צריך אריחים משולשים'); return areaOf(b.figure) }],
])
rule('g3-surface-grid', [
  [/לאיזו צורה/, n => c => areaOf(c) === n[0]], [/כמה חצאי/, (_n, b) => cellsOf(b.figure).join('').replace(/[#.]/g, '').length], [/עוד 3 משבצות/, (n, b) => areaOf(b.figure) + n[0]], [/ואין בה/, n => n[0] / 2], [/ו־\d+ חצאים/, n => n[0] + n[1] / 2],
  [/חור/, (_n, b, need) => { need(cellsOf(b.figure).slice(1, -1).some(r => /#\.+#/.test(r)), 'אין חור'); return areaOf(b.figure) }], [/ביחד/, (_n, b) => sum(areas(b))], [/השורה התחתונה/, (_n, b) => areaOf(b.figure) - b.figure.rows.at(-1)[1]], [/./, (_n, b) => areaOf(b.figure)],
], (b, _n, need) => { const f = b.figure; need(!f || (f.of ?? [f]).every(x => x.grid), 'צריך דף משבצות') })
const orderOf = (list, down) => list.map((x, i) => [x, letter(i)]).sort((x, y) => (x[0] - y[0]) * (down ? -1 : 1)).map(x => x[1])
rule('g3-surface-order', [
  [/^לאיזו צורה השטח הקטן/, (_n, b) => orderOf(areas(b))[0]], [/^לאיזו צורה השטח הגדול/, (_n, b) => orderOf(areas(b))[2]], [/נמצאת באמצע/, (_n, b) => orderOf(areas(b))[1]],
  [/^השטחים.*מהקטן/, n => orderOf(n).join(', ')], [/^השטחים.*מהגדול/, n => orderOf(n, true).join(', ')], [/מה הסדר של הצורות/, (_n, b) => orderOf(areas(b)).join(', ')], [/^שטח א גדול/, () => 'לצורה ג'],
  [/איפה שמים/, (n, _b, need) => { need(n[3] > n[0] && n[3] < n[1], 'המקום לא נכון'); return 'אחרי הראשונה' }], [/גדול השטח הגדול/, (_n, b) => Math.max(...areas(b)) - Math.min(...areas(b))], [/הארוכה/, (_n, b, need) => { need(areas(b)[1] > areas(b)[0] && b.figure.of[0].rows.length === 1, 'הארוכה לא קטנה יותר'); return 'ב' }],
  [/זוג צורות/, (_n, b) => { const [x, y, z] = areas(b); return x === z && x !== y ? 'א ו־ג' : x === y && x !== z ? 'א ו־ב' : 'ב ו־ג' }], [/האמצעית/, n => up(n)[1]],
])
rule('g3-surface-unit-pick', [
  [/מחברת|בול\?/, () => 'בסמ״ר'], [/רצפת|כדורגל/, () => 'במ״ר'], [/סנטימטר רבוע אחד/, () => 'שצלעו 1 ס״מ'], [/מטר רבוע אחד/, () => 'שצלעו 1 מטר'], [/מכסים צורה/, n => `${n[1]} סמ״ר`], [/כריכה/, () => c => / סמ״ר$/.test(c)], [/חדר ילדים/, () => c => / מ״ר$/.test(c)],
  [/השטיח/, n => n[0] * 10000 > n[1] ? 'לשטיח' : 'לדף'], [/מה לא מודדים/, () => 'אורך של חבל'], [/דלת/, n => `${n[0]} מ״ר`],
])
const both = b => { const [x, y] = b.figure.of, s = areaOf(x) === areaOf(y), p = perOf(x) === perOf(y); return s && p ? 'שניהם שווים' : s ? 'רק השטח שווה' : p ? 'רק ההיקף שווה' : '' }
rule('g3-surface-vs-per', [
  [/זה השטח שלה|השטח של המלבן שעל/, (_n, b) => areaOf(b.figure)], [/מה ההיקף של הצורה/, (_n, b) => perOf(b.figure)], [/מה נכון על/, (_n, b) => both(b)], [/גדר/, () => 'את ההיקף'], [/דשא/, () => 'את השטח'],
  [/הוציאו משבצת/, (_n, b, need) => { const f = b.figure, full = { rows: f.rows.map(() => f.rows.at(-1)) }; need(areaOf(full) - areaOf(f) === 1 && perOf(full) === perOf(f), 'לא הוציאו משבצת אחת מהפינה'); return 'רק השטח קטן' }],
  [/ובכל שורה/, n => 2 * (n[1] + n[0] / n[1])], [/והיקף אחר/, (_n, b) => c => areaOf(c) === areaOf(b.figure) && perOf(c) !== perOf(b.figure)], [/מדביקים/, () => 2], [/סרט/, n => 2 * (n[0] + n[1])],
])
spoil('g3-surface-direct', 'הצהוב גדול יותר', 1, q => { q.figure.b = ['w+1', 'h+1']; q.then = 'inside==1' }, /לא מראה/)
spoil('g3-surface-parts', 'גם לשגויה אותו שטח', 5, q => { q.wrong[0].rows = [[0, 'a'], [0, 'b']] }, /./)
spoil('g3-surface-units', 'ספרו ריבועים במקום משולשים', 2, q => { q.answer = 'a+b'; q.wrong[0] = '2*a+2*b'; q.then = 'area' })
spoil('g3-surface-grid', 'חצי נספר כשלם', 2, q => { q.choices = ['9', '7', '5']; q.answer = '9'; q.then = 'count==9' })
spoil('g3-surface-order', 'הסדר ההפוך', 6, q => { q.choices[0] = 'ב, א, ג'; q.choices[2] = 'ג, א, ב'; q.answer = q.choices[0] })
spoil('g3-surface-unit-pick', 'ס״מ במקום סמ״ר', 7, q => { q.answer = '{n} ס״מ'; q.wrong[0] = '{n} סמ״ר' })
spoil('g3-surface-vs-per', 'שטח במקום היקף', 2, q => { q.answer = 'a+b'; q.wrong[0] = '2*a+4'; q.then = 'area' })

/* 18. סדרות. eq: הקפיצות של המספרים בסדרה שוות */
const gaps = l => l.slice(1).map((x, i) => x - l[i])
const eq = (l, need, m = 'הקפיצות לא שוות') => { const g = gaps(l); need(g.every(x => x === g[0]), m); return g[0] }
const nextOf = (l, need) => l.at(-1) + eq(l, need)
const isEq = c => gaps(numbers(c)).every((x, _i, g) => x === g[0])
const counts = b => b.figure.of.map(areaOf)
const inTable = f => (at, dr = 0) => at + dr * f.cols * (f.step ?? 1)
rule('g3-ser-shapes', [
  [/ממשיכה|באמצע הסדרה|בא עכשיו/, (_n, b, need) => { const l = b.figure.list, q = l.indexOf('?'), p = [2, 3, 4, 5].find(p => l.every((x, i) => x === '?' || i < p || l[i - p] === '?' || l[i - p] === x)); need(p && l.length >= 2 * p, 'אין חלק שחוזר'); const x = l[q - p]; return c => c.list[0] === x }],
  [/עיגול, ריבוע, כוכב/, n => ['כוכב', 'עיגול', 'ריבוע'][n[0] % 3]], [/בסרטוט הרביעי\?$/, (_n, b, need) => { const l = counts(b); return /ריבוע גדול/.test(b.text) ? (need(same(l, [1, 4, 9]), 'לא ריבועים'), 16) : nextOf(l, need) }],
  [/השביעי/, n => n[0] + 6 * n[1]], [/המדרגות/, (_n, b, need) => { need(same(counts(b), [1, 3, 6]), 'לא מדרגות'); return 10 }], [/כחול/, n => n[0] / 3 * 2], [/קיסמים/, n => n[0] + n[1] * (n[2] - 1)], [/הראשון\?$/, n => n[0] - 3 * n[1]], [/הכוכב השלישי/, n => 2 * (n[0] + 1) + 1],
])
rule('g3-ser-steps', [
  [/מה המספר הבא/, (n, _b, need) => nextOf(n, need)], [/^בכמה גדל/, (n, _b, need) => eq(n, need)], [/כרטיסים/, (_n, b) => b.figure.ask[0]], [/האיבר הרביעי\?/, n => n[0] + 3 * n[1]], [/בא לפני/, n => n[1] + n[0]],
  [/קופה/, n => n[0] + n[1] * n[2]], [/לא יופיע/, (n, _b, need) => { const d = eq(n, need); return c => (c - n[0]) % d !== 0 }], [/__/, n => (n[0] + n[1]) / 2], [/לבנים/, n => (n[0] - n[2]) / n[1]], [/החמישי/, n => n[1] + (n[1] - n[0]) / 2],
])
rule('g3-ser-round', [
  [/ממשיך את הסדרה|^\d+, .*הרביעי|המספר הבא/, (n, _b, need) => nextOf(n, need)], [/מה הקפיצה/, (n, _b, need) => eq(n, need)], [/כרטיס/, (_n, b) => b.figure.ask[0]], [/האיבר השלישי\?/, n => n[0] + 2 * n[1]], [/בכמה היא יורדת/, (n, _b, need) => -eq(n, need)],
  [/__/, n => (n[0] + n[1]) / 2], [/מיכל/, n => n[0] - n[1] * n[2]], [/אחרי כמה/, n => (n[2] - n[0]) / n[1]], [/האיבר הראשון/, n => n[0] - 2 * n[1]],
], (b, n, need) => { const d = b.figure?.step ?? (/__/.test(b.text) ? (n[1] - n[0]) / 2 : /^\d+, |הסדרה \d+, |אלף: |הקפיצה בסדרה/.test(b.text) ? Math.abs(n[1] - n[0]) : n[1]); need(d >= 20 && d % 10 === 0, 'ההפרש צריך להיות עשרות, מאות או אלפים שלמים') })
rule('g3-ser-mult', [
  [/מה הכפולה הבאה/, (n, _b, need) => { need(eq(n.slice(0, 3), need) === n[3] && n[0] % n[3] === 0, 'לא כפולות'); return n[2] + n[3] }], [/יורדות/, (n, _b, need) => { need(eq(n.slice(1), need) === -n[0], 'לא כפולות'); return n[3] - n[0] }], [/כרטיסים/, (n, b, need) => { need(b.figure.step === n[0], 'הקפיצה שונה'); return b.figure.ask[0] }],
  [/עוקבות/, (n, _b, need) => { const d = eq(n, need); need(n[0] % d === 0, 'לא כפולות'); return d }], [/במקום ה/, n => n[0] * n[4]], [/לא שייך/, n => c => c % n[0] !== 0], [/__/, n => (n[0] + n[1]) / 2], [/עכביש/, n => 8 * n[3]], [/וגם בסדרת/, n => c => c % n[0] === 0 && c % n[1] === 0],
  [/^כמה כפולות/, ([k, x, y]) => { let c = 0; for (let i = x + 1; i < y; i++) if (i % k === 0) c++; return c }], [/ועוד 1/, (n, _b, need) => nextOf(n.slice(2), need)], [/מיד אחרי/, n => n[0] + n[1]],
])
rule('g3-ser-uneven', [
  [/הקפיצות (גדלות|קטנות) ב/, ([d, ...l], b, need) => { const g = gaps(l), k = /גדלות/.test(b.text) ? d : -d; need(gaps(g).every(x => x === k), 'הקפיצות לא כמו שכתוב'); return l.at(-1) + g.at(-1) + k }], [/מה הקפיצה הבאה/, (n, _b, need) => nextOf(gaps(n), need)],
  [/פעם ב/, ([s, l1, l2, l3, a, x], _b, need) => { need(same(gaps([s, l1, l2, l3]), [a, x, a]) && a !== x, 'הקפיצות לא כמו שכתוב'); return l3 + x }], [/גדול פי 2/, n => 2 * n.at(-1)], [/מחלקים ב־2/, n => n[0] / 4], [/אינן שוות/, () => c => !isEq(c)], [/תפוזים/, n => 3 * n[0] + 3 * n[1]],
  [/ואחר כך/, sum], [/__/, ([s, x, y, z]) => c => { const g = gaps([s, x, c, y, z]); return gaps(g).every(v => v === 1) }], [/יורדת, והקפיצות/, (n, _b, need) => n.at(-1) + nextOf(gaps(n), need)], [/הסכום של/, (n, _b, need) => { need(n[2] === n[0] + n[1] && n[3] === n[1] + n[2], 'לא סכומים'); return n[2] + n[3] }],
])
/* הסדרה הנכונה: משנים איבר אחד, והקפיצות שוות */
const fixSer = (l, need) => { const all = []; l.forEach((x, i) => { const a = i === 0 ? 2 * l[1] - l[2] : i === l.length - 1 ? 2 * l[i - 1] - l[i - 2] : (l[i - 1] + l[i + 1]) / 2, t = l.map((y, j) => j === i ? a : y); if (a !== x && isEq(t.join(','))) all.push([i, x, a]) }); need(all.length === 1, 'צריכה להיות טעות אחת'); return all[0] ?? [] }
rule('g3-ser-error', [
  [/לא מתאים לסדרה/, (n, _b, need) => fixSer(n, need)[1]], [/יורדת ב/, (n, _b, need) => fixSer(n.slice(0, 4), need)[1]], [/במקומה/, (n, _b, need) => fixSer(n, need)[2]], [/כפולות/, n => n.slice(0, 4).find(x => x % n[4])], [/שכחו/, (n, _b, need) => { need(n[1] - n[0] === n[3] - n[2] && n[2] - n[1] === 2 * (n[1] - n[0]), 'לא חסר איבר אחד'); return (n[1] + n[2]) / 2 }],
  [/המספר הנכון/, (n, _b, need) => { const f = fixSer(n.slice(0, 4), need); need(f[1] === n[4], 'לא זה השגוי'); return f[2] }], [/^כל סדרה/, n => c => !(isEq(c) && gaps(numbers(c))[0] === n[0])], [/נועה/, (n, _b, need) => { const d = eq(n.slice(0, 3), need); need(d !== n[3], 'צריך טעות'); return d }], [/האיבר האחרון/, (n, _b, need) => nextOf(n.slice(0, 3), need)],
  [/התחלפו/, (n, _b, need) => { const [x, y] = [n[2], n[1]]; eq([n[0], x, y, n[3]], need); return `${x} ו־${y}` }], [/אורן/, (n, _b, need) => ['', 'באיבר השני', 'באיבר השלישי', 'באיבר הרביעי'][fixSer(n.slice(1), need)[0]]], [/האם/, (n, _b, need) => isEq(n.join()) ? 'אין טעות' : ['', '', 'יש, באמצע', '', 'יש, בסוף'][fixSer(n, need)[0]]],
])
rule('g3-ser-rule', [
  [/איזו סדרה יוצאת/, n => c => numbers(c)[0] === n[0] && isEq(c) && gaps(numbers(c))[0] === n[1]], [/^מה הכלל/, (n, _b, need) => `מוסיפים ${eq(n, need)}`], [/איזה כלל יוצר/, (n, _b, need) => { need(n.slice(1).every((x, i) => x === 2 * n[i]), 'לא פי 2'); return 'כופלים ב־2' }], [/לחסר/, n => n[1] - 2 * n[0]], [/אחר כך מחסרים/, n => n[2] + n[0] - n[1]],
  [/יורדת ב/, n => c => isEq(c) && gaps(numbers(c))[0] === -n[0]], [/התחלתי/, n => c => c > n[0] && (c - n[0]) % n[1] === 0], [/לא מתאים/, (n, _b, need) => { need(n[1] === 2 * n[0], 'לא פי 2'); return 'מוסיפים 2' }], [/באיזה מספר התחילו/, n => n[1] - 3 * n[0]], [/קפיצות שוות/, n => (n[1] - n[0]) / 4], [/ומוסיפים 1/, n => 2 * (2 * n[2] + 1) + 1], [/שתי סדרות/, n => 2 * (n[2] - n[1])],
])
rule('g3-num-table', [
  [/מתחת ל/, (n, b) => inTable(b.figure)(n[0], 1)], [/מעל/, (n, b) => inTable(b.figure)(n[0], -1)], [/כשיורדים/, (_n, b) => inTable(b.figure)(0, 1)], [/בעוד שורה/, (_n, b) => inTable(b.figure)(b.figure.from, b.figure.rows)], [/שני מספרים/, (_n, b) => Math.max(...b.figure.ask)],
  [/./, (_n, b) => b.figure.ask[0]],
], (b, n, need) => { need(b.figure?.type === 'numbers', 'צריך לוח'); if (/ב־10\b|ב־100\b|של \d+\./.test(b.text)) need(n[0] === b.figure.step, 'הקפיצה שונה מהלוח') })
spoil('g3-ser-shapes', 'סרטוט אחד יותר מדי', 5, q => { q.answer = 'a+7*d'; q.wrong[0] = 'a+6*d' })
spoil('g3-ser-steps', 'קפיצה נוספת', 5, q => { q.answer = 's+4*d'; q.wrong[0] = 's+3*d' })
spoil('g3-ser-round', 'ההפרש לא עגול', 1, q => { q.vars.d = { in: [215] } }, /ההפרש/)
spoil('g3-ser-mult', 'גם השגויה כפולה משותפת', 9, q => { q.wrong[0] = '18*n+18' })
spoil('g3-ser-uneven', 'קפיצה שלא גדלה', 1, q => { q.answer = 's+13'; q.wrong[0] = 's+14' })
spoil('g3-ser-error', 'אין טעות בסדרה', 1, q => { q.text = q.text.replace('+5}', '}') }, /טעות אחת/)
spoil('g3-ser-rule', 'האיבר השני במקום השלישי', 4, q => { q.answer = 's-d'; q.wrong[1] = 's-2*d' })
spoil('g3-num-table', 'שורה לא נכונה', 7, q => { q.answer = 's+10*j+40'; q.wrong[1] = 's+10*j+50' }, /./)

/* 19. תכונות הכפל והחילוק */
const signOf = (_n, b) => c => value(b.figure.text.replace(' ? ', ` ${c} `)) === true
const most = (_n, b) => c => value(c) === Math.max(...b.choices.map(value)), least = (_n, b) => c => value(c) === Math.min(...b.choices.map(value))
const sees01 = (b, _n, need) => { need(/(?<!\d)[01](?!\d)/.test(b.text + ' ' + signs(b.figure ?? { text: '' }) + ' ' + b.choices.join(' ')) || /אין אף|עצמו/.test(b.text) || /(?<!\d)(\d+) : \1(?!\d)/.test(signs(b.figure ?? { text: '' })) || /ילדים חילקו/.test(b.text) && _n[0] === _n[1], 'אין 0 או 1 בשאלה'); need(!/: 0(?!\d)/.test(b.text + b.choices.join(' ') + signs(b.figure ?? { text: '' })), 'חילוק ב־0') }
rule('g3-zero-one-mult', [
  [/^כופלים את \d+ ב־\d\./, mult], [/ועוד/, n => n[0] * n[1] + n[2] * n[3]], [/הכי גדולה/, most], [/קופסאות/, n => n[1]], [/איזה סימן/, signOf], [/מה בטוח נכון/, () => 'אחד מהם הוא 0'], [/כפלתי/, () => 1], [/ההפרש/, n => Math.abs(n[0] * n[1] - n[2] * n[3])],
], sees01)
rule('g3-zero-one-div', [
  [/^מחלקים 0|^מחלקים את \d+ ב־1/, quot], [/^מחלקים את \d+ בעצמו/, () => 1], [/חלקי/, n => n[0] / n[1] + n[2] / n[3]], [/בלונים/, n => n[1] / n[0] + n[2]], [/איזה סימן/, signOf], [/היא 1\?/, () => c => value(c) === 1], [/חילקתי/, n => n[1] * n[0] / n[2]], [/הכי קטנה/, least],
], sees01)
const flipped = c => { const [x, y] = numbers(c); return [y, x] }
rule('g3-commut-mult', [
  [/^לפי/, ([x, y, p, z, w], _b, need) => { need(x * y === p && z === y && w === x, 'התרגיל לא מתאים'); return p }], [/הופכים את הציור/, (_n, b) => c => same(flipped(c), [b.figure.rows, b.figure.cols])], [/אותה תוצאה/, n => c => value(c) === mult(n)], [/כיסאות/, (n, _b, need) => { need(mult(n) === n[2] * n[3], 'לא אותו מספר'); return 'אין הבדל' }],
  [/תפוחים/, n => n[0] * n[1] / n[2]], [/^\d+ × 5 הם/, (n, _b, need) => { need(n[0] * n[1] === n[2] && n[4] === n[0], 'התרגיל לא מתאים'); return n[2] }], [/באיזו פעולה/, () => 'חילוק'], [/איזה סימן/, signOf], [/כבר יודעים/, n => c => numbers(c).includes(n[0]) && numbers(c).includes(n[1])], [/על הצד/, n => n[0] + 1],
])
rule('g3-assoc-mult', [
  [/איזה תרגיל נשאר/, n => c => same(numbers(c), [n[0], n[3] * n[4]])], [/הכי קל/, () => '5 × 2'], [/חדרים/, n => n[0] * n[1] * n[2]], [/שווה ל/, n => c => value(c) === mult(n)], [/תוצאה אחרת/, (_n, b) => c => b.choices.filter(x => value(x) === value(c)).length === 1], [/במקום\?/, n => n[1] * n[2]], [/שלוש פעמים/, n => n[0] * 8], [/עוגיות/, n => n[0] * n[1] * n[2]],
])
rule('g3-change-factor', [
  [/מה תהיה המכפלה\?/, (n, b, need) => { need(mult(n) === n[2], 'התרגיל שגוי'); return n[2] * n[4] }], [/והשני קטן/, () => 'היא לא משתנה'], [/^לפי/, ([x, y, p, z, w], _b, need) => { need(x * y === p && z === x, 'התרגיל לא מתאים'); return x * w }], [/שווה ל/, n => c => value(c) === mult(n)],
  [/פי כמה/, (_n, b, need) => { const [x, y] = b.figure.lines.map(numbers); need(x[0] * 2 === y[0] && x[1] * 2 === y[1] && x[0] * x[1] === x[2] && y[0] * y[1] === y[2], 'הדוגמה שגויה'); return y[2] / x[2] }], [/יקטן פי 2/, (n, _b, need) => { need(mult(n) === n[2] && n[3] === n[1], 'התרגיל שגוי'); return n[2] / 2 }],
  [/כיסאות/, n => n[0]], [/בכמה קטנה/, n => n[0] * n[1] - n[2] * n[3]], [/כופלים אחד/, n => n[0] * n[1]], [/מגשים/, n => n[0] / 2],
])
spoil('g3-zero-one-mult', 'חיבור במקום כפל ב־1', 2, q => { q.answer = 'n+1'; q.wrong[0] = 'n' })
spoil('g3-zero-one-div', 'חילוק ב־0', 12, q => { q.wrong[0] = '{n} : 0' }, /./)
spoil('g3-commut-mult', 'גורם אחד השתנה', 4, q => { q.answer = '{b} × {a+1}'; q.wrong[1] = '{b} × {a}' })
spoil('g3-assoc-mult', 'חיבור במקום כפל', 2, q => { q.answer = '{b} × {a+2}'; q.wrong[0] = '{b} × {2*a}' })
spoil('g3-change-factor', 'מוסיפים את הגורם השני', 4, q => { q.answer = 'a*b+b'; q.wrong[1] = 'a*b+a' })

/* 20. תיבות וקוביות */
const PART = { corner: 'קודקוד', edge: 'מקצוע', face: 'פאה' }
rule('g3-box-parts', [
  [/מה מסומן|איך נקרא/, (_n, b) => PART[b.figure.part]], [/נפגשים/, () => 3], [/כמה פאות יש ל/, n => 6 * n[0]], [/מקל לכל מקצוע/, () => 12], [/פלסטלינה/, () => 8], [/מדבקות/, n => 6 * n[0]], [/בפאה העליונה/, () => 4], [/כמה מקצועות של/, n => 4 * n.slice(1).filter(x => x === n[0]).length], [/לא נוגעות/, () => 5], [/קודקודים ופאות/, () => 14],
])
rule('g3-box-cube', [
  [/איזו תיבה היא קובייה/, () => c => c.w === c.h && c.h === c.d], [/מה הצורה/, () => 'ריבועים'], [/^למה/, (_n, b, need) => { const { w, h, d } = b.figure; need(w !== h && h !== d && w !== d, 'יש פאה ריבועית'); return 'הפאות לא ריבועים' }], [/האם כל קובייה/, () => 'כן, תמיד'], [/ההיקף של פאה/, n => 4 * n[0]], [/מקלות/, n => 12 * n[0]],
  [/צורה של ריבוע/, (_n, b) => { const { w, h, d } = b.figure; return 2 * ((w === h) + (h === d) + (w === d)) }], [/אינן ריבועים/, ([x, y, z]) => 6 - 2 * ((x === y) + (y === z) + (x === z))], [/מתאימות לקובייה/, () => c => new Set(numbers(c)).size === 1], [/שתי קוביות/, () => 'תיבה'], [/גם לקובייה/, () => 'יש להן 12 מקצועות'], [/מקצרים/, n => n[2] - n[0]],
])
/* פריסה של קובייה: מגלגלים קובייה על המשבצות, ובודקים שכל פאה נגעה פעם אחת. במידות: גם שכל שתי פאות נגדיות באותו גודל */
function rollNet(f) {
  const at = new Map(), all = []; f.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') all.push([x, y]) }))
  const key = (x, y) => x + ',' + y, has = new Set(all.map(p => key(...p)))
  const go = (x, y, s) => { if (!has.has(key(x, y)) || at.has(key(x, y))) return; at.set(key(x, y), s); const [b, t, n, so, e, w] = s; go(x + 1, y, [e, w, n, so, t, b]); go(x - 1, y, [w, e, n, so, b, t]); go(x, y + 1, [so, n, b, t, e, w]); go(x, y - 1, [n, so, t, b, e, w]) }
  go(...all[0], [0, 1, 2, 3, 4, 5]); const bottoms = all.map(p => at.get(key(...p))?.[0])
  return { faces: all.length, closes: all.length === 6 && new Set(bottoms).size === 6 && !f.odd, bottoms }
}
rule('g3-box-net', [
  [/פריסה מתקפלת/, () => c => rollNet(c).closes], [/מכמה מלבנים/, () => 6], [/מול הצהובה/, (_n, b, need) => { const r = rollNet(b.figure), m = r.bottoms[b.figure.mark - 1]; need(r.closes, 'הפריסה לא נסגרת'); return letter(b.figure.letters.findIndex(l => r.bottoms[l - 1] === (m ^ 1))) }],
  [/האם אפשר/, (_n, b) => { const r = rollNet(b.figure); return r.closes ? 'כן, אפשר' : r.faces < 6 ? 'לא, חסרה פאה' : 'לא, יש פאה מיותרת' }], [/לא תיסגר/, () => c => !rollNet(c).closes], [/לא יהיה/, ([x, y, z]) => c => { const [p, q] = numbers(c); return p === q && ![[x, y], [y, z], [x, z]].some(l => same(up(l), up([p, q]))) }],
  [/כמה מלבנים של/, ([x, y, z, p, q]) => 2 * [[x, y], [y, z], [x, z]].filter(l => same(up(l), up([p, q]))).length], [/איזה גוף/, (_n, b, need) => { need(rollNet(b.figure).closes, 'הפריסה לא נסגרת'); const { w, h, d } = b.figure; return w && !(w === h && h === d) ? 'תיבה' : 'קובייה' }],
  [/כמה ריבועים/, (_n, b) => { const { w, h, d } = b.figure; return 2 * ((w === h) + (h === d) + (w === d)) }], [/לתיבה שבציור/, (_n, b) => c => rollNet(c).closes && !!c.w && same(up([c.w, c.h, c.d]), up([b.figure.w, b.figure.h, b.figure.d]))],
])
const layerOf = f => f.w * f.d, boxOf = f => layerOf(f) * f.h
rule('g3-box-layers', [
  [/בשכבה אחת/, (_n, b, need) => { need(b.figure.layer, 'אין שכבה צבועה'); return layerOf(b.figure) }], [/^כמה קוביות/, (_n, b) => boxOf(b.figure)], [/מלמטה עד למעלה/, (_n, b) => b.figure.h], [/^בכל שכבה של תיבה/, mult], [/הוסיפו/, (_n, b) => boxOf(b.figure) + layerOf(b.figure)], [/הורידו/, (_n, b, need) => { need(b.figure.layer, 'אין שכבה צבועה'); return boxOf(b.figure) - layerOf(b.figure) }],
  [/^בנו/, quot], [/איזה תרגיל/, n => c => value(c) === n[0] * n[1] * n[2]], [/חסרות/, n => n[0] * n[1] - n[2]], [/בשנייה/, n => n[0] * n[1] / n[2]], [/^בכמה/, (_n, b) => boxOf(b.figure.of[0]) - boxOf(b.figure.of[1])], [/על הצד/, mult],
])
spoil('g3-box-parts', 'פאה במקום קודקוד', 1, q => { q.figure.part = 'face' })
spoil('g3-box-cube', 'גם השגויה קובייה', 9, q => { q.wrong[0] = '{a+1}, {a+1} ו־{a+1}' })
spoil('g3-box-net', 'הפאה הסמוכה במקום הנגדית', 4, q => { q.figure.letters = [1, 5, 2] }, /./)
spoil('g3-box-layers', 'שכחו שכבה', 4, q => { q.answer = 'n*c-n'; q.wrong[0] = 'n*c' })

/* 21. משוואות ואי־שוויונות של כפל וחילוק */
const verdict = (ok, big, yes) => ok ? yes[0] : big ? yes[1] : yes[2]
rule('g3-eq-mult', [
  [/^איזה מספר כפול/, n => n[1] / n[0]], [/איזו משוואה/, n => `? × ${n[0]} = ${n[1]}`], [/חשבתי/, n => (n[2] - n[1]) / n[0]], [/כרטיסים/, n => n[1] / n[0]], [/^\d+ כפול/, (n, _b, need) => { need(mult(n) === n[2] && n[3] === n[1], 'התרגיל שגוי'); return n[4] / n[3] }],
  [/^האם/, ([w, x, p]) => verdict(w * x === p, w * x > p, ['כן, הוא מתאים', 'לא, הוא גדול מדי', 'לא, הוא קטן מדי'])],
])
rule('g3-eq-div', [
  [/^איזה מספר חלקי/, mult], [/איזו משוואה/, n => `? : ${n[0]} = ${n[1]}`], [/דפים/, quot], [/חשבתי/, n => (n[2] + n[1]) * n[0]], [/נטע/, ([w, x, q]) => verdict(w === x * q, w > x * q, ['הוא מתאים', 'הוא גדול מדי', 'הוא קטן מדי'])],
])
const pairOk = f => c => { const [x, y] = numbers(c); return mathLines(f).every(l => value(l.replace('?', x).replace('?', y)) === true) }
rule('g3-eq-mult-many', [
  [/לא פותר/, (_n, b) => c => !pairOk(b.figure)(c)], [/^פתרון אחד/, (n, b, need) => { need(pairOk(b.figure)(n.join(' ')), 'הפתרון שכתוב שגוי'); return pairOk(b.figure) }], [/גדול ב־1/, n => c => { const [x, y] = numbers(c); return y - x === n[0] && x * y === n[1] }],
  [/הסכום של/, (n, b) => c => b.choices.includes(c) && c * (n[0] - c) === n[1] && c > n[0] - c], [/כיסאות/, n => c => mult(numbers(c)) === n[0]], [/אחד הגורמים/, quot], [/ביצים/, n => c => n[0] % c !== 0], [/במקום/, n => n[0] * n[1] / n[3]],
  [/הכי הרבה/, (_n, b) => { const d = x => { let k = 0; for (let i = 1; i <= x; i++) if (x % i === 0) k++; return k }; return c => d(+c) === Math.max(...b.choices.map(x => d(+x))) }], [/הכי קרובים/, (_n, b, need) => { need(b.choices.every(pairOk(b.figure)), 'לא כל הזוגות פותרים'); const g = c => Math.abs(gaps(numbers(c))[0]); return c => g(c) === Math.min(...b.choices.map(g)) }], [/./, (_n, b) => pairOk(b.figure)],
])
const top = (x, p) => Math.ceil(p / x) - 1   // המספר הגדול ביותר שכפול x קטן מ־p
rule('g3-ineq-mult', [
  [/^מה המספר הגדול|^כמה מספרים/, (n, b) => /^כמה/.test(b.text) ? top(n[1], n[2]) : top(n[0], n[1])], [/איזה סימן/, signOf], [/הקטן ביותר/, n => Math.floor(n[1] / n[0]) + 1], [/דורון/, n => Math.floor(n[0] / n[1])], [/נמצא בין/, n => c => c * n[0] > n[1] && c * n[0] < n[2]], [/לא מתאים/, n => c => c * n[0] >= n[1]], [/איזה תרגיל/, n => c => value(c) < n[0]],
])
const nearest = (x, b) => c => Math.abs((typeof c === 'number' ? c : value(c)) - x) === Math.min(...b.choices.map(y => Math.abs((typeof y === 'number' ? y : value(y)) - x)))
rule('g3-est-mult', [
  [/^\d+ כפול/, (n, b) => nearest(mult(n), b)], [/^\d+ חלקי/, (n, b) => nearest(quot(n), b)], [/כפל קל/, (n, b) => nearest(mult(n), b)], [/^האם \d+ ×/, ([x, y, p]) => x * y < p ? 'קטן ממנו' : x * y > p ? 'גדול ממנו' : 'שווה לו'], [/כרטיס/, (n, b) => nearest(n[0] * n[1], b)], [/כמה פעמים/, (n, b) => nearest(n[1] / n[0], b)], [/הגיונית/, mult],
  [/ספר עולה/, ([x, m, k], _b, need) => { need(m > x * k || m < x * k * .9, 'קרוב מדי בשביל אומדן'); return m > x * k ? 'כן, ויישאר עודף' : 'לא, חסר הרבה' }], [/קרובה ל/, (n, b) => nearest(n[0], b)], [/חרוזים/, (n, b) => nearest(n[0] / n[1], b)], [/תפוזים/, n => n[1] / n[0]], [/כמה מורידים/, n => n[2] - n[0] * n[1]],
])
spoil('g3-eq-mult', 'הפתרון גדול באחד', 1, q => { q.answer = 'b+1'; q.wrong[1] = 'b' }, /./)
spoil('g3-eq-div', 'חיסור במקום חילוק', 6, q => { q.answer = '? − {a} = {b}'; q.wrong[1] = '? : {a} = {b}' })
spoil('g3-eq-mult-many', 'הזוג לא נותן את המכפלה', 1, q => { q.answer = '{a+1} ו־{b}'; q.wrong[1] = '{a} ו־{b}' })
spoil('g3-ineq-mult', 'המספר הבא כבר גדול מדי', 1, q => { q.answer = 'b+1'; q.wrong[1] = 'b' })
spoil('g3-est-mult', 'אומדן רחוק', 1, q => { q.answer = '10*a*k+10*a'; q.wrong[1] = '10*a*k' })

/* 22. סימני התחלקות */
const div = k => c => +c % k === 0
const firstAfter = (n, ok) => { let x = n + 1; while (!ok(x)) x++; return x }
rule('g3-sign2', [
  [/איזה מספר מתחלק ב־2\?$/, () => div(2)], [/לפי איזו ספרה/, () => 'ספרת היחידות'], [/במקום סימן השאלה/, (_n, b, need) => { need(b.figure.hide[0] === 1, 'צריך להסתיר את היחידות'); return div(2) }], [/בזוגות/, n => n[0] % 2 ? 'לא, אחד יישאר' : 'כן, לכולם'], [/איזה מספר לא/, () => c => c % 2 === 1], [/הראשון אחרי/, n => firstAfter(n[0], div(2))],
  [/מהספרות/, n => c => n.slice(0, 3).includes(c) && c % 2 === 0], [/מחברים/, () => 'כן, תמיד'], [/^כמה מהמספרים/, n => n.slice(0, 3).filter(div(2)).length], [/וגם גדול/, n => c => c % 2 === 0 && c > n[1]], [/הוסיפו/, n => n[1] % 2 ? 'היא לא מתחלקת ב־2' : 'היא מתחלקת ב־2'], [/הגדול ביותר/, n => { let x = n[0] - 1; while (x % 2) x--; return x }],
])
rule('g3-sign5', [
  [/^בלי לחלק/, n => div(n[0])], [/מה יכולה להיות/, () => '0 או 5'], [/במקום סימן השאלה/, (n, b, need) => { need(b.figure.hide[0] === 1, 'צריך להסתיר את היחידות'); return c => (b.figure.n - b.figure.n % 10 + +c) % n[0] === 0 }], [/איזה מספר לא/, () => c => c % 5 !== 0], [/ב־5 אבל לא ב־10/, () => c => c % 5 === 0 && c % 10 !== 0], [/הכפולה הראשונה/, n => firstAfter(n[1], div(5))],
  [/במה עוד/, () => 'ב־5'], [/האם כל/, () => c => /למשל/.test(c) && numbers(c)[0] % 5 === 0 && numbers(c)[0] % 10 !== 0], [/אפשר לשלם\?$/, (n, b) => /אי אפשר/.test(b.text) ? c => c % n[0] !== 0 : div(n[0])], [/^כמה כפולות/, ([k, x, y]) => { let c = 0; for (let i = x; i <= y; i++) if (i % k === 0) c++; return c }],
])
rule('g3-sign-sort', [
  [/^איזה מספר מתחלק (גם )?ב־(\d+) (וגם|אבל לא) ב־(\d+)/, (n, b) => c => c % n[0] === 0 && (c % n[1] === 0) === /וגם/.test(b.text)], [/^במה מתחלק/, n => [2, 5, 10].every(k => n[0] % k === 0) ? 'בשלושתם' : n[0] % 2 === 0 ? 'רק ב־2' : n[0] % 5 === 0 ? 'רק ב־5' : ''], [/לא ב־5 ולא/, () => c => c % 2 !== 0 && c % 5 !== 0], [/^כמה מהמספרים/, n => n.slice(0, 3).filter(div(5)).length],
  [/קרטון/, n => c => n[0] % numbers(c)[0] === 0], [/בטוח נכון/, () => 'ספרת היחידות שלו 0'], [/הראשון אחרי/, n => firstAfter(n[0], div(10))], [/מהספרות/, n => c => same(up(digits(c)), up(n.slice(0, 3))) && c % 10 === 0], [/שניים מהמספרים/, () => c => c % 10 !== 0 && c % 5 === 0], [/כמה מוסיפים/, n => firstAfter(n[0], div(10)) - n[0]],
])
/* 23. שטח מלבן */
const wh = f => [f.h, f.w]
rule('g3-rect-count', [
  [/^כמה משבצות יש במלבן/, (_n, b) => areaOf(b.figure)], [/^במלבן .*כמה משבצות יש בו/, mult], [/^כמה שורות/, (_n, b) => `${b.figure.h} שורות של ${b.figure.w}`], [/איזה תרגיל/, (_n, b) => c => /×/.test(c) && value(c) === areaOf(b.figure)], [/מוסיפים למלבן/, (_n, b) => areaOf(b.figure) + b.figure.w], [/הצהוב/, (_n, b) => (b.figure.w - b.figure.split) * b.figure.h], [/^בכמה/, (_n, b) => areas(b)[0] - areas(b)[1]],
  [/לא נצבעו/, n => (n[0] - n[2]) * n[1]], [/סופרים/, n => (n[0] + n[2]) * n[1]], [/לאיזה מלבן/, n => c => areaOf(c) === n[0]], [/מסובבים/, mult], [/מדף/, n => n[0] - n[1] * n[2]],
])
rule('g3-rect-calc', [
  [/שבציור/, (_n, b) => areaOf(b.figure)], [/^האורך|^רצפה/, mult], [/איזה תרגיל/, (_n, b) => c => /×/.test(c) && value(c) === areaOf(b.figure)], [/ריבוע היא/, n => n[0] ** 2], [/זהים/, n => 2 * mult(n)], [/מאריכים/, (n, b, need) => { need(b.figure.w === n[0], 'הצלע לא בציור'); return b.figure.h }], [/לאיזה מהם/, n => { const x = n[0] * n[1], y = n[2] * n[3]; return x > y ? 'למלבן א' : x < y ? 'למלבן ב' : 'הם שווים' }],
  [/איפה השטח/, n => `${mult(n)} מ״ר`], [/מחולק/, (_n, b) => areaOf(b.figure)], [/ההיקף של ריבוע/, n => (n[0] / 4) ** 2],
])
const openArea = f => areaOf(f) - f.cover[2] * f.cover[3]
rule('g3-rect-hidden', [
  [/רואים רק/, n => mult(n) - n[2]], [/ועוד \d+ רואים/, sum], [/^כתם כיסה/, mult], [/מסתתרות/, (_n, b) => b.figure.cover[2] * b.figure.cover[3]], [/במלבן כולו/, (_n, b) => areaOf(b.figure)], [/עוד רואים/, (_n, b) => openArea(b.figure)], [/איזה תרגיל/, (_n, b) => c => /×/.test(c) && value(c) === areaOf(b.figure)], [/הטור הימני/, (_n, b, need) => { need(b.figure.cover[0] + b.figure.cover[2] < b.figure.w, 'הטור הימני מוסתר'); return b.figure.h }],
  [/^בכמה/, (_n, b) => 2 * openArea(b.figure) - areaOf(b.figure)], [/מה יש יותר/, (_n, b) => { const d = 2 * openArea(b.figure) - areaOf(b.figure); return d > 0 ? 'גלויות' : d < 0 ? 'מוסתרות' : 'אותו מספר' }], [/גם הכתם/, (_n, b) => `${b.figure.cover[3]} שורות, ${b.figure.cover[2]} טורים`], [/מוסיפים מתחת/, (_n, b) => areaOf(b.figure) + b.figure.w],
])
rule('g3-rect-same', [
  [/אילו צלעות/, n => c => mult(numbers(c)) === n[0]], [/כמו למלבן של/, n => c => mult(numbers(c)) === mult(n)], [/כמו למלבן שבציור/, (_n, b) => c => areaOf(c) === areaOf(b.figure)], [/לא מתאים/, n => c => mult(numbers(c)) !== n[0]], [/על ההיקפים/, (_n, b, need) => { need(areas(b)[0] === areas(b)[1], 'השטח לא שווה'); const [x, y] = b.figure.of.map(perOf); return x === y ? 'הם שווים' : 'הם שונים' }],
  [/כמה מלבנים שונים/, n => { let k = 0; for (let i = 1; i * i <= n[0]; i++) if (n[0] % i === 0) k++; return k }], [/מאריכים/, () => 'מקטינים פי 2'], [/גינות/, n => mult(n) / n[2]], [/הוא גם ריבוע/, n => Math.sqrt(n[0])], [/הקטן ביותר/, (n, b, need) => { need(b.choices.every(c => mult(numbers(c)) === n[0]), 'השטח לא שווה'); return c => sum(numbers(c)) === Math.min(...b.choices.map(x => sum(numbers(x)))) }], [/לא אפשרית/, n => c => n[0] % c !== 0],
  [/שני מלבנים/, (_n, b, need) => { const [x, y, z] = areas(b), k = [[x === y, 'א ו־ב'], [y === z, 'ב ו־ג'], [x === z, 'א ו־ג']].filter(t => t[0]); need(k.length === 1, 'לא בדיוק זוג אחד'); return k[0]?.[1] }],
])
const sideHid = (n, b) => n[0] / (b.figure.hide[0] % 2 ? b.figure.h : b.figure.w)
rule('g3-rect-side', [
  [/הצלע החסרה|שבציור/, sideHid], [/^השטח של מלבן .*השנייה/, quot], [/^השטח של ריבוע/, n => Math.sqrt(n[0])], [/^במלבן/, quot], [/איזו משוואה/, n => `? × ${n[1]} = ${n[0]}`], [/ההיקף/, n => 2 * (n[1] + n[0] / n[1])], [/חדר/, quot], [/בכמה גדל/, n => (n[2] - n[1]) / n[0]], [/דני/, (n, _b, need) => { need(quot(n) !== n[2], 'צריך טעות'); return quot(n) }], [/זהים/, n => n[0] / 2 / n[1]], [/חצר/, n => (n[0] - n[1]) / n[2]],
])
rule('g3-rect-life', [
  [/אריח הוא/, mult], [/עולה 5/, n => n[0] * n[1] * n[2]], [/לא מכוסה/, n => mult(n) - n[2]], [/מסגרת/, () => 'את ההיקף'], [/פח צבע/, n => n[1] * n[2] / n[0]], [/דלת/, n => n[0] * n[1] * n[2]], [/והשנייה/, n => n[0] * n[1] + n[2] * n[3]], [/חלון/, n => mult(n) - n[2]], [/./, mult],
])
spoil('g3-sign2', 'גם השגויה מתחלקת', 1, q => { q.wrong[0] = '10*x+u+2' })
spoil('g3-sign5', 'גם השגויה מתחלקת ב־10', 1, q => { q.wrong[0] = '10*x+10' })
spoil('g3-sign-sort', 'מתחלק גם ב־5', 2, q => { q.answer = '10*x'; q.wrong[0] = '10*x+u' })
spoil('g3-rect-count', 'היקף במקום שטח', 2, q => { q.answer = '2*a+2*b'; q.wrong[0] = 'a*b' })
spoil('g3-rect-calc', 'היקף במקום שטח', 2, q => { q.answer = '2*a+2*b'; q.wrong[0] = 'a*b'; q.where = ['a*b!=2*a+2*b', 'a>b', 'a*b+b!=2*a+2*b'] })
spoil('g3-rect-calc', 'סמ״ר ליד צלע', 1, q => { delete q.figure.unit }, /יחידת שטח/)
spoil('g3-rect-hidden', 'שורה אחת יותר מדי', 8, q => { q.answer = 'a*k+a'; q.wrong[0] = 'a*k' })
spoil('g3-rect-same', 'השטח שונה', 2, q => { q.answer = '{2*a} על {2*b}'; q.wrong[0] = '{2*a} על {b}' })
spoil('g3-rect-side', 'חיסור במקום חילוק', 2, q => { q.answer = 'a*b-a'; q.wrong[0] = 'b' }, /./)
spoil('g3-rect-life', 'שכחו להוריד את השטיח', 6, q => { q.answer = 'a*b'; q.wrong[0] = 'a*b-k' })

/* 24. שאלות מילוליות בכפל ובחילוק */
rule('g3-mq-basic', [
  [/אשכוליות|תחנות|לכל עוגה|טושים/, mult], [/מדבקות|עצים/, quot], [/^בכל תיק|^ליד כל/, n => n[1] / n[0]], [/מחברות/, n => n[1] / n[0]], [/לטיול/, n => n[0] / n[2]], [/צב/, n => n[1] / n[0]], [/רון/, quot],
])
rule('g3-mq-times', [
  [/גולות|סרגל|מגדילים|הצב/, mult], [/בולים|מגדל|ספר|מקטינים|סבתא/, quot], [/לשניהם/, n => n[0] + mult(n)], [/בכד/, n => mult(n) - n[0]], [/^מאיזה/, quot],
])
rule('g3-mq-times-how', [
  [/קטן \d+ מ־/, n => n[1] / n[0]], [/בכלב/, (_n, b) => b.figure.values[0] / b.figure.values[1]], [/גור/, n => n[1] / n[0]], [/באיזה זוג/, n => c => quot(numbers(c)) === n[0]], [/בקופה/, n => (n[0] + n[1]) / n[0]], [/הפך/, n => n[1] / n[0]], [/./, quot],
], (b, _n, need) => need(/פי כמה|פי \d|בכמה כפלו/.test(b.text), 'צריך לשאול פי כמה'))
rule('g3-mq-times-or-by', [
  [/^מה נכון על/, ([x, y]) => c => { const k = numbers(c)[0]; return c.startsWith('גדול ב') ? x - y === k : c.startsWith('גדול פי') ? x === y * k : c.startsWith('קטן ב') ? y - x === k : y === x * k }], [/^ליעל .* פי/, mult], [/^ליעל/, add2], [/שגדול פי/, n => `${n[1]} × ${n[0]}`], [/שגדול ב/, n => `${n[1]} + ${n[0]}`],
  [/ההפרש/, n => n[0] * n[2] - (n[0] + n[1])], [/שתילים/, (n, _b, need) => { need(n[0] * n[2] > n[0] + n[1], 'אין הבדל'); return `זה שגדל פי ${n[2]}` }], [/קטן פי/, n => n[1] / n[0]], [/קטן ב/, n => n[1] - n[0]], [/אותו דבר/, () => c => +c + 2 === 2 * c], [/המחיר/, (n, _b, need) => { need(n[1] === 2 * n[0] && n[0] !== 2, 'לא פי 2'); return 'הוא גדל פי 2' }],
])
rule('g3-mq-two', [
  [/על השולחן/, n => mult(n) + n[2]], [/אפו/, n => (n[0] - n[1]) / n[2]], [/עודף/, n => n[2] - mult(n)], [/שולחנות/, n => n[0] * n[1] + n[2] * n[3]], [/חבילות/, n => mult(n) / n[2]], [/בספר/, n => n[0] - n[1] * n[2]], [/הוסיפו/, n => quot(n) + n[2]], [/הבנים/, n => (n[0] + n[1]) * n[2]], [/^3 כרטיסים/, n => n[1] / n[0] * n[2]], [/קרטונים/, n => quot(n) * n[2]], [/נשברו/, n => mult(n) - n[2]], [/כיתה/, n => (n[0] + n[1]) / n[2]],
])
/* תשובה שהיא סיפור ← תרגיל */
const tale = c => { const [x, y] = numbers(c); return /סלים שווים/.test(c) ? `${x} : ${y}` : /ועוד/.test(c) ? `${x} + ${y}` : /פחות/.test(c) ? `${x} − ${y}` : `${x} × ${y}` }
const exprIn = t => t.match(/\d+(?: [×:+−] \d+)+/)?.[0]
rule('g3-mq-match', [
  [/^איזה סיפור מתאים/, (_n, b) => c => tale(c) === exprIn(b.text)], [/^איזה סיפור לא/, (_n, b) => c => value(tale(c)) !== value(exprIn(b.text))], [/דגים/, n => `${n[0]} : ${n[1]}`], [/אוהל/, n => `${n[1]} × ${n[0]}`], [/ספרים/, n => `${n[0]} × ${n[1]}`], [/חרוזים/, n => `${n[0]} : ${n[1]}`], [/ילדים הסתדרו/, () => 'כמה ילדים בכל קבוצה'],
  [/שישיות/, n => `${n[0]} × 6 + ${n[1]}`], [/בכל ארגז/, () => 'כמה ארגזים יש'], [/עוגיות/, n => `${n[0]} : ${n[1]} − ${n[2]}`], [/העודף/, n => `${n[2]} − ${n[1]} × ${n[0]}`],
])
spoil('g3-mq-basic', 'חיבור במקום כפל', 1, q => { q.answer = 'a+b'; q.wrong[0] = 'a*b' }, /./)
spoil('g3-mq-times', 'ועוד במקום פי', 1, q => { q.answer = 'a+k'; q.wrong[0] = 'a*k' })
spoil('g3-mq-times-how', 'ההפרש במקום פי כמה', 1, q => { q.answer = 'a*k-a'; q.wrong[0] = 'k' })
spoil('g3-mq-times-or-by', 'פי במקום ב', 1, q => { q.answer = 'גדול פי {k}'; q.wrong[0] = 'גדול ב־{k}'; q.choices &&= [q.choices[1], q.choices[0], q.choices[2]] })
spoil('g3-mq-two', 'רק הצעד הראשון', 1, q => { q.answer = 'a*b'; q.wrong[0] = 'a*b+c' })
spoil('g3-mq-match', 'סיפור של חיבור', 1, q => { q.choices &&= [q.choices[1], q.choices[0], q.choices[2]]; if (q.wrong) [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })

/* 25. חילוק עם שארית. ״3 + (1 : 4)״ ← מנה ושארית, בלי לחשב שבר */
const qr = (n, k) => [Math.floor(n / k), n % k]
const parts = c => { const m = String(c).match(/^(\d+) \+ \((\d+) : (\d+)\)$/); return m ? m.slice(1).map(Number) : [] }
const isQr = (n, k) => c => { const [q, r, d] = parts(c); return d === k && same([q, r], qr(n, k)) }
const remOf = c => { const [x, y] = numbers(c); return x % y }
const some = (n, need) => need(n[0] % n[1] !== 0, 'אין שארית')
rule('g3-rem-meaning', [
  [/הקטנה/, (n, b, need) => { need(b.figure.counts.slice(0, -1).every(x => x === n[0]), 'הקבוצות לא כמו שכתוב'); return b.figure.counts.at(-1) }], [/קבוצות שלמות/, (_n, b) => b.figure.counts.filter(x => x === b.figure.counts[0]).length], [/^עושים/, n => n[0] % n[1]], [/ריבועים שלמים/, n => qr(n[0], 4)[0]], [/סוכריות/, n => n[0] % n[1]],
  [/ועוד/, (n, _b, need) => { need(n[1] + n[2] === n[0] && n[1] % n[4] === 0, 'הפירוק שגוי'); return n[0] % n[4] }], [/לא יכולה/, n => c => c >= n[0]], [/בלי שארית/, n => c => c % n[0] === 0], [/להוסיף/, n => n[0] - n[1]], [/שלשות/, (n, _b, need) => { need(n[0] % 3 === 1, 'לא נשאר אחד'); return (n[0] + 1) % 3 }],
  [/בציור/, (_n, b) => `${sum(b.figure.counts)} : ${b.figure.counts[0]}`], [/הגדולה ביותר/, n => n[0] - 1],
])
rule('g3-rem-calc', [
  [/^מה התוצאה/, (n, _b, need) => { some(n, need); return isQr(n[0], n[1]) }], [/^מה השארית/, n => n[0] % n[1]], [/פעמים שלמות/, n => qr(n[1], n[0])[0]], [/איזה מספר שלם/, (_n, b) => { const [x, k] = numbers(b.figure.text); return qr(x, k)[0] }], [/לא כתובה/, (_n, b) => { const [x, k] = numbers(b.figure.text); return x % k }], [/^\d+ ×/, (n, _b, need) => { need(mult(n) === n[2], 'הכפל שגוי'); return n[3] % n[4] }],
  [/איזו כפולה/, n => n[0] - n[0] % n[1]], [/באיזה מספר חילקו/, n => c => same(qr(n[0], c), [n[1], n[2]])], [/יש שארית/, n => c => remOf(c) === n[0]], [/^השארית של/, (n, _b, need) => { need(n[0] % n[1] === n[2], 'השארית שגויה'); return n[3] % n[4] }], [/מחברים/, n => sum(qr(n[0], n[1]))], [/הגדולה ביותר/, (_n, b) => c => remOf(c) === Math.max(...b.choices.map(remOf))],
])
rule('g3-rem-check', [
  [/איזה תרגיל בודק/, (_n, b) => c => { const [x, k] = numbers(b.figure.text); return value(c) === x && /×/.test(c) && numbers(c)[0] === qr(x, k)[0] }], [/^חילקו מספר ב־\d+, ויצאו/, n => n[0] * n[1] + n[2]], [/ייתכן/, n => n[1] < n[0] ? 'כן, זה אפשרי' : 'לא, היא גדולה מדי'], [/נועם/, (n, _b, need) => { need(n[2] * n[1] + n[3] === n[0] && n[3] >= n[1], 'צריך שארית גדולה מדי'); const [q, r] = qr(n[0], n[1]); return `${q}, שארית ${r}` }],
  [/ועוד/, (n, _b, need) => { need(n[2] * n[3] + n[4] === n[0], 'הבדיקה לא מתאימה'); return n[2] * n[3] + n[4] }], [/^המספר הוא/, n => n[0] - n[3]], [/יכול להיות/, n => c => c % n[0] === n[1]], [/הגדול ביותר/, n => n[0] * n[1] + n[0] - 1], [/עוברת/, n => isQr(n[0], n[1])], [/התחתונה/, (_n, b) => { const [x, k] = numbers(b.figure.lines[0]); return x % k }],
])
rule('g3-rem-word', [
  [/עפרונות|קופסאות/, n => qr(n[0], n[1])[0]], [/בלונים|סרט|פרחים/, n => n[0] % n[1]], [/תפוזים/, n => { const [q, r] = qr(n[0], n[1]); return `${q} בכל סל, ${r} נשארו` }], [/קלפים/, n => { const [q, r] = qr(n[0], n[1]); return `${q} לכל אחד, ${r} נשארו` }], [/כרטיס/, n => n[1] % n[0]], [/שבועות/, n => { const [q, r] = qr(n[0], 7); return `${q} שבועות ו־${r} ימים` }], [/דפים/, n => n[1] % n[0]], [/נשברו/, n => qr(n[0] - n[1], n[2])[0]], [/שקדים/, (n, _b, need) => { need(n[0] % n[1] === n[2], 'השארית שגויה'); return qr(n[0], n[1])[0] }],
])
const need1 = (n, k) => Math.ceil(n / k)
rule('g3-rem-more', [
  [/לטיול|שותים/, n => need1(n[0], n[1])], [/בלי מקום/, n => n[0] - n[1] * n[2]], [/באחרונה/, n => n[0] % n[1]], [/ריקים/, n => n[1] - n[0] % n[1]], [/עוגיות/, n => `${need1(n[0], n[1])} תבניות`], [/הורים/, n => need1(n[0] + n[1], n[2])], [/./, n => need1(n[1], n[0])],
], (b, n, need) => { const [x, y] = [Math.max(...n), /הורים/.test(b.text) ? 5 : /רכבים מלאים|וכל הרכבים/.test(b.text) ? n[2] : n.find(v => v !== Math.max(...n))]; need(/הורים/.test(b.text) ? (n[0] + n[1]) % 5 : x % y, 'אין שארית') })
spoil('g3-rem-meaning', 'השארית שווה למחלק', 12, q => { q.answer = 'k'; q.wrong[0] = 'k-1' })
spoil('g3-rem-calc', 'השלמים קטנים באחד', 1, q => { [q.answer, q.wrong[1]] = [q.wrong[1], q.answer] })
spoil('g3-rem-check', 'שכחו להוסיף את השארית', 2, q => { q.answer = 'n-r'; q.wrong[0] = 'n' })
spoil('g3-rem-word', 'עיגלו כלפי מעלה', 1, q => { q.answer = 'q+1'; q.wrong[0] = 'q' })
spoil('g3-rem-more', 'שכחו את הקבוצה האחרונה', 1, q => { q.answer = 'q'; q.wrong[0] = 'q+1' })

/* 26. זמן. הכול בדקות מחצות */
const clocksIn = s => [...String(s).matchAll(/(\d+):(\d\d)(?!\d)/g)].map(m => +m[1] * 60 + +m[2])
const clk = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
const plain = s => numbers(String(s).replace(/\d+:\d\d/g, ' '))   // המספרים שאינם שעה
const face = f => (f.hour * 60) + (f.min ?? 0)
const lasts = (h, m) => `${h} שעות ו־${m} דקות`, long = t => lasts(Math.floor(t / 60), t % 60)
const at = (b, i = 0) => clocksIn(b.text)[i]
rule('g3-clock-five', [
  [/^מה השעה\?/, (_n, b) => clk(face(b.figure))], [/מאז השעה/, n => 5 * n[0]], [/^באיזה שעון/, (_n, b) => c => face(c) === at(b)], [/ממספר אחד/, () => 5], [/על איזה מספר/, (_n, b) => (at(b) % 60) / 5], [/בעוד 5/, (_n, b) => clk(face(b.figure) + 5)], [/לפני השעה/, (n, b) => clk(face(b.figure) - n[0])],
  [/המחוג הקצר/, n => clk(60 * n[0] + 5 * n[2])], [/זז מהמספר/, n => 5 * (n[1] - n[0])], [/חסרות/, (_n, b) => 60 - face(b.figure) % 60], [/ממהר/, (n, b) => clk(face(b.figure) - n[0])], [/רבע ל/, n => clk(60 * n[0] - 15)],
])
rule('g3-clock-min', [
  [/^כל קו קטן/, (_n, b) => clk(face(b.figure))], [/עד השעה שבשעון/, (_n, b) => face(b.figure) - at(b)], [/קווים קטנים/, n => 5 * n[1] + n[0]], [/בין המספר/, n => 5 * (n[1] - n[0])], [/בעוד 3/, (_n, b) => clk(face(b.figure) + 3)], [/לפני השעה/, (n, b) => clk(face(b.figure) - n[0])], [/^כמה דקות חסרות/, (_n, b) => at(b) - face(b.figure)],
  [/בין אילו/, (_n, b) => { const k = Math.floor(at(b) % 60 / 5); return `בין ${k} ל־${k + 1}` }], [/מאיה/, (_n, b, need) => { need(at(b) !== face(b.figure), 'צריך טעות'); return clk(face(b.figure)) }], [/האוטובוס/, (_n, b) => at(b) - face(b.figure)], [/תוך כמה/, (_n, b) => 5 * plain(b.text)[0] - at(b) % 60], [/מפגר/, (n, b) => clk(face(b.figure) + n[0])],
], (b, _n, need) => need(!b.figure || b.figure.min % 5 !== 0, 'הדקות צריכות להיות לא כפולה של 5'))
rule('g3-digital', [
  [/כמו הדיגיטלי|כמו שעון המחוגים/, (_n, b) => c => face(c) === face(b.figure) && !!c.digital !== !!b.figure.digital], [/^מה יהיה כתוב/, (_n, b) => clk(face(b.figure))], [/מה אומרות/, () => 'כמה דקות עברו'], [/דקות אחרי/, n => clk(60 * n[1] + n[0])], [/״.+ דקות״/, (_n, b) => { const w = b.text.match(/״(.+) דקות״/)[1].split(' ו'); return clk(60 * fromWords(w[0]) + fromWords(w.slice(1).join(' ו'))) }],
  [/בעוד 10/, (_n, b) => clk(face(b.figure) + 10)], [/אחרי דקה/, (_n, b) => clk(at(b) + 1)], [/לא יכולה/, () => c => +c.split(':')[1] > 59], [/^האם שני/, (_n, b) => { const [x, y] = b.figure.of; return x.hour !== y.hour ? 'לא, השעות שונות' : x.min !== y.min ? 'לא, הדקות שונות' : 'כן' }], [/יצביע/, (_n, b) => at(b) % 60 / 5], [/מאוחרת/, (_n, b) => { const [x, y] = b.figure.of.map(face); return x > y ? 'א' : y > x ? 'ב' : 'אותה שעה' }],
])
rule('g3-clock-24', [
  [/בשעון של 12 שעות/, (_n, b) => clk(at(b) - 720)], [/אחר הצוהריים\. איך/, (_n, b) => clk(at(b) + 720)], [/בבוקר\. מה/, (_n, b) => clk(at(b))], [/מוקדמת/, (_n, b) => c => clocksIn(c)[0] === Math.min(...b.choices.map(x => clocksIn(x)[0]))], [/מאוחרת/, (_n, b) => c => clocksIn(c)[0] === Math.max(...b.choices.map(x => clocksIn(x)[0]))], [/איזה שעון/, (_n, b) => c => face(c) === face(b.figure) - 720],
  [/חלק של היום/, (_n, b) => { const h = at(b) / 60; return h >= 6 && h < 11 ? 'בבוקר' : h >= 13 && h < 18 ? 'אחר הצוהריים' : h >= 21 ? 'בלילה' : '' }], [/כמה שעות/, (_n, b) => (at(b, 1) - at(b)) / 60], [/החנות/, (_n, b) => { const [x, y, t] = clocksIn(b.text); return t < x ? 'לא, עוד לא פתחו' : t < y ? 'כן, היא פתוחה' : 'לא, כבר סגרו' }], [/הרכבת/, (_n, b) => at(b) - (at(b, 1) + 720)], [/בעוד שעה/, (_n, b) => clk(face(b.figure) + 780)], [/חצי שעה/, (_n, b) => clk(at(b) + 750)],
])
const span = b => at(b, 1) - at(b)
rule('g3-time-min', [
  [/רותם/, (_n, b) => span(b) - plain(b.text)[0]], [/ההפסקה היא/, (_n, b) => span(b) - plain(b.text)[0]], [/^כמה דקות עוברות|נעם/, (_n, b) => span(b)], [/לפי השעונים/, (_n, b) => face(b.figure.of[1]) - face(b.figure.of[0])], [/על הישר/, (_n, b) => b.figure.jumps[1] * b.figure.jumps[2]], [/העגולה הבאה/, (_n, b) => 60 - at(b) % 60], [/שיעור/, take2], [/הן שעה/, n => 60 + n[0]], [/חצי שעה/, n => 30 + n[0]],
])
rule('g3-time-hour-min', [
  [/^כמה זמן עובר|יצאו לדרך/, (_n, b) => long(span(b))], [/לפי השעונים/, (_n, b) => long(face(b.figure.of[1]) - face(b.figure.of[0]))], [/^כמה דקות הן \d+ שעות ו־/, n => 60 * n[0] + n[1]], [/הן כמה שעות/, n => long(n[0])], [/שיעור אחד/, (n, _b, need) => { need(sum(n) < 60, 'עובר שעה'); return `שעתיים ו־${sum(n)} דקות` }], [/הטיסה/, n => long(60 * n[0] + n[1] + n[2])], [/^כמה שעות/, (_n, b) => (at(b, 1) + 720 - at(b)) / 60],
  [/וחצי/, n => 60 * n[0] + 30], [/המנוחה/, (_n, b) => span(b) - plain(b.text)[0]], [/ארוך יותר/, n => { const x = 60 * n[0] + n[1]; return x > n[2] ? 'הזמן הראשון' : x < n[2] ? 'הזמן השני' : 'הם שווים' }],
])
rule('g3-time-end', [
  [/ונמשך \d+ שעות/, (_n, b) => { const [h, m] = plain(b.text); return clk(at(b) + 60 * h + m) }], [/השעון מראה מתי התחיל/, (n, b) => clk(face(b.figure) + n[0])], [/השעון מראה מתי נגמר/, (n, b) => clk(face(b.figure) - n[0])], [/נגמר ב/, (_n, b) => clk(at(b) - plain(b.text)[0])], [/על הישר/, (_n, b) => { const [s, k, n] = b.figure.jumps; return clk(s + k * n) }], [/להגיע לחוג/, (_n, b) => clk(at(b) - plain(b.text)[0])],
  [/ואחריו הפסקה/, (_n, b) => clk(at(b) + sum(plain(b.text)))], [/שעתיים פחות/, (_n, b) => clk(at(b) + 120 - plain(b.text)[0])], [/סבא/, (_n, b) => clk(at(b) + sum(plain(b.text)))], [/./, (_n, b) => clk(at(b) + plain(b.text)[0])],
])
spoil('g3-clock-five', 'המספר במקום הדקות', 2, q => { q.answer = 'k'; q.wrong[0] = '5*k' })
spoil('g3-clock-five', 'מחוגים חופפים', 1, q => { q.where = ['h==1', 'm==5']; q.vars.m = { in: [5] }; q.vars.h = [1, 1] }, /חופפים/)
spoil('g3-clock-min', 'שכחו את הקווים הקטנים', 3, q => { q.answer = '5*k'; q.wrong[0] = '5*k+r' })
spoil('g3-digital', 'אפס במקום הלא נכון', 4, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })
spoil('g3-clock-24', 'הורידו 10 במקום 12', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })
spoil('g3-time-min', 'חמש דקות יותר', 1, q => { q.answer = 'd+5'; q.wrong[0] = 'd' })
spoil('g3-time-hour-min', 'שעה אחת יותר', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })
spoil('g3-time-end', 'קדימה במקום אחורה', 4, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })

/* 27. הגדלה והקטנה פי 10 ופי 100, מטרים, שקלים */
const moved = (n, d, k) => { const p = where(n, d); return p.length === 1 ? p[0] * k : NaN }
const PLACES = { 1: 'היחידות', 10: 'העשרות', 100: 'המאות', 1000: 'האלפים' }
rule('g3-grow', [
  [/שבטבלה/, (n, b) => b.figure.n * n[0]], [/^מגדילים את \d+ פי \d+\. /, mult], [/לאן היא עוברת/, ([n, d, k]) => 'למקום ' + PLACES[moved(n, d, k)]], [/תהיה שווה/, ([d, v, n, k], _b, need) => { need(where(n, d).some(p => p * d === v), 'הערך שגוי'); return v * k }], [/פי כמה/, n => n[1] / n[0]], [/שוב פי/, n => n[0] * n[1] * n[2]], [/באיזה מקום/, ([n, d, k]) => 'במקום ' + PLACES[moved(n, d, k)]],
  [/במחסן/, mult], [/^איזה מספר גדול/, mult], [/היו מגדילים/, n => n[1] / n[0] * n[2]], [/^בכמה/, n => n[0] * n[2] - n[0]], [/מה קורה לספרות/, () => 'כל ספרה שווה פי 10'],
])
rule('g3-shrink', [
  [/שבטבלה/, (n, b) => b.figure.n / n[0]], [/^מקטינים את \d+ פי \d+\. /, quot], [/לאן היא עוברת/, ([n, d, k]) => 'למקום ' + PLACES[moved(n, d, 1 / k)]], [/פי כמה/, quot], [/תהיה שווה/, ([d, v, n, k], _b, need) => { need(where(n, d).some(p => p * d === v), 'הערך שגוי'); return v / k }], [/^איזה מספר קטן/, n => n[1] / n[0]], [/^הגדילו/, n => n[0] * n[1] / n[2]], [/בדלי/, quot],
  [/אפשר להקטין/, n => c => c % n[0] === 0], [/^מאיזה/, mult], [/^הקטינו/, mult], [/המחיר/, n => n[1] / n[0]],
])
const inCm = c => sum([...String(c).matchAll(/(\d+) (מ׳|ס״מ)/g)].map(m => m[1] * (m[2] === 'מ׳' ? 100 : 1)))
const inAg = c => sum([...String(c).matchAll(/(\d+) (שקלים|אגורות)/g)].map(m => m[1] * (m[2] === 'שקלים' ? 100 : 1)))
const longer = (b, f) => { const [x, y] = b.text.match(/, (.+) או (.+)\?/).slice(1); return f(x) > f(y) ? x : f(x) < f(y) ? y : 'הם שווים' }
const byLeast = (f, b) => c => f(c) === Math.min(...b.choices.map(f))
rule('g3-meter-cm', [
  [/^כמה סנטימטרים/, n => 100 * n[0]], [/^כמה מטרים הם/, n => n[0] / 100], [/ועוד \d+ ס״מ\?|חצי מטר/, (_n, b) => inCm(b.text) + (/חצי/.test(b.text) ? 50 : 0)], [/מטרים וסנטימטרים/, n => c => inCm(c) === n[0] && numbers(c)[1] < 100], [/מה ארוך/, (_n, b) => longer(b, inCm)], [/גזרו/, n => 100 * n[0] - n[1]], [/חסרים/, n => 100 * n[1] - n[0]], [/קרשים/, n => mult(n) / 100], [/לוח/, n => 100 / n[0]], [/קפצה/, n => 100 + n[1] - n[0]], [/הכי קצר/, (_n, b) => byLeast(inCm, b)],
])
rule('g3-shekel-agorot', [
  [/^כמה אגורות יש/, n => 100 * n[0]], [/^כמה שקלים הם/, n => n[0] / 100], [/^כמה אגורות הן/, (_n, b) => inAg(b.text)], [/שקלים ואגורות/, n => c => inAg(c) === n[0] && numbers(c)[1] < 100], [/מה שווה/, (_n, b) => longer(b, inAg)], [/מטבעות של 10/, n => 100 * n[1] / n[0]], [/חצי שקל/, n => 2 * n[0]], [/עודף/, n => 100 * n[2] - 100 * n[0] - n[1]], [/תפוח/, sum], [/בלונים/, n => mult(n) / 100], [/בקופה/, n => 100 * n[1] - n[0]], [/הכי נמוך/, (_n, b) => byLeast(inAg, b)],
])
spoil('g3-grow', 'הוסיפו 10 במקום פי 10', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer]; q.then = 'n+10' })
spoil('g3-shrink', 'פי 10 במקום פי 100', 2, q => { q.answer = '10*n'; q.wrong[0] = 'n' })
spoil('g3-meter-cm', 'פי 10 במקום פי 100', 1, q => { q.answer = '10*a'; q.wrong[0] = '100*a' })
spoil('g3-shekel-agorot', 'פי 10 במקום פי 100', 1, q => { q.answer = '10*a'; q.wrong[0] = '100*a' })

/* 28. כפל בעשרות, במאות ובאלפים */
const UNITS = { יחידות: 1, עשרות: 10, מאות: 100, אלפים: 1000 }
const amount = c => { const m = String(c).match(/(\d+) (יחידות|עשרות|מאות|אלפים)/); return m ? m[1] * UNITS[m[2]] : NaN }
const lined = (n, _b, need) => { need(mult(n) === n[2], 'התרגיל שכתוב שגוי'); return n[3] * n[4] }
rule('g3-mult10', [
  [/^כמה הם|חפיסה/, mult], [/איזה תרגיל נותן/, n => c => value(c) === n[0]], [/מחסן/, mult], [/הגדול ביותר/, most], [/^\d+ × /, lined], [/איזה סימן/, signOf], [/שטרות/, n => n[0] * n[1] + n[2] * n[3]], [/^כופלים/, n => n[0] * n[1] * n[2]],
])
rule('g3-mult-tens', [
  [/^כמה הם/, mult], [/עשרות הם כמה/, n => c => amount(c) === mult(n) * 10], [/אוטובוס/, mult], [/איזה תרגיל נותן/, n => c => value(c) === n[0]], [/שווה ל/, n => c => value(c) === mult(n)], [/שבורים/, n => mult(n) - n[2]], [/הכי קטנה/, least], [/פעם אחת/, n => mult(n) + n[2]], [/מיכל/, (n, _b, need) => { need(mult(n) !== n[2], 'צריך טעות'); return mult(n) }], [/אספו/, n => mult(n) + n[2]],
])
rule('g3-mult-hundreds', [
  [/^כמה הם/, mult], [/מאות הם כמה/, n => c => amount(c) === mult(n) * 100], [/המרחק/, mult], [/איזה תרגיל נותן/, n => c => value(c) === n[0]], [/שווה ל/, n => c => value(c) === mult(n)], [/מסמרים/, n => mult(n) - n[2]], [/הכי גדולה/, most], [/אבי/, n => mult(n) / n[2]], [/כרטיסי/, n => mult(n) + n[2]],
])
rule('g3-mult-round', [
  [/^כמה הם/, mult], [/כפול \d+ עשרות/, n => c => amount(c) === mult(n) * 100], [/בניין|גן/, mult], [/נותן/, n => c => value(c) === n[0]], [/שווה ל/, n => c => value(c) === mult(n)], [/^\d+ × /, lined], [/ספרייה/, n => mult(n) + n[2]], [/איזה סימן/, signOf], [/בשעה שלמה/, n => 60 * n[0]],
])
rule('g3-big-missing', [
  [/^\d+ כפול איזה/, n => n[1] / n[0]], [/חלקי 100 נותן/, mult], [/סיכות/, n => n[1] / n[0]], [/ויצא/, n => n[2] / n[0] / n[1]], [/שטרות/, n => n[0] / n[1] - n[2]],
])
spoil('g3-mult10', 'חיבור במקום כפל', 6, q => { q.answer = 'n+10'; q.wrong[0] = '10*n' })
spoil('g3-mult-tens', 'שכחו את העשרות', 5, q => { q.answer = 'a*b'; q.wrong[0] = '10*a*b' })
spoil('g3-mult-hundreds', 'עשרות במקום מאות', 4, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer]; if (q.choices) q.choices = [q.choices[1], q.choices[0], q.choices[2]] })
spoil('g3-mult-round', 'שכחו עשר אחת', 5, q => { q.answer = '10*a*b'; q.wrong[0] = '100*a*b' })
spoil('g3-big-missing', 'פי 10 במקום פי 100', 7, q => { q.answer = '10*n'; q.wrong[0] = '100*n' })

/* 29. סדר פעולות החשבון. ביטוי שכתוב בטקסט נפתר לפי סדר הפעולות */
const EXPR = /\(?\d+\)?(?: [×:+−] \(?\d+\)?)+/g
const exprs = t => t.match(EXPR) ?? []
const bare = s => s.replace(/[()]/g, '')
const equalTo = x => c => value(c) === x
/* מה מחשבים קודם: סוגריים, אחריהם כפל וחילוק, אחריהם משמאל */
const firstOp = s => s.match(/\(([^)]+)\)/)?.[1] ?? s.match(/\d+ [×:] \d+/)?.[0] ?? s.match(/\d+ [+−] \d+/)[0]
rule('g3-ord-addsub', [
  [/מה מחשבים קודם/, (_n, b) => firstOp(exprs(b.text)[0])], [/אותה תוצאה/, (_n, b) => equalTo(value(exprs(b.text)[0]))], [/אוטובוס/, n => n[0] - n[1] + n[2]], [/רוני/, (n, b, need) => { const x = value(exprs(b.text)[0]); need(x !== n[3], 'צריך טעות'); return x }], [/איזה סימן/, signOf], [/ארנק/, n => n[0] + n[1] - n[2] - n[3]],
], (b, _n, need) => need(!/[×:(]/.test(signs(b.figure ?? { text: '' })), 'רק חיבור וחיסור'))
rule('g3-ord-mult', [
  [/מה מחשבים קודם/, (_n, b) => firstOp(exprs(b.text)[0])], [/גלית/, (n, b, need) => { const x = value(exprs(b.text)[0]); need(x !== n[3], 'צריך טעות'); return x }], [/אותה תוצאה/, (_n, b) => equalTo(value(exprs(b.text)[0]))], [/הגדולה ביותר/, most],
], (b, _n, need) => need(!/\(/.test(signs(b.figure ?? { text: '' }) + b.text), 'בתחנה הזו אין סוגריים'))
rule('g3-paren', [
  [/מה מחשבים קודם/, (_n, b) => firstOp(exprs(b.text)[0])], [/^בכמה גדול/, (_n, b) => { const [x, y] = exprs(b.text); return value(x) - value(y) }], [/איזה סימן/, signOf], [/ירדן/, (n, b, need) => { const x = value(exprs(b.text)[0]); need(x !== n[3], 'צריך טעות'); return x }],
], (b, _n, need) => need(/\(/.test(signs(b.figure ?? { text: '' }) + b.text), 'צריך סוגריים'))
rule('g3-paren-place', [
  [/^לאיזה תרגיל התוצאה \d/, n => equalTo(n[0])], [/אפשר למחוק/, () => c => value(c) === value(bare(c))], [/אסור למחוק/, () => c => value(c) !== value(bare(c))], [/^היכן/, (n, b) => { const e = exprs(b.text).at(-1); return c => /צריך/.test(c) ? value(e) === n[0] : bare(c) === e && value(c) === n[0] }], [/האם הסוגריים/, (_n, b, need) => { const e = exprs(b.text)[0]; need(value(e) === value(bare(e)), 'הסוגריים כן משנים'); return 'לא, הכפל בכל מקרה קודם' }],
  [/צריכה להיות/, n => equalTo(n[0])], [/הגדולה ביותר/, most], [/^כמה יוצא בלי/, (_n, b) => value(bare(exprs(b.text)[0]))], [/^מחקו/, (_n, b) => { const e = exprs(b.text)[0], d = value(bare(e)) - value(e); return d > 0 ? `היא גדלה ב־${d}` : d < 0 ? `היא קטנה ב־${-d}` : 'היא לא השתנתה' }], [/שווה ל/, (_n, b) => equalTo(value(exprs(b.text)[0]))],
])
rule('g3-ord-word', [
  [/לחמניות/, n => `${n[0]} × ${n[1]} + ${n[2]}`], [/כחולים/, n => `(${n[0]} + ${n[1]}) × ${n[2]}`], [/עטים ב/, n => `${n[0]} − ${n[1]} × ${n[2]}`], [/בנות הסתדרו/, (n, _b, need) => { need((n[0] + n[1]) % n[2] === 0, 'לא מתחלק'); return `(${n[0]} + ${n[1]}) : ${n[2]}` }], [/שולחנות/, n => mult(n) + n[2]], [/תותים/, n => n[0] * (n[1] + n[2])],
  [/^איזה סיפור/, (n, b) => c => { const k = numbers(c); return /בכל אחד/.test(c) ? (k[1] + k[2]) * k[0] === value(exprs(b.text)[0]) : /שקיות של \d+$/.test(c) ? k[0] + k[1] * k[2] === value(exprs(b.text)[0]) : false }], [/מגשים/, n => mult(n) - n[2]], [/נגה/, n => `${n[0]} − (${n[1]} + ${n[2]})`], [/קלפים/, n => quot(n) + n[2]], [/מבוגר/, n => n[0] + n[1] * n[2]],
])
spoil('g3-ord-addsub', 'מחברים לפני שמחסרים', 6, q => { q.answer = 'a-b-c'; q.wrong[0] = 'a-b+c' })
spoil('g3-ord-mult', 'מחברים לפני שכופלים', 3, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })
spoil('g3-paren', 'התעלמו מהסוגריים', 8, q => { q.answer = 'a*c'; q.wrong[0] = 'a*c-a' })
spoil('g3-paren-place', 'בלי הסוגריים', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })
spoil('g3-ord-word', 'הסוגריים במקום הלא נכון', 1, q => { [q.answer, q.wrong[0]] = [q.wrong[0], q.answer] })

/* 30. חוק הפילוג */
const blue = f => (f.split ? f.split * f.h : f.splitRows * f.w), yellow = f => areaOf(f) - blue(f)
const given = (t, need) => { for (const m of t.matchAll(/(\d+) × (\d+) = (\d+)/g)) need(m[1] * m[2] === +m[3], 'הכפל שכתוב שגוי') }   // כל ״3 × 4 = 12״ שבטקסט
rule('g3-dist-model', [
  [/בחלק הכחול\?/, (_n, b) => blue(b.figure)], [/מחברים את שני החלקים|לשורות כחולות/, (_n, b) => areaOf(b.figure)], [/מספר אחר|כמה טורים/, (_n, b) => b.figure.w - b.figure.split], [/בחלק הצהוב\?/, (_n, b) => c => /×/.test(c) && value(c) === yellow(b.figure) && numbers(c)[0] === b.figure.h], [/^חותכים/, n => `${n[0]} על ${n[1] - n[3]}`],
  [/^סידרו/, n => n[0] * (n[1] + n[2])], [/לשני מלבנים/, n => n[0] * (n[1] + n[2])], [/הקו זז/, (_n, b) => b.figure.h], [/חתכו ממנו/, take2], [/מערך/, n => n[0] * (n[1] + n[2])],
])
rule('g3-dist-table', [
  [/כמה הם \d+ × \d+\?$/, (n, b, need) => { given(b.text, need); const [x, y] = b.text.match(/כמה הם (\d+) × (\d+)\?$/).slice(1).map(Number); if (/פעמיים/.test(b.text)) need(n[2] * 2 === x && n[3] === y && n[4] * n[5] === n[6], 'החצי שגוי'); return x * y }], [/^איך מפרקים/, n => c => numbers(c)[0] === 5 && sum(numbers(c)) === n[0]], [/מה מוסיפים/, (n, b, need) => { given(b.text, need); return n[3] * n[4] - n[2] }], [/מה מורידים/, (n, b, need) => { given(b.text, need); return n[2] - n[3] * n[4] }],
  [/אילה/, (n, _b, need) => { need(n[2] + n[3] === mult(n), 'הפירוק שגוי'); return n[2] + n[3] }], [/^חיברו/, n => equalTo(n[0] * n[1] + n[2] * n[3])], [/שבוע/, n => n[0] * (n[1] + n[2])],
])
const last2 = b => { const m = [...b.text.matchAll(/(\d+) (?:×|כפול) (\d+)/g)].at(-1); return m[1] * m[2] }
rule('g3-dist-add', [
  [/^איך מפרקים/, n => c => { const [x, y] = numbers(c); return x % 10 === 0 && y < 10 && x + y === n[0] }], [/כמה הם \d+ × \d+\?$/, (_n, b, need) => { given(b.text, need); return last2(b) }], [/^כמה הם/, mult], [/לימונים/, mult], [/טל/, (n, _b, need) => { need(mult(n) !== n[2], 'צריך טעות'); return mult(n) }], [/הנחה/, n => mult(n) - n[2]], [/לאיזה תרגיל/, n => equalTo(n[0])], [/^כמה מוסיפים/, n => n[2] * n[3] - n[0] * n[1]], [/קומות/, n => mult(n) + n[2]],
])
rule('g3-dist-sub', [
  [/כמה מורידים/, (_n, b, need) => { given(b.text, need); return numbers(b.text)[2] - last2(b) }], [/^כמה הם|חולצה/, mult], [/חישוב קל/, (n, b) => c => value(c) === last2(b)], [/מיה/, mult], [/^99/, mult], [/איזה פירוק/, n => c => { const [x, y] = numbers(c); return x % 10 === 0 && x - y === n[0] }], [/^בכמה גדול/, n => n[0] * n[1] - n[2] * n[3]], [/גומיות/, n => mult(n) - n[2]],
])
spoil('g3-dist-model', 'החלק השני במקום הראשון', 1, q => { q.answer = 'b*m'; q.wrong[0] = 'b*k'; q.then = 'part2' })
spoil('g3-dist-table', 'חיברו רק את המספר', 3, q => { q.answer = '5*a+k'; q.wrong[1] = '5*a+a*k' })
spoil('g3-dist-add', 'שכחו לכפול את היחידות', 7, q => { q.answer = '10*t*k+u'; q.wrong[0] = 'k*n' })
spoil('g3-dist-sub', 'חיסרו רק פעם אחת', 5, q => { q.answer = '10*t*k-r'; q.wrong[0] = 'n*k' }, /./)

/* 31. חילוק בתחום הרבבה */
const dvd = n => n[0] / n[1], quotIs = x => c => value(c) === x
const splitOk = (n, need, d = 0, k = 1) => need(n[d] % n[k] === 0, 'לא מתחלק בדיוק')
rule('g3-bdiv10', [
  [/^כמה הם/, dvd], [/כמה עשרות/, n => n[0] / 10], [/סיכות/, dvd], [/איזה תרגיל/, n => quotIs(n[0])], [/שטרות/, n => n[1] / n[0]], [/ואת התוצאה שוב/, n => n[0] / n[1] / n[2]], [/^פי כמה/, dvd], [/הגדולה ביותר/, (_n, b) => most(0, b)], [/^רץ/, n => n[0] / n[1] + n[2]],
])
rule('g3-bdiv-tens', [
  [/עשרות חלקי/, n => `${n[0] / n[1]} עשרות`], [/^כמה הם/, dvd], [/מדבקות/, n => n[1] / n[0]], [/איזה כפל בודק/, (n, _b, need) => { need(n[0] / n[1] === n[2], 'החילוק שגוי'); return c => value(c) === n[0] && numbers(c).includes(n[1]) && numbers(c).includes(n[2]) }], [/נעם/, dvd], [/כיסאות/, n => n[0] - n[0] / n[1]], [/איזה חילוק/, n => quotIs(n[0])], [/תפוזים/, n => n[0] / n[1] - n[2]],
])
rule('g3-bdiv-hundreds', [
  [/מאות חלקי/, n => `${n[0] / n[1]} מאות`], [/^כמה הם/, dvd], [/כיתות/, n => n[1] / n[0]], [/^במה חילקו/, dvd], [/איזה מספר חלקי/, mult], [/כרטיס/, n => n[1] / n[0]], [/^1000 חלקי/, (n, _b, need) => { need(n[0] / n[1] === n[2], 'החילוק שגוי'); return n[3] / n[4] }], [/ארגזים/, n => n[0] / n[1] + n[2]], [/איזה סימן/, signOf],
])
rule('g3-bdiv-split', [
  [/^איך כדאי/, n => c => { const [x, y] = numbers(c); return x + y === n[0] && x % n[1] === 0 && y % n[1] === 0 }], [/, וגם/, (n, _b, need) => { need(n[0] / n[1] === n[2] && n[3] / n[4] === n[5] && n[0] + n[3] === n[6], 'הפירוק שגוי'); return n[6] / n[7] }], [/^כמה הם/, (n, _b, need) => { need(n[2] + n[3] === n[0], 'הפירוק שגוי'); return dvd(n) }],
  [/תלמידים/, dvd], [/רותם/, (n, _b, need) => { need(n[2] / n[1] === n[3], 'החלק שגוי'); return n[0] / n[1] - n[3] }], [/איזה תרגיל בודק/, (n, _b, need) => { need(dvd(n) === n[2], 'החילוק שגוי'); return quotIs(n[0]) }], [/בכמה גדלה/, n => n[1] / n[2]], [/לחיסור/, (n, _b, need) => { need(n[1] - n[2] === n[0], 'הפירוק שגוי'); return n[3] / n[4] }], [/אחים/, n => n[1] / n[0] - n[2]],
])
spoil('g3-bdiv10', 'חילוק ב־100 במקום ב־10', 1, q => { q.answer = 'n'; q.wrong[0] = '10*n' })
spoil('g3-bdiv-tens', 'אפס חסר בתוצאה', 4, q => { q.answer = 'q'; q.wrong[1] = '10*q' })
spoil('g3-bdiv-hundreds', 'עשרות במקום מאות', 5, q => { q.answer = '10*q'; q.wrong[1] = '100*q' })
spoil('g3-bdiv-split', 'רק החלק הראשון', 7, q => { q.answer = '10*t'; q.wrong[1] = 'q' })

/* 32. גימטרייה. ערך של מילה: סכום האותיות, ואות סופית שווה כמו הרגילה */
const ALEF = [...'אבגדהוזחטיכלמנסעפצקרשת'], FINAL = { ם: 'מ', ן: 'נ', ץ: 'צ', ף: 'פ', ך: 'כ' }
const letterVal = c => { const i = ALEF.indexOf(FINAL[c] ?? c); return i < 0 ? 0 : i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100 }
const gem = w => sum([...String(w)].map(letterVal))
const marked = t => t.match(/(?<![א-ת])[א-ת]׳|[א-ת]+״[א-ת]/g).map(gem)   // האותיות והמספרים שמסומנים בגרש או בגרשיים
const isGem = x => c => gem(c) === x
const wordIn = b => gem(b.text.match(/של (?:המילה )?([א-ת]+)[?.]?/g).at(-1).replace(/^של (המילה )?/, ''))
const given2 = (b, need) => { for (const m of b.text.matchAll(/([א-ת])׳? (?:היא )?שווה (\d+)/g)) need(letterVal(m[1]) === +m[2], 'ערך האות שגוי') }
rule('g3-gem-letters', [
  [/חסר בטבלת/, (_n, b) => gem(b.figure.rows.find(r => r[1] === '?')[0])],
  [/האחרונה באלף/, () => letterVal('ת')], [/שבאה מיד/, (_n, b, need) => { given2(b, need); return letterVal(ALEF[ALEF.indexOf(b.text.match(/([א-ת])׳/)[1]) + 1]) }], [/ם בסוף/, () => letterVal('ם')], [/^כמה שוו/, (_n, b) => sum(marked(b.text))], [/פי 10/, (n, b) => isGem(marked(b.text)[0] * n[0])], [/^איזו אות שווה/, n => isGem(n[0])], [/^בכמה/, (_n, b) => { const [x, y] = marked(b.text); return x - y }], [/הגדול ביותר/, (_n, b) => (c => gem(c) === Math.max(...b.choices.map(gem)))],
])
rule('g3-gem-word', [
  [/איזו מילה שווה 18/, () => isGem(18)], [/כמו המילה/, () => isGem(gem('אחד'))], [/איזו אות הוסיפו/, (n, _b, need) => { need(gem('לב') === n[0], 'הערך שגוי'); return isGem(n[1] - n[0]) }], [/במילה חי/, (_n, b, need) => { given2(b, need); return gem('חי') }], [/יום/, (n, b, need) => { need(gem('יום') === n[0], 'הערך שגוי'); return wordIn(b) }],
  [/./, (_n, b, need) => { given2(b, need); return wordIn(b) }],
])
rule('g3-gem-number', [
  [/כלומר/, () => isGem(16)], [/עלו כיתה/, (_n, b) => isGem(marked(b.text)[0] + 1)], [/^איך כותבים/, n => isGem(n[0])], [/מיד אחרי/, (_n, b) => isGem(marked(b.text)[0] + 1)], [/הגדול ביותר/, (_n, b) => (c => gem(c) === Math.max(...b.choices.map(gem)))], [/בעוד שבוע/, (_n, b) => isGem(marked(b.text)[0] + 7)], [/סוכות/, (_n, b) => { const [x, y] = marked(b.text); return y - x }],
  [/נשארו/, (n, b, need) => { need(marked(b.text)[0] + n[0] === n[1], 'הימים לא מסתדרים'); return marked(b.text)[0] }], [/ל״ג|יום בחודש|באותיות/, (_n, b) => marked(b.text)[0]],
])
spoil('g3-gem-letters', 'יחידות במקום עשרות', 2, q => { q.answer = 'a'; q.wrong[0] = '10*a' })
spoil('g3-gem-word', 'ערך שגוי של מילה', 6, q => { q.answer = '23'; q.wrong[0] = '32' })
spoil('g3-gem-number', 'האותיות הפוכות', 1, q => { q.answer = '10*b+a'; q.wrong[1] = '10*a+b' })

/* 33. חקר נתונים. הפותר קורא את השרטוט כשורות של [שם, ערך, ערך שני], ומוצא בטקסט על אילו שמות ואיזה טור שואלים */
const dataRows = f => f.type === 'table' ? f.rows.filter(r => r[0] !== 'ביחד').map(r => [r[0], r[1], r[2]]) : f.names.map((m, i) => [m, f.ask?.includes(i + 1) ? '?' : f.values[i], f.ask2?.includes(i + 1) ? '?' : f.values2?.[i]])
const colsIn = (f, t) => { const at = f.type === 'table' ? f.heads.slice(1) : f.series ?? ['']; const hit = at.map((h, i) => [h, i + 1]).filter(([h]) => h && t.includes(h)); return at.length === 1 || !hit.length ? [1] : hit.map(h => h[1]) }
const namedIn = (f, t) => dataRows(f).map(r => [r, t.search(new RegExp(`(?<![א-ת])[בלמהו]{0,2}${r[0]}(?![א-ת])`))]).filter(([, i]) => i >= 0).sort((x, y) => x[1] - y[1]).map(([r]) => r)
const cells = (f, t) => { const rs = namedIn(f, t); return (rs.length ? rs : dataRows(f)).flatMap(r => colsIn(f, t).map(c => r[c])) }
const bestName = (f, pickOne, c = 1) => { const rs = dataRows(f), goal = pickOne(...rs.map(r => r[c])); return x => rs.filter(r => r[0] === x)[0]?.[c] === goal }
const readData = (_n, b) => { // כמה, בכמה, פי כמה, ביחד, הכי
  const f = b.figure, t = b.text, v = cells(f, t)
  if (/הכי הרבה/.test(t)) return bestName(f, Math.max)
  if (/^פי כמה| פי כמה/.test(t)) return Math.max(...v) / Math.min(...v)
  if (/בכמה/.test(t)) return Math.abs(v[0] - v[1])
  if (/ביחד|בסך הכול|בכל |שלושת הילדים/.test(t)) return sum(v)
  return v[0]
}
const missing33 = (n, b) => n.at(-1) - sum(dataRows(b.figure).map(r => r[1]).filter(x => x !== '?'))   // הסכום שבטקסט פחות מה שכתוב
const which33 = test => (_n, b) => c => { const r = dataRows(b.figure).find(x => x[0] === c); return !!r && test(r, dataRows(b.figure)) }
const drawn = (b, fit) => c => fit(dataRows(b.figure.of[LETTERS.indexOf(c)]).map(r => r[1]))   // תשובה באות: הדיאגרמה שלה
const sameAs33 = l => v => v.length === l.length && v.every((x, i) => x === l[i])
const stepFits = l => c => l.every(x => x % +c === 0)
rule('g3-table-read', [
  [/פחות מבקרים מאשר בערב/, which33(r => r[1] < r[2])], [/ביום חמישי/, (_n, b) => { const r = dataRows(b.figure); return r[0][1] + r[1][1] }], [/באילו שני ימים/, (n, b) => c => sum(namedIn(b.figure, c).map(r => r[1])) === n[0]], [/שנמחק/, (n, b) => missing33([n[0]], b)], [/./, readData],
])
const kindsIn = (b, k) => b.figure.list.filter(x => x === k || x.split(':')[0] === k).length
rule('g3-table-build', [
  [/משולשים/, (_n, b) => kindsIn(b, 'triangle')], [/עיגולים כחולים/, (_n, b) => kindsIn(b, 'circle:blue')], [/לאיזו שורה/, n => c => { const [x, y] = numbers(c); return x <= n[0] && n[0] <= y }], [/כותרת/, () => 'מעלות'], [/^השאילו/, n => n[2]], [/^ביום שני באו \d/, (n, b, need) => { need(b.figure.rows[1][1] === n[0], 'הטבלה לא מתאימה לסיפור'); return n[1] }],
  [/של כל הימים/, (_n, b) => sum(dataRows(b.figure).map(r => r[1]))], [/פי \d/, (n, b) => n[0] * dataRows(b.figure)[0][1]], [/יותר מאשר ביום ראשון/, (n, b) => dataRows(b.figure)[0][1] + n[0]], [/זוגיים/, n => n.filter(x => x % 2 === 0).length], [/^בשורה ביחד/, (n, b, need) => { need(b.figure.rows.at(-1)[1] === n[0], 'הסכום בטבלה אחר'); return missing33(n, b) }], [/בשבוע/, () => 7 * 2],
])
const between = (_n, b) => b.figure.step
rule('g3-bar-read', [
  [/דילוג/, between], [/אותו מספר/, (_n, b) => c => { const v = namedIn(b.figure, c); return v.length === 2 && v[0][1] === v[1][1] }], [/בכמה ימים/, (n, b) => dataRows(b.figure).filter(r => r[1] > n[0]).length], [/חסרה/, missing33], [/ביום חמישי/, (n, b) => dataRows(b.figure)[1][1] - n[0]], [/./, readData],
])
rule('g3-bar-scale', [
  [/מקו לקו/, between], [/^באיזה חודש/, (n, b) => which33(r => r[1] === n[0])(n, b)], [/בכמה קווים/, (_n, b) => { const [x, y] = cells(b.figure, b.text); return (x - y) / b.figure.step }], [/בשלושת החודשים/, missing33], [/כמה קווים צריכה/, (n, b) => n[0] / b.figure.step], [/פי 2/, (n, b) => n[0] * namedIn(b.figure, b.text)[0][1]],
  [/^כל קו|הדילוגים/, (n, b, need) => { need(b.figure.step === n[0], 'הדילוג בציר אחר'); return cells(b.figure, b.text)[0] }], [/./, readData],
])
rule('g3-bar-build', [
  [/^ביום א׳ באו \d/, (n, b) => drawn(b, sameAs33([n[0], n[0] + n[1], n[2]]))], [/פי 2 .*איזו דיאגרמה/, (_n, b) => drawn(b, v => v[1] === 2 * v[0] && v[2] === v[0])], [/איזו דיאגרמה/, (n, b) => drawn(b, sameAs33(n))], [/ביום רביעי/, n => n[0]], [/כמה קווים צריכה/, n => n[1] / n[0]], [/מינואר/, () => 6], [/באיזה דילוג/, n => stepFits(n)],
  [/^במאי נמכרו/, (n, b) => dataRows(b.figure)[1][1] - n[0]], [/הנתון הגדול/, n => c => +c >= n[0] && +c - n[0] < 100], [/ביחד/, (_n, b) => sum(dataRows(b.figure).map(r => r[1]).filter(x => x !== '?'))], [/חסרים/, (n, b) => dataRows(b.figure)[2][1] + n[0]],
])
rule('g3-dbar', [
  [/^באיזה ענף בחרו יותר/, which33(r => r[2] > r[1])], [/אותו מספר/, which33(r => r[2] === r[1])], [/ההפרש/, which33((r, all) => Math.abs(r[2] - r[1]) === Math.max(...all.map(x => Math.abs(x[2] - x[1]))))], [/ פי \d/, (n, b) => n[0] * namedIn(b.figure, b.text)[0][1]], [/בחרו \d+ ילדים/, (n, b) => n[0] - namedIn(b.figure, b.text)[0][1]],
  [/איזה משפט/, (_n, b) => c => { const r = namedIn(b.figure, c)[0]; return /יותר בנות/.test(c) ? r[2] > r[1] : r[1] > r[2] }], [/./, readData],
])
rule('g3-picto', [
  [/חצי ציור/, (_n, b) => b.figure.each / 2], [/^כל ציור הוא 100/, n => n[1] / n[0]], [/כדאי/, n => stepFits(n)], [/רואים את זה/, (n, b) => drawn(b, sameAs33(n))], [/כמה ציורים מוסיפים/, (n, b) => n[0] / b.figure.each], [/מציירים שוב/, (n, b, need) => { need(b.figure.each === n[1], 'ציור שווה משהו אחר'); return namedIn(b.figure, b.text)[0][1] / n[0] }], [/חסרות/, (_n, b) => { const [x, y, z] = cells(b.figure, b.text); return y + z - x }],
  [/^כל ציור הוא/, (n, b, need) => { need(b.figure.each === n[0], 'ציור שווה משהו אחר'); return cells(b.figure, b.text)[0] }], [/./, readData],
])
const pairOf = b => b.figure.of.map(dataRows)
const differs = (_n, b) => c => { const [x, y] = pairOf(b), i = x.findIndex(r => r[0] === c); return x[i][1] !== y[i][1] }
const hole = b => { const [x, y] = pairOf(b), i = [x, y].map(l => l.findIndex(r => r[1] === '?')); return i[0] >= 0 ? y[i[0]][1] : x[i[1]][1] }
rule('g3-data-convert', [
  [/לא נכון|לא מתאים/, differs], [/במקום ה|ליד יואב|חסרה עמודה/, (_n, b) => hole(b)], [/אין עדיין/, (_n, b) => dataRows(b.figure.of[0]).find(r => r[0] === 'דנה')[1] / b.figure.of[1].each], [/הסכום/, (_n, b) => sum(pairOf(b)[0].map(r => r[1]))], [/הופכים/, (n, b) => namedIn(b.figure, b.text)[0][1] / n[0]], [/להגדיל/, (_n, b) => { const [x, y] = pairOf(b); return x[1][1] - y[1][1] }],
  [/שווה 4/, (n, b) => namedIn(b.figure, b.text)[0][1] / n[0]], [/איזה דילוג/, n => stepFits(n)], [/./, readData],
])
const vals = b => dataRows(b.figure).map(r => r[1])
rule('g3-data-story', [
  [/איזה סיפור/, (_n, b) => c => { const [x, y, z] = vals(b); return /עלה/.test(c) ? x < y && y < z : /ירד/.test(c) ? x > y && y > z : x === y && y === z }], [/מה קרה/, (_n, b) => { const [, y, z] = vals(b); return z > y ? 'עלייה' : z < y ? 'ירידה' : 'אין שינוי' }], [/באו מעט/, (_n, b) => drawn(b, v => v[1] > v[0] && v[1] > v[2])], [/עמוס/, (_n, b) => bestName(b.figure, Math.max)], [/אי אפשר לדעת/, () => c => /^למה/.test(c)],
  [/פחות מאתמול/, (_n, b) => c => { const v = vals(b), i = dataRows(b.figure).findIndex(r => r[0] === c); return i > 0 && v[i] < v[i - 1] }], [/נועה סיפרה/, (n, b) => n[0] * vals(b)[0]], [/חצי/, (_n, b) => vals(b)[2] / 2], [/איזה משפט/, (_n, b) => c => { const [x, y] = [c.match(/^ב([א-ת]+)/)[1], c.match(/מב([א-ת]+)$/)[1]].map(m => dataRows(b.figure).find(r => r[0] === m)[1]); return x === 2 * y }],
  [/דני/, (n, b) => { const v = vals(b); return v[2] - v[1] }], [/לאיזו שאלה/, () => c => /^כמה/.test(c)], [/מאשר ביום הקודם/, (n, b) => drawn(b, v => v[1] - v[0] === n[0] && v[2] - v[1] === n[0])],
])
spoil('g3-table-read', 'השורה הלא נכונה', 1, q => { q.answer = 'a'; q.wrong[0] = 'b' })
spoil('g3-table-build', 'ספירה חסרה', 1, q => { q.answer = '4'; q.wrong[0] = '5' })
spoil('g3-bar-read', 'קריאה של הקו במקום האמצע', 4, q => { q.answer = '10*c'; q.wrong[0] = '10*c+5' })
spoil('g3-bar-scale', 'מספר הקווים במקום הכמות', 1, q => { q.answer = 'b'; q.wrong[0] = '20*b' })
spoil('g3-bar-build', 'אות של דיאגרמה אחרת', 1, q => { q.answer = '{#p%3+1}'; q.wrong[0] = '{#p}' })
spoil('g3-dbar', 'הסדרה הלא נכונה', 1, q => { q.answer = 'b'; q.wrong[0] = 'e' })
spoil('g3-picto', 'מספר הציורים במקום הכמות', 1, q => { q.answer = 'a'; q.wrong[0] = '20*a' })
spoil('g3-data-convert', 'העמודה הלא נכונה', 1, q => { q.answer = '20*a'; q.wrong[0] = '20*b' })
spoil('g3-data-story', 'ההפרש השגוי של דני', 10, q => { q.answer = '10*k'; q.wrong[0] = '10*c-10*b' })
