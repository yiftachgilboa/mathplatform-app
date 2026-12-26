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

/* ---- רצף, סדר והשוואה ---- */
const need = (ok, bad, m) => { if (!ok) bad(m) }
const count = (n, len, bad) => need(n.every(x => String(x).length === len), bad, `בתחנה הזו המספרים בני ${len} ספרות: ${n.join(', ')}`)
/* תשובה בשם: [שם, כמות] לפי הסדר בשאלה */
const winner = (b, names, [x, y], more, equal, bad) => expect(b, x === y ? equal : (x > y) === more ? names[0] : names[1], bad)
const up = list => [...list].sort((x, y) => x - y), down = list => up(list).reverse()

SKILLS['g2-sequence'] = byText([
  [/בא מיד אחרי \d+\?|מיד אחריכם|העמוד הבא|נכנס עוד ילד אחד|מיד אחריו|הכרטיס הבא/, (b, [n], bad) => expect(b, n + 1, bad)],
  [/^איזה מספר בא מיד לפני|לפני הצעד האחרון|^המספר שלי בא מיד לפני|הקלף שלפניו/, (b, [n], bad) => expect(b, n - 1, bad)],
  [/^מיד אחרי המספר שלי בא/, (b, [n], bad) => expect(b, n - 2, bad)],
  [/איזה מספר חסר בה/, (b, _n, bad) => { const f = b.figure; need((f.step ?? 1) === 1 && f.ask.length === 1, bad, 'צריך שורה בקפיצות של 1 ומספר חסר אחד'); expect(b, f.ask[0], bad) }],
])

SKILLS['g2-compare2'] = byText([
  [/^לנועה/, (b, n, bad) => { count(n, 2, bad); winner(b, ['לנועה', 'לרון'], n, true, 'אותו מספר', bad) }],
  [/^מאיה/, (b, n, bad) => { count(n, 2, bad); winner(b, ['מאיה', 'תומר'], n, true, 'אותו מספר', bad) }],
  [/^לעומר/, (b, n, bad) => { count([n[0], n[2]], 2, bad); winner(b, ['לעומר', 'לדניאל'], [n[0], n[2]], true, 'אותו מספר', bad) }],
  [/^בשקית של אור/, (b, n, bad) => { count(n, 2, bad); winner(b, ['של אור', 'של ליה'], n, false, 'אותו מספר', bad) }],
  [/באיזה ציור המספר גדול יותר/, (b, _n, bad) => { const n = b.figure.of.map(value); count(n, 2, bad); winner(b, LETTERS, n, true, 'אותו מספר', bad) }],
  [/הכי קטן/, (b, _n, bad) => { count(b.choices, 2, bad); expect(b, Math.min(...b.choices), bad) }],
  [/הכי גדול/, (b, _n, bad) => { count(b.choices, 2, bad); expect(b, Math.max(...b.choices), bad) }],
  [/וספרת היחידות שלו קטנה/, (b, [n, u], bad) => { count([n, ...b.choices], 2, bad); only(b, c => c > n && c % 10 < u, bad) }],
  [/גדול מ־|לגלי יש/, (b, [n], bad) => { count([n, ...b.choices], 2, bad); only(b, c => c > n, bad) }],
  [/קטן מ־/, (b, [n], bad) => { count([n, ...b.choices], 2, bad); only(b, c => c < n, bad) }],
  [/אותה ספרת עשרות/, (b, [t, x, y], bad) => expect(b, 10 * t + Math.max(x, y), bad)],
])

SKILLS['g2-compare3'] = byText([
  [/^בבית הספר/, (b, n, bad) => { count(n, 3, bad); winner(b, ['אצל יעל', 'אצל אדם'], n, true, 'אותו מספר', bad) }],
  [/^בספר של שחר/, (b, n, bad) => { count(n, 3, bad); winner(b, ['של שחר', 'של הדס'], n, true, 'אותו מספר', bad) }],
  [/^לסרט/, (b, n, bad) => { count([n[0], n[2]], 3, bad); winner(b, ['בסרט', 'בהצגה'], [n[0], n[2]], true, 'אותו מספר', bad) }],
  [/^אורך השביל/, (b, n, bad) => { count(n, 3, bad); winner(b, ['הכחול', 'האדום'], n, false, 'אותו אורך', bad) }],
  [/באיזה ציור המספר קטן יותר/, (b, _n, bad) => { const n = b.figure.of.map(value); count(n, 3, bad); winner(b, LETTERS, n, false, 'אותו מספר', bad) }],
  [/הגדול מבין השלושה/, (b, _n, bad) => { count(b.choices, 3, bad); expect(b, Math.max(...b.choices), bad) }],
  [/קטן משני האחרים/, (b, _n, bad) => { need(b.choices.filter(c => c > 99).length === 2, bad, 'צריך שני מספרים תלת־ספרתיים'); expect(b, Math.min(...b.choices), bad) }],
  [/במקום סימן השאלה/, (b, [m], bad) => { const { n, hide: [at] } = b.figure; count([m, n], 3, bad); only(b, c => n + at * (c - digit(n, at)) > m, bad) }],
  [/ספרת העשרות שלו היא 0/, (b, [n], bad) => { count([n, ...b.choices], 3, bad); only(b, c => c > n && digit(c, 10) === 0, bad) }],
  [/גדול מ־/, (b, [n], bad) => { count([n, ...b.choices], 3, bad); only(b, c => c > n, bad) }],
  [/קטן מ־/, (b, [n], bad) => { count([n, ...b.choices], 3, bad); only(b, c => c < n, bad) }],
  [/^במספר אחד/, (b, [h, x, i, y], bad) => expect(b, Math.max(100 * h + x, 100 * i + 10 * y), bad)],
])

/* שורה כמו ״37 < 52״: האם היא נכונה */
const sayTrue = s => { const [, x, op, y] = String(s).match(/^(\d+) ([<>=]) (\d+)$/) ?? []; return op === '<' ? +x < +y : op === '>' ? +x > +y : op === '=' && +x === +y }
const mathRows = b => b.figure.lines ?? [b.figure.text]
const RELATION = { 'קטן מ־': '<', 'גדול מ־': '>', 'שווה ל־': '=' }
const missingSign = (b, _n, bad) => only(b, c => mathRows(b).every(r => sayTrue(r.replace('?', c))), bad)
SKILLS['g2-signs'] = byText([
  [/איזה סימן מתאים|איזה סימן חסר|^איזה מספר (מתאים|אפשר)/, missingSign],
  [/^איך קוראים/, (b, _n, bad) => only(b, c => { const [, x, r, y] = c.match(/^(\d+) (.*?־)(\d+)$/); return `${x} ${RELATION[r]} ${y}` === b.figure.text && sayTrue(b.figure.text) }, bad)],
  [/^איך כותבים בסימנים/, (b, [x, y], bad) => { need(x < y, bad, `${x} לא קטן מ־${y}`); expect(b, `${x} < ${y}`, bad) }],
  [/^איזו שורה נכונה/, (b, _n, bad) => only(b, sayTrue, bad)],
  [/לא נכונה/, (b, _n, bad) => only(b, c => !sayTrue(c), bad)],
  [/^לטל/, (b, [x, , y], bad) => only(b, c => sayTrue(c) && up(numbers(c)).join() === up([x, y]).join(), bad)],
  [/^מחליפים את המקומות/, (b, _n, bad) => { const [x, y] = numbers(b.figure.text); need(sayTrue(b.figure.text), bad, 'השורה שכתובה לא נכונה'); only(b, c => sayTrue(`${y} ${c} ${x}`), bad) }],
])

/* סידור: כל המספרים שבטקסט, לפי הכיוון של התחנה, ואז המקום ששואלים עליו */
const PLACE = [[/ראשון\?/, 0], [/שני\?|השני\?|בשנייה\?/, 1], [/שלישי\?/, 2], [/רביעי\?/, 3], [/אחרון\?/, -1]]
const ordering = (sort, words) => (b, _q, _v, bad) => {
  const text = b.text, n = numbers(text)
  need(words.test(text), bad, 'הכיוון של הסידור לא כתוב בשאלה, או לא של התחנה הזו')
  need(new Set(n).size === n.length || /כמה מספרים יעמדו/.test(text), bad, 'מספר שחוזר פעמיים בסידור')
  if (/לאן ייכנס/.test(text)) {
    const x = n.at(-1), row = n.slice(0, -1), i = sort(n).indexOf(x)
    need(sort(row).join() === row.join(), bad, 'השורה שכתובה לא מסודרת')
    return expect(b, i === 0 ? `לפני ${row[0]}` : i === row.length ? `אחרי ${row.at(-1)}` : `בין ${row[i - 1]} ל־${row[i]}`, bad)
  }
  if (/כמה מספרים יעמדו/.test(text)) { const x = n.at(-1), i = sort(n.slice(0, -1)).indexOf(x); return expect(b, /אחרי \d+\?/.test(text) ? n.length - 2 - i : i, bad) }
  if (/להחליף ביניהם/.test(text)) return only(b, c => { const [x, y] = numbers(c), r = n.map(k => k === x ? y : k === y ? x : k); return sort(r).join() === r.join() }, bad)
  if (/לא במקום/.test(text)) return only(b, c => { const r = n.filter(k => k !== c); return sort(r).join() === r.join() }, bad)
  const list = /קרונות/.test(text) ? n.slice(1) : n, sorted = sort(list)
  if (/סדר נכון|מה הסדר/.test(text)) return expect(b, `${sorted[0]}, ${sorted[1]} ו־${sorted[2]}`, bad)
  if (/באמצע/.test(text)) return expect(b, sorted[(sorted.length - 1) / 2], bad)
  const place = PLACE.find(([re]) => re.test(text))
  if (!place) return bad(`הכלל לא יודע לפתור את השאלה: ${text}`)
  expect(b, sorted.at(place[1]), bad)
}
SKILLS['g2-order-up'] = ordering(up, /מהקטן לגדול|מהצעיר למבוגר|מהנמוך לגבוה|מהמעט להרבה/)
SKILLS['g2-order-down'] = ordering(down, /מהגדול לקטן|מהגבוה לנמוך|מהיקר לזול/)

const inside = (c, x, y) => c > Math.min(x, y) && c < Math.max(x, y)
SKILLS['g2-between'] = byText([
  [/לא נמצא בין/, (b, [x, y], bad) => only(b, c => !inside(c, x, y), bad)],
  [/ספרת העשרות שלו\?/, (b, [x, y], bad) => { need(y - x === 10 && x % 10 === 0, bad, 'צריך שתי עשרות סמוכות'); expect(b, digit(x + 1, 10), bad) }],
  [/וספרת היחידות שלו היא/, (b, [x, y, u], bad) => only(b, c => inside(c, x, y) && c % 10 === u, bad)],
  [/העשרות שלו קטנה מספרת המאות/, (b, [x, y], bad) => only(b, c => inside(c, x, y) && digit(c, 10) < digit(c, 100), bad)],
  [/^כמה מספרים יש בין/, (b, [x, y], bad) => expect(b, y - x - 1, bad)],
  [/^איזה מספר|יותר מ־|הסימנייה|^לאלון/, (b, [x, y], bad) => only(b, c => inside(c, x, y), bad)],
])

/* ---- ישר המספרים ---- */
const onTick = (f, n) => (n - f.from) % f.step === 0
const letterOf = (b, fits, bad) => { const hit = b.figure.dots.map((d, i) => fits(d) ? LETTERS[i] : null).filter(Boolean); need(hit.length === 1, bad, `מתאימות ${hit.length} אותיות`); expect(b, hit[0], bad) }
const lineRule = (onTicks, table) => (b, q, v, bad) => {
  if (b.figure?.type !== 'line' || !b.figure.dots) return bad('צריך ישר מספרים עם אותיות')
  if (onTicks != null) for (const d of b.figure.dots) need(onTick(b.figure, d) === onTicks, bad, onTicks ? `בתחנה הזו כל אות על קו: ${d}` : `בתחנה הזו אף אות לא על קו: ${d}`)
  byText(table)(b, q, v, bad)
}
const readDot = (b, _n, bad) => expect(b, b.figure.dots[0], bad)
SKILLS['g2-line-exact'] = lineRule(true, [
  [/איזו אות (עומדת|מתאימה)|באיזו אות/, (b, n, bad) => letterOf(b, d => d === n.at(-1), bad)],
  [/קווים ימינה/, (b, [m], bad) => expect(b, b.figure.dots[0] + m * b.figure.step, bad)],
  [/עומדת האות א|על איזה מספר עוצרים/, readDot],
])
/* מיקום מקורב: התשובה היא המקום של הנקודה, והשגויות רחוקות ממנו מספיק כדי להכריע בעין */
const readNear = (b, _n, bad) => {
  readDot(b, _n, bad)
  const gap = (b.figure.to - b.figure.from) / 25
  for (const c of b.choices) if (c !== b.answer) need(Math.abs(c - b.figure.dots[0]) >= gap, bad, `התשובה ${c} קרובה מדי לנקודה`)
}
SKILLS['g2-line-approx'] = lineRule(false, [
  [/^בין אילו שני מספרים/, (b, _n, bad) => { const f = b.figure, low = f.from + Math.floor((f.dots[0] - f.from) / f.step) * f.step; expect(b, `${low} ו־${low + f.step}`, bad) }],
  [/הכי קרובה/, (b, [n], bad) => { const least = Math.min(...b.figure.dots.map(d => Math.abs(d - n))); letterOf(b, d => Math.abs(d - n) === least, bad) }],
  [/לא מתאים לאף/, (b, _n, bad) => { const gap = (b.figure.to - b.figure.from) / 10; only(b, c => b.figure.dots.every(d => Math.abs(d - c) > gap), bad) }],
  [/איזו אות/, (b, [n], bad) => letterOf(b, d => d === n, bad)],
  [/./, readNear],
])
/* המקום בין עשרות (10) או מאות (100) שלמות */
const nearRound = size => {
  const low = n => Math.floor(n / size) * size, pair = n => `${low(n)} ו־${low(n) + size}`
  const dotted = (b, n, bad) => { if (b.figure) need(b.figure.dots[0] === n, bad, `האות לא על ${n}`) }
  const ends = ([x, y], bad) => need(y - x === size && x % size === 0, bad, `צריך שני קצוות סמוכים: ${x}, ${y}`)
  return byText([
    [/בין אילו (עשרות|מאות) שלמות נמצא|שתי עשרות סמוכות|בין אילו שלטים/, (b, n, bad) => { need(n.at(-1) % size > 0, bad, 'המספר הוא בעצמו עשרת או מאה שלמה'); expect(b, pair(n.at(-1)), bad) }],
    [/בין שתי מאות שלמות/, (b, _n, bad) => { need(b.figure.dots[0] % size > 0, bad, 'האות על מאה שלמה'); expect(b, pair(b.figure.dots[0]), bad) }],
    [/על החלק הזה של הישר|נמצא עליו/, (b, _n, bad) => { ends([b.figure.from, b.figure.to], bad); only(b, c => inside(c, b.figure.from, b.figure.to), bad) }],
    [/באה מיד אחרי/, (b, [n], bad) => expect(b, low(n) + size, bad)],
    [/שמאלה/, (b, [n], bad) => { dotted(b, n, bad); expect(b, low(n), bad) }],
    [/הוא קרוב יותר\?/, (b, [n], bad) => { dotted(b, n, bad); need(n % size !== size / 2, bad, 'בדיוק באמצע'); expect(b, Math.round(n / size) * size, bad) }],
    [/לא נמצא בין/, (b, [x, y], bad) => { ends([x, y], bad); only(b, c => !inside(c, x, y), bad) }],
    [/כמה (צעדים|קפיצות)/, (b, [n, step, end], bad) => { dotted(b, n, bad); need(end === low(n) + size && step === size / 10, bad, 'לא עד הקצה הבא'); expect(b, (end - n) / step, bad) }],
    [/^המספר שלי בין/, (b, [x, y, near], bad) => { ends([x, y], bad); only(b, c => inside(c, x, y) && Math.abs(c - near) < size / 2, bad) }],
    [/הגדול ביותר בין/, (b, [x, y], bad) => { ends([x, y], bad); expect(b, y - 1, bad) }],
    [/הקטן ביותר בין/, (b, [x, y], bad) => { ends([x, y], bad); expect(b, x + 1, bad) }],
    [/בין אותן מאות/, (b, [n], bad) => only(b, c => c % size > 0 && low(c) === low(n), bad)],
  ])
}
SKILLS['g2-line-tens'] = nearRound(10)
SKILLS['g2-line-hundreds'] = nearRound(100)

