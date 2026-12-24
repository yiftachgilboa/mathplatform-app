// הכלל של כל תחנה (scripts/check-questions.mjs ← SKILLS): פתרון שני, רק ממה שהילד רואה (הטקסט, השרטוט והתשובות),
// בלי vars, בלי answer ובלי then. שאלה חדשה שהכלל לא יודע לפתור מוסיפה כאן את הפתרון שלה.

const numbers = s => (String(s).match(/\d+/g) ?? []).map(Number)

/* מילים ← מספר. נכתב בנפרד מ-words שבמנוע, כדי שטעות שם תיתפס */
const UNIT = { אחת: 1, שתיים: 2, שתים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9 }
const TEN = { עשר: 10, עשרים: 20, שלושים: 30, ארבעים: 40, חמישים: 50, שישים: 60, שבעים: 70, שמונים: 80, תשעים: 90 }
export function fromWords(text) {
  if (text === 'אפס') return 0
  if (text === 'אלף') return 1000
  const w = text.split(' ').map(x => x.replace(/^ו/, ''))
  let n = 0, i = 0
  if (w[0] === 'מאה') { n = 100; i = 1 } else if (w[0] === 'מאתיים') { n = 200; i = 1 } else if (w[1] === 'מאות' && UNIT[w[0]] >= 3) { n = 100 * UNIT[w[0]]; i = 2 }
  if (w[i + 1] === 'עשרה' && UNIT[w[i]]) { n += 10 + UNIT[w[i]]; i += 2 }
  else {
    if (TEN[w[i]]) n += TEN[w[i++]]
    if (UNIT[w[i]]) n += UNIT[w[i++]]
  }
  return i === w.length && n ? n : NaN
}

const expect = (b, right, bad) => { if (String(b.answer) !== String(right)) bad(`התשובה ${b.answer}, ולפי מה שרואים ${right}`) }

export const SKILLS = {
  'g2-read-words': (b, q, v, bad) => {
    const n = numbers(b.text).at(-1)   // כשיש שני מספרים, שואלים על האחרון
    if (b.figure) return bad('בתחנה הזו המספר כתוב בטקסט')
    if (!b.say || /\d/.test(b.say)) bad('ההקראה תגלה את התשובה: צריך say בלי מספרים')
    const read = b.choices.map(c => fromWords(String(c)))
    if (read.some(Number.isNaN)) return bad(`תשובה שאינה מספר במילים: ${b.choices.join(' | ')}`)
    if (fromWords(String(b.answer)) !== n) bad(`התשובה ${b.answer}, והמספר בטקסט ${n}`)
  },
  'g2-read-digits': (b, q, v, bad) => {
    const quoted = [...b.text.matchAll(/״([^״]+)״/g)].map(m => fromWords(m[1])).filter(n => !Number.isNaN(n))
    if (!quoted.length) return bad('צריך מספר במילים בתוך ״״')
    if (numbers(b.text).length) bad('בתחנה הזו אין ספרות בשאלה')
    if (b.choices.some(c => typeof c !== 'number')) return bad('התשובות בספרות')
    expect(b, quoted.at(-1), bad)
  },
}

/* פתרון לפי ניסוח: [תבנית בטקסט, פתרון]. שאלה שאף תבנית לא מכירה נכשלת */
const byText = table => (b, q, v, bad) => {
  const hit = table.find(([re]) => re.test(b.text))
  if (!hit) return bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
  hit[1](b, numbers(b.text), bad)
}
/* התשובה היא האפשרות היחידה שמקיימת את התנאי */
const only = (b, fits, bad) => {
  const good = b.choices.filter(fits)
  if (good.length !== 1 || good[0] !== b.answer) bad(`לפי מה שרואים מתאימות: ${good.join(' | ') || 'אף אחת'}, והתשובה ${JSON.stringify(b.answer)}`)
}
const digits = n => String(n).split('').map(Number)
const value = f => 100 * (f.hundreds ?? 0) + 10 * (f.tens ?? 0) + (f.ones ?? 0)   // בדידי עשר
/* מה שהכלל של תחנת האפס בודק מעבר לפתרון: במספר שעליו שואלים יש 0 */
const hasZero = (n, bad) => { if (!String(n).includes('0')) bad(`בתחנת האפס המספר צריך לכלול 0: ${n}`) }
const smallest = (a, b) => [[a, 0, b], [b, 0, a], [a, b, 0], [b, a, 0]].map(d => +d.join(''))

