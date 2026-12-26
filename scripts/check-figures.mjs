// קריאה עצמאית של השרטוטים: פותח את ה-SVG המוכן, מודד אותו כמו ילד עם סרגל, ומשווה למספרים שביקשו.
// לא משתמש בחישובים של kidodo-figures.js, ולכן תופס גם טעות בציור עצמו. (check-questions.mjs בודק את השאלות)
//   node scripts/check-figures.mjs               הדוגמאות (content/worlds/figure-examples.json) ומדגם מכל מאגרי השאלות
//   node scripts/check-figures.mjs g2-clock _examples   רק המאגרים האלה, או examples לדוגמאות. ככה מריצים חלקים במקביל
//   node scripts/check-figures.mjs --self-test   משנה SVG בכוונה ומוודא שההבדל נתפס
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..'), require = createRequire(import.meta.url)
const Q = require('../public/practices/kidodo-questions.js'), F = require('../public/practices/kidodo-figures.js')
const near = (a, b, e = .4) => Math.abs(a - b) <= e
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

/* ---- קריאת SVG: רשימת צורות עם מיקום מוחלט ---- */
function read(svg) {
  const out = [], stack = []
  for (const [, close, tag, raw, self, text] of svg.matchAll(/<(\/?)([a-z]+)((?:\s[\w-]+="[^"]*")*)\s*(\/?)>([^<]*)/g)) {
    if (close) { stack.pop(); continue }
    const a = Object.fromEntries([...raw.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), up = stack.at(-1) ?? { x: 0, y: 0, k: 1, data: {} }
    const [, dx = 0, dy = 0] = a.transform?.match(/translate\(([-\d.]+) ([-\d.]+)\)/) ?? [], [, k = 1] = a.transform?.match(/scale\(([\d.]+)\)/) ?? []
    const data = { ...up.data }
    for (const n in a) if (n.startsWith('data-')) data[n.slice(5)] = a[n]
    const me = { x: up.x + up.k * dx, y: up.y + up.k * dy, k: up.k * k, data }
    if (tag === 'g') { if (a['data-item']) out.push({ tag: 'item', name: a['data-item'], x: me.x, y: me.y, r: me.k, data }); if (a['data-cell']) data.cell = String(out.cells = (out.cells ?? 0) + 1) }
    else if (tag !== 'svg') {
      const e = { tag, a, data, text: text.replace(/&lt;/g, '<') }
      for (const n of ['x', 'cx']) if (a[n] != null) e.x = me.x + me.k * a[n]
      for (const n of ['y', 'cy']) if (a[n] != null) e.y = me.y + me.k * a[n]
      if (a.d) e.p = points(a.d).map(s => Object.assign(s.map(([x, y]) => [me.x + me.k * x, me.y + me.k * y]), { closed: s.closed }))
      out.push(e)
    }
    if (!self) stack.push(me)
  }
  return out
}
/* d ← רשימת קווים, כל אחד רשימת נקודות (לקשתות: רק הקצוות) */
function points(d) {
  const subs = []; let x = 0, y = 0, s
  for (const [, c, raw] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (raw.match(/-?[\d.]+/g) ?? []).map(Number), rel = c === c.toLowerCase() && c !== 'z', C = c.toUpperCase()
    if (C === 'Z') { s.closed = true; continue }
    const size = { M: 2, L: 2, H: 1, V: 1, Q: 4, A: 7 }[C]
    for (let i = 0; i < n.length; i += size) {
      const v = n.slice(i, i + size)
      if (C === 'H') x = rel ? x + v[0] : v[0]
      else if (C === 'V') y = rel ? y + v[0] : v[0]
      else { x = rel ? x + v.at(-2) : v.at(-2); y = rel ? y + v.at(-1) : v.at(-1) }
      if (C === 'M' && !i) { s = []; subs.push(s) }
      s.push([x, y])
    }
  }
  return subs
}
const texts = e => e.filter(t => t.tag === 'text')
const lens = p => p.map((v, i) => dist(v, p[(i + 1) % p.length]))
const angleAt = (a, v, b) => { const t = (Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) * 180 / Math.PI, m = ((t % 360) + 360) % 360; return m > 180 ? 360 - m : m }
const outline = e => e.find(p => p.tag === 'path' && p.a.fill === '#DFF3FF' && p.p?.[0].closed)?.p[0]
/* סולם מתוך המספרים הכתובים: [ערך, מקום] ← פונקציה ממקום לערך, ובדיקה שכל המספרים יושבים עליו */
function scale(pairs, bad, what) {
  const s = [...pairs].sort((a, b) => a[0] - b[0]), [a, z] = [s[0], s.at(-1)], k = (z[1] - a[1]) / (z[0] - a[0])
  for (const [n, at] of s) if (!near(at, a[1] + (n - a[0]) * k, .6)) bad(`${what}: ${n} לא במקום שלו`)
  return Object.assign(at => a[0] + (at - a[1]) / k, { k: Math.abs(k) })
}
const clockText = s => { const [h, m] = s.split(':').map(Number); return h + (m ?? 0) / 60 }

/* ---- מה בודקים בכל סוג. e: הצורות, f: מה שביקשו ---- */
const SHAPES = {   // צלעות, זוגות זוויות ישרות, כמה צלעות שוות לכל היותר
  square: [4, 4, 4], rect: [4, 4, 2], 'tri-equal': [3, 0, 3], 'tri-iso': [3, 0, 2], 'tri-scalene': [3, 0, 0], 'tri-right': [3, 1, 0], 'tri-right-iso': [3, 1, 2], parallelogram: [4, 0, 2], rhombus: [4, 0, 4],
  trapezoid: [4, 0, 2], kite: [4, 1, 2], quad: [4, 0, 0], arrow: [4, 0, 2], pentagon: [5, 0, 5], hexagon: [6, 0, 6], octagon: [8, 0, 8],
}
const EDGES = { cube: 12, box: 12, prism3: 9, prism5: 15, prism6: 18, pyramid3: 6, pyramid4: 8, pyramid5: 10, pyramid6: 12, 'pyramid-lean': 8 }
const READ = {
  line(e, f, bad) {
    const base = f.look ? texts(e).find(t => /\d/.test(t.text)).y : f.jumps ? 60 : 72, value = t => f.time ? clockText(t.text) * (f.time === 60 ? 60 : 1) : Number(t.text)
    let last = -1
    const axis = scale(texts(e).filter(t => near(t.y, base, 1) && /\d/.test(t.text)).map(t => { let n = value(t); if (f.time === 12) while (n < last) n += 12; last = n; return [n, t.x] }), bad, 'הישר')
    const mark = f.look === 'path' ? p => p.a['data-post'] : p => (f.look ? /^M[\d.]+ [\d.]+v11$/ : /^M[\d.]+ [\d.]+v16$/).test(p.a.d)
    const marks = e.filter(p => p.tag === 'path' && mark(p)).map(p => axis(p.p[0][0][0]))
    if (marks.length !== Math.round((f.to - f.from) / f.step) + 1 || marks.some((m, i) => !near(m, f.from + i * f.step, f.step * .03))) bad('השנתות לא ברווחים שווים')
    const tags = texts(e).filter(t => t.a.fill === '#9B6A00')
    if (f.look === 'path') {   // שלט לכל מספר, במרכז שלו. שלטים ריקים: או לכל השאר או לאף אחד
      const signs = e.filter(p => p.tag === 'rect' && near(p.y + p.a.height / 2, base, 2)).map(p => axis(p.x + p.a.width / 2)), nums = texts(e).filter(t => /\d/.test(t.text))
      if (signs.some(n => !marks.some(m => near(m, n, f.step * .03))) || nums.some(t => !signs.some(n => near(n, Number(t.text), f.step * .03)))) bad('שלט לא מעל העמוד שלו')
      if (![marks.length, nums.length + (f.ask?.length ?? 0)].includes(signs.length)) bad('חסר שלט')
    }
    if (f.look === 'tape' && marks.length) {   // השנתות מתחילות על השפה של הסרט, והסרט ממשיך מעבר לשתי הקצוות
      const tape = e.find(p => p.tag === 'path' && p.a.fill === '#FFD95A').p[0], xs = tape.map(v => v[0]), top = Math.min(...tape.map(v => v[1])), ticks = e.filter(p => p.tag === 'path' && mark(p)).map(p => p.p[0][0])
      if (ticks.some(v => !near(v[1], top, .1) || v[0] < Math.min(...xs) + 8 || v[0] > Math.max(...xs) - 8)) bad('שנתה לא על שפת הסרט')
    }
    for (const [i, n] of (f.ask ?? []).entries()) if (!near(axis(tags.filter(t => t.text === '?').sort((a, b) => a.x - b.x)[[...f.ask].sort((a, b) => a - b).indexOf(n)]?.x), n, f.step * .03)) bad(`סימן השאלה ${i + 1} לא על ${n}`)
    for (const [i, n] of (f.dots ?? []).entries()) { const t = tags.find(t => t.text === F.letters[i]), c = e.filter(c => c.tag === 'circle')[i]; if (!near(axis(t.x), n, f.step * .05) || !near(c.x, t.x, .1)) bad(`${F.letters[i]} לא על ${n}`) }
    if (f.jumps) {
      const arcs = e.filter(p => /Q/.test(p.a?.d ?? '')).map(p => [axis(p.p[0][0][0]), axis(p.p[0][1][0])])
      if (arcs.length !== f.jumps[2]) bad('מספר הקפיצות שגוי')
      arcs.forEach(([a, b], i) => { if (!near(a, f.jumps[0] + i * f.jumps[1], f.step * .05) || !near(b - a, f.jumps[1], f.step * .05)) bad(`קפיצה ${i + 1} לא במקום`) })
    }
  },
  sides(e, f, bad, want) {
    const p = outline(e), l = lens(p), k = l.reduce((a, b) => a + b) / want.reduce((a, b) => a + b)
    if (l.length !== want.length) return bad('מספר הצלעות שגוי')
    l.forEach((n, i) => { if (!near(n / k, want[i], .25 / k + .02)) bad(`צלע ${i + 1} באורך ${n / k} במקום ${want[i]}`) })
    const written = texts(e).filter(t => !t.data.ruler && (/\?/.test(t.text) || t.text.includes(f.unit ?? '')))
    if (!f.bare && !f.grid && !f.ruler) {
      if (written.length !== want.length) bad('לא לכל צלע יש אורך')
      // מחלקים את האורכים לצלעות כך שכל אחד הכי קרוב לאמצע של הצלע שלו, ואז קוראים
      const cost = p.map((v, i) => { const q = p[(i + 1) % p.length]; return written.map(t => Math.hypot(Math.max(0, Math.abs(t.x - (v[0] + q[0]) / 2) - t.text.length * 3.6), Math.max(0, Math.abs(t.y - (v[1] + q[1]) / 2) - 6))) })
      let best = [1e9]
      const give = (i, sum, got) => { if (sum >= best[0]) return; if (i === p.length) { best = [sum, got]; return } written.forEach((_, j) => { if (!got.includes(j)) give(i + 1, sum + cost[i][j], [...got, j]) }) }
      give(0, 0, [])
      best[1]?.forEach((j, i) => { const t = written[j].text; if ((f.hide ?? []).includes(i + 1) ? t !== '?' : parseInt(t) !== want[i]) bad(`ליד צלע ${i + 1} כתוב ${t}, והיא ${want[i]}`) })
    }
    if (f.grid) gridOf(e, k, p, bad)
    if (f.ruler) for (const [r, i] of e.filter(q => q.a?.['data-ruler']).map((q, i) => [q, i])) {
      const at = r.p.filter((_, j) => j % 2 === 0).map(s => s[0][i]), n = i ? f.h : f.w
      if (at.length !== n + 1 || !near(Math.abs(at.at(-1) - at[0]), i ? l[1] : l[0], .5)) bad('הסרגל לא באורך הצלע')
    }
    return k
  },
  rect(e, f, bad) {
    if (f.split || f.splitRows) return READ.halves(e, f, bad)
    const c = f.cut, k = READ.sides(e, f, bad, c ? [f.w - c[0], c[1], c[0], f.h - c[1], f.w, f.h] : [f.w, f.h, f.w, f.h]), p = outline(e)
    if (p.some((v, i) => !near(angleAt(p.at(i - 1), v, p[(i + 1) % p.length]), 90, .6))) bad('זווית במלבן אינה ישרה')
    if (f.cover) {   // הכתם מכסה בדיוק את המשבצות שלו: אף משבצת גלויה לא נגעה, ואף מוסתרת לא מציצה
      const b = e.find(q => q.data.blot).p[0], x = Math.min(...p.map(v => v[0])), y = Math.min(...p.map(v => v[1])), inside = polygonHas(b)
      for (let i = 0; i < f.w; i++) for (let j = 0; j < f.h; j++) {
        const hidden = i >= f.cover[0] && i < f.cover[0] + f.cover[2] && j >= f.cover[1] && j < f.cover[1] + f.cover[3], spots = [[.08, .08], [.92, .08], [.08, .92], [.92, .92], [.5, .5]].filter(([a, c]) => inside([x + (i + a) * k, y + (j + c) * k])).length
        if (hidden ? spots !== 5 : inside([x + (i + .5) * k, y + (j + .5) * k]) || spots > 2) bad(`הכתם לא מתאים למשבצת ${i + 1}, ${j + 1}`)
      }
    }
    return k
  },
  halves(e, f, bad) {   // שני החלקים ביחד הם המלבן, והקו ביניהם במקום שביקשו
    const [a, b] = ['1', '2'].map(n => e.find(q => q.data.part === n).p[0]), size = p => [p[1][0] - p[0][0], p[2][1] - p[1][1]], [aw, ah] = size(a), [bw, bh] = size(b), k = f.split ? (aw + bw) / f.w : aw / f.w
    const want = f.split ? [f.split, f.h, f.w - f.split, f.h] : [f.w, f.splitRows, f.w, f.h - f.splitRows]
    if ([aw, ah, bw, bh].some((n, i) => !near(n, want[i] * k, .3))) bad(`החלקים ${[aw, ah, bw, bh].map(n => (n / k).toFixed(1))} במקום ${want}`)
    if (f.grid) gridOf(e, k, [...a, ...b], bad)
    else if (texts(e).map(t => +t.text).sort((x, y) => x - y).join() !== (f.split ? [f.split, f.w - f.split, f.h] : [f.w, f.splitRows, f.h - f.splitRows]).sort((x, y) => x - y).join()) bad('האורכים הכתובים שגויים')
    return k
  },
  poly(e, f, bad) { return READ.sides(e, f, bad, f.sides) },
  shape(e, f, bad) {
    const p = outline(e)
    if (!SHAPES[f.kind] && !f.points) return void (p && !/[aQ]/.test(e[0].a.d) && bad(`${f.kind} צויר כמצולע`))
    const l = lens(p), want = f.points ? null : SHAPES[f.kind], same = Math.max(...l.map(a => l.filter(b => Math.abs(a - b) < .025 * a + .15).length))
    const right = p.filter((v, i) => near(angleAt(p.at(i - 1), v, p[(i + 1) % p.length]), 90, 1.2)).length, facts = F.facts(f)
    if (want && (p.length !== want[0] || right !== want[1] || (same === 1 ? 0 : same) !== want[2])) bad(`${f.kind}: ${p.length} צלעות, ${right} זוויות ישרות, ${same} שוות`)
    if (facts.sides !== p.length || facts.right !== right || facts.equal !== (same === 1 ? 0 : same)) bad(`facts של ${f.kind ?? 'points'} שונה מהציור`)
    if (f.angle) {   // הגזרה יושבת על הקודקוד, ושתי השפות שלה על שתי הצלעות
      const w = e.find(q => q.data.wedge).p[0], i = f.angle - 1, v = p[i], sides = [p.at(i - 1), p[(i + 1) % p.length]], d = angleAt(sides[0], v, sides[1]), kind = Math.abs(d - 90) < 1.2 ? 2 : d < 90 ? 1 : 3
      if (dist(w[0], v) > .3 || [w[1], w.at(-1)].some((q, j) => angleAt(q, v, sides[j]) > 2)) bad('סימון הזווית לא במקום')
      if (kind !== facts.angle1) bad('סוג הזווית המסומנת שונה מהציור')
    }
    const cut = e.find(q => q.a?.stroke === '#FF9E42' && !q.a['stroke-dasharray'] && f.cut)
    if (f.cut) for (const [j, v] of cut.p[0].entries()) { const i = f.cut[j], a = p[Math.floor(i) - 1], b = p[Math.floor(i) % p.length], to = i % 1 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a; if (dist(v, to) > .3) bad('החיתוך לא מגיע לשפה') }
    if (f.fold) {   // מקפלים: כל קודקוד נופל על קודקוד
      const [a, b] = e.find(q => q.a?.['stroke-dasharray']).p[0], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 2, flip = v => { const x = v[0] - a[0], y = v[1] - a[1]; return [a[0] + x * Math.cos(ang) + y * Math.sin(ang), a[1] + x * Math.sin(ang) - y * Math.cos(ang)] }
      if (+p.every(v => p.some(u => dist(u, flip(v)) < 1.5)) !== facts.mirror) bad('facts.mirror שונה ממה שקורה בקיפול')
    }
  },
  angle(e, f, bad) {
    const line = e.find(p => p.a?.stroke === '#176FBE')
    if (f.kind) {   // לא זווית: קו עקום, או שני קטעים שלא נפגשים
      if (f.kind === 'curve' ? !/Q/.test(line.a.d) : line.p.length !== 2 || dist(line.p[0][0], line.p[1][0]) < 12) bad('צוירה זווית, וביקשו משהו אחר')
      return
    }
    const [a, v, b] = line.p[0]
    if (f.arms && !near(dist(a, v) / dist(b, v), f.arms[0] / f.arms[1], .03)) bad('השוקיים לא ביחס שביקשו')
    if (f.arc) { const w = e.find(q => q.data.wedge).p[0]; if (dist(w[0], v) > .3 || angleAt(w[1], v, a) > 2 || angleAt(w.at(-1), v, b) > 2) bad('הגזרה לא על הזווית') }
    if (f.part) { const m = e.find(q => (q.a?.stroke ?? q.a?.fill) === '#FF9E42'); if (f.part === 'corner' ? Math.hypot(m.x - v[0], m.y - v[1]) > .3 : !m.p || dist(m.p[0][0], a) > .3 && dist(m.p[0][0], v) > .3) bad('הסימון לא על החלק הנכון') }
    if (!near(angleAt(a, v, b), f.deg, .6)) bad(`זווית של ${angleAt(a, v, b)} במקום ${f.deg}`)
    if (f.note && e[0].p[0].some((q, i, all) => !near(angleAt(all.at(i - 1), q, all[(i + 1) % 4]), 90, 1))) bad('הפתקית אינה ישרה')
  },
  path(e, f, bad) {
    const p = e.find(q => q.a?.['stroke-width'] === '4').p[0], l = p.slice(1).map((v, i) => dist(v, p[i])), k = l.reduce((a, b) => a + b) / f.sides.reduce((a, b) => a + b)
    if (l.length !== f.sides.length || l.some((n, i) => !near(n / k, f.sides[i], .25 / k + .02))) bad('אורכי הקטעים לא בקנה מידה')
    if (f.grid) gridOf(e, k, p, bad)
    return k
  },
  ruler(e, f, bad) {
    const lines = e.filter(p => p.data.seg)
    if (f.bare) { const k = lines.map((l, i) => (l.p[0][1][0] - l.p[0][0][0]) / (f.segs[2 * i + 1] - f.segs[2 * i])); if (k.some(n => !near(n, k[0], .1))) bad('הקטעים לא באותו קנה מידה'); return }
    const at = scale(texts(e).filter(t => /^\d+$/.test(t.text)).map(t => [+t.text, t.x]), bad, 'הסרגל'), marks = e.find(p => p.a?.['data-ruler']).p.map(s => at(s[0][0]))
    if (marks.length !== 2 * (f.to - f.from) + 1 || marks.some((m, i) => !near(m, f.from + i / 2, .02))) bad('השנתות של הסרגל לא מדויקות')
    lines.forEach((l, i) => l.p[0].forEach((v, j) => { if (!near(at(v[0]), f.segs[2 * i + j], .02)) bad(`קטע ${i + 1} ${j ? 'נגמר' : 'מתחיל'} ב-${at(v[0])}`) }))
  },
  blocks(e, f, bad) {
    const all = e.filter(p => p.data.block), box = p => { const s = p.p[0]; return [s[1][0] - s[0][0], s[2][1] - s[1][1]] }, u = Math.min(...all.map(p => box(p)[0] / (p.data.block === '100' ? 10 : 1)))
    for (const [n, w, h, want] of [['100', 10, 10, f.hundreds], ['10', 1, 10, f.tens], ['1', 1, 1, f.ones]]) {
      const list = all.filter(p => p.data.block === n)
      if (list.length !== (want ?? 0)) bad(`${list.length} בדידים של ${n} במקום ${want ?? 0}`)
      if (list.some(p => !near(box(p)[0], w * u, .8) || !near(box(p)[1], h * u, .8) || p.p.length !== w + h - 1)) bad(`בדיד של ${n} לא מחולק נכון`)
    }
    const big = all.find(p => p.data.block !== '1')
    return big ? box(big)[1] / 10 : u
  },
  digits(e, f, bad) {
    const d = texts(e).filter(t => /^[\d?]$/.test(t.text)).sort((a, b) => a.x - b.x), n = String(f.n), heads = texts(e).filter(t => /[א-ת]/.test(t.text)).sort((a, b) => a.x - b.x).map(t => t.text)
    if (d.map(t => t.text).join('') !== [...n].map((c, i) => (f.hide ?? []).includes(10 ** (n.length - 1 - i)) ? '?' : c).join('')) bad('הספרות שגויות')
    if (heads.join() !== ['רבבות', 'אלפים', 'מאות', 'עשרות', 'יחידות'].slice(-n.length).join()) bad('הכותרות שגויות')
  },
  items(e, f, bad) {
    const it = e.filter(i => i.tag === 'item'), n = f.list ? f.list.filter(s => s !== '?').length : f.count
    if (it.length !== n) bad(`${it.length} חפצים במקום ${n}`)
    apart(it, bad)
    if (f.list && it.map(i => i.name).join() !== f.list.filter(s => s !== '?').map(s => s.split(':')[0]).join()) bad('הסדרה בסדר אחר')
    if (f.first) for (const [i, r] of e.filter(q => q.tag === 'rect').entries()) { const x = r.x + r.a.width / 2, place = it.filter(q => q.x > x + 1).length + 1; if (place !== f.mark[i]) bad(`המסומן במקום ${place}`) }
  },
  groups(e, f, bad) {
    const want = f.counts ?? Array(f.groups).fill(f.each), it = e.filter(i => i.tag === 'item'), rects = e.filter(r => r.data.group)
    const got = rects.map(r => it.filter(i => i.x - i.r > r.x - .5 && i.x + i.r < r.x + +r.a.width + .5 && i.y - i.r > r.y - .5 && i.y + i.r < r.y + +r.a.height + .5).length)
    if (got.join() !== want.join() || it.length !== want.reduce((a, b) => a + b)) bad(`בקבוצות יש ${got} במקום ${want}`)
    apart(it, bad)
  },
  array(e, f, bad) {
    const it = e.filter(i => i.tag === 'item'), rows = new Set(it.map(i => i.y.toFixed(0))), cols = new Set(it.map(i => i.x.toFixed(0)))
    if (it.length !== f.rows * f.cols || rows.size !== f.rows || cols.size !== f.cols) bad(`${rows.size} שורות ו-${cols.size} טורים`)
    apart(it, bad)
  },
  money(e, f, bad) { if (texts(e).map(t => +t.text).join() !== f.pieces.join() || e.filter(p => p.data.money).length !== f.pieces.length) bad('השטרות והמטבעות שגויים') },
  clock(e, f, bad) {
    if (f.digital) { if (texts(e)[0].text !== `${f.hour}:${String(f.min ?? 0).padStart(2, '0')}`) bad('השעה הדיגיטלית שגויה'); return }
    const c = e.find(q => q.tag === 'circle'), turn = (x, y) => (Math.atan2(x - c.x, c.y - y) * 180 / Math.PI + 360) % 360, off = (a, b) => Math.abs((a - b + 540) % 360 - 180)
    for (const t of texts(e)) if (off(turn(t.x, t.y), t.text * 30) > 1) bad(`הספרה ${t.text} לא במקום`)
    if (texts(e).length !== 12) bad('חסרות ספרות')
    const hand = k => { const p = e.find(q => q.data.hand === k).p[0]; return { deg: turn(...p[1]), len: dist(...p) } }, h = hand('hour'), m = hand('min'), min = f.min ?? 0
    if (off(m.deg, min * 6) > .8) bad(`המחוג הארוך ב-${m.deg}`)
    if (off(h.deg, (f.hour + min / 60) * 30) > .8) bad(`המחוג הקצר ב-${h.deg}`)
    if (h.len > m.len * .75) bad('המחוג הקצר לא קצר')
    if (f.ticks) { const t = e.find(q => q.data.ticks).p.map(s => turn(...s[0])); if (t.length !== 48 || t.some(a => off(a, Math.round(a / 6) * 6) > .9 || Math.round(a / 6) % 5 === 0)) bad('שנתות הדקות לא במקום') }
  },
  table(e, f, bad) {
    const rows = {}
    for (const t of texts(e)) (rows[Math.round(t.y / 6)] ??= []).push(t)
    const got = Object.keys(rows).sort((a, b) => a - b).map(y => rows[y].sort((a, b) => b.x - a.x).map(t => t.text).join('|')).join('/')
    if (got !== [f.heads, ...f.rows].filter(Boolean).map(r => r.join('|')).join('/')) bad(`בטבלה כתוב ${got}`)
  },
  bars(e, f, bad) {
    if (f.values2) READ.pairs(e, f, bad)
    const nums = texts(e).filter(t => /^\d+$/.test(t.text)), lines = e.filter(p => p.data.level), at = scale(nums.map(t => [+t.text, t.y]), bad, 'הציר')
    if (lines.some((l, i) => !near(l.p[0][0][1], nums[i].y, .1))) bad('קו לא מול המספר שלו')
    for (const [i, v] of f.values.entries()) {
      const b = e.find(r => r.data.bar === String(i + 1)), name = texts(e).filter(t => t.text === f.names[i]).at(-1)
      if ((f.ask ?? []).includes(i + 1) || !v) { if (b) bad('עמודה מיותרת'); continue }
      if (!near(at(b.y), v, f.step * .04) || !near(at(b.y + +b.a.height), 0, f.step * .04)) bad(`העמודה של ${f.names[i]} בגובה ${at(b.y)}`)
      if (!near(b.x + b.a.width / 2 - (f.values2 ? b.a.width / 2 : 0), name.x, .2)) bad('השם לא מתחת לעמודה')
    }
  },
  pairs(e, f, bad) {   // הסדרה השנייה: הגובה, הצבע לפי המקרא, והיא צמודה לראשונה
    const nums = texts(e).filter(t => /^\d+$/.test(t.text)), at = scale(nums.map(t => [+t.text, t.y]), bad, 'הציר'), color = n => { const box = e.find(r => r.data.legend === String(n)), name = texts(e).filter(t => near(t.y, 12, 1)).sort((a, b) => b.x - a.x)[n - 1]; if (name.text !== f.series[n - 1] || name.x > box.x) bad('המקרא שגוי'); return box.a.fill }
    const bars = e.filter(r => r.data.series === '2')
    if (color(1) === color(2)) bad('שתי הסדרות באותו צבע')
    for (const [i, v] of f.values2.entries()) {
      const b = bars.find(r => r.data.bar === String(i + 1)), a = e.find(r => r.data.series === '1' && r.data.bar === String(i + 1))
      if ((f.ask2 ?? []).includes(i + 1) || !v) { if (b) bad('עמודה מיותרת'); continue }
      if (!near(at(b.y), v, f.step * .04) || !near(at(b.y + +b.a.height), 0, f.step * .04)) bad(`העמודה השנייה של ${f.names[i]} בגובה ${at(b.y)}`)
      if (b.a.fill !== color(2) || a && (a.a.fill !== color(1) || !near(b.x + +b.a.width, a.x, .2))) bad('העמודות לא צמודות או לא בצבע של המקרא')
    }
  },
  picto(e, f, bad) {
    const key = texts(e).find(t => /^שווה/.test(t.text)), each = key ? +key.text.match(/\d+/)[0] : 1
    f.names.forEach((n, i) => {
      const y = texts(e).find(t => t.text === n).y, row = e.filter(t => t.tag === 'item' && !t.data.key && near(t.y, y, 3)), got = row.reduce((s, t) => s + (t.data.half ? .5 : 1), 0) * each
      if (got !== f.values[i]) bad(`ליד ${n} יש ${got}`)
      apart(row, bad)
    })
  },
  numbers(e, f, bad) {
    const cells = e.filter(r => r.tag === 'rect'), step = f.step ?? 1
    if (cells.length !== f.rows * f.cols) bad('מספר המשבצות שגוי')
    for (const c of cells) {
      const col = cells.filter(q => near(q.y, c.y, .1) && q.x < c.x - 1).length, row = cells.filter(q => near(q.x, c.x, .1) && q.y < c.y - 1).length, n = f.from + (row * f.cols + col) * step
      const t = texts(e).find(q => q.x > c.x && q.x < c.x + +c.a.width && q.y > c.y && q.y < c.y + +c.a.height)?.text ?? ''
      if (t !== ((f.ask ?? []).includes(n) ? '?' : (f.blank ?? []).includes(n) ? '' : String(n))) bad(`במקום של ${n} כתוב ${t}`)
    }
  },
  column(e, f, bad) {
    const d = texts(e).filter(t => /[\d?]/.test(t.text)), right = Math.max(...d.map(t => t.x)), ys = [...new Set(d.map(t => t.y))].sort((a, b) => a - b), xs = [...new Set(d.map(t => t.x))].sort((a, b) => b - a), rows = [f.top, f.bottom, f.minus ? f.top - f.bottom : f.top + f.bottom]
    const w = xs.length > 1 ? xs[0] - xs[1] : 1
    const merged = ys.filter((y, i) => !i || y - ys[i - 1] > 5)
    if (merged.length !== (f.result || f.hide?.[0] === 3 ? 3 : 2)) bad('מספר השורות שגוי')
    if (d.length !== merged.reduce((s, _y, i) => s + String(rows[i]).length, 0)) bad('חסרה ספרה')
    for (const t of d) { const i = merged.findIndex(y => near(t.y, y, 3)), p = Math.round((right - t.x) / w), want = String(Math.floor(rows[i] / 10 ** p) % 10), hidden = f.hide?.[0] === i + 1 && f.hide[1] === 10 ** p; if (t.text !== (hidden ? '?' : want)) bad(`בשורה ${i + 1} כתוב ${t.text} במקום ${want}`) }
    if (texts(e).find(t => /[+−]/.test(t.text)).text !== (f.minus ? '−' : '+')) bad('הסימן שגוי')
  },
  math(e, f, bad) {
    const rows = {}
    for (const t of texts(e)) (rows[Math.round(t.y / 12)] ??= []).push(t)
    const got = Object.keys(rows).sort((a, b) => a - b).map(y => rows[y].sort((a, b) => a.x - b.x).map(t => t.text).join(' '))
    const want = (f.lines ?? [f.text]).map(s => s.replace(/-/g, '−')), tight = /\d\?|\?\d|[()]/.test(want.join()) ? s => s.replace(/ /g, '') : s => s   // ״84?6״ וסוגריים: כל חלק נכתב לחוד
    if (tight(got.join('/')) !== tight(want.join('/'))) bad(`כתוב ${got.join('/')}`)
  },
  solid(e, f, bad) {
    if (!EDGES[f.kind]) return
    const edges = e.filter(p => p.data.edge), ends = []
    if (edges.length !== EDGES[f.kind]) bad(`${edges.length} מקצועות במקום ${EDGES[f.kind]}`)
    for (const p of edges) for (const v of p.p[0]) if (!ends.some(u => dist(u, v) < 1)) ends.push(v)
    const round = f.kind.startsWith('pyramid')   // אוילר: קודקודים = מקצועות − פאות + 2
    const faces = round ? EDGES[f.kind] / 2 + 1 : EDGES[f.kind] / 3 + 2
    if (ends.length !== EDGES[f.kind] - faces + 2) bad(`${ends.length} קודקודים`)
    if (f.w) { const up = edges.filter(p => near(p.p[0][0][0], p.p[0][1][0], .1)); if (up.length !== 4) bad('חסר מקצוע עומד'); return dist(...up[0].p[0]) / f.h }
  },
  tiles(e, f, bad) {
    const t = e.filter(q => q.data.tile), area = p => Math.abs(p.reduce((s, v, i) => { const q = p[(i + 1) % p.length]; return s + v[0] * q[1] - q[0] * v[1] }, 0)) / 2, whole = t.filter(q => q.p[0].length === 4), k = Math.sqrt(area((whole[0] ?? t[0]).p[0]) * (whole.length ? 1 : 2)), facts = F.facts(f)
    const cells = f.cells ?? f.rows.map(([x, n]) => '.'.repeat(x) + '#'.repeat(n)), full = cells.join('').split('#').length - 1, half = cells.join('').replace(/[.#]/g, '').length
    if (whole.length !== full || t.length - full !== half) bad(`${whole.length} ריבועים ו-${t.length - whole.length} חצאים`)
    for (const q of t) if (!near(area(q.p[0]), k * k / (q.p[0].length === 4 ? 1 : 2), k * .6)) bad('אריחים בגדלים שונים')
    const cross = e.filter(q => q.data.cross).length
    if (cross !== (f.tile === 'triangle' ? full : 0)) bad('ריבוע שלא נחצה לשני משולשים')
    if (facts.count !== whole.length * (f.tile === 'triangle' ? 2 : 1) + half || facts.area !== full + half / 2) bad('facts שונה מהציור')
    const around = e.find(q => q.data.outline).p
    if (facts.p != null && !near(around.reduce((s, q) => s + dist(...q), 0) / k, facts.p, .2)) bad('ההיקף של הציור שונה מ-facts')
    if (f.grid) for (const s of e.find(q => q.a?.['data-grid']).p) { const v = near(s[0][0], s[1][0], .01) ? 0 : 1, at = (s[0][v] - t[0].p[0][0][v]) / k; if (!near(at, Math.round(at), .04)) bad('קו של הדף לא על שפת משבצת') }
    return k
  },
  overlay(e, f, bad) {
    const [a, b] = ['a', 'b'].map(n => e.find(q => q.data.sheet === n).p[0]), k = (a[1][0] - a[0][0]) / f.a[0]
    for (const [p, s] of [[a, f.a], [b, f.b]]) if (!near(p[1][0] - p[0][0], s[0] * k, .3) || !near(p[1][1] - p[2][1], s[1] * k, .3)) bad('המלבנים לא באותו קנה מידה')
    if (dist(a[0], b[0]) > .2) bad('המלבנים לא מיושרים לאותה פינה')
    return k
  },
  /* מקפלים את הפריסה באמת: כל פאה מקבלת מקום במרחב, ובודקים אם שש הפאות סוגרות תיבה */
  net(e, f, bad) {
    const r = e.filter(q => q.data.side).map(q => ({ x: q.x, y: q.y, w: +q.a.width, h: +q.a.height })), facts = F.facts(f), eq = (a, b) => near(a, b, .35)
    if (r.length !== f.map.join('').split('#').length - 1) return bad('מספר הפאות שגוי')
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], neg = a => a.map(n => -n), move = (p, d, n) => p.map((v, i) => v + d[i] * n)
    const put = [{ i: 0, o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] }], done = new Set([0])   // o: הפינה השמאלית העליונה, u: ימינה, v: למטה
    for (const q of put) r.forEach((t, j) => {
      if (done.has(j)) return
      const s = r[q.i], n = cross(q.u, q.v)
      let next
      if (eq(t.y, s.y) && eq(t.h, s.h)) { if (eq(t.x, s.x + s.w)) next = { o: move(q.o, q.u, s.w), u: n, v: q.v }; else if (eq(t.x + t.w, s.x)) next = { o: move(q.o, n, t.w), u: neg(n), v: q.v } }
      if (eq(t.x, s.x) && eq(t.w, s.w)) { if (eq(t.y, s.y + s.h)) next = { o: move(q.o, q.v, s.h), u: q.u, v: n }; else if (eq(t.y + t.h, s.y)) next = { o: move(q.o, n, t.h), u: q.u, v: neg(n) } }
      if (next) { done.add(j); put.push({ i: j, ...next }) }
    })
    if (put.length !== r.length) return void (f.odd || bad('פאות שלא צמודות לאורך צלע שלמה'))
    const boxes = put.map(q => { const s = r[q.i], a = [q.o, move(q.o, q.u, s.w), move(q.o, q.v, s.h), move(move(q.o, q.u, s.w), q.v, s.h)]; return [0, 1, 2].map(i => [Math.min(...a.map(p => p[i])), Math.max(...a.map(p => p[i]))]) })
    const all = [0, 1, 2].map(i => [Math.min(...boxes.map(b => b[i][0])), Math.max(...boxes.map(b => b[i][1]))]), on = new Set()
    const closed = boxes.length === 6 && boxes.every(b => { const flat = b.findIndex(p => near(p[0], p[1], .35)); on.add(flat + (near(b[flat][0], all[flat][0], .8) ? 'a' : 'b')); return b.every((p, i) => i === flat ? near(p[0], all[i][0], .8) || near(p[0], all[i][1], .8) : near(p[0], all[i][0], .8) && near(p[1], all[i][1], .8)) }) && on.size === 6
    if (+closed !== facts.folds) bad(closed ? 'הפריסה נסגרת, ו-facts אומר שלא' : 'הפריסה לא נסגרת לתיבה')
    if (facts.facing) {
      const mark = e.filter(q => q.data.side).findIndex(q => q.a.fill === '#FFD95A'), face = i => boxes[put.findIndex(q => q.i === i)], flat = b => b.findIndex(p => near(p[0], p[1], .35)), letter = texts(e).find(t => t.text === F.letters[facts.facing - 1]), at = r.findIndex(s => letter.x > s.x && letter.x < s.x + s.w && letter.y > s.y && letter.y < s.y + s.h)
      if (flat(face(at)) !== flat(face(mark)) || at === mark) bad('הפאה שמול המסומנת היא לא האות שב-facts')
    }
    if (f.w) return r[0].w / f.w
  },
  /* המבנה: בכל נקודה על הציור בודקים איזו פאה רואים, מול קרן שהולכת אל העין בתוך טבלת הגבהים */
  cubes(e, f, bad) {
    const m = f.map ?? Array.from({ length: f.d }, () => Array(f.w).fill(f.h)), faces = e.filter(p => p.data.face), C = Math.sqrt(3) / 2
    const all = faces.flatMap(p => p.p[0]), left = Math.min(...all.map(v => v[0])), top = Math.min(...all.map(v => v[1])), right = Math.max(...all.map(v => v[0]))
    const cs = []
    m.forEach((r, y) => r.forEach((h, x) => { if (h) for (const [a, b, c] of [[0, 0, h], [1, 0, h], [0, 1, h], [1, 1, h], [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]]) cs.push([(x + a - y - b) * C, (x + a + y + b) / 2 - c]) }))
    const x0 = Math.min(...cs.map(v => v[0])), y0 = Math.min(...cs.map(v => v[1])), k = (right - left) / (Math.max(...cs.map(v => v[0])) - x0)
    const inside = (p, [x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }
    const solid = (x, y, z) => z >= 0 && z < (m[Math.floor(y)]?.[Math.floor(x)] ?? 0)
    let wrong = 0, seen = 0
    const bottom = Math.max(...all.map(v => v[1])), step = Math.max(2, (right - left) / 45)
    for (let sx = left + 1.3; sx < right; sx += step) for (let sy = top + 1.7; sy < bottom; sy += step) {
      const u = (sx - left) / k + x0, v = (sy - top) / k + y0, a = v + u / C / 2, b = v - u / C / 2   // הנקודה על הרצפה: x − y = u/C, (x + y)/2 = v
      let kind = null
      for (let t = 14; t > -.5 && !kind; t -= .01) if (solid(a + t, b + t, t)) { const g = t + .01; kind = !solid(a + t, b + t, g) ? 'top' : !solid(a + g, b + t, t) ? 'right' : !solid(a + t, b + g, t) ? 'left' : 'edge' }
      const drawn = faces.findLast(p => inside(p.p[0], [sx, sy]))?.data.face ?? null
      seen++
      if (kind !== 'edge' && drawn !== kind) wrong++
    }
    if (wrong > seen * .03) bad(`${wrong} מתוך ${seen} נקודות לא מתאימות למבנה`)
    return k
  },
}
function polygonHas(p) { return ([x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c } }
function gridOf(e, k, p, bad) {
  const g = e.find(q => q.a?.['data-grid']), xs = g.p.filter(s => near(s[0][0], s[1][0], .01)).map(s => s[0][0]), ys = g.p.filter(s => near(s[0][1], s[1][1], .01)).map(s => s[0][1])
  for (const v of [xs, ys]) if (v.some((n, i) => i && !near(n - v[i - 1], k, .25))) bad('המשבצות לא בגודל של יחידה אחת')
  if (p.some(v => !xs.some(x => near(x, v[0], .25)) || !ys.some(y => near(y, v[1], .25)))) bad('הצורה לא יושבת על קווי הרשת')
}
function apart(it, bad) { if (it.some((a, i) => it.some((b, j) => j > i && dist([a.x, a.y], [b.x, b.y]) < (a.r + b.r) * .98))) bad('חפצים עולים זה על זה') }

function check(f, svg) {
  const found = new Set(), all = read(svg)
  if (f.type !== 'row') READ[f.type](all, f, m => found.add(m))
  else {
    const scales = {}
    f.of.forEach((g, i) => { const k = READ[g.type](all.filter(q => q.data.cell === String(i + 1)), g, m => found.add(`${'אבגד'[i]}: ${m}`)); if (k) (scales[g.type] ??= []).push(k) })
    for (const t in scales) if (scales[t].some(k => Math.abs(k / scales[t][0] - 1) > .03)) found.add(`${t}: לא אותו קנה מידה`)
    const cells = all.filter(q => q.tag === 'text' && !q.data.cell).map(q => q.text), names = f.names ?? (f.letters ? [...'אבגד'].slice(0, f.of.length) : [])
    if (cells.join() !== names.join()) found.add('השמות שמתחת שגויים')
  }
  return [...found]
}

const examples = JSON.parse(readFileSync(join(root, 'content/worlds/figure-examples.json'), 'utf8'))
if (process.argv.includes('--self-test')) {
  const first = (t, n = 0) => examples.find(g => g.type === t).sizes[n], turnHand = s => s.replace(/(data-hand="hour" d="M\S+ \S+L)(\S+) (\S+)"/, (_, a, x, y) => `${a}${+x + 9} ${y}"`)
  const look = l => examples.find(g => g.type === 'line').more.find(f => f.look === l), pick = (t, fits) => { const g = examples.find(g => g.type === t); return [...g.sizes, ...g.more].find(fits) }
  const CASES = [
    ['בדידים בקנה מידה אחר', { type: 'row', letters: 1, of: [{ type: 'blocks', hundreds: 3, tens: 2 }, { type: 'blocks', hundreds: 2, tens: 4 }] }, s => s.replace(/data-cell="1" transform="translate\([^)]*\)/, '$& scale(.8)')],
    ['המחוג הקצר זז', first('clock', 1), turnHand], ['שנתה בישר זזה', first('line'), s => s.replace(/M(\S+) 42v16/, (_, x) => `M${+x + 6} 42v16`)],
    ['שנתה בסרט זזה', look('tape'), s => s.replace(/M(\S+) (\S+)v11/, (_, x, y) => `M${+x + 6} ${y}v11`)], ['שנתה מתחת לשפת הסרט', look('tape'), s => s.replace(/M(\S+) (\S+)v11/, (_, x, y) => `M${x} ${+y + 5}v11`)],
    ['עמוד של שלט זז', look('path'), s => s.replace(/data-post="1" d="M(\S+)/, (_, x) => `data-post="1" d="M${+x + 6}`)], ['שלט ריק נמחק', look('path'), s => s.replace(/<rect(?!.*<rect).*?\/>/, '')],
    ['מספר במקום אחר בסרגל', first('ruler', 1), s => s.replace('>5<', '>6<')], ['קטע ארוך מדי', first('ruler', 1), s => s.replace(/H(\S+)" data-seg/, (_, x) => `H${+x + 5}" data-seg`)],
    ['צלע ארוכה מדי', first('rect'), s => s.replace(/L(\S+) (\S+)L/, (_, x, y) => `L${+x + 12} ${y}L`)], ['שני אורכים התחלפו', first('poly', 1), s => s.replace('>12 ', '>@ ').replace('>15 ', '>12 ').replace('>@ ', '>15 ')],
    ['חפץ חסר', first('groups', 1), s => s.replace(/<g data-item.*?<\/g>/, '')], ['עמודה נמוכה', first('bars', 1), s => s.replace(/data-bar="1" x="(\S+)" y="(\S+)"/, (_, x, y) => `data-bar="1" x="${x}" y="${+y + 6}"`)],
    ['עשרת עם 9 יחידות', first('blocks', 1), s => s.replace(/(data-block="10" d="M[^M]+)M[^M"]+/, '$1')], ['תרגיל הפוך', first('math'), s => s.replace('>4<', '>@<').replace('>9<', '>4<').replace('>@<', '>9<')],
    ['קובייה נמחקה', first('cubes'), s => s.replace(/<path data-face="top".*?\/>/, '')], ['מקצוע חסר', first('solid'), s => s.replace(/<path data-edge.*?\/>/, '')],
    ['ספרות התחלפו', first('digits', 1), s => s.replace('>4<', '>@<').replace('>5<', '>4<').replace('>@<', '>5<')], ['זווית אחרת', first('angle'), s => s.replace(/L(\S+) (\S+)" fill="none"/, (_, x, y) => `L${+x + 12} ${y}" fill="none"`)],
    ['כתם שזז במשבצת', pick('rect', f => f.cover), s => s.replace(/data-blot="1" d="([^"]*)"/, (_, d) => `data-blot="1" d="${d.replace(/([\d.]+) ([\d.]+)/g, (_m, x, y) => `${+x + 12} ${y}`)}"`)],
    ['קו שמחלק במקום אחר', pick('rect', f => f.split), s => s.replace(/data-part="1" d="M(\S+) (\S+)L(\S+) (\S+)L(\S+)/, (_, a, b, x, y, z) => `data-part="1" d="M${a} ${b}L${+x + 8} ${y}L${+z + 8}`)],
    ['זווית מסומנת בקודקוד אחר', pick('shape', f => f.angle), s => s.replace(/data-wedge="1" d="M(\S+)/, (_, x) => `data-wedge="1" d="M${+x + 9}`)],
    ['זווית שטוחה שנשברה', pick('angle', f => f.deg === 180), s => s.replace(/L(\S+) (\S+)L/, (_, x, y) => `L${x} ${+y - 6}L`)],
    ['שוק באורך אחר', pick('angle', f => f.arms), s => s.replace(/d="M(\S+) (\S+)L(?=[^"]*" fill="none")/, (_, x, y) => `d="M${+x + 20} ${y}L`)],
    ['שנתת דקה חסרה', pick('clock', f => f.ticks), s => s.replace(/(<path d="M[^M]+)M[^M"]+([^"]*"[^>]*data-ticks)/, '$1$2')],
    ['עמודה שנייה נמוכה', pick('bars', f => f.values2), s => s.replace(/data-series="2" x="(\S+)" y="(\S+)"/, (_, x, y) => `data-series="2" x="${x}" y="${+y + 7}"`)],
    ['צבעי המקרא התחלפו', pick('bars', f => f.values2), s => s.replace(/(data-legend="1"[^>]*fill=")[^"]*/, '$1#FFC531').replace(/(data-legend="2"[^>]*fill=")[^"]*/, '$1#4F92CE')],
    ['ספרת האלפים נעלמה', pick('digits', f => f.n === 4052), s => s.replace('>4<', '><')], ['ספרה חסרה בתרגיל במאונך', pick('column', f => f.top === 3658), s => s.replace(/<text[^>]*>3<\/text>/, '')],
    ['אריח חסר', first('tiles'), s => s.replace(/<path data-tile.*?\/>/, '')], ['אריח שלא נחצה', first('tiles', 1), s => s.replace(/<path [^>]*data-cross="1"\/>/, '')],
    ['מלבן צהוב גדול מדי', first('overlay'), s => s.replace(/data-sheet="b" d="M(\S+) (\S+)L(\S+) (\S+)L(\S+)/, (_, a, b, x, y, z) => `data-sheet="b" d="M${a} ${b}L${+x + 9} ${y}L${+z + 9}`)],
    ['פאה בגודל אחר', first('net', 1), s => s.replace(/data-side="6" x="(\S+)" y="(\S+)" width="(\S+)" height="(\S+)"/, (_, x, y, w, h) => `data-side="6" x="${x}" y="${y}" width="${w}" height="${+h + 8}"`)], ['פאה שעברה צד', first('net'), s => s.replace(/data-side="6" x="(\S+)" y="(\S+)"/, (_, x, y) => `data-side="6" x="${+x + 48}" y="${y}"`).replace(/data-side="1" x="(\S+)"/, (_, x) => `data-side="1" x="${+x + 48}"`).replace(/data-side="6" x="(\S+)" y="(\S+)"/, (_, x, y) => `data-side="6" x="${+x}" y="${+y - 144}"`)],
  ]
  let missed = 0
  for (const [name, f, edit] of CASES) { const s = F.svg(f), t = edit(s), hit = t !== s && !check(f, s).length && check(f, t)[0]; if (!hit) missed++; console.log(`${hit ? 'נתפס ' : 'לא נתפס'}  ${name}${hit ? `  ←  ${hit}` : ''}`) }
  console.log(`\n${CASES.length - missed} מתוך ${CASES.length} שינויים נתפסו`)
  process.exit(missed ? 1 : 0)
}

const only = process.argv.slice(2), files = readdirSync(join(root, 'public/practices/questions')).filter(f => !only.length || only.includes(f.replace('.json', '')))
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const list = (only.length && !only.includes('examples') ? [] : examples).flatMap(g => [...g.sizes, ...g.more].map(f => [f]).concat(g.answers.map(f => [f, 'answer']))), dir = join(root, 'public/practices/questions'), seen = {}
for (const file of files) for (const q of JSON.parse(readFileSync(join(dir, file), 'utf8')).questions) {
  if (!q.figure && !q.explain && ![q.answer, ...(q.wrong ?? []), ...(q.choices ?? [])].some(c => c && typeof c === 'object')) continue
  const n = 60, size = Object.values(q.vars ?? {}).reduce((k, v) => k * (v.in ? v.in.length : v[1] - v[0] + 1), 1)
  const all = size > 20000 ? Array.from({ length: n }, () => Q.draw(q, rnd)) : Q.combos(q)
  for (let i = 0; i < Math.min(n, all.length); i++) {
    const b = Q.build(q, all[Math.floor(i * all.length / Math.min(n, all.length))])
    if (b.figure) list.push([b.figure])
    for (const c of b.choices) if (typeof c === 'object') list.push([c, 'answer'])
    for (const s of b.explain ?? []) if (s.figure) list.push([s.figure, 'step'])
  }
}
let failed = 0
for (const [f, size] of list) {
  let out
  try { out = check(f, F.svg(f, size)) } catch (e) { out = [`לא הצלחתי לקרוא: ${e.message}`] }
  seen[f.type] = (seen[f.type] ?? 0) + 1
  if (out.length && ++failed <= 25) console.log(`✗ ${JSON.stringify(f)}\n  ${out.slice(0, 3).join('\n  ')}`)
}
console.log(`${list.length} שרטוטים נקראו, ${failed} שגויים. ${Object.entries(seen).map(([t, n]) => `${t} ${n}`).join(' · ')}`)
process.exitCode = failed ? 1 : 0