const mostOf = d => Math.max(...d), leastOf = d => Math.min(...d)
SKILLS['g2-line-compare'] = (b, q, v, bad) => /מימין ל־/.test(b.text)
  ? (need(b.figure?.type === 'line', bad, 'צריך ישר מספרים'), only(b, c => c > numbers(b.text)[0], bad))
  : lineRule(true, [
    [/הגדול ביותר|הארוכה ביותר/, (b, _n, bad) => letterOf(b, d => d === mostOf(b.figure.dots), bad)],
    [/הקטן ביותר/, (b, _n, bad) => letterOf(b, d => d === leastOf(b.figure.dots), bad)],
    [/או קטן ממנו/, (b, [m], bad) => { const [d] = b.figure.dots; expect(b, d > m ? 'גדול ממנו' : d < m ? 'קטן ממנו' : 'שווה לו', bad) }],
    [/גדול מ־\d+ וקטן מ־/, (b, [x, y], bad) => letterOf(b, d => inside(d, x, y), bad)],
    [/מספר קטן מ־/, (b, [m], bad) => letterOf(b, d => d < m, bad)],
    [/^באות א נמצא/, (b, [n], bad) => { const [x, y] = b.figure.dots; need(x === n, bad, `האות א לא על ${n}`); only(b, c => c !== n && c > n === y > x, bad) }],
    [/איזה משפט נכון/, (b, _n, bad) => { const [x, y] = b.figure.dots; expect(b, x > y ? 'א גדול מ־ב' : x < y ? 'א קטן מ־ב' : 'א שווה ל־ב', bad) }],
    [/באמצע/, (b, _n, bad) => letterOf(b, d => d !== mostOf(b.figure.dots) && d !== leastOf(b.figure.dots), bad)],
    [/באות א וקטן|שבאות א וקטן/, (b, _n, bad) => { const [x, y] = b.figure.dots; need(x < y, bad, 'א לא קטן מ־ב'); only(b, c => c > x && c < y, bad) }],
    [/מי הכי רחוק/, (b, _n, bad) => expect(b, ['ליאם', 'נגה', 'אורי'][b.figure.dots.indexOf(mostOf(b.figure.dots))], bad)],
  ])(b, q, v, bad)

/* ---- זוגיים ואי־זוגיים ---- */
const even = n => n % 2 === 0, odd = n => n % 2 === 1
const sizeOf = c => typeof c === 'object' ? c.count : c
const between = (x, y) => Array.from({ length: y - x + 1 }, (_, i) => x + i)
/* בתחנות של הזוגות המספרים קטנים, כדי שאפשר יהיה לסדר אותם. הכלל של ספרת היחידות שייך ל-g2-parity-digit */
const small = (b, bad) => { for (const n of [...numbers(b.text), ...b.choices.map(sizeOf).filter(Number.isInteger)]) need(n <= 40, bad, `מספר גדול מכדי לסדר בזוגות: ${n}`); need(!/ספר(ת|ה)/.test(b.text + b.hint), bad, 'ספרת היחידות שייכת לתחנה אחרת') }
const pairStation = table => (b, q, v, bad) => { small(b, bad); byText(table)(b, q, v, bad) }
SKILLS['g2-even'] = pairStation([
  [/באיזה ציור|^איזה מספר הוא זוגי|^כל הנעליים|^איזה מהמספרים האלה|^איזה מספר אפשר לקבל|^במשחק יש שתי קבוצות/, (b, _n, bad) => only(b, c => even(sizeOf(c)), bad)],
  [/^סידרנו את הכוכבים/, (b, _n, bad) => expect(b, even(b.figure.count) ? 'כן' : 'לא', bad)],
  [/הזוגי הראשון שבא אחרי/, (b, [n], bad) => expect(b, between(n + 1, n + 3).find(even), bad)],
  [/^לטליה/, (b, [n], bad) => only(b, c => even(n + c), bad)],
  [/^כמה מספרים זוגיים/, (b, [x, y], bad) => expect(b, between(x, y).filter(even).length, bad)],
  [/^לחוג/, (b, [n], bad) => expect(b, even(n) ? 'כולם בזוגות' : 'אחד יישאר לבד', bad)],
  [/^במשחק זיכרון/, (b, [n], bad) => { need(odd(n), bad, 'אחרי שאבד קלף אחד נשאר מספר אי־זוגי'); expect(b, n + 1, bad) }],
])
SKILLS['g2-odd'] = pairStation([
  [/באיזה ציור|^איזה מספר הוא אי־זוגי|^הילדים הסתדרו|אי אפשר לחלק|של הרחוב|^מחברים מספר לעצמו/, (b, _n, bad) => only(b, c => odd(sizeOf(c)), bad)],
  [/^סידרנו את הדגים/, (b, _n, bad) => expect(b, b.figure.count % 2, bad)],
  [/האי־זוגי הראשון שבא אחרי/, (b, [n], bad) => expect(b, between(n + 1, n + 3).find(odd), bad)],
  [/^במגירה/, (b, [n], bad) => { need(odd(n), bad, 'גרב אחד בלי בן זוג, והמספר זוגי'); expect(b, Math.floor(n / 2), bad) }],
  [/נמצא בין/, (b, [x, y], bad) => only(b, c => odd(c) && inside(c, x, y), bad)],
  [/^כמה מספרים אי־זוגיים/, (b, [x, y], bad) => expect(b, between(x, y).filter(odd).length, bad)],
  [/^לגילי/, (b, [n], bad) => { need(odd(n), bad, 'המספר בהתחלה לא אי־זוגי'); only(b, c => odd(n + c), bad) }],
])
const parityWord = (n, she) => even(n) ? she ? 'זוגית' : 'זוגי' : she ? 'אי־זוגית' : 'אי־זוגי'
SKILLS['g2-parity-digit'] = byText([
  [/איזה מספר זוגי\?|^איזה מהמספרים האלה זוגי|^במספר זוגי יש/, (b, _n, bad) => only(b, even, bad)],
  [/נגמר בספרה אי־זוגית|^איזה מהמספרים האלה אי־זוגי/, (b, _n, bad) => only(b, odd, bad)],
  [/הצהובה/, (b, _n, bad) => { need(b.figure.mark.join() === '1', bad, 'הספרה הצבועה היא לא ספרת היחידות'); expect(b, parityWord(b.figure.n), bad) }],
  [/^יואב/, (b, [n], bad) => expect(b, parityWord(n), bad)],
  [/מחליפים את ספרת היחידות/, (b, [n], bad) => { need(odd(n), bad, 'המספר כבר זוגי'); only(b, c => c < 10 && even(n - n % 10 + c), bad) }],
  [/מוסתרת/, (b, _n, bad) => expect(b, b.figure.hide.includes(1) ? 'אי אפשר לדעת' : parityWord(b.figure.n), bad)],
  [/^מהספרות/, (b, n, bad) => only(b, c => even(c) && String(c).split('').sort().join() === [...n].sort().join(), bad)],
  [/וגם גדול מ־/, (b, [n], bad) => only(b, c => odd(c) && c > n, bad)],
  [/מוסיפים/, (b, [n, d], bad) => expect(b, parityWord(n + d, true), bad)],
])
SKILLS['g2-skip2'] = byText([
  [/נוחת/, (b, _n, bad) => { const [from, by, times] = b.figure.jumps; need(Math.abs(by) === 2 && (by < 0) === /אחורה/.test(b.text), bad, 'הקפיצות בציור לא מתאימות לטקסט'); expect(b, from + by * times, bad) }],
  [/אחורה/, (b, n, bad) => { need(n[1] - n[2] === 2 && n[2] - n[3] === 2, bad, 'לא דילוגים של 2'); expect(b, n.at(-1) - 2, bad) }],
  [/מקום סימן השאלה/, (b, [by, x, y, z], bad) => { need(by === 2 && y - x === 2 && z - y === 4, bad, 'לא דילוגים של 2'); expect(b, y + 2, bad) }],
  [/^דור/, (b, [, ...n], bad) => expect(b, n.find((x, i) => i && x - n[i - 1] !== 2), bad)],
  [/מה אומרים עכשיו|מספר בא עכשיו/, (b, n, bad) => { need(n.slice(2).every((x, i) => x - n[i + 1] === 2), bad, 'לא דילוגים של 2'); expect(b, n.at(-1) + 2, bad) }],
  [/^לאולם/, (b, [n, k], bad) => expect(b, n + 2 * k, bad)],
  [/^לענבל/, (b, [n, , k], bad) => expect(b, n - 2 * k, bad)],
  [/נגיד בדרך/, (b, [, s], bad) => only(b, c => c > s && even(c - s), bad)],
  [/לא נגיע/, (b, [s], bad) => only(b, c => c < s || odd(c - s), bad)],
  [/כמה דילוגים/, (b, [x, y, by], bad) => { need(by === 2 && b.figure.from === x && b.figure.to === y && b.figure.step === 2, bad, 'הישר לא מתאים לטקסט'); expect(b, (y - x) / 2, bad) }],
])

/* ---- ספירה ומנייה ---- */
/* סופרים 1 ועוד 1 מ-n */
const onward = (n, times) => { for (; times > 0; times--) n++; return n }
/* המיומנות היא המעבר לעשרת (עד 100) או למאה חדשה */
const crosses = (from, to, bad) => { const by = to > 100 ? 100 : 10; need(Math.floor(from / by) < Math.floor(to / by), bad, `לא עוברים עשרת או מאה בין ${from} ל-${to}`) }
SKILLS['g2-count-up'] = byText([
  [/נוחתים/, (b, [s], bad) => { const [from, by, times] = b.figure.jumps; need(from === s && by === 1, bad, 'הקפיצות בציור לא מתאימות לטקסט'); expect(b, onward(s, times), bad) }],
  [/באים עכשיו/, (b, [x, y], bad) => { need(y === x + 1, bad, 'לא סופרים 1 בכל פעם'); crosses(y, y + 1, bad); expect(b, `${y + 1} ו־${y + 2}`, bad) }],
  [/בא עכשיו/, (b, n, bad) => { need(n.every((x, i) => !i || x === n[i - 1] + 1), bad, 'לא סופרים 1 בכל פעם'); crosses(n.at(-1), n.at(-1) + 1, bad); expect(b, n.at(-1) + 1, bad) }],
  [/עם סימן השאלה/, (b, _n, bad) => { const f = b.figure; need((f.step ?? 1) === 1 && f.ask.length === 1, bad, 'צריך שורה בקפיצות של 1 ומספר חסר אחד'); crosses(f.from, f.ask[0], bad); expect(b, f.ask[0], bad) }],
  [/^במשחק מסלול|^דנה/, (b, [s, k], bad) => { crosses(s, onward(s, k), bad); expect(b, onward(s, k), bad) }],
  [/^איזו ספירה/, (b, _n, bad) => only(b, c => numbers(c).every((x, i, all) => !i || x === all[i - 1] + 1), bad)],
  [/^נועה/, (b, [x, y], bad) => { crosses(x, y, bad); expect(b, between(x, y).length, bad) }],
  [/^רון/, (b, [k, s], bad) => { crosses(s, onward(s, k - 1), bad); expect(b, onward(s, k - 1), bad) }],
  [/^בחניון/, (b, [s, , e], bad) => { crosses(s, e, bad); let k = 0; for (let n = s; n < e; n++) k++; expect(b, k, bad) }],
  [/^דור/, (b, n, bad) => { crosses(n[0], n[2], bad); expect(b, n.find((x, i) => i && x !== n[i - 1] + 1), bad) }],
])

/* ---- חיבור וחיסור בתחום ה-20 ---- */
/* התרגיל כפי שהילד רואה אותו: מספר התחלה ואחריו שינויים, + או −. מתרגיל, מקבוצות, מבדידים, מקפיצות על ישר, או מהטקסט */
const signed = (text) => {
  const n = numbers(text), ops = text.match(/[+−]/g) ?? []
  return [n[0], ...n.slice(1).map((x, i) => ops[i] === '−' ? -x : x)]
}
const counted = p => p.type === 'blocks' ? value(p) : p.count
const seen20 = (b, table, bad) => {
  const hit = table.find(([re]) => re.test(b.text)), f = b.figure
  if (hit) return hit[1](b, numbers(b.text))
  if (f?.type === 'math' && f.text.includes('?')) return signed(f.text.split('=')[0])
  if (f?.type === 'row') return f.of.map(counted)
  if (f?.type === 'groups') return f.counts
  if (f?.type === 'line' && f.jumps) return [f.jumps[0], f.jumps[1] * f.jumps[2]]
  bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
}
/* add: חיבור או חיסור. carry: עם שבירת עשר (לפחות צעד אחד) או בלי (אף צעד) */
const within20 = (add, carry, table = []) => (b, q, v, bad) => {
  const got = seen20(b, table, bad)
  if (!got) return
  const [steps, right] = Array.isArray(got) ? [got, null] : [got.steps, got.answer]
  let s = steps[0], breaks = 0
  for (const x of steps.slice(1)) {
    if ((x > 0) !== add) return bad(`בתחנה הזו ${add ? 'מחברים' : 'מחסרים'}: ${steps.join(', ')}`)
    const t = s + x
    if (t < 0 || t > 20) return bad(`מחוץ לתחום ה-20: ${s} ו־${x}`)
    if (add ? s % 10 + x % 10 >= 10 : s % 10 < -x % 10) breaks++
    s = t
  }
  if (carry && !breaks) bad(`אין שבירת עשר: ${steps.join(', ')}`)
  if (!carry && breaks) bad(`יש שבירת עשר בתחנה בלי שבירה: ${steps.join(', ')}`)
  if (!carry && (add ? s : steps[0]) <= 10) bad(`המספרים לא עוברים את 10: ${steps.join(', ')}`)
  expect(b, right ?? s, bad)
}
/* מספרים מהטקסט: [מקום של המספר, סימן] */
const pick = (...at) => (_b, n) => at.map(([i, sign]) => sign * n[i])
const ADD = 1, SUB = -1
SKILLS['g2-add20'] = within20(true, false, [
  [/^לנועה|^באוטובוס/, pick([0, ADD], [1, ADD])],
  [/בן \d+/, pick([0, ADD], [1, ADD])],
  [/^בחנות/, pick([0, ADD], [1, ADD], [2, ADD])],
])
SKILLS['g2-add20-break'] = within20(true, true, [
  [/^בעציץ|^דנה/, pick([0, ADD], [1, ADD])],
  [/דרך 10/, (_b, [a, x]) => ({ steps: [a, x], answer: a + x - 10 })],
  [/מחקים/, pick([0, ADD], [1, ADD])],
  [/^לנועם/, pick([0, ADD], [1, ADD], [2, ADD])],
  [/אחותו אספה/, pick([0, ADD], [1, ADD])],
])
SKILLS['g2-sub20'] = within20(false, false, [
  [/ייעלמו|יישברו/, (b, n) => [b.figure.count, -n[1]]],
  [/^לאורי/, pick([0, ADD], [1, SUB])],
  [/מכנסיים/, pick([0, ADD], [2, SUB])],
  [/^בקופסה/, pick([0, ADD], [1, SUB], [2, SUB])],
  [/מבוגרים/, pick([0, ADD], [2, SUB])],
])
SKILLS['g2-sub20-break'] = within20(false, true, [
  [/אוכלים/, (b, n) => [b.figure.count, -n[1]]],
  [/^בחניה|^בגן|^לשירה/, pick([0, ADD], [1, SUB])],
  [/מדבקות של חיות/, pick([0, ADD], [2, SUB])],
  [/^בקופסה/, pick([0, ADD], [1, SUB], [2, SUB])],
  [/ולאחותו/, pick([0, ADD], [2, SUB])],
])

/* ---- חיבור וחיסור עד 100 (במאוזן, במאונך ובסיפור) ---- */
/* התרגיל שהילד רואה: מהטבלה, מהשרטוט, ואם אין, כל המספרים בטקסט לפי הסדר (בחיסור: הראשון פחות כל השאר) */
const seenOps = (b, table, add, bad) => {
  const hit = table.find(([re]) => re.test(b.text)), f = b.figure
  if (hit) return hit[1](b, numbers(b.text))
  if (f?.type === 'column') return [f.top, (f.minus ? -1 : 1) * f.bottom]
  if (f) return seen20(b, [], bad)
  const n = numbers(b.text)
  if (n.length < 2) return bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
  return [n[0], ...n.slice(1).map(x => add ? x : -x)]
}
const carries = (s, x) => x > 0 ? s % 10 + x % 10 >= 10 : s % 10 < -x % 10
const round = x => x % 10 === 0
/*
 * add: חיבור או חיסור (null: שניהם). carry: true עם שבירה בצעד אחד לפחות, false בלי שבירה, null לא משנה.
 * shape(n): המספרים בלי סימן, לפי הסדר. מחזיר הודעה כשהם לא של התחנה.
 * בטבלה אפשר להחזיר { steps, answer }, ו-answer יכול להיות פונקציה של התוצאה.
 */