SKILLS['g2-zero-digit'] = byText([
  [/ציור|מראה מספר/, (b, _n, bad) => {
    if (b.figure) { hasZero(value(b.figure), bad); return expect(b, value(b.figure), bad) }
    const [n] = numbers(b.text)
    hasZero(n, bad); only(b, c => value(c) === n, bad)
  }],
  [/אין אף יחידה/, (b, _n, bad) => { only(b, c => c % 10 === 0, bad) }],
  [/ואין עשרות/, (b, _n, bad) => { only(b, c => c >= 100 && Math.floor(c / 10) % 10 === 0, bad) }],
  [/מוחקים את ה־0/, (b, [, n], bad) => { hasZero(n, bad); expect(b, +String(n).replace('0', ''), bad) }],
  [/מסתתרת/, (b, _n, bad) => {
    const n = fromWords(b.text.match(/״([^״]+)״/)[1]), at = b.figure.hide[0]
    hasZero(n, bad); if (b.figure.n !== n) bad('המספר בטבלה שונה מהמספר במילים')
    expect(b, Math.floor(n / at) % 10, bad)
  }],
  [/מוטות/, (b, [n], bad) => { hasZero(n, bad); expect(b, Math.floor(n / 10) % 10, bad) }],
  [/הקטן ביותר/, (b, n, bad) => { const [a, , c] = n; expect(b, Math.min(...smallest(a, c).filter(x => x > 99)), bad) }],
  [/הגדול ביותר/, (b, n, bad) => { const [, c, a] = n; expect(b, Math.max(...smallest(a, c)), bad) }],
  [/קופסאות של 100/, (b, [h, , u], bad) => { hasZero(100 * h + u, bad); expect(b, 100 * h + u, bad) }],
  [/איפה חסר/, (b, [n, m], bad) => {
    hasZero(n, bad)
    const [h, z, u] = digits(n)
    if (z !== 0 || m !== 10 * h + u) return bad(`${m} הוא לא ${n} בלי ה־0`)
    expect(b, `בין ${h} ל־${u}`, bad)
  }],
])

SKILLS['g2-digit-number'] = byText([
  [/הוא ספרה\?/, (b, _n, bad) => only(b, c => c >= 0 && c <= 9, bad)],
  [/מכמה ספרות/, (b, _n, bad) => expect(b, 10, bad)],
  [/מאילו ספרות/, (b, [n], bad) => expect(b, digits(n).join(' ו־'), bad)],
  [/אבל לא ספרה/, (b, _n, bad) => only(b, c => c > 9, bad)],
  [/מקשים/, (b, [n], bad) => expect(b, new Set(digits(n)).size, bad)],
  [/ספרה אחת שחוזרת/, (b, _n, bad) => only(b, c => c > 9 && new Set(digits(c)).size === 1, bad)],
  [/רק עם הספרות/, (b, n, bad) => only(b, c => digits(c).every(d => n.includes(d)), bad)],
  [/כל ספרה לחוד/, (b, [n], bad) => expect(b, digits(n).join(', '), bad)],
  [/כמה פעמים/, (b, [n, d], bad) => expect(b, digits(n).filter(x => x === d).length, bad)],
  [/ביחד\?/, (b, [n, m], bad) => expect(b, new Set([...digits(n), ...digits(m)]).size, bad)],
  [/כמה מספרים דו־ספרתיים/, (b, [a, c], bad) => expect(b, new Set([10 * a + c, 10 * c + a].filter(x => new Set(digits(x)).size === 2)).size, bad)],
  [/הספרה הגדולה/, (b, [n], bad) => expect(b, Math.max(...digits(n)), bad)],
])

const KINDS = ['חד־ספרתי', 'דו־ספרתי', 'תלת־ספרתי'], kind = n => KINDS[String(n).length - 1]
const range = len => Array.from({ length: 1000 }, (_, i) => i).filter(n => n && String(n).length === len)
SKILLS['g2-digits-count'] = byText([
  [/^כמה ספרות יש במספר/, (b, [n], bad) => expect(b, String(n).length, bad)],
  [/הדו־ספרתי הקטן/, (b, _n, bad) => expect(b, Math.min(...range(2)), bad)],
  [/הדו־ספרתי הגדול/, (b, _n, bad) => expect(b, Math.max(...range(2)), bad)],
  [/התלת־ספרתי הקטן/, (b, _n, bad) => expect(b, Math.min(...range(3)), bad)],
  [/הוא חד־ספרתי/, (b, _n, bad) => only(b, c => String(c).length === 1, bad)],
  [/הוא דו־ספרתי/, (b, _n, bad) => only(b, c => String(c).length === 2, bad)],
  [/הוא תלת־ספרתי/, (b, _n, bad) => only(b, c => String(c).length === 3, bad)],
  [/לפני 100/, (b, [n], bad) => expect(b, kind(n - 1), bad)],
  [/איזה סוג/, (b, [n], bad) => expect(b, kind(n), bad)],
  [/שני הכרטיסים/, (b, [x, y], bad) => expect(b, String(x).length + String(y).length, bad)],
  [/ספרות יותר/, (b, [x, y], bad) => expect(b, String(x).length - String(y).length, bad)],
])