const arith = ({ add, carry = null, shape = () => null }, table = []) => (b, q, v, bad) => {
  const got = seenOps(b, table, add, bad)
  if (!got) return
  const [steps, right] = Array.isArray(got) ? [got, null] : [got.steps, got.answer]
  let s = steps[0], breaks = 0
  for (const x of steps.slice(1)) {
    if (add != null && (x > 0) !== add) return bad(`בתחנה הזו ${add ? 'מחברים' : 'מחסרים'}: ${steps.join(', ')}`)
    const t = s + x
    if (t < 0 || t > 100) return bad(`מחוץ לתחום ה-100: ${s} ו־${x}`)
    if (carries(s, x)) breaks++
    s = t
  }
  if (carry === true && !breaks) bad(`אין שבירת עשר: ${steps.join(', ')}`)
  if (carry === false && breaks) bad(`יש שבירת עשר בתחנה בלי שבירה: ${steps.join(', ')}`)
  const m = shape(steps.map(Math.abs))
  if (m) bad(`${m}: ${steps.join(', ')}`)
  expect(b, typeof right === 'function' ? right(s) : right ?? s, bad)
}
const two = n => n >= 10 && n <= 99, one = n => n >= 1 && n <= 9
/* כמה עשרות יש בתוצאה, וכמה קפיצות של 10 מ-x עד y */
const tensIn = (_b, n) => ({ steps: n, answer: s => Math.floor(s / 10) })
const tensInSub = (_b, n) => ({ steps: [n[0], ...n.slice(1).map(x => -x)], answer: s => Math.floor(s / 10) })
const tensJumps = (_b, n) => { const x = n[0], y = n.at(-1); return { steps: [x, y - x], answer: () => Math.abs(y - x) / 10 } }

/* חיבור במאוזן */
const tensOnly = n => n.every(round) ? null : 'בתחנה הזו רק עשרות שלמות'
const oneNotRound = n => n.filter(x => !round(x)).length === 1 && n.filter(x => !round(x)).every(two) ? null : 'מספר דו־ספרתי אחד ועשרות שלמות'
const twoAndOnes = n => n.filter(two).length === 1 && n.filter(x => !two(x)).every(one) ? null : 'מספר דו־ספרתי אחד ומספרים חד־ספרתיים'
const twoTwos = n => n.filter(x => two(x) && !round(x)).length >= 2 ? null : 'שני מספרים דו־ספרתיים לפחות'
SKILLS['g2-add-tens'] = arith({ add: true, shape: tensOnly }, [
  [/כמה עשרות/, tensIn], [/כמה קפיצות/, tensJumps], [/היא בת/, pick([0, ADD], [1, ADD])],
])
SKILLS['g2-add-tens-num'] = arith({ add: true, shape: oneNotRound }, [
  [/כמה עשרות/, tensIn], [/כמה קפיצות/, tensJumps], [/בת \d+/, pick([0, ADD], [1, ADD])],
])
SKILLS['g2-add-one'] = arith({ add: true, carry: false, shape: twoAndOnes }, [[/מעילים/, pick([0, ADD], [2, ADD])]])
SKILLS['g2-add-one-break'] = arith({ add: true, carry: true, shape: twoAndOnes }, [[/מחקים/, pick([0, ADD], [2, ADD])]])
SKILLS['g2-add-two'] = arith({ add: true, carry: false, shape: twoTwos }, [[/פרות/, pick([0, ADD], [1, ADD])], [/כמה עשרות/, tensIn]])
SKILLS['g2-add-two-break'] = arith({ add: true, carry: true, shape: twoTwos }, [[/בן \d+/, pick([0, ADD], [1, ADD])]])
SKILLS['g2-add-many'] = arith({ add: true, shape: n => n.length >= 3 ? null : 'יותר משני מחוברים' }, [[/מסטיקים/, pick([0, ADD], [1, ADD], [2, ADD])]])

/* חיסור במאוזן. בבדידים: מה שמצויר, פחות מה שמוציאים (קוביות, או מוטות של 10) */
const takeCubes = (b, n) => [value(b.figure), -n.at(-1)]
const takeRods = (b, n) => [value(b.figure), -10 * n.find(x => x !== 10 && x !== value(b.figure))]
const firstThen = (first, rest) => n => first(n[0]) && n.slice(1, 2).every(rest) ? null : 'המספרים לא של התחנה'
SKILLS['g2-sub-tens'] = arith({ add: false, shape: tensOnly }, [
  [/מוטות/, takeRods], [/כמה עשרות/, tensInSub], [/כמה קפיצות/, tensJumps], [/כיסאות/, pick([0, ADD], [2, SUB])],
])
SKILLS['g2-sub-num-tens'] = arith({ add: false, shape: n => two(n[0]) && !round(n[0]) && n.slice(1).every(round) ? null : 'מספר דו־ספרתי פחות עשרות שלמות' }, [
  [/מוטות/, takeRods], [/כמה קפיצות/, tensJumps], [/מספריים/, pick([0, ADD], [2, SUB])],
])
SKILLS['g2-sub-tens-num'] = arith({ add: false, shape: firstThen(round, x => two(x) && !round(x)) }, [
  [/בכל מוט/, takeCubes], [/ולאחותו/, pick([0, ADD], [2, SUB])],
])
SKILLS['g2-sub-one'] = arith({ add: false, carry: false, shape: twoAndOnes }, [[/קוביות/, takeCubes], [/סוכריות/, pick([0, ADD], [2, SUB])]])
SKILLS['g2-sub-one-break'] = arith({ add: false, carry: true, shape: twoAndOnes }, [[/קוביות/, takeCubes], [/שחורים/, pick([0, ADD], [2, SUB])]])
SKILLS['g2-sub-two'] = arith({ add: false, carry: false, shape: twoTwos }, [[/קוביות/, takeCubes], [/פרות/, pick([0, ADD], [2, SUB])]])
SKILLS['g2-sub-two-break'] = arith({ add: false, carry: true, shape: twoTwos }, [[/קוביות/, takeCubes], [/ולאחיה/, pick([0, ADD], [2, SUB])]])

/* חיבור וחיסור במאונך: פותרים מהמספרים שכתובים. כשחסרה ספרה, מוצאים את המספר שלה מהשניים האחרים */
const vertical = (add, carry) => (b, q, v, bad) => {
  const f = b.figure
  if (f?.type !== 'column') return bad('צריך תרגיל במאונך')
  if (!f.minus !== add) return bad(`בתחנה הזו ${add ? 'מחברים' : 'מחסרים'}`)
  const [top, bottom] = [f.top, f.bottom], res = add ? top + bottom : top - bottom
  if (!two(top) || !two(bottom) || round(bottom)) bad('צריך שני מספרים דו־ספרתיים')
  if (res < 0 || res > 100) return bad(`מחוץ לתחום ה-100: ${res}`)
  if (carries(top, add ? bottom : -bottom) !== carry) bad(carry ? `אין שבירת עשר: ${top}, ${bottom}` : `יש שבירת עשר בתחנה בלי שבירה: ${top}, ${bottom}`)
  if (!f.hide) return expect(b, res, bad)
  const [row, place] = f.hide
  if (row < 3 && !f.result) return bad('כשחסרה ספרה באחד המספרים, התוצאה כתובה')
  const seen = [add ? res - bottom : res + bottom, add ? res - top : top - res, res][row - 1]
  expect(b, Math.floor(seen / place) % 10, bad)
}
SKILLS['g2-vadd'] = vertical(true, false)
SKILLS['g2-vadd-break'] = vertical(true, true)
SKILLS['g2-vsub'] = vertical(false, false)
SKILLS['g2-vsub-break'] = vertical(false, true)

/* ---- סוגי שאלות מילוליות ---- */
/* words: מה שמזהה את סוג השאלה בניסוח. table: [תבנית, מספרים ← צעדים]; ברירת מחדל: def. בקבוצות: הקבוצות לפי הסדר */
const story = (words, def, table = []) => (b, q, v, bad) => {
  if (!words.test(b.text)) bad(`הניסוח לא של התחנה: ${b.text}`)
  const n = numbers(b.text), hit = table.find(([re]) => re.test(b.text))
  const got = hit ? hit[1](b, n) : b.figure?.type === 'groups' ? def(b.figure.counts, b) : def(n, b)
  const [steps, right] = Array.isArray(got) ? [got, null] : [got.steps, got.answer]
  let s = 0
  for (const x of steps) { s += x; if (s < 0 || s > 100) return bad(`מחוץ לתחום ה-100: ${steps.join(', ')}`) }
  expect(b, typeof right === 'function' ? right(s) : right ?? s, bad)
}
const plus = n => n, minus = n => [n[0], ...n.slice(1).map(x => -x)], apart = n => [Math.max(n[0], n[1]), -Math.min(n[0], n[1])]
SKILLS['g2-q-add'] = story(/עוד|הוסיפ|הגיע|קיבל|הצטרפ|עלו|נולדו|החזירו/, plus, [[/סוסים/, pick([0, ADD], [2, ADD])], [/שורות/, pick([0, ADD], [1, ADD])]])
SKILLS['g2-q-join'] = story(/יחד|ביחד|בסך הכול|בשני|בשתי|בשלוש|על שני|שניהם|השתתפו|לתום/, plus, [
  [/חלונות/, pick([0, ADD], [1, ADD])], [/לאחיו/, pick([0, ADD], [1, ADD])], [/אותו מספר/, (_b, [a]) => [a, a]],
])
SKILLS['g2-q-take'] = story(/נשאר/, minus, [[/מורות/, pick([0, ADD], [2, SUB])], [/שיש לו/, pick([0, ADD], [1, SUB])]])
SKILLS['g2-q-part'] = story(/והשאר/, minus, [[/שולחנות/, pick([0, ADD], [2, SUB])], [/בנים ו־\d+ בנות/, pick([0, ADD], [1, ADD], [2, SUB])]])
SKILLS['g2-q-compare-add'] = story(/יותר מ|פחות מ|גבוה ממנו|גבוה ב־|מבוגר ממנו|יותר\./, plus, [
  [/לשניהם/, (_b, [x, y]) => [x, x, y]], [/בן \d+\. כמה ספרים/, pick([0, ADD], [1, ADD])],
])
SKILLS['g2-q-compare-sub'] = story(/בכמה|חסרים|חסרות/, apart, [[/ולאורן/, pick([0, ADD], [1, SUB])], [/ספרים\. בכמה/, (_b, n) => apart(n)]])
/* קנייה: מחיר, עודף, כמה חסר, ומה יש בארנק (money) */
const wallet = b => b.figure.pieces.reduce((s, x) => s + x, 0)
SKILLS['g2-q-shop'] = (b, q, v, bad) => {
  const n = numbers(b.text)
  if (/מספיק/.test(b.text)) { const [p, m] = n; return expect(b, m === p ? 'מספיק בדיוק' : m > p ? 'מספיק ויש עודף' : 'לא מספיק', bad) }
  story(/עולה|עולים|שקלים|עודף|קנ/, plus, [
    [/הכסף הזה.*חסר/, (bb, [p]) => [p, -wallet(bb)]],
    [/הכסף הזה/, (bb, ps) => [wallet(bb), ...ps.map(x => -x)]],
    [/לכולן/, pick([0, ADD], [2, ADD])],
    [/עודף/, (_b, ps) => [ps.at(-1), ...ps.slice(0, -1).map(x => -x)]],
    [/חסרים/, (_b, [p, m]) => [p, -m]],
    [/יישארו/, (_b, ps) => minus(ps)],
  ])(b, q, v, bad)
}

/* ---- משוואות, אי־שוויונות, אומדן ותכונות: תרגילים בשורה ---- */
/* ערך של צד: + − × : משמאל לימין, כפל וחילוק קודם */
const side = s => {
  const t = s.trim().split(/\s+/), out = []
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '×' || t[i] === ':') { const x = out.pop(), y = +t[++i]; out.push(t[i - 1] === '×' ? x * y : x / y) } else out.push(/^\d+$/.test(t[i]) ? +t[i] : t[i])
  }
  let r = out[0]
  for (let i = 1; i < out.length; i += 2) r = out[i] === '+' ? r + out[i + 1] : out[i] === '−' ? r - out[i + 1] : NaN
  return r
}
const truth = row => { const m = String(row).match(/^(.*?) ([=<>]) (.*)$/); if (!m) return false; const x = side(m[1]), y = side(m[3]); return m[2] === '=' ? x === y : m[2] === '<' ? x < y : x > y }
/* form(rows): הודעה כשהתרגילים לא של התחנה. בתרגיל עם ?: רק אחת התשובות פותרת. בלי שרטוט: לפי הטבלה */
const rowsRule = (form, table = []) => (b, q, v, bad) => {
  const hit = table.find(([re]) => re.test(b.text))
  if (hit) return hit[1](b, numbers(b.text), bad)
  if (b.figure?.type !== 'math') return bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
  const rows = mathRows(b), m = form(rows)
  if (m) bad(`${m}: ${rows.join(' | ')}`)
  for (const r of rows) if (!r.includes('?') && /[=<>]/.test(r) && !truth(r)) bad(`התרגיל הכתוב לא נכון: ${r}`)
  const open = rows.filter(r => r.includes('?'))
  if (!open.length) return bad('אין מה לפתור בתרגיל')
  only(b, c => typeof c === 'number' && open.every(r => truth(r.replaceAll('?', c))), bad)
}
const trueRow = (b, _n, bad) => only(b, truth, bad)
const signFits = (b, _n, bad) => only(b, c => mathRows(b).every(r => truth(r.replace(' ? ', ` ${c} `))), bad)
const has = (...re) => rows => rows.every(r => re.every(x => x.test(r))) ? null : 'התרגיל לא של התחנה'
SKILLS['g2-equal-sign'] = rowsRule(rows => rows.some(r => /^\?? ?= |= .*[+−]/.test(r) || /[+−].* = .*[+−]/.test(r)) ? null : 'אין תרגיל מימין לסימן השוויון', [[/^איזה מהתרגילים/, trueRow]])
SKILLS['g2-eq-add'] = rowsRule(has(/\+/, /=/, /\?/, /^[^<>]*$/))
SKILLS['g2-eq-sub'] = rowsRule(has(/−/, /=/, /\?/, /^[^<>]*$/))
SKILLS['g2-ineq-add'] = rowsRule(has(/\+/, /[<>?]/), [[/^איזה תרגיל נכון|^איזו שורה של חיבור/, trueRow], [/איזה סימן/, signFits]])
SKILLS['g2-ineq-sub'] = rowsRule(has(/−/, /[<>?]/), [[/^איזה תרגיל חיסור נכון/, trueRow], [/איזה סימן/, signFits]])
/* אומדן: מעגלים כל מספר לעשרת הקרובה. הכלל דורש שגם התוצאה המדויקת קרובה לאותה עשרת */
const near10 = n => n - n % 10 + 10 * (n % 10 > 5)
const estimate = add => (b, q, v, bad) => {
  need(/בערך|קרוב/.test(b.text), bad, 'שאלת אומדן צריכה ״בערך״ או ״קרוב״')
  const pick2 = (n, exact) => { const r = n.map(near10), e = add ? r.reduce((s, x) => s + x) : r[0] - r.slice(1).reduce((s, x) => s + x, 0); need(n.every(x => x % 10 !== 5) && near10(exact) === e && exact % 10 !== 5, bad, `האומדן לא חד: ${n.join(', ')}`); return e }
  const ex = n => add ? n.reduce((s, x) => s + x) : n[0] - n.slice(1).reduce((s, x) => s + x, 0)
  if (/איזה תרגיל/.test(b.text)) { const [e] = numbers(b.text); return only(b, c => { const n = numbers(c); return n.every(x => x % 10 !== 5) && pick2(n, ex(n)) === e }, bad) }
  let n = numbers(b.text)
  if (/גננות|לאחותם/.test(b.text)) n = /גננות/.test(b.text) ? [n[0], n[2]] : n.slice(0, 2)
  if (/קטן מ־/.test(b.text)) n = [n[1], n[0]]
  expect(b, pick2(n, ex(n)), bad)
}
SKILLS['g2-est-sum'] = estimate(true)
SKILLS['g2-est-diff'] = estimate(false)

/* ---- תכונות של חיבור וחיסור ---- */
const sides = r => r.split(' = ')
const zero = r => /(^|\s)0(\s|$)/.test(r)
const change = (b, _n, bad) => {
  if (/מחליפים את/.test(b.text)) { const [, x, , y] = numbers(b.text), d = (b.text.includes('−') ? -1 : 1) * (y - x); return expect(b, d > 0 ? `גדלה ב־${d}` : d < 0 ? `קטנה ב־${-d}` : 'לא השתנתה', bad) }
  const [x, y] = mathRows(b).map(side), d = y - x
  if (/מה קרה/.test(b.text)) return expect(b, d > 0 ? `גדלה ב־${d}` : d < 0 ? `קטנה ב־${-d}` : 'לא השתנתה', bad)
  need(/גדל/.test(b.text) === d > 0, bad, 'הכיוון בשאלה לא מתאים לתרגילים')
  expect(b, Math.abs(d), bad)
}
SKILLS['g2-inverse-add'] = rowsRule(rows => rows.length === 2 && rows.some(r => r.includes('−')) ? null : 'צריך שני תרגילים, ואחד מהם חיסור', [
  [/^איזה תרגיל בודק|באיזה חיסור/, (b, _n, bad) => only(b, c => truth(c) && c.includes('−'), bad)],
  [/^איזה חיבור נבדק/, (b, _n, bad) => only(b, c => truth(c) && c.includes('+'), bad)],
  [/^לפי התרגיל/, (b, [s, x, a], bad) => { need(s - x === a, bad, 'התרגיל שבטקסט לא נכון'); expect(b, a + x, bad) }],
])
SKILLS['g2-zero-add'] = rowsRule(rows => rows.every(r => zero(r) && r.includes('+')) ? null : 'אין חיבור עם 0', [
  [/^איזה מהתרגילים/, trueRow], [/התוצאה שווה ל־/, (b, [a], bad) => only(b, c => side(c) === a, bad)],
  [/קיבלה 0/, (b, [a], bad) => expect(b, a, bad)],
])
SKILLS['g2-zero-sub'] = rowsRule(rows => rows.every(r => r.includes('−') && (zero(r) || /(\d+) − \1(?!\d)/.test(r))) ? null : 'אין חיסור של 0 או של מספר מעצמו', [
  [/^איזה מתרגילי החיסור/, trueRow], [/התוצאה היא 0/, (b, _n, bad) => only(b, c => side(c) === 0, bad)],
  [/אף ילד/, (b, [a], bad) => expect(b, a, bad)], [/את כולן/, (b, [, x], bad) => expect(b, x, bad)],
])
SKILLS['g2-commut-add'] = rowsRule(rows => rows.every(r => { const [l, rr] = sides(r); return l.includes('+') && (rr === '?' || rr.includes('+')) }) ? null : 'צריך את אותם מחוברים בשני הצדדים', [
  [/^איזה תרגיל שווה ל־|^באיזה תרגיל התוצאה שווה ל־/, (b, [x, y], bad) => only(b, c => side(c) === x + y && up(numbers(c)).join() === up([x, y]).join(), bad)],
  [/^באיזה תרגיל שני הצדדים/, trueRow],
])
SKILLS['g2-assoc-add'] = rowsRule(rows => rows.every(r => { const n = numbers(sides(r)[0]); return n.length >= 3 && n.some((x, i) => n.some((y, j) => i < j && (x + y) % 10 === 0)) }) ? null : 'צריך שלושה מחוברים, ושניים מהם משלימים לעשרת', [
  [/שני מספרים כדאי|איזה זוג/, (b, _n, bad) => only(b, c => sum(numbers(c)) % 10 === 0, bad)],
  [/פירות/, (b, n, bad) => { need(n.length === 3 && (n[1] + n[2]) % 10 === 0, bad, 'אין שני מספרים שמשלימים לעשרת'); expect(b, sum(n), bad) }],
])
SKILLS['g2-change-sum'] = rowsRule(rows => rows.length === 2 && rows.every(r => sides(r)[0].includes('+') && !r.includes('−')) ? null : 'צריך שני תרגילי חיבור', [[/בכמה|מה קרה|מחליפים את/, change]])
SKILLS['g2-change-diff'] = rowsRule(rows => rows.length === 2 && rows.every(r => sides(r)[0].includes('−') && !r.includes('+')) ? null : 'צריך שני תרגילי חיסור', [[/בכמה|מה קרה|מחליפים את/, change]])

/* ---- כפל וחילוק ---- */
const TABLES = [2, 4, 5, 10]
/* כפל של לוח שמותר בכיתה ב׳: אחד הגורמים 2, 4, 5 או 10 (3 × 4 כן, 3 × 6 לא), או 0 ו־1 */
const inTables = (x, y, bad) => need(TABLES.includes(x) || TABLES.includes(y) || x <= 1 || y <= 1, bad, `כפל מחוץ ללוחות 2, 4, 5 ו־10: ${x} × ${y}`)
const times = (x, y, bad) => { inTables(x, y, bad); return x * y }
const groupsOf = f => { const c = f.counts ?? Array(f.groups).fill(f.each); return { g: c.length, e: c[0], c, total: sum(c), same: c.every(x => x === c[0]) } }
const exprIs = (b, x, y, bad) => only(b, c => c === `${x} × ${y}`, bad)
/* rule: [תבנית בטקסט, (b, מספרים, bad)] — שאלה שאף תבנית לא מכירה נכשלת */
const byRule = table => (b, q, v, bad) => {
  const hit = table.find(([re]) => re.test(b.text))
  if (!hit) return bad(`הכלל לא יודע לפתור את השאלה: ${b.text}`)
  hit[1](b, numbers(b.text), bad)
}
SKILLS['g2-mult-repeat'] = byRule([
  [/^מחברים \d+ פעמים את המספר \d+\. כמה/, (b, [n, t], bad) => expect(b, times(n, t, bad), bad)],
  [/איזה תרגיל כפל מתאים\?$/, (b, [n, t], bad) => { inTables(n, t, bad); exprIs(b, n, t, bad) }],
  [/מחברים את כל הקבוצות/, (b, [t], bad) => { const G = groupsOf(b.figure); need(G.same && G.e === t, bad, 'הקבוצות לא כמו בטקסט'); expect(b, times(G.g, G.e, bad), bad) }],
  [/^כמה פעמים מחברים את/, (b, [t, p], bad) => { need(p % t === 0, bad, 'לא מתחלק'); expect(b, p / t, bad) }],
  [/סבתא נתנה|בכל קופסה/, (b, [t, n], bad) => expect(b, times(t, n, bad), bad)],
  [/זה כמו לחבר/, (b, [n, t], bad) => { inTables(n, t, bad); expect(b, n, bad) }],
  [/איזה תרגיל מתאים ל/, (b, _n, bad) => { const G = groupsOf(b.figure); need(G.same, bad, 'הקבוצות לא שוות'); exprIs(b, G.g, G.e, bad) }],
  [/ואז עוד/, (b, [n, t, c], bad) => expect(b, times(n, t, bad) + c, bad)],
  [/שולחנות/, (b, [t, n], bad) => expect(b, times(t, n, bad), bad)],
  [/פעם אחת יותר/, (b, [t, n], bad) => expect(b, times(n + 1, t, bad), bad)],
  [/מתחילים מ־/, (b, [t, p], bad) => { need(p % t === 0, bad, 'לא מתחלק'); expect(b, p / t, bad) }],
])
const groupsRule = table => (b, q, v, bad) => {
  if (b.figure?.type !== 'groups') return bad('צריך קבוצות')
  const G = groupsOf(b.figure), hit = table.find(([re]) => re.test(b.text))
  if (hit) return hit[1](b, G, bad)
  need(G.same, bad, 'הקבוצות לא שוות')
  expect(b, times(G.g, G.e, bad), bad)
}
SKILLS['g2-mult-groups'] = groupsRule([
  [/כמה קבוצות/, (b, G, bad) => expect(b, G.g, bad)],
  [/באיזה תרגיל כפל/, (b, G, bad) => exprIs(b, G.g, G.e, bad)],
  [/מוסיפים עוד קבוצה/, (b, G, bad) => expect(b, times(G.g + 1, G.e, bad), bad)],
  [/מוציאים קבוצה/, (b, G, bad) => expect(b, times(G.g - 1, G.e, bad), bad)],
  [/עוד 2 קבוצות/, (b, G, bad) => expect(b, 2 * G.e, bad)],
])
const arrayRule = table => (b, q, v, bad) => {
  const f = b.figure, hit = table.find(([re]) => re.test(b.text))
  if (f?.type === 'row' && /באיזה ציור/.test(b.text)) { const [p] = numbers(b.text); return only(b, c => { const m = f.of[LETTERS.indexOf(c)]; return m.rows * m.cols === p }, bad) }
  if (f?.type !== 'array') return bad('צריך שורות וטורים')
  if (hit) return hit[1](b, f, bad)
  expect(b, times(f.rows, f.cols, bad), bad)
}
SKILLS['g2-mult-array'] = arrayRule([
  [/כמה שורות|בכמה שורות/, (b, f, bad) => expect(b, f.rows, bad)],
  [/בכל שורה\?/, (b, f, bad) => expect(b, f.cols, bad)],
  [/תרגיל כפל/, (b, f, bad) => exprIs(b, f.rows, f.cols, bad)],
  [/עוד שורה/, (b, f, bad) => expect(b, times(f.rows + 1, f.cols, bad), bad)],
  [/מוציאים שורה/, (b, f, bad) => expect(b, times(f.rows - 1, f.cols, bad), bad)],
  [/עוד טור/, (b, f, bad) => expect(b, times(f.rows, f.cols, bad) + f.rows, bad)],
])
const jumpRule = table => (b, q, v, bad) => {
  const f = b.figure
  if (f?.type !== 'line' || !f.jumps || f.jumps[0] !== 0) return bad('צריך קפיצות שוות על ישר שמתחילות ב־0')
  const [, t, n] = f.jumps, hit = table.find(([re]) => re.test(b.text))
  if (hit) return hit[1](b, { t, n, land: times(n, t, bad) }, numbers(b.text), bad)
  expect(b, times(n, t, bad), bad)
}
SKILLS['g2-mult-line'] = jumpRule([
  [/כמה קפיצות יש על הישר/, (b, J, _n, bad) => expect(b, J.n, bad)],
  [/כמה גדולה כל קפיצה/, (b, J, _n, bad) => expect(b, J.t, bad)],
  [/איזה תרגיל כפל/, (b, J, _n, bad) => exprIs(b, J.n, J.t, bad)],
  [/עוד צריך כדי להגיע/, (b, J, n, bad) => expect(b, (n.at(-1) - J.land) / J.t, bad)],
  [/מ־0 עד|אחרי כמה קפיצות/, (b, J, n, bad) => { const p = n.find(x => x !== J.t && x % J.t === 0 && x / J.t === J.n) ?? NaN; need(p === J.land, bad, 'הטקסט והקפיצות לא מתאימים'); expect(b, J.n, bad) }],
  [/עוד קפיצה אחת/, (b, J, _n, bad) => expect(b, J.land + J.t, bad)],
  [/אחורה/, (b, J, _n, bad) => expect(b, J.land - J.t, bad)],
])
/* מצבים כפליים: קבוצות שוות (same) מול לא שוות, וסיפורים במילים */
const equalStory = c => /בכל |לכל /.test(c)
SKILLS['g2-mult-spot'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (/סיפור/.test(t)) return only(b, c => equalStory(c) !== /לא מתאים/.test(t), bad)
  if (f?.type === 'row') return only(b, c => groupsOf(f.of[LETTERS.indexOf(c)]).same !== /אי אפשר/.test(t), bad)
  if (f?.type !== 'groups') return bad('צריך קבוצות')
  const G = groupsOf(f), big = Math.max(...G.c), small = Math.min(...G.c)
  if (/איזה תרגיל אפשר/.test(t)) return expect(b, G.same ? 'כפל וחיבור' : 'רק חיבור', bad)
  if (/להוסיף כדי/.test(t)) return expect(b, big - small, bad)
  if (/מעבירים/.test(t)) return expect(b, G.total / G.g, bad)
  if (/לא שוות/.test(t)) { need(!G.same, bad, 'הקבוצות שוות'); return expect(b, G.total, bad) }
  if (/ששונה מהאחרות/.test(t)) return expect(b, G.c.find(x => G.c.filter(y => y === x).length === 1), bad)
  need(G.same, bad, 'הקבוצות לא שוות')
  if (/תרגיל/.test(t)) return exprIs(b, G.g, G.e, bad)
  expect(b, times(G.g, G.e, bad), bad)
}

/* ---- עובדות הכפל: כל שאלה בתחנה היא כפל ב־T ---- */
const tableRule = T => (b, q, v, bad) => {
  const t = b.text, f = b.figure, n = numbers(t), isT = (x, y) => need(x === T || y === T, bad, `זה לא כפל ב־${T}: ${x} × ${y}`)
  if (f?.type === 'math') {
    const rows = mathRows(b), re = new RegExp(`(^| )${T} ×|× ${T}( |$)`)
    need(rows.every(r => re.test(r)), bad, `התרגיל לא בלוח של ${T}: ${rows.join(' | ')}`)
    return only(b, c => typeof c === 'number' && rows.every(r => truth(r.replaceAll('?', c))), bad)
  }
  if (f?.type === 'array') { isT(f.rows, f.cols); return expect(b, f.rows * f.cols, bad) }
  if (f?.type === 'groups') { const G = groupsOf(f); need(G.same, bad, 'הקבוצות לא שוות'); isT(G.g, G.e); return expect(b, G.total, bad) }
  if (f) return bad('השרטוט לא של התחנה')
  if (/איזה תרגיל/.test(t)) return only(b, c => side(c) === n.at(-1) && new RegExp(`× ${T}$`).test(c), bad)
  if (/כפולה של/.test(t)) return only(b, c => typeof c === 'number' && c % T === 0, bad)
  if (/בקפיצות של/.test(t)) { const [a, bb, c, s] = n; need(s === T && bb - a === T && c - bb === T, bad, 'הקפיצות לא שוות'); return expect(b, c + T, bad) }
  if (/^\d+ × \d+ = \d+\. כמה זה/.test(t)) { const [x, y, p, x2, y2] = n; isT(x, y); need(x * y === p, bad, 'התרגיל הכתוב לא נכון'); return expect(b, times(x2, y2, bad), bad) }
  if (/בכמה גדול/.test(t)) { const [x, y, z, w] = n; isT(x, y); isT(z, w); return expect(b, x * y - z * w, bad) }
  if (/ריקים|נשברו/.test(t)) { const [x, y, k] = n; isT(x, y); return expect(b, x * y - k, bad) }
  if (/בכל |לכל /.test(t) && n.length === 2) { isT(n[0], n[1]); return expect(b, n[0] * n[1], bad) }
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}
for (const T of TABLES) SKILLS[`g2-table${T}`] = tableRule(T)