const PLACES = ['יחידות', 'עשרות', 'מאות'], LETTERS = ['א', 'ב', 'ג']
const digit = (n, at) => Math.floor(n / at) % 10   // at: 1, 10, 100
const sum = list => list.reduce((s, x) => s + x, 0)
const built = c => { const [t, u] = numbers(c); return 10 * t + u }   // ״3 עשרות ו־15״
const flip = n => +String(n).split('').reverse().join('')
const swap = (n, i, j) => { const d = String(n).split(''); [d[i], d[j]] = [d[j], d[i]]; return +d.join('') }
const orders = list => list.length < 2 ? [list] : list.flatMap((x, i) => orders(list.filter((_, j) => j !== i)).map(r => [x, ...r]))
const joined = list => orders(list).map(d => +d.join(''))
const changed = (a, b, bad) => { const at = [1, 10, 100].filter(p => digit(a, p) !== digit(b, p)); if (at.length !== 1) bad(`בין ${a} ל־${b} לא השתנתה ספרה אחת`); return PLACES[String(at[0]).length - 1] }
/* תרגיל עם ? בצד אחד: הסכום פחות החלקים הידועים */
const missing = text => { const [total, parts] = text.split('='); return +total - sum(numbers(parts)) }
const added = text => sum(numbers(text.split('=')[0]))
/* פירוק עשרוני: כל חלק הוא ספרה אחת ואחריה אפסים, ואין שני חלקים באותו מקום */
const isPlaceSplit = (c, n) => { const p = numbers(c); return sum(p) === n && p.every(x => /^[1-9]0*$/.test(x)) && new Set(p.map(x => String(x).length)).size === p.length }
const PAID = [1, 2, 5, 10, 20, 50, 100, 200], payable = c => numbers(c).every(x => PAID.includes(x))
const piles = f => f.of.map(m => sum(m.pieces))

SKILLS['g2-place-names'] = byText([
  [/עומדת במקום העשרות/, (b, _n, bad) => expect(b, digit(b.figure.n, 10), bad)],
  [/עומדת במקום המאות/, (b, _n, bad) => expect(b, digit(b.figure.n, 100), bad)],
  [/ספרת היחידות במספר|עומדת ביחידות/, (b, [n], bad) => expect(b, digit(n, 1), bad)],
  [/ספרת העשרות במספר/, (b, [n], bad) => expect(b, digit(n, 10), bad)],
  [/ספרת המאות במספר/, (b, [n], bad) => expect(b, digit(n, 100), bad)],
  [/באיזה מקום/, (b, [d, n], bad) => expect(b, PLACES[String(n).split('').reverse().indexOf(String(d))], bad)],
  [/^ספרת המאות היא/, (b, [h, u, t], bad) => expect(b, 100 * h + 10 * t + u, bad)],
  [/ספרת העשרות היא/, (b, [d], bad) => only(b, c => digit(c, 10) === d, bad)],
  [/גדולה יותר/, (b, [n, m], bad) => expect(b, Math.max(digit(n, 1), digit(m, 10)), bad)],
  [/בלוקר/, (b, [n], bad) => expect(b, `${digit(n, 100)}, ${digit(n, 1)}`, bad)],
])

const lengthOfRods = [/כדי לבנות/, (b, n, bad) => expect(b, n.at(-1) / 10, bad)]
SKILLS['g2-place-tens'] = byText([
  [/מהמוטות והקוביות/, (b, _n, bad) => expect(b, value(b.figure), bad)],
  [/כמה עשרות יש במספר/, (b, [n], bad) => expect(b, Math.floor(n / 10), bad)],
  [/יחידות בודדות/, (b, [n], bad) => expect(b, n % 10, bad)],
  [/איזה ציור/, (b, [n], bad) => only(b, c => value(c) === n, bad)],
  [/חבילות מלאות/, (b, [n], bad) => expect(b, Math.floor(n / 10), bad)],
  [/יישארו בחוץ/, (b, [n], bad) => expect(b, n % 10, bad)],
  [/שקיות של 10 בלונים/, (b, [t, , u], bad) => expect(b, 10 * t + u, bad)],
  lengthOfRods,
  [/ערימות של 10/, (b, [, t, , u], bad) => expect(b, 10 * t + u, bad)],
  [/כמה עשרות יש ב־100/, (b, _n, bad) => expect(b, 10, bad)],
  [/פירק מוט/, (b, [n], bad) => expect(b, Math.floor(n / 10) - 1, bad)],
  [/גדול מזה ב־1/, (b, [t], bad) => expect(b, 11 * t + 1, bad)],
])