/* ---- חילוק: המחלק או המנה בלוחות 2, 4, 5 ו־10, ותמיד בלי שארית ---- */
const divide = (p, d, bad) => { need(d > 0 && p % d === 0, bad, `${p} לא מתחלק ב־${d}`); inTables(d, p / d, bad); return p / d }
const divRow = r => { const m = r.match(/(\d+) : (\d+)/); return m ? [+m[1], +m[2]] : null }
/* תרגילים בשורות: כל תרגיל נכון, ורק תשובה אחת משלימה את התרגילים הפתוחים */
const solveRows = (b, bad, form) => {
  const rows = mathRows(b), m = form?.(rows)
  if (m) bad(`${m}: ${rows.join(' | ')}`)
  for (const r of rows) {
    if (!r.includes('?') && !truth(r)) bad(`התרגיל הכתוב לא נכון: ${r}`)
    const d = divRow(r.replaceAll('?', '0')), x = r.match(/(\d+) × (\d+)/)
    if (d && !r.includes('?')) divide(d[0], d[1], bad)
    if (x) inTables(+x[1], +x[2], bad)
  }
  const open = rows.filter(r => r.includes('?'))
  if (!open.length) return bad('אין מה לפתור בתרגיל')
  only(b, c => typeof c === 'number' && open.every(r => truth(r.replaceAll('?', c))), bad)
}
/* share: כמה בכל קבוצה (בקבוצות: each). fit: כמה קבוצות (בקבוצות: groups) */
const divStory = (mode, table = []) => (b, q, v, bad) => {
  const t = b.text, f = b.figure, n = numbers(t), hit = table.find(([re]) => re.test(t))
  if (hit) return hit[1](b, n, bad)
  if (f?.type === 'math') return solveRows(b, bad, rows => rows.some(r => r.includes(':')) ? null : 'אין תרגיל חילוק')
  if (f?.type === 'items') { need(n.length === 1, bad, 'צריך מספר אחד בטקסט'); return expect(b, divide(f.count, n[0], bad), bad) }
  if (f?.type === 'groups') {
    const G = groupsOf(f); need(G.same, bad, 'הקבוצות לא שוות'); inTables(G.g, G.e, bad)
    if (n.length) need(n[0] === (mode === 'share' ? G.g : G.e), bad, 'הטקסט והציור לא מתאימים')
    return expect(b, mode === 'share' ? G.e : G.g, bad)
  }
  if (f) return bad('השרטוט לא של התחנה')
  if (/איזה תרגיל מתאים/.test(t)) return only(b, c => c === `${n[0]} : ${n[1]}`, bad)
  need(n.length === 2, bad, `הכלל לא יודע לפתור את השאלה: ${t}`)
  expect(b, divide(n[0], n[1], bad), bad)
}
SKILLS['g2-div-share'] = divStory('share', [
  [/בקופסה \d+ עוגיות ובשקית/, (b, [a, c, d], bad) => expect(b, divide(a + c, d, bad), bad)],
  [/שמים בצד/, (b, [q, k, d], bad) => expect(b, divide(q - k, d, bad), bad)],
  [/אכל \d+/, (b, [k], bad) => { const G = groupsOf(b.figure); need(G.same && b.figure.type === 'groups', bad, 'צריך קבוצות שוות'); expect(b, G.e - k, bad) }],
])
SKILLS['g2-div-fit'] = divStory('fit', [
  [/אוכלים \d+/, (b, [q, k, d], bad) => expect(b, divide(q - k, d, bad), bad)],
  [/נכנס/, (b, [d, p], bad) => expect(b, divide(p, d, bad), bad)],
  [/יוסיפו עוד קבוצה/, (b, _n, bad) => { const G = groupsOf(b.figure); need(G.same, bad, 'הקבוצות לא שוות'); expect(b, G.g + 1, bad) }],
])
const divTable = T => (b, q, v, bad) => {
  const t = b.text, f = b.figure, n = numbers(t), isT = d => need(d === T, bad, `זה לא חילוק ב־${T}: ${d}`)
  if (f?.type === 'math') return solveRows(b, bad, rows => rows.every(r => new RegExp(`: ${T}( |$)`).test(r)) ? null : `התרגיל לא בחילוק ב־${T}`)
  if (f?.type === 'groups') { const G = groupsOf(f); need(G.same, bad, 'הקבוצות לא שוות'); isT(G.e); return expect(b, G.g, bad) }
  if (f) return bad('השרטוט לא של התחנה')
  if (/איזה תרגיל/.test(t)) return only(b, c => side(c) === n.at(-1) && new RegExp(`: ${T}$`).test(c), bad)
  if (/^\d+ : \d+ = \d+, ולכן/.test(t)) { const [p, d, r, x, y] = n; isT(d); isT(y); need(divide(p, d, bad) === r, bad, 'החילוק הכתוב לא נכון'); return expect(b, times(x, y, bad), bad) }
  if (/לחלק ל־\d+ חלקים/.test(t)) { isT(n[0]); return only(b, c => typeof c === 'number' && c % T === 0, bad) }
  if (/^\d+ : \d+ = \d+\. כמה זה/.test(t)) { const [p, d, r, p2, d2] = n; isT(d); isT(d2); need(divide(p, d, bad) === r, bad, 'התרגיל הכתוב לא נכון'); return expect(b, divide(p2, d2, bad), bad) }
  if (/^\d+ × \d+ = \d+\. כמה זה/.test(t)) { const [x, y, p, p2, d] = n; isT(y); isT(d); need(x * y === p, bad, 'התרגיל הכתוב לא נכון'); return expect(b, divide(p2, d, bad), bad) }
  if (/נשברו/.test(t)) { const [qq, k, d] = n; isT(d); return expect(b, divide(qq - k, d, bad), bad) }
  if (/נכנס/.test(t)) { const [d, p] = n; isT(d); return expect(b, divide(p, d, bad), bad) }
  if (/בזוגות/.test(t)) { need(T === 2 && n.length === 1, bad, 'זוגות הם חילוק ב־2'); return expect(b, divide(n[0], 2, bad), bad) }
  need(n.length === 2, bad, `הכלל לא יודע לפתור את השאלה: ${t}`)
  const [p, d] = n; isT(d); expect(b, divide(p, d, bad), bad)
}
for (const T of TABLES) SKILLS[`g2-div${T}`] = divTable(T)
SKILLS['g2-half'] = (b, q, v, bad) => {
  const t = b.text, f = b.figure, n = numbers(t), half = p => { need(p % 2 === 0, bad, `ל־${p} אין חצי שלם`); return p / 2 }
  need(/חצי|חצא/.test(t), bad, 'השאלה לא על חצי')
  if (f?.type === 'math') return solveRows(b, bad, rows => rows.every(r => /: 2( |$)/.test(r)) ? null : 'התרגיל לא חילוק ב־2')
  if (f?.type === 'groups') { const G = groupsOf(f); need(G.same && G.g === 2, bad, 'צריך שתי קבוצות שוות'); return expect(b, /אכלו \d+/.test(t) ? G.e - n[0] : G.e, bad) }
  if (f?.type === 'items') return expect(b, half(f.count), bad)
  if (f) return bad('השרטוט לא של התחנה')
  if (/גדול יותר/.test(t)) { const h = c => half(numbers(c)[0]); return only(b, c => b.choices.every(o => h(o) <= h(c)), bad) }
  if (/הם חצי מ|שהן חצי/.test(t)) return expect(b, 2 * n[0], bad)
  need(n.length === 1, bad, `הכלל לא יודע לפתור את השאלה: ${t}`)
  expect(b, half(n[0]), bad)
}
SKILLS['g2-inverse-mult'] = (b, q, v, bad) => {
  const t = b.text, f = b.figure, n = numbers(t), [p, d, w] = n
  if (f?.type === 'array') {
    inTables(f.rows, f.cols, bad)
    if (/איזה תרגיל חילוק/.test(t)) return only(b, c => truth(c) && c.includes(':') && numbers(c)[0] === f.rows * f.cols && numbers(c)[2] === (/בשורה/.test(t) ? f.cols : f.rows), bad)
    need(n[0] === f.rows * f.cols && n[1] === f.rows, bad, 'הטקסט והציור לא מתאימים'); return expect(b, f.cols, bad)
  }
  if (f?.type === 'math' && /איזה תרגיל חילוק/.test(t)) { const [r] = mathRows(b); need(truth(r), bad, 'תרגיל הכפל לא נכון'); const [x, y, z] = numbers(r); return only(b, c => truth(c) && c.includes(':') && numbers(c)[0] === z && [x, y].includes(numbers(c)[1]), bad) }
  if (f?.type === 'math') return solveRows(b, bad, rows => rows.some(r => r.includes(':')) && rows.some(r => r.includes('×')) ? null : 'צריך כפל וחילוק')
  if (f) return bad('השרטוט לא של התחנה')
  if (/איזה תרגיל חילוק בודק/.test(t)) { need(times(p, d, bad) === w, bad, 'הכפל לא נכון'); return only(b, c => truth(c) && c.includes(':') && numbers(c)[0] === w && [p, d].includes(numbers(c)[1]), bad) }
  if (/איזה תרגיל כפל/.test(t)) { need(divide(p, d, bad) === w, bad, 'החילוק לא נכון'); return only(b, c => truth(c) && c.includes('×') && numbers(c)[2] === p, bad) }
  if (/כי \d+ × \d+ = \?/.test(t)) { need(divide(p, d, bad) === w, bad, 'החילוק לא נכון'); return expect(b, times(w, d, bad), bad) }
  if (/גל פתרה/.test(t)) { need(divide(p, d, bad) === w, bad, 'החילוק לא נכון'); return expect(b, times(n[3], n[4], bad), bad) }
  if (/דן כתב/.test(t)) return expect(b, times(n[3], n[4], bad), bad)
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}

/* ---- תכונות הכפל והחילוק: תרגילים בשורה, ותשובות שהן תרגילים ---- */
/* בתשובות שהן תרגילים: נכון, שווה ל־, התוצאה N, התוצאה לא N. בכמה גדול A מ־B: לפי הערך של שני הצדדים */
const exprChoice = (b, bad) => {
  const t = b.text, m = t.match(/בכמה גדול (.+) מ־(.+)\?$/)
  if (m) return expect(b, side(m[1]) - side(m[2]), bad), true
  if (/כתוב נכון|נכון\?$|שני הצדדים שווים|הסימן נכון/.test(t)) return only(b, truth, bad), true
  const eq = t.match(/(לא )?שווה ל־(.+)\?$/) ?? t.match(/התוצאה (לא )?שווה ל־(.+)\?$/)
  if (eq) return only(b, c => (side(c) === side(eq[2])) !== !!eq[1], bad), true
  const res = t.match(/התוצאה (לא )?(\d+)\?$/)
  if (res) return only(b, c => (side(c) === +res[2]) !== !!res[1], bad), true
  const sol = t.match(/פתרונה (\d+)\?$/)
  if (sol) return only(b, c => truth(c.replace('?', sol[1])), bad), true
  return false
}
const propRule = (form, table = []) => (b, q, v, bad) => {
  const t = b.text, f = b.figure, hit = table.find(([re]) => re.test(t))
  if (hit) return hit[1](b, numbers(t), bad)
  if (f?.type === 'math') {
    if (b.choices.every(c => ['<', '>', '='].includes(c))) { const [r] = mathRows(b); return only(b, c => truth(r.replace(' ? ', ` ${c} `)), bad) }
    return solveRows(b, bad, form)
  }
  if (f) return bad('השרטוט לא של התחנה')
  if (exprChoice(b, bad)) return
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}
const hasRow = re => rows => rows.some(r => re.test(r)) ? null : 'התרגיל לא של התחנה'
const groupsCase = (b, fn, bad) => { if (b.figure?.type !== 'groups') return bad('צריך קבוצות'); const G = groupsOf(b.figure); need(G.same, bad, 'הקבוצות לא שוות'); fn(G) }
SKILLS['g2-zero-mult'] = propRule(hasRow(/(^| )0 ×|× 0( |$)/), [
  [/צלחות/, (b, _n, bad) => groupsCase(b, G => { need(G.e === 0, bad, 'הצלחות לא ריקות'); if (/כמה צלחות/.test(b.text)) expect(b, G.g, bad); else only(b, c => truth(c) && numbers(c)[0] === G.g && c.includes('× 0'), bad) }, bad)],
  [/אין .* בכלל/, (b, n, bad) => expect(b, n.at(-1), bad)],
  [/אמרה ש־/, (b, [x, z, , k], bad) => { need(z === 0, bad, 'אין כפל באפס'); expect(b, x * z + k, bad) }],
])
SKILLS['g2-one-mult'] = propRule(hasRow(/(^| )1 ×|× 1( |$)/), [
  [/צלחת/, (b, _n, bad) => groupsCase(b, G => { need(G.g === 1 || G.e === 1, bad, 'אין כפל ב־1'); if (/איזה תרגיל/.test(b.text)) only(b, c => /×/.test(c) && side(c) === G.total && numbers(c).includes(G.g), bad); else expect(b, G.total, bad) }, bad)],
  [/כדור אחד/, (b, [x], bad) => expect(b, x * 1, bad)],
])
SKILLS['g2-zero-div'] = propRule(hasRow(/(^| )0 : /), [
  [/^0 עוגיות|חילק 0/, (b, n, bad) => { need(n[0] === 0, bad, 'לא מחלקים 0'); expect(b, n.at(-1), bad) }],
])
SKILLS['g2-one-div'] = propRule(rows => rows.some(r => /: 1( |$)/.test(r) || /(\d+) : (\1|\?)( |$)/.test(r) || /\? : 1/.test(r)) ? null : 'אין חילוק ב־1 או במספר עצמו', [
  [/לילד אחד/, (b, [x], bad) => expect(b, divide(x, 1, bad), bad)],
  [/מקבל עוד/, (b, [x, y, k], bad) => expect(b, divide(x, y, bad) + k, bad)],
])
const sameArrays = (f, bad) => { const [x, y] = f.of; need(x.rows === y.cols && x.cols === y.rows, bad, 'הציורים לא הפוכים'); inTables(x.rows, x.cols, bad); return x.rows * x.cols }
SKILLS['g2-commut-mult'] = propRule(rows => rows.every(r => { const [l, rr] = sides(r); return l.includes('×') && rr.includes('×') }) ? null : 'צריך כפל בשני הצדדים', [
  [/בציור ב\?/, (b, _n, bad) => b.figure?.type === 'row' ? expect(b, sameArrays(b.figure, bad), bad) : bad('צריך שני ציורים')],
  [/בכל אחד מהציורים/, (b, _n, bad) => b.figure?.type === 'row' ? expect(b, sameArrays(b.figure, bad), bad) : bad('צריך שני ציורים')],
  [/ציור א גדול/, (b, _n, bad) => { const [x, y] = b.figure.of; expect(b, x.rows * x.cols === y.rows * y.cols ? 'אותו דבר' : '', bad) }],
  [/שהפכו אותו/, (b, _n, bad) => { const f = b.figure; need(f?.type === 'array', bad, 'צריך שורות וטורים'); only(b, c => truth(c) && numbers(c)[0] === f.rows && numbers(c)[1] === f.cols && numbers(c)[2] === f.cols, bad) }],
  [/^\d+ × \d+ = \d+\. כמה זה/, (b, [x, y, p, x2, y2, c = 0], bad) => { need(times(x, y, bad) === p, bad, 'התרגיל הכתוב לא נכון'); need(x * y === x2 * y2, bad, 'הגורמים לא אותם'); expect(b, p + c, bad) }],
  [/הופכים/, (b, [p, x, y], bad) => { need(p % x === 0 && times(x, p / x, bad) === p && y === p / x, bad, 'המערך לא מתאים'); expect(b, p, bad) }],
])
SKILLS['g2-assoc-mult'] = propRule(rows => rows.every(r => (sides(r)[0].match(/×/g) ?? []).length >= 2) ? null : 'צריך שלושה גורמים', [
  [/איזה זוג/, (b, _n, bad) => only(b, c => side(c) === 10, bad)],
  [/שורות של/, (b, n, bad) => expect(b, n.reduce((x, y) => x * y), bad)],
  [/זוגות גרביים/, (b, [x, k], bad) => expect(b, x * 2 * k, bad)],
])
SKILLS['g2-eq-mult'] = propRule(hasRow(/×.*=|=.*×/), [
  [/חשבה על מספר וכפלה/, (b, [x, p], bad) => expect(b, divide(p, x, bad), bad)],
  [/כמה שקיות יש/, (b, [x, p], bad) => expect(b, divide(p, x, bad), bad)],
])
SKILLS['g2-eq-div'] = propRule(hasRow(/:/), [
  [/חשבה על מספר וחילקה/, (b, [x, r], bad) => expect(b, times(x, r, bad), bad)],
  [/בכמה שקיות/, (b, [p, x], bad) => expect(b, divide(p, x, bad), bad)],
])
SKILLS['g2-ineq-mult'] = propRule(rows => rows.every(r => /[<>?]/.test(r) && r.includes('×')) ? null : 'צריך אי־שוויון של כפל', [
  [/גדול מ־\d+\?$/, (b, n, bad) => only(b, c => side(c) > n.at(-1), bad)],
  [/קטן מ־\d+\?$/, (b, n, bad) => only(b, c => side(c) < n.at(-1), bad)],
  [/יותר מ־/, (b, [x, k], bad) => only(b, c => times(c, x, bad) > k, bad)],
  [/כפולה של \d+ נמצאת בין/, (b, [x, lo, hi], bad) => only(b, c => c % x === 0 && c > lo && c < hi, bad)],
  [/לכל היותר/, (b, [k, x], bad) => only(b, c => c * x <= k && (c + 1) * x > k, bad)],
])
/* אומדן בכפל ובחילוק: מעגלים לעשרת את המספר שאינו גורם קטן או עגול */
SKILLS['g2-est-mult'] = (b, q, v, bad) => {
  const t = b.text
  need(/בערך|קרוב/.test(t), bad, 'שאלת אומדן צריכה ״בערך״ או ״קרוב״')
  let n = numbers(t)
  if (/קרוב יותר ל־/.test(t)) n = n.slice(0, 2)
  need(n.length === 2, bad, `הכלל לא יודע לפתור את השאלה: ${t}`)
  const big = n.find(x => x >= 9 && x % 10 !== 0), small = n.find(x => x !== big)
  need(big !== undefined && big % 10 !== 5, bad, `אין מה לעגל: ${n.join(', ')}`)
  const r = near10(big)
  if (/:|מחלקים|מסדרים/.test(t)) return expect(b, divide(r, small, bad), bad)
  expect(b, times(r, small, bad), bad)
}

/* ---- מצולעים: מספר הצלעות לפי סוג הצורה, וחלקים אחרי חיתוך ---- */
const isFig = c => !!c && typeof c === 'object'
const SIDES = { square: 4, rect: 4, parallelogram: 4, rhombus: 4, trapezoid: 4, kite: 4, quad: 4, arrow: 4, pentagon: 5, hexagon: 6, octagon: 8 }
const sidesOf = f => f?.kind?.startsWith('tri-') ? 3 : SIDES[f?.kind] ?? 0   // 0: עיגול, קו עקום, צורה פתוחה
/* חיתוך מקודקוד a לקודקוד b (1.5 הוא אמצע הצלע הראשונה): בכל חלק שתי הנקודות של החיתוך והקודקודים שביניהן */
const pieces = f => { const n = sidesOf(f), [a, b] = f.cut, e1 = b > a ? b : b + n, e2 = a > b ? a : a + n; return [1 + Math.ceil(e1) - Math.floor(a), 1 + Math.ceil(e2) - Math.floor(b)] }
const NAMES = { 3: 'משולש', 4: 'מרובע', 5: 'מחומש', 6: 'משושה', 8: 'מתומן' }
const PLURAL = { 3: 'משולשים', 4: 'מרובעים' }
const sameSet = (x, y) => up(x).join() === up(y).join()
SKILLS['g2-polygon'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (b.choices.every(isFig)) {
    const m = numbers(t)[0]
    if (/לא מצולע/.test(t)) return only(b, c => !sidesOf(c), bad)
    if (/הכי הרבה/.test(t)) return only(b, c => b.choices.every(o => sidesOf(o) <= sidesOf(c)), bad)
    if (m) return only(b, c => sidesOf(c) === m, bad)
    return only(b, c => sidesOf(c) > 0, bad)
  }
  if (f?.type === 'row') { const [x, y] = f.of.map(sidesOf); return expect(b, /יותר/.test(t) ? x - y : x + y, bad) }
  if (f?.type !== 'shape') return bad('צריך צורה')
  if (/למה/.test(t)) { need(!sidesOf(f), bad, 'הצורה היא מצולע'); return expect(b, b.choices.find(c => f.kind === 'open' ? /לא סגור/.test(c) : /עקום/.test(c)), bad) }
  need(sidesOf(f) > 0, bad, 'הצורה לא מצולע'); expect(b, sidesOf(f), bad)
}
SKILLS['g2-poly-split'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (b.choices.every(isFig)) { const want = /משולשים/.test(t) ? [3, 3] : [4, 4]; return only(b, c => sameSet(pieces(c), want), bad) }
  if (f?.type !== 'shape' || !f.cut) return bad('צריך צורה עם קו חיתוך')
  const [x, y] = pieces(f)
  if (/אילו צורות|מה מתקבל/.test(t)) {
    const say = x === y ? (x === 4 && f.kind === 'square' && f.cut[0] % 1 ? 'שני מלבנים' : `שני ${PLURAL[x]}`) : `${NAMES[Math.min(x, y)]} ו${NAMES[Math.max(x, y)]}`
    return expect(b, say, bad)
  }
  if (/יחד/.test(t)) return expect(b, x + y, bad)
  if (/יותר צלעות/.test(t)) return expect(b, Math.max(x, y), bad)
  need(x === y, bad, 'לחלקים מספר שונה של צלעות'); expect(b, x, bad)
}
SKILLS['g2-poly-join'] = (b, q, v, bad) => {
  const f = b.figure
  if (f?.type !== 'row' || !b.choices.every(isFig)) return bad('צריך שני חלקים, והצורות בתשובות')
  const have = f.of.map(sidesOf)
  need(have.every(Boolean), bad, 'חלק שאינו מצולע')
  only(b, c => c.cut && sameSet(pieces(c), have), bad)
}

/* ---- מדידות אורך: סרגל עם קטעים (התחלה וסוף), וקווים שבורים ---- */
const segsOf = f => { const s = []; for (let i = 0; i < f.segs.length; i += 2) s.push({ start: f.segs[i], end: f.segs[i + 1], len: Math.round((f.segs[i + 1] - f.segs[i]) * 100) / 100 }); return s }
const middle = xs => up(xs)[1]
/* שאלה שהתשובות בה אותיות: התנאי על הקטע הנכון */
const segLetter = (b, S, bad) => {
  const t = b.text, n = numbers(t), lens = S.map(s => s.len), fit = test => only(b, c => test(S[LETTERS.indexOf(c)]), bad)
  if (/הכי ארוך|יהיה אחרון/.test(t)) return fit(s => s.len === Math.max(...lens))
  if (/הכי קצר/.test(t)) return fit(s => s.len === Math.min(...lens))
  if (/האמצעי/.test(t)) return fit(s => s.len === middle(lens))
  if (/קצר ב־/.test(t)) return fit(s => s.len === n[1] - n[0])
  if (/ארוך ב־/.test(t)) return fit(s => s.len === n[1] + n[0])
  if (/בין \d+ ל־/.test(t)) return fit(s => s.len > n[0] && s.len < n[1])
  if (/קצת יותר מ־/.test(t)) return fit(s => s.len > n[0] && s.len < n[0] + 0.5)
  if (/ארוך יותר מ־/.test(t)) return fit(s => s.len > n[0])
  if (/מתחיל ב־/.test(t)) return fit(s => s.len === n[0] && s.start === n[1])
  fit(s => s.len === n[0])
}
const rulerRule = table => (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (f?.type !== 'ruler') { const hit = table.find(([re]) => re.test(t)); return hit ? hit[1](b, null, n, bad) : bad('צריך סרגל') }
  const S = segsOf(f)
  if (b.choices.every(c => LETTERS.includes(c))) return segLetter(b, S, bad)
  if (/^סדרו/.test(t)) { const order = S.map((s, i) => [s.len, LETTERS[i]]).sort((x, y) => x[0] - y[0]).map(x => x[1]); if (/מהארוך/.test(t)) order.reverse(); return expect(b, order.join(', '), bad) }
  const hit = table.find(([re]) => re.test(t))
  if (hit) return hit[1](b, S, n, bad)
  need(S.length === 1, bad, 'יש כמה קטעים, ולא ברור על איזה שואלים'); expect(b, S[0].len, bad)
}
const whole = l => l - l % 1
SKILLS['g2-len-cm'] = rulerRule([
  [/נגמר הקטע/, (b, S, _n, bad) => expect(b, S[0].end, bad)],
  [/הארוך מבין השניים/, (b, S, _n, bad) => expect(b, Math.max(...S.map(s => s.len)), bad)],
  [/ארוך מקטע ב|ארוך הקטע הארוך מהקצר/, (b, S, _n, bad) => expect(b, Math.max(...S.map(s => s.len)) - Math.min(...S.map(s => s.len)), bad)],
  [/יחד/, (b, S, _n, bad) => expect(b, S[0].len + S[1].len, bad)],
  [/חסרים לקטע/, (b, S, [m], bad) => expect(b, m - S[0].len, bad)],
])
SKILLS['g2-len-draw'] = rulerRule([
  [/ארוך ב־\d+ ס״מ\. באיזה|שיהיה ארוך ב־/, (b, S, [d], bad) => expect(b, S[0].end + d, bad)],
  [/באיזה מספר יעצור/, (b, S, [x], bad) => expect(b, x, bad)],
  [/איפה עוצרים|עד איזה מספר/, (b, S, n, bad) => { const [s, x] = /איפה עוצרים/.test(b.text) ? n : [n[1], n[0]]; need(S[0].start === s, bad, 'הקו לא מתחיל במקום שבטקסט'); expect(b, s + x, bad) }],
  [/כמה ס״מ שרטטה/, (b, S, [s, e], bad) => { need(S[0].start === s && S[0].end === e, bad, 'הטקסט והקטע לא מתאימים'); expect(b, e - s, bad) }],
  [/כמה ס״מ חסרים/, (b, S, n, bad) => expect(b, n.at(-1) - S[0].len, bad)],
  [/ומיד אחריו/, (b, S, [x, y], bad) => expect(b, x + y, bad)],
])
SKILLS['g2-len-about'] = rulerRule([
  [/יחד/, (b, S, _n, bad) => expect(b, Math.round(S[0].len) + Math.round(S[1].len), bad)],
  [/בין אילו|בין כמה/, (b, S, _n, bad) => { const l = whole(S[0].len); need(S[0].len % 1 !== 0, bad, 'הקטע נגמר על שנתה'); expect(b, `בין ${l} ל־${l + 1}`, bad) }],
  [/האם הקטע ארוך מ־/, (b, S, [x], bad) => expect(b, S[0].len > x ? 'כן, קצת יותר' : S[0].len < x ? 'לא, קצת פחות' : `בדיוק ${x} ס״מ`, bad)],
  [/האם הקטע קצר מ־/, (b, S, [x], bad) => expect(b, S[0].len < x ? 'כן, קצת פחות' : S[0].len > x ? 'לא, קצת יותר' : `בדיוק ${x} ס״מ`, bad)],
  [/בערך|קצת|הכי קרוב/, (b, S, _n, bad) => { need(S[0].len % 1 !== 0, bad, 'הקטע נגמר על שנתה'); expect(b, Math.round(S[0].len), bad) }],
])
const LONG = /חדר|מגרש|בניין|אוטובוס|בריכה|דלת/
SKILLS['g2-len-meter'] = (b, q, v, bad) => {
  const t = b.text, n = numbers(t)
  if (/מה מודדים במטרים|למדידה במטרים/.test(t)) return only(b, c => LONG.test(c), bad)
  if (/מה מודדים בסנטימטרים/.test(t)) return only(b, c => !LONG.test(c), bad)
  if (/איזו יחידה/.test(t)) return expect(b, LONG.test(t) ? 'מטרים' : 'סנטימטרים', bad)
  if (/גובה של דלת/.test(t)) return expect(b, '2 מטרים', bad)
  if (/שולחן/.test(t)) return expect(b, 'קצת יותר ממטר', bad)
  if (/סנטימטרים יש במטר/.test(t)) return expect(b, 100, bad)
  if (/שתי קפיצות/.test(t)) return expect(b, 2 * n[0], bad)
  if (/יחד/.test(t)) return expect(b, n[0] + n[1], bad)
  if (/נשארו|גדול מ/.test(t)) return expect(b, n[0] - n[1], bad)
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}
SKILLS['g2-len-order'] = rulerRule([
  [/הכי ארוך\?$/, (b, S, _n, bad) => expect(b, Math.max(...S.map(s => s.len)), bad)],
  [/הכי קצר\?$/, (b, S, _n, bad) => expect(b, Math.min(...S.map(s => s.len)), bad)],
  [/הארוך ארוך מהקצר/, (b, S, _n, bad) => expect(b, Math.max(...S.map(s => s.len)) - Math.min(...S.map(s => s.len)), bad)],
  [/הקצר מבין/, (b, S, [s], bad) => expect(b, Math.min(...S.filter(x => x.start === s).map(x => x.len)), bad)],
])
/* קו שבור: צלעות כתובות (או משבצות), ו־hide הן צלעות עם ? שמשלימים מהאורך שבטקסט */
const brokenRule = table => (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t), hit = table.find(([re]) => re.test(t))
  if (f?.type === 'row') { const all = f.of.map(p => sum(p.sides)); return expect(b, all[LETTERS.indexOf(t.match(/קו ([אב])\?/)?.[1])], bad) }
  if (f?.type !== 'path') return bad('צריך קו שבור')
  const s = f.sides, total = sum(s)
  if (f.hide) { const known = sum(s.filter((_, i) => !f.hide.includes(i + 1))), [all] = n; need((all - known) % f.hide.length === 0, bad, 'החלקים החסרים לא שווים'); return expect(b, (all - known) / f.hide.length, bad) }
  if (hit) return hit[1](b, s, n, bad)
  expect(b, total, bad)
}
SKILLS['g2-broken-measure'] = brokenRule([
  [/כמה קטעים/, (b, s, _n, bad) => expect(b, s.length, bad)],
  [/הראשון בקו/, (b, s, _n, bad) => expect(b, s[0], bad)],
  [/הארוך מהקצר/, (b, s, _n, bad) => expect(b, Math.max(...s) - Math.min(...s), bad)],
  [/חסרים לקו/, (b, s, [m], bad) => expect(b, m - sum(s), bad)],
  [/האחרון/, (b, s, _n, bad) => expect(b, s.at(-1), bad)],
  [/עוד קטע של/, (b, s, [e], bad) => expect(b, sum(s) + e, bad)],
  [/הראשונים/, (b, s, _n, bad) => expect(b, s[0] + s[1], bad)],
  [/טעתה/, (b, s, [e], bad) => expect(b, e - sum(s), bad)],
])
SKILLS['g2-broken-total'] = brokenRule([
  [/הארוך מהקטע הקצר/, (b, s, _n, bad) => expect(b, Math.max(...s) - Math.min(...s), bad)],
  [/מהקו הישר/, (b, s, [x], bad) => expect(b, sum(s) - x, bad)],
  [/עוד קטע של/, (b, s, [e], bad) => expect(b, sum(s) + e, bad)],
  [/וחזרה לאורך הקטע האחרון/, (b, s, _n, bad) => expect(b, sum(s) + s.at(-1), bad)],
])

/* ---- משולשים: כמה צלעות שוות (לפי האורכים, או לפי סוג הצורה), וקווי סימטרייה ---- */
const EQUAL = { 'tri-equal': 3, 'tri-iso': 2, 'tri-right-iso': 2, 'tri-scalene': 0, 'tri-right': 0 }
const eqOf = f => { if (f.type === 'poly') { const [x, y, z] = f.sides; return x === y && y === z ? 3 : x === y || y === z || x === z ? 2 : 0 } return EQUAL[f.kind] ?? -1 }
const TRI = { 3: 'שווה־צלעות', 2: 'שווה־שוקיים', 0: 'שונה־צלעות' }, NAMES_N = { 3: 'שלוש', 4: 'ארבע' }
const FOLDS = { 'tri-equal': 3, 'tri-iso': 1, 'tri-right-iso': 1 }
const MIRRORS = { 'tri-equal': ['1,2.5', '2,3.5', '1.5,3'], 'tri-iso': ['2,3.5'], 'tri-right-iso': ['2,3.5'] }
const mirrorOf = f => (MIRRORS[f.kind] ?? []).includes(up(f.fold).join())
const typeIn = t => { for (const e of [3, 2, 0]) if (t.includes(TRI[e])) return e; return null }
const triRule = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (b.choices.every(isFig)) {
    if (/^איזו צורה היא משולש\?|כשהוא מסובב/.test(t)) return only(b, c => sidesOf(c) === 3, bad)
    if (/לא משולש/.test(t)) return only(b, c => sidesOf(c) !== 3, bad)
    if (/שלושה קודקודים|הכי מעט צלעות/.test(t)) return only(b, c => sidesOf(c) === 3 && b.choices.every(o => !sidesOf(o) || sidesOf(o) >= 3), bad)
    if (/לא שווה־שוקיים/.test(t)) return only(b, c => eqOf(c) === 0, bad)
    const e = /ולא שווה־צלעות/.test(t) ? 2 : typeIn(t)
    if (/הקצרה בו/.test(t)) return only(b, c => eqOf(c) === e && Math.min(...c.sides) === n[0], bad)
    return only(b, c => eqOf(c) === e, bad)
  }
  if (f?.type === 'row') {
    if (/כמה משולשים יש/.test(t)) return expect(b, f.of.filter(x => sidesOf(x) === 3).length, bad)
    if (/בלי הריבוע/.test(t)) return expect(b, sum(f.of.filter(x => sidesOf(x) === 3).map(sidesOf)), bad)
    if (/קודקודים/.test(t)) return expect(b, sum(f.of.map(sidesOf)), bad)
    const e = typeIn(t.replace('שווי־צלעות', 'שווה־צלעות'))
    if (/כמה מהמשולשים|כמה משולשים/.test(t)) return expect(b, f.of.filter(x => eqOf(x) === e).length, bad)
    if (/צלעות שוות/.test(t)) return expect(b, sum(f.of.map(eqOf)), bad)
    return expect(b, f.of[0].sides[0] - f.of[1].sides[0], bad)
  }
  if (f?.type === 'shape' && b.choices.every(c => typeof c === 'string') && !/סוג|נקרא|שם/.test(t)) return expect(b, b.choices.find(c => !sidesOf(f) ? (f.kind === 'open' ? /לא סגורה/ : /עקומה/).test(c) : new RegExp(`${NAMES_N[sidesOf(f)]} צלעות`).test(c)), bad)
  if (f?.type === 'shape') return /סוג|נקרא|שם/.test(t) ? expect(b, TRI[eqOf(f)], bad) : expect(b, sidesOf(f), bad)
  if (f?.type !== 'poly') return bad('צריך משולש')
  const s = f.sides, e = eqOf(f)
  need(s.length === 3 && s.every(x => x < sum(s) - x), bad, 'האורכים לא סוגרים משולש')
  if (/שווה־צלעות הוא גם/.test(t)) return expect(b, 'כן יש בו שתי צלעות שוות', bad)
  if (/סכום הצלעות גדול מצלע/.test(t)) return expect(b, sum(s) - s[0], bad)
  if (/הארוכה ביותר/.test(t)) return expect(b, Math.max(...s), bad)
  if (/הקצרה ביותר/.test(t)) return expect(b, Math.min(...s), bad)
  if (/האמצעית/.test(t)) return expect(b, middle(s), bad)
  if (/נכון על הצלעות|איך הצלעות|לומר על אורכי/.test(t)) return expect(b, e === 3 ? 'כל הצלעות שוות' : e === 2 ? 'רק שתי צלעות שוות' : 'אין צלעות שוות', bad)
  if (b.choices.length && b.choices.every(c => Object.values(TRI).includes(c))) return expect(b, TRI[e], bad)
  if (/כמה צלעות שוות יש במשולש שונה/.test(t)) return expect(b, e === 0 ? 'אף צלע' : '', bad)
  if (f.hide) {
    const known = s.filter((_, i) => !f.hide.includes(i + 1)), type = typeIn(t)
    if (/סכום/.test(t)) { const rest = n[0] - sum(known); if (f.hide.length === 1) return expect(b, rest, bad); need(type === 3, bad, 'לא ברור כמה כל צלע'); return expect(b, rest / f.hide.length, bad) }
    if (n.length) return expect(b, n[0], bad)
    return expect(b, s[0], bad)
  }
  if (/סכום כל הצלעות/.test(t)) return expect(b, sum(s), bad)
  if (/שניהם/.test(t)) return expect(b, 2 * sum(s), bad)
  if (/הארוכה מהקצרה/.test(t)) return expect(b, Math.max(...s) - Math.min(...s), bad)
  if (/הקצרות יחד/.test(t)) return expect(b, sum(s) - Math.max(...s), bad)
  if (/השוק ארוכה מהבסיס/.test(t)) return expect(b, s[0] - s[2], bad)
  if (/באורכים שונים/.test(t)) return expect(b, e === 0 ? 3 : e === 2 ? 2 : 1, bad)
  if (/שוות|באותו אורך/.test(t)) return expect(b, e, bad)
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}
for (const s of ['g2-triangle', 'g2-tri-equal', 'g2-tri-iso', 'g2-tri-scalene', 'g2-tri-sort']) SKILLS[s] = triRule
SKILLS['g2-tri-sym'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (b.choices.every(isFig)) {
    if (/לא מחלק/.test(t)) return only(b, c => c.fold && !mirrorOf(c), bad)
    if (/הקו המקווקו/.test(t)) return only(b, c => c.fold && mirrorOf(c), bad)
    const k = /שלושה/.test(t) ? 3 : /אין אף/.test(t) ? 0 : 1
    return only(b, c => (FOLDS[c.kind] ?? 0) === k, bad)
  }
  if (f?.type === 'row') { const [x, y] = f.of.map(c => FOLDS[c.kind] ?? 0); return expect(b, /יותר/.test(t) ? x - y : x + y, bad) }
  if (f?.type !== 'shape') return bad('צריך משולש')
  if (f.fold) { const m = mirrorOf(f); return expect(b, b.choices.find(c => m ? /^(זה קו|החלקים זהים|הם נופלים)/.test(c) : /שונים|לא נופלים/.test(c)), bad) }
  const k = FOLDS[f.kind] ?? 0
  if (b.choices.every(c => typeof c === 'number')) return expect(b, k, bad)
  expect(b, b.choices.find(c => (k === 0 ? /אין/ : k === 1 ? /אחד/ : /שלושה/).test(c)), bad)
}