SKILLS['g2-place-hundreds'] = byText([
  [/בכל הציור/, (b, _n, bad) => expect(b, value(b.figure), bad)],
  [/מאות שלמות/, (b, [n], bad) => expect(b, Math.floor(n / 100), bad)],
  [/בלוח של 100\?/, (b, _n, bad) => expect(b, 10, bad)],
  [/שווה ל־\d+ מאות/, (b, [h], bad) => expect(b, 100 * h, bad)],
  [/ארונות/, (b, [h, , t, , u], bad) => expect(b, 100 * h + 10 * t + u, bad)],
  [/קופסאות מלאות/, (b, [n], bad) => expect(b, Math.floor(n / 100), bad)],
  [/שקיות מלאות/, (b, [n], bad) => expect(b, digit(n, 10), bad)],
  [/בנוי מהם/, (b, [u, h, , t], bad) => expect(b, 100 * h + 10 * t + u, bad)],
  lengthOfRods,
  [/10 לוחות של 100/, (b, _n, bad) => expect(b, 1000, bad)],
  [/ארגזים של 100/, (b, [, h, , t], bad) => expect(b, 100 * h + 10 * t, bad)],
  [/ואפס יחידות/, (b, [h], bad) => expect(b, 100 * h + 10 * (h - 1), bad)],
])

SKILLS['g2-decompose'] = byText([
  [/לא נכון/, (b, [n], bad) => only(b, c => sum(numbers(c)) !== n, bad)],
  [/פירוק מתאים|פירוק של .* נכון|איך מפרקים/, (b, [n], bad) => only(b, c => isPlaceSplit(c, n), bad)],
  [/./, (b, _n, bad) => b.figure?.type === 'math' ? expect(b, missing(b.figure.text), bad) : bad('צריך תרגיל עם ?')],
])

SKILLS['g2-compose'] = byText([
  [/בקופה/, (b, [a, u], bad) => expect(b, a + u, bad)],
  [/במשחק צברו|זכו ב/, (b, n, bad) => expect(b, sum(n), bad)],
  [/./, (b, _n, bad) => {
    if (b.figure?.type !== 'math') return bad('צריך תרגיל עם ?')
    const parts = numbers(b.figure.text.split('=')[0])
    if (parts.length < 2) bad('מרכיבים משני חלקים לפחות')
    expect(b, added(b.figure.text), bad)
  }],
])

SKILLS['g2-two-forms'] = byText([
  [/^\d+ עשרות ו־\d+ יחידות/, (b, [t, o], bad) => { if (o < 10) bad('בלי יותר מ־9 יחידות אין כאן ייצוג שני'); expect(b, 10 * t + o, bad) }],
  [/בציור/, (b, _n, bad) => expect(b, value(b.figure), bad)],
  [/^לדנה/, (b, [t, , o], bad) => expect(b, 10 * t + o, bad)],
  [/מוטות של 10\. כמה קוביות/, (b, [n, k], bad) => expect(b, n - 10 * k, bad)],
  [/מה עוד שווה/, (b, [n], bad) => only(b, c => built(c) === n, bad)],
  [/הם \d+ עשרות ועוד/, (b, [n, k], bad) => expect(b, n - 10 * k, bad)],
  [/^\d+ מאות, \d+ עשרות/, (b, [h, t, o], bad) => expect(b, 100 * h + 10 * t + o, bad)],
  [/מוטות של 10\. איזה מספר/, (b, [h, , k], bad) => expect(b, 100 * h + 10 * k, bad)],
  [/כמה מוטות\?/, (b, [n, h, , u], bad) => expect(b, (n - 100 * h - u) / 10, bad)],
  [/לא שווה/, (b, [n], bad) => only(b, c => built(c) !== n, bad)],
  [/פירקנו עשרת/, (b, [n], bad) => expect(b, n % 10 + 10, bad)],
  [/קופסאות של 10 עפרונות/, (b, [t, , o], bad) => expect(b, t + Math.floor(o / 10), bad)],
])

SKILLS['g2-digit-change'] = byText([
  [/משנים את ספרת היחידות/, (b, [n, x], bad) => expect(b, n - digit(n, 1) + x, bad)],
  [/משנים את ספרת העשרות/, (b, [n, x], bad) => expect(b, n + 10 * (x - digit(n, 10)), bad)],
  [/הצהובה/, (b, [x], bad) => { const at = b.figure.mark[0]; expect(b, b.figure.n + at * (x - digit(b.figure.n, at)), bad) }],
  [/איזו ספרה שינו/, (b, [n, m], bad) => expect(b, changed(n, m, bad), bad)],
  [/ספרת (\S+) ב־\d+ משתנה/, (b, [n, x], bad) => {
    const at = 10 ** ['היחידות', 'העשרות', 'המאות'].indexOf(b.text.match(/ספרת (\S+) ב/)[1]), by = at * (x - digit(n, at))
    if (by <= 0) bad('שואלים בכמה המספר גדל, והוא לא גדל')
    expect(b, by, bad)
  }],
  [/קטנה ב־/, (b, [n, d], bad) => { if (digit(n, 10) < d) bad('ספרה לא יורדת מתחת ל־0'); expect(b, n - 10 * d, bad) }],
  [/גדל ב־/, (b, [n, k], bad) => expect(b, changed(n, n + k, bad), bad)],
  [/במקום המאות/, (b, [n, x, y], bad) => expect(b, 100 * x + 10 * digit(n, 10) + y, bad)],
  [/רוצים להגיע/, (b, [n, m], bad) => { if (changed(n, m, bad) !== 'עשרות') bad('ההבדל לא בספרת העשרות'); expect(b, digit(m, 10), bad) }],
])

SKILLS['g2-digit-move'] = byText([
  [/שתי הספרות ב־/, (b, [n], bad) => expect(b, flip(n), bad)],
  [/אותן ספרות/, (b, n, bad) => { if (new Set(n.map(x => [...String(x)].sort().join(''))).size !== 1) bad('לא אותן ספרות'); expect(b, Math.max(...n), bad) }],
  [/(קלפים|מהספרות).*הגדול/, (b, n, bad) => expect(b, Math.max(...joined(n)), bad)],
  [/(קלפים|מהספרות).*הקטן/, (b, n, bad) => expect(b, Math.min(...joined(n).filter(x => String(x).length === n.length)), bad)],
  [/ספרת העשרות לספרת היחידות/, (b, [n], bad) => expect(b, swap(n, 1, 2), bad)],
  [/ספרת המאות לספרת היחידות/, (b, [n], bad) => expect(b, swap(n, 0, 2), bad)],
  [/למקום היחידות/, (b, [, d], bad) => expect(b, d, bad)],
  [/למקום העשרות/, (b, [, d], bad) => expect(b, 10 * d, bad)],
  [/גדל, קטן/, (b, [n], bad) => expect(b, flip(n) > n ? 'גדל' : flip(n) < n ? 'קטן' : 'לא משתנה', bad)],
  [/יקטן/, (b, _n, bad) => only(b, c => flip(c) < c, bad)],
])

SKILLS['g2-money'] = byText([
  [/כמה שקלים יש כאן|בארנק|שני המטבעות/, (b, _n, bad) => expect(b, sum(b.figure.pieces), bad)],
  [/רק במטבעות של 10/, (b, [a], bad) => expect(b, a / 10, bad)],
  [/באיזה ציור יש/, (b, [s], bad) => only(b, c => piles(b.figure)[LETTERS.indexOf(c)] === s, bad)],
  [/הסכום הכי גדול/, (b, _n, bad) => only(b, c => piles(b.figure)[LETTERS.indexOf(c)] === Math.max(...piles(b.figure)), bad)],
  [/בכמה שפחות/, (b, [s], bad) => {
    const fit = b.choices.filter(c => payable(c) && sum(numbers(c)) === s), least = Math.min(...fit.map(c => numbers(c).length))
    only(b, c => fit.includes(c) && numbers(c).length === least, bad)
  }],
  [/איזה מטבע חסר/, (b, [s], bad) => { const gap = s - sum(b.figure.pieces); if (![1, 2, 5, 10].includes(gap)) bad(`אין מטבע של ${gap}`); expect(b, gap, bad) }],
  [/לשטר של 20/, (b, _n, bad) => only(b, c => payable(c) && sum(numbers(c)) === 20, bad)],
  [/לא שווה/, (b, [s], bad) => only(b, c => sum(numbers(c)) !== s, bad)],
  [/שטרות של 20/, (b, [, a], bad) => expect(b, a / 20, bad)],
  [/בשלושה/, (b, [s], bad) => only(b, c => payable(c) && numbers(c).length === 3 && sum(numbers(c)) === s, bad)],
])