/* ---- זווית ישרה: מעלות בזווית, זוויות ישרות לפי סוג הצורה, ועצמים במילים ---- */
const RIGHTS = { square: 4, rect: 4, kite: 1, 'tri-right': 1, 'tri-right-iso': 1 }
const rightsOf = f => f.type === 'angle' ? +(f.deg === 90) : RIGHTS[f.kind] ?? 0
const CORNER1 = { square: 90, rect: 90, parallelogram: 120, trapezoid: 115, rhombus: 60 }   // הפינה ש־part: corner מסמן
const cmp = deg => deg === 90 ? 0 : deg < 90 ? 1 : 2
SKILLS['g2-right'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (b.choices.every(isFig)) { const want = /קטנה/.test(t) ? 1 : /גדולה/.test(t) ? 2 : 0; return only(b, c => cmp(c.deg) === want, bad) }
  if (f?.type === 'row') { const r = f.of.filter(x => x.deg === 90).length; return expect(b, /אינן/.test(t) ? f.of.length - r : r, bad) }
  if (f?.type !== 'angle') return bad('צריך זווית')
  expect(b, b.choices.find(c => [/^(היא )?ישרה$/, /^קטנה/, /^גדולה/][cmp(f.deg)].test(c)), bad)
}
SKILLS['g2-right-poly'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (b.choices.every(isFig)) {
    if (/הכי הרבה/.test(t)) return only(b, c => b.choices.every(o => rightsOf(o) <= rightsOf(c)), bad)
    const want = /אין אף/.test(t) ? 0 : /אחת/.test(t) ? 1 : numbers(t)[0] ?? 1
    return only(b, c => rightsOf(c) === want, bad)
  }
  if (f?.type === 'row') { const r = f.of.map(rightsOf); return expect(b, /יותר/.test(t) ? r[0] - r[1] : sum(r), bad) }
  if (f?.type !== 'shape') return bad('צריך צורה')
  if (f.part === 'corner') return expect(b, b.choices.find(c => [/^(היא )?ישרה$/, /^קטנה/, /^גדולה/][cmp(CORNER1[f.kind])].test(c)), bad)
  if (/אינן/.test(t)) return expect(b, sidesOf(f) - rightsOf(f), bad)
  expect(b, rightsOf(f), bad)
}
const RIGHT_THINGS = /ספר|שולחן|דלת|חלון|מחברת|קיר|דף/, SHARP = /פיצה|ליצן|עיפרון/, WIDE = /מניפה/
const HANDS = { אחת: 1, שתיים: 2, שלוש: 3, ארבע: 4, חמש: 5, שבע: 7, שמונה: 8, תשע: 9, עשר: 10 }
SKILLS['g2-right-life'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (f?.type === 'angle') return only(b, c => (f.deg === 90 ? RIGHT_THINGS : f.deg < 90 ? SHARP : WIDE).test(c), bad)
  if (f) return bad('השרטוט לא של התחנה')
  if (/באיזה דבר יש זווית ישרה/.test(t)) return only(b, c => RIGHT_THINGS.test(c), bad)
  if (/באיזה דבר אין/.test(t)) return only(b, c => !RIGHT_THINGS.test(c), bad)
  const hour = Object.keys(HANDS).find(w => t.includes(`בשעה ${w} `))
  if (hour) { const h = HANDS[hour], deg = Math.min(h, 12 - h) * 30; return expect(b, ['ישרה', 'קטנה מישרה', 'גדולה מישרה'][cmp(deg)], bad) }
  if (/בשתי מחברות/.test(t)) return expect(b, 8, bad)
  if (/בדף של מחברת/.test(t)) return expect(b, 4, bad)
  if (/בתקרה/.test(t)) return expect(b, 2 * n[0], bad)
  if (/לכל חלון/.test(t)) return expect(b, n[0] * n[1], bad)
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}

/* ---- היקף: צלעות המלבן (w, h, h ו־w בסדר 1 למעלה, 2 ימין, 3 למטה, 4 שמאל) או של המצולע, ו־hide ---- */
const perSides = f => f.type === 'rect' ? [f.w, f.h, f.w, f.h] : f.sides
const perRule = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (f?.type === 'row') return expect(b, sum(f.of.map(x => sum(perSides(x)))), bad)
  if (!['rect', 'poly'].includes(f?.type)) return bad('צריך מלבן או מצולע')
  const s = perSides(f), p = sum(s), hide = f.hide ?? [], seen = s.filter((_, i) => !hide.includes(i + 1))
  if (b.choices.some(c => /×/.test(c))) return only(b, c => side(c) === p && c.includes('×'), bad)
  if (hide.length) {
    const h = hide.map(i => s[i - 1])
    if ((/היקף.* \d+ /.test(t) || /באורך \d+ .*מקיפה/.test(t)) && !/^רוצים/.test(t)) {
      if (/שתי צלעות יחד/.test(t)) return expect(b, 2 * n[0] / s.length, bad)
      need(h.every(x => x === h[0]), bad, 'הצלעות החסרות לא שוות'); const given = n.find(x => x > Math.max(...seen, 0)) ?? n[0]; return expect(b, (given - sum(seen)) / hide.length, bad) }
    const known = f.type === 'rect' || /שוות|שווה|ריבוע|שוקיים|נגדיות/.test(t)
    need(known, bad, 'אין דרך לדעת את הצלע החסרה'); need(h.every(x => seen.includes(x) || n.includes(x)), bad, 'הצלע החסרה לא שווה לאף צלע שרואים')
    if (/סימן השאלה ארוכה מהצלע הקצרה/.test(t)) return expect(b, h[0] - Math.min(...s), bad)
    if (/מה אורך הצלע עם סימן השאלה/.test(t)) return expect(b, h[0], bad)
    if (/סימני השאלה/.test(t)) return expect(b, sum(h), bad)
    return expect(b, p, bad)
  }
  if (/פעמיים/.test(t)) return expect(b, 2 * p, bad)
  if (/חסרים להיקף/.test(t)) return expect(b, n[0] - p, bad)
  if (/הצלע הארוכה ארוכה מהקצרה/.test(t)) return expect(b, Math.max(...s) - Math.min(...s), bad)
  if (/הצלע הארוכה/.test(t)) return expect(b, Math.max(...s), bad)
  if (/שנפגשות בפינה/.test(t)) return expect(b, s[0] + s[1], bad)
  if (/גדול יותר/.test(t)) return expect(b, p - 4 * n[0], bad)
  expect(b, p, bad)
}
for (const s of ['g2-per-measure', 'g2-per-equal', 'g2-per-missing', 'g2-per-side']) SKILLS[s] = perRule

/* ---- גופים: פאות, קודקודים ומקצועות לפי סוג הגוף (מנסרה עם בסיס של n: n+2, 2n, 3n; פירמידה: n+1, n+1, 2n) ---- */
const solidOf = f => {
  const k = f.kind, m = k.match(/^(prism|pyramid)(\d)$/), n = k === 'cube' || k === 'box' ? 4 : k === 'pyramid-lean' ? 4 : m ? +m[2] : 0
  if (['cylinder', 'cone', 'ball'].includes(k)) return { round: 1, corners: k === 'cone' ? 1 : 0, bases: k === 'cylinder' ? 2 : k === 'cone' ? 1 : 0, name: { cylinder: 'גליל', cone: 'חרוט', ball: 'כדור' }[k] }
  const prism = k === 'cube' || k === 'box' || k.startsWith('prism')
  const cube = k === 'cube' || (k === 'box' && f.w === f.h && f.h === f.d)
  return prism ? { prism: 1, n, faces: n + 2, corners: 2 * n, edges: 3 * n, bases: 2, side: n === 4 && cube ? 'ריבוע' : 'מלבן', name: cube ? 'קובייה' : k === 'box' ? 'תיבה' : 'מנסרה' }
    : { prism: 0, n, faces: n + 1, corners: n + 1, edges: 2 * n, bases: 1, side: 'משולש', name: 'פירמידה' }
}
const BASE = { 3: 'משולש', 4: 'ריבוע', 5: 'מחומש', 6: 'משושה' }
const WORD_N = { שש: 6, חמש: 5, ארבעה: 4, שישה: 6 }
const countOf = (t, o) => /מקצוע/.test(t) ? o.edges : /קודקוד/.test(t) ? o.corners : /בסיס/.test(t) ? o.bases : o.faces
SKILLS['g2-box'] = SKILLS['g2-prism'] = SKILLS['g2-pyramid'] = SKILLS['g2-round'] = SKILLS['g2-faces'] = SKILLS['g2-edges'] = SKILLS['g2-vertices'] = SKILLS['g2-bases'] = SKILLS['g2-solids-sort'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)[0] ?? WORD_N[Object.keys(WORD_N).find(w => t.includes(` ${w} `))]
  if (b.choices.every(isFig)) {
    const O = c => solidOf(c), fit = test => only(b, c => test(O(c)), bad)
    if (/לא תיבה וגם לא קובייה/.test(t)) return fit(o => !['תיבה', 'קובייה'].includes(o.name))
    if (/תיבה, ולא קובייה/.test(t)) return fit(o => o.name === 'תיבה')
    if (/קובייה\?/.test(t)) return fit(o => o.name === 'קובייה')
    if (/מנסרה\?|המנסרות/.test(t)) return fit(o => o.prism === 1)
    if (/פירמידה( שאינה|\?)/.test(t) || /מהגופים פירמידה/.test(t)) return fit(o => o.prism === 0)
    for (const [w, name] of [['גליל', 'גליל'], ['חרוט', 'חרוט'], ['כדור', 'כדור']]) if (t.includes(`הוא ${w}`)) return fit(o => o.name === name)
    if (/להתגלגל/.test(t)) return fit(o => o.round)
    if (/אין אף פאה שטוחה|אין קודקודים|בלי אף קודקוד/.test(t)) return fit(o => o.round && o.corners === 0 && o.bases === 0)
    if (/קודקוד אחד/.test(t)) return fit(o => o.corners === 1)
    if (/יותר קודקודים מפאות/.test(t)) return fit(o => !o.round && o.corners > o.faces)
    const base = Object.entries(BASE).find(([, w]) => t.includes(`בסיס ${w}`) || t.includes(`בסיסה ${w}`) || t.includes(`הבסיס הוא ${w}`) || t.includes(`הבסיס ${w}`))
    if (base) return fit(o => o.n === +base[0])
    if (/הכי הרבה/.test(t)) return only(b, c => b.choices.every(o => (O(o).faces ?? 0) <= O(c).faces), bad)
    if (/הכי מעט/.test(t)) return only(b, c => b.choices.every(o => (O(o).edges ?? 99) >= O(c).edges), bad)
    return fit(o => !o.round && countOf(t, o) === n)
  }
  if (f?.type === 'row') {
    const S = f.of.map(solidOf)
    if (b.choices.every(c => typeof c === 'string')) return expect(b, /דומה בין החרוט/.test(t) ? 'לשניהם קודקוד למעלה' : /מה דומה/.test(t) ? 'לשתיהן שש פאות' : 'בקובייה כל הפאות ריבועים', bad)
    if (/יותר/.test(t)) return expect(b, Math.abs(countOf(t, S[0]) - countOf(t, S[1])), bad)
    if (/עגולים|להתגלגל/.test(t)) return expect(b, S.filter(o => o.round).length, bad)
    if (/מנסרות/.test(t)) return expect(b, S.filter(o => o.prism === 1).length, bad)
    if (/פירמידות יש|כמו פירמידה/.test(t)) return expect(b, S.filter(o => o.prism === 0).length, bad)
    if (/רק פאות שטוחות/.test(t)) return expect(b, S.filter(o => !o.round).length, bad)
    if (/שני בסיסים/.test(t)) return expect(b, S.filter(o => o.bases === 2).length, bad)
    if (/לכמה מהגופים יש קודקודים/.test(t)) return expect(b, S.filter(o => o.corners > 0).length, bad)
    return expect(b, sum(S.map(o => countOf(t, o))), bad)
  }
  if (f?.type !== 'solid') return bad('צריך גוף')
  const o = solidOf(f)
  if (b.choices.every(c => typeof c === 'string')) {
    if (b.choices.includes(o.name) && !/צורת|צורה/.test(t)) return expect(b, o.name, bad)
    if (/קודקוד/.test(t)) return expect(b, b.choices.find(c => o.corners === 0 ? /^אין/.test(c) : o.corners === 1 ? /אחד/.test(c) : /שניים/.test(c)), bad)
    if (/כמה בסיסים/.test(t)) return expect(b, o.bases === 1 ? 'בסיס אחד' : 'שני בסיסים', bad)
    if (/בסיס/.test(t)) return expect(b, o.round ? 'עיגול' : BASE[o.n], bad)
    return expect(b, o.side, bad)
  }
  need(!o.round || /בסיסים/.test(t), bad, 'לא סופרים פאות בגוף עגול')
  if (/שתי (תיבות|קוביות)/.test(t)) return expect(b, 2 * countOf(t, o), bad)
  if (/משולשות|משולשים/.test(t)) return expect(b, o.prism ? 2 : o.n === 3 ? 4 : o.faces - 1, bad)
  if (/מלבניות/.test(t)) return expect(b, o.n, bad)
  if (/צלעות יש לבסיס/.test(t)) return expect(b, o.n, bad)
  expect(b, countOf(t, o), bad)
}

/* ---- נפחים ומבנים מקוביות ---- */
const volOf = f => f.w * f.h * f.d
SKILLS['g2-vol-direct'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text
  if (f?.type !== 'row' || !f.of.every(x => x.kind === 'box' && x.w)) return bad('צריך תיבות עם מידות')
  const V = f.of.map(volOf)
  if (b.choices.every(c => LETTERS.includes(c))) {
    const target = /באמצע/.test(t) ? middle(V) : /הכי קטנה|לתוך כל אחת|ראשונה/.test(t) ? Math.min(...V) : Math.max(...V)
    return only(b, c => V[LETTERS.indexOf(c)] === target, bad)
  }
  const [x, y] = f.of, inside = x.w < y.w && x.h < y.h && x.d < y.d, outside = x.w > y.w && x.h > y.h && x.d > y.d
  if (/נכנסת בתוך/.test(t)) return expect(b, inside ? 'כן היא קטנה יותר' : outside ? 'לא היא גדולה יותר' : 'הן באותו גודל', bad)
  const k = /קטנה יותר/.test(t) ? (inside ? 0 : 1) : (outside ? 0 : 1)
  need(inside || outside, bad, 'אחת התיבות לא גדולה מהשנייה בכל המידות')
  expect(b, `של ${f.names[k]}`, bad)
}
SKILLS['g2-vol-between'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (f?.type !== 'picto') return bad('צריך פיקטוגרם של כוסות')
  const val = name => f.values[f.names.indexOf(name)], named = f.names.filter(x => t.includes(x))
  need(f.values.every(x => x % f.each === 0), bad, 'הכמות לא מתחלקת בציורים')
  if (/הכי הרבה/.test(t)) return expect(b, f.names[f.values.indexOf(Math.max(...f.values))], bad)
  if (/הכי מעט/.test(t)) return expect(b, f.names[f.values.indexOf(Math.min(...f.values))], bad)
  if (/יותר כוסות, ב/.test(t)) { const [x, y] = named; return expect(b, val(x) === val(y) ? 'באותה כמות' : `ב${val(x) > val(y) ? x : y}`, bad) }
  if (/שלושת הכלים/.test(t)) return expect(b, sum(f.values), bad)
  if (/חסרות/.test(t)) return expect(b, val(named[0]) - n[0], bad)
  if (/יותר|פחות/.test(t)) return expect(b, Math.abs(val(named[0]) - val(named[1])), bad)
  if (named.length === 2) return expect(b, val(named[0]) + val(named[1]), bad)
  expect(b, val(named[0]), bad)
}
SKILLS['g2-cubes-build'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  const tot = m => sum(m.map.flat())
  if (b.choices.every(isFig)) return only(b, c => tot(c) === n[0], bad)
  if (f?.type === 'row') return expect(b, tot(f.of[0]) - tot(f.of[1]), bad)
  if (f?.type !== 'cubes' || !f.map) return bad('צריך מבנה מקוביות')
  const h = f.map.flat(), T = sum(h), top = Math.max(...h)
  if (/הכי גבוה\?|כמה שכבות/.test(t)) return expect(b, top, bad)
  if (/גבוהים כמו הגבוה/.test(t)) return expect(b, h.length * top - T, bad)
  if (/שני המבנים/.test(t)) return expect(b, 2 * T, bad)
  if (/מכל מגדל/.test(t)) return expect(b, T - h.length, bad)
  if (/כמה מגדלים|שכבה התחתונה/.test(t)) return expect(b, h.filter(x => x > 0).length, bad)
  if (/מוסיפים/.test(t)) return expect(b, T + n[0], bad)
  expect(b, T, bad)
}
SKILLS['g2-cubes-box'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t), tot = x => x.w * x.d * x.h
  if (b.choices.every(isFig)) return only(b, c => tot(c) === n[0], bad)
  if (f?.type === 'row') return expect(b, tot(f.of[0]) - tot(f.of[1]), bad)
  if (f?.type !== 'cubes' || !f.w) return bad('צריך תיבה מקוביות')
  const layer = f.w * f.d, all = tot(f)
  if (b.choices.some(c => /×/.test(c))) return only(b, c => c === `${layer} × ${f.h}`, bad)
  if (/בשכבה הצבועה\?/.test(t)) return expect(b, layer, bad)
  if (/כמה שכבות/.test(t)) return expect(b, f.h, bad)
  if (/עוד שכבה/.test(t)) return expect(b, all + layer, bad)
  if (/השכבה העליונה/.test(t)) return expect(b, all - layer, bad)
  if (/בשתי שכבות/.test(t)) return expect(b, 2 * layer, bad)
  if (/בשלוש שכבות/.test(t)) return expect(b, 3 * layer, bad)
  if (/חסרות/.test(t)) return expect(b, n[0] - all, bad)
  if (/בכל שכבה \d+/.test(t)) { need(n[0] === layer, bad, 'מספר הקוביות בשכבה לא כמו בציור'); return expect(b, all, bad) }
  expect(b, all, bad)
}

/* ---- זמן: שעון (מחוגים או דיגיטלי), שני שעונים בשורה, וישר של שעות ---- */
const clockT = f => f.hour + (f.min ?? 0) / 60
const SHIFT = [[/שעתיים וחצי/, 2.5], [/שעה וחצי/, 1.5], [/חצי שעה/, 0.5], [/שעתיים/, 2], [/(\d+) שעות/, null], [/שעה/, 1]]
const shiftOf = t => { const m = t.match(/(בעוד|לפני|ונמשך|ונמשכה|ונסע|והגיע אחרי) (.*?)[,.?]/); if (!m) return 0; const s = SHIFT.find(([re]) => re.test(m[2])); const x = s[1] ?? +m[2].match(/(\d+) שעות/)[1]; return m[1] === 'לפני' ? -x : x }
const at = (x, h24) => { let h = Math.floor(x + 1e-9), mm = Math.round((x - h) * 60); if (!h24) h = (h + 11) % 12 + 1; return `${h}:${String(mm).padStart(2, '0')}` }
const lasts = x => x === 0.5 ? 'חצי שעה' : x % 1 ? `${Math.floor(x)} וחצי שעות` : x === 1 ? 'שעה שלמה' : `${x} שעות`
const HOURW = { אחת: 1, שתיים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9 }
const sameTime = (c, x, h24) => c.type === 'clock' && (h24 || c.digital ? c.hour : c.hour % 12) === (h24 || c.digital ? Math.floor(x) : Math.floor(x) % 12) && (c.min ?? 0) === Math.round((x % 1) * 60)
SKILLS['g2-clock-hour'] = SKILLS['g2-clock-half'] = SKILLS['g2-digital-hour'] = SKILLS['g2-digital-half'] = SKILLS['g2-clock-24'] = SKILLS['g2-time-hours'] = SKILLS['g2-time-half'] = SKILLS['g2-time-noon'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t), times = [...t.matchAll(/(\d+):(\d\d)/g)].map(m => +m[1] + +m[2] / 60)
  const isTime = b.choices.every(c => /^\d+:\d\d$/.test(c))
  if (b.choices.every(isFig)) {
    let x = times[0], h24 = false
    if (/חצי שעה אחרי/.test(t)) x += 0.5
    if (/שעה אחת אחרי/.test(t)) x += 1
    const w = Object.keys(HOURW).find(k => t.includes(`${k} בערב`)); if (w) { x = HOURW[w] + 12; h24 = true }
    if (/(\d+) בערב/.test(t)) { x = n[0] + 12; h24 = true }
    if (f?.type === 'clock' || (x === undefined && f)) { x = clockT(f); return only(b, c => sameTime(c, x, false) && (c.digital ?? 0) !== (f.digital ?? 0), bad) }
    if (/איזה שעון מחוגים/.test(t)) return only(b, c => sameTime(c, x, false) && !c.digital, bad)
    if (/דיגיטלי/.test(t)) h24 = true
    return only(b, c => sameTime(c, x, h24 && c.digital), bad)
  }
  if (f?.type === 'clock') {
    const x = clockT(f) + shiftOf(t)
    if (b.choices.every(c => /^ל־/.test(c))) return expect(b, f.min ? 'ל־6' : 'ל־12', bad)
    if (b.choices.every(c => /^בין/.test(c))) return expect(b, `בין ${f.hour} ל־${f.hour + 1}`, bad)
    if (b.choices.includes('אחר הצוהריים')) return expect(b, f.hour > 12 ? 'אחר הצוהריים' : 'בבוקר', bad)
    if (isTime) {
      if (/שלוש אחר הצוהריים/.test(t)) return expect(b, at(15, true), bad)
      if (/אחר הצוהריים\. מה יראה השעון הדיגיטלי/.test(t)) return expect(b, at(x + 12, true), bad)
      const h24 = !!f.digital && !/שעון מחוגים|של 12 שעות/.test(t) || /שעון דיגיטלי/.test(t) && !!f.digital
      return expect(b, at(x, h24), bad)
    }
    if (/דקות יש בחצי שעה/.test(t)) return expect(b, 30, bad)
    if (/דקות יש בשעה שלמה/.test(t)) return expect(b, 60, bad)
    if (/דקות חסרות/.test(t)) return expect(b, 60 - (f.min ?? 0), bad)
    if (/כמה דקות עברו מ־/.test(t)) return expect(b, Math.round((clockT(f) - times[0]) * 60), bad)
    if (/המחוג הארוך/.test(t)) return expect(b, f.min ? f.min / 5 : 12, bad)
    if (/יצביע המחוג הקצר בסוף/.test(t)) return expect(b, (x + 11) % 12 + 1, bad)
    if (/מהשעה \d+:00 ועד/.test(t)) return expect(b, f.hour - times[0], bad)
    if (/עד שהמחוג הקצר יגיע/.test(t)) return expect(b, n[0] - f.hour, bad)
    if (/מ־12:00/.test(t)) return expect(b, f.hour > 12 ? f.hour - 12 : f.hour, bad)
    if (/מ־12:00 בצוהריים/.test(t)) return expect(b, f.hour - 12, bad)
    return expect(b, f.hour, bad)
  }
  if (f?.type === 'row') {
    const [x, y] = f.of.map(clockT), d = y - x
    if (/אותה שעה/.test(t)) { need(x % 12 === y % 12, bad, 'השעונים לא מראים אותה שעה'); return expect(b, at(y, true), bad) }
    if (/מתי (הוא )?נגמר|מתי התחיל|באיזו שעה הגיע|מתי הגיע|מתי נגמרה/.test(t)) {
      const s = /מתי התחיל/.test(t) ? -shiftOf(t.replace(/ונמשך/, 'ונמשך')) : shiftOf(t), base = /נגמר ב־/.test(t) ? times[0] : times[0] ?? x, r = /מתי התחיל/.test(t) ? times[0] - n[2] : base + s
      need(Math.abs((r % 12) - (/מתי התחיל/.test(t) ? x : y) % 12) < 1e-9, bad, 'השעון לא מתאים לטקסט'); return expect(b, at(r, false), bad)
    }
    if (/כמה דקות/.test(t)) return expect(b, Math.round(d * 60), bad)
    if (b.choices.every(c => typeof c === 'number')) return expect(b, d, bad)
    return expect(b, lasts(d), bad)
  }
  if (f?.type === 'line' && f.time && f.jumps) {
    const [s, size, k] = f.jumps, land = s + size * k
    if (/לפני 12:00/.test(t)) return expect(b, 12 - s, bad)
    if (/אחרי 12:00/.test(t)) return expect(b, land - 12, bad)
    if (/ועוד שעה/.test(t)) return expect(b, size * k + 1, bad)
    if (isTime) return expect(b, at(land, !/אחר הצוהריים|12 שעות/.test(t)), bad)
    if (b.choices.every(c => typeof c === 'number')) return expect(b, size * k, bad)
    return expect(b, lasts(size * k), bad)
  }
  if (/כמה שעות יש ביממה/.test(t)) return expect(b, 24, bad)
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}

/* ---- חקר נתונים: טבלה, דיאגרמת עמודות, פיקטוגרם, ושורה של שניים או שלושה מהם ---- */
const DATA_ITEMS = [['עיגול', 'circle'], ['ריבוע', 'square'], ['משולש', 'triangle'], ['כוכב', 'star'], ['תפוח', 'apple'], ['פרח', 'flower'], ['עוגי', 'cookie'], ['כוס', 'cup']]
const DATA_COLORS = [['ירוק', 'green'], ['כחול', 'blue'], ['צהוב', 'yellow'], ['סגול', 'purple']]
const numBefore = (t, name) => { const m = t.slice(0, t.indexOf(name)).match(/\d+/g); return m ? +m.at(-1) : NaN }
const iconsOf = (x, e) => x % e === 0 ? x / e : (2 * x) % e === 0 ? `${Math.floor(x / e)} ציורים וחצי` : NaN
const seriesRule = (b, names, vals, bad) => {
  const t = b.text, named = names.filter(x => t.includes(x)), val = x => vals[names.indexOf(x)]
  if (/הכי הרבה/.test(t)) return expect(b, names[vals.indexOf(Math.max(...vals))], bad)
  if (/הכי מעט/.test(t)) return expect(b, names[vals.indexOf(Math.min(...vals))], bad)
  const more = t.match(/עוד (\d+)/)
  if (more) return expect(b, val(named[0]) + +more[1], bad)
  if (/יותר|פחות|חסרים|חסרות/.test(t)) { need(named.length === 2, bad, 'השוואה צריכה שתי קטגוריות בטקסט'); return expect(b, Math.abs(val(named[0]) - val(named[1])), bad) }
  if (named.length >= 2) return expect(b, sum(named.map(val)), bad)
  if (!named.length) return expect(b, sum(vals), bad)
  expect(b, val(named[0]), bad)
}
SKILLS['g2-table-read'] = SKILLS['g2-table-build'] = SKILLS['g2-bar-read'] = SKILLS['g2-bar-build'] = SKILLS['g2-picto-read'] = SKILLS['g2-picto-build'] = SKILLS['g2-data-convert'] = (b, q, v, bad) => {
  const f = b.figure, t = b.text, n = numbers(t)
  if (f?.type === 'row' && b.choices.every(c => LETTERS.includes(c))) {
    const fits = f.of.map(g => g.values.length === n.length && g.values.every((x, j) => x === n[j]))
    need(fits.filter(Boolean).length === 1, bad, 'לא בדיוק שרטוט אחד מתאים לנתונים שבטקסט')
    return expect(b, LETTERS[fits.indexOf(true)], bad)
  }
  if (f?.type === 'row') {
    const tb = f.of.find(g => g.type === 'table'), ch = f.of.find(g => g.type !== 'table')
    if (!tb || !ch) return bad('צריך טבלה ליד דיאגרמה או פיקטוגרם')
    const names = tb.rows.map(r => r[0]), tv = tb.rows.map(r => r[1]), cv = x => ch.values[ch.names.indexOf(x)]
    const qi = tv.indexOf('?')
    if (qi >= 0) return expect(b, names[qi] === 'סך הכול' ? sum(ch.values) : cv(names[qi]), bad)
    if (/כמה ציורים/.test(t)) { const named = names.filter(x => t.includes(x)); return expect(b, iconsOf(named.length ? tv[names.indexOf(named[0])] : sum(tv), ch.each || 1), bad) }
    const off = names.filter((x, i) => tv[i] !== cv(x))
    need(off.length <= 1, bad, 'יותר מנתון אחד לא מתאים')
    return expect(b, off[0] ?? 'הכול מתאים', bad)
  }
  if (f?.type === 'items' && f.list) {
    const kinds = DATA_ITEMS.filter(([h]) => t.includes(h) || b.choices.includes(h)), color = DATA_COLORS.find(([h]) => t.includes(h))
    const count = h => { const id = DATA_ITEMS.find(d => d[0] === h)[1]; return f.list.filter(x => { const [k, c] = x.split(':'); return k === id && (!color || (c ?? 'blue') === color[1]) }).length }
    if (/הכי הרבה/.test(t)) return expect(b, b.choices.reduce((m, c) => count(c) > count(m) ? c : m), bad)
    if (/בסך הכול/.test(t)) return expect(b, f.list.length, bad)
    const named = kinds.filter(([h]) => t.includes(h)).sort((x, y) => t.indexOf(x[0]) - t.indexOf(y[0])).map(d => d[0])
    if (/יותר/.test(t)) return expect(b, Math.abs(count(named[0]) - count(named[1])), bad)
    return expect(b, count(named[0]), bad)
  }
  if (f?.type === 'table') {
    const heads = f.heads || [], rows = f.rows
    let col = heads.findIndex((h, j) => j > 0 && h && t.includes(h)); if (col < 1) col = rows[0].length - 1
    const names = rows.map(r => r[0]), vals = rows.map(r => r[col]), qi = vals.indexOf('?')
    if (qi < 0) return seriesRule(b, names, vals, bad)
    const tot = t.match(/(\d+) ילדים בסך הכול/), other = names.findIndex((x, i) => i !== qi && t.includes(x))
    if (tot) return expect(b, +tot[1] - sum(vals.filter(x => x !== '?')), bad)
    if (/יותר|פחות/.test(t)) { need(vals[other] === n[0], bad, 'בטבלה מספר אחר מבטקסט'); return expect(b, n[0] + (/יותר/.test(t) ? n[1] : -n[1]), bad) }
    names.forEach((x, i) => { if (i !== qi && t.includes(x)) need(numBefore(t, x) === vals[i], bad, `בטבלה ל${x} מספר אחר מבטקסט`) })
    return expect(b, numBefore(t, names[qi]), bad)
  }
  if (f?.type === 'bars') {
    if (!f.ask?.length) return seriesRule(b, f.names, f.values, bad)
    const i = f.ask[0] - 1, hidden = f.values[i], others = f.values.filter((_, j) => j !== i)
    const named = f.names.filter((x, j) => j !== i && t.includes(x)), nn = n.filter(x => !t.includes(`כל קו הוא ${x}`))
    const want = /בסך הכול/.test(t) ? nn[0] - sum(others) : /יחד/.test(t) ? nn[0] - sum(named.map(x => f.values[f.names.indexOf(x)])) : /יותר|פחות/.test(t) ? f.values[f.names.indexOf(named[0])] + (/יותר/.test(t) ? nn[0] : -nn[0]) : nn.at(-1)
    need(want === hidden, bad, 'העמודה החסרה לא מתאימה לטקסט')
    return expect(b, /כמה קווים/.test(t) ? want / f.step : want, bad)
  }
  if (f?.type === 'picto') {
    const named = f.names.filter(x => t.includes(x)), val = x => f.values[f.names.indexOf(x)], e = f.each || 1
    if (/כמה ציורים/.test(t)) {
      const more = t.match(/עוד (\d+)/), plus = t.match(/(\d+) \S+ יותר/)
      const x = more ? +more[1] : plus ? val(named[0]) + +plus[1] : /בכל הפיקטוגרם/.test(t) ? sum(f.values) + (n.at(-1) ?? 0) : n.length ? n.at(-1) : named.length ? val(named[0]) : sum(f.values)
      return expect(b, iconsOf(x, e), bad)
    }
    return seriesRule(b, f.names, f.values, bad)
  }
  bad(`הכלל לא יודע לפתור את השאלה: ${t}`)
}
