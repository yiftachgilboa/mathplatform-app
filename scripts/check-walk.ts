// בודק את ההליכה באזור (ה17): עצים וציוני דרך חוסמים, ובכל זאת מגיעים לכל מקום ולא נתקעים.
//   npx tsx scripts/check-walk.ts          (כדקה, שלושה גדלים במקביל). מספר בסוף = רק גודל מסך אחד, 0 עד 5
import { spawn } from 'node:child_process'
import { getWorld } from '@/lib/worlds/content'
import { before, carry, free, guardAt, meetAt, roadOf, route, settle, solids, stretchAt, stroll, walk, type Field, type P } from '@/lib/worlds/field'
import { LOW, findSpot, tallOf, viewFor } from '@/lib/worlds/land'
import { placeOf } from '@/lib/worlds/places'
import { rng } from '@/lib/worlds/trail'

let bad = 0
const ok = (name: string, wrong: unknown[], got: unknown = '') => { if (wrong.length) bad++; console.log(`${wrong.length ? '✗' : '✓'} ${name} ${got}${wrong.length ? `\n    ${wrong.length}: ${wrong.slice(0, 6).join(' · ')}` : ''}`) }
const world = getWorld(2)!
/** הגודל של הטיול עצמו, כפי שנמדד בדפדפן */
const SIZES: [string, number, number, boolean][] = [['1280', 922, 657, false], ['1280 מסך מלא', 1280, 800, false], ['1920 מסך מלא', 1920, 1080, false], ['375', 359, 503, true], ['360', 344, 476, true], ['375 מסך מלא', 375, 667, true]]
const only = process.argv[2] === undefined ? [] : [Number(process.argv[2])]
// בלי מספר: כל גודל בתהליך משלו
if (!only.length) {
  const todo = SIZES.map((_, i) => i)
  let failed = 0
  Promise.all([0, 1, 2].map(async () => {
    for (let v = todo.shift(); v !== undefined; v = todo.shift()) await new Promise<void>(done => {
      const run = spawn(process.execPath, [...process.execArgv, process.argv[1], String(v)]), out: Buffer[] = []
      run.stdout.on('data', d => out.push(d)); run.stderr.on('data', d => out.push(d))
      run.on('close', code => { if (code) failed++; console.log(`\n${SIZES[v!][0]}\n${Buffer.concat(out)}`); done() })
    })
  })).then(() => process.exit(failed ? 1 : 0))
}
const wrong: Record<string, string[]> = Object.fromEntries(['solid', 'guard', 'closed', 'door', 'temple', 'find', 'portal', 'road', 'low', 'pocket', 'arrows', 'any', 'resize', 'long'].map(k => [k, []]))
const count = { walks: 0, trees: 0, finds: 0, arrows: 0, lost: 0 }
let slowest = 0, sum = 0

/** הולך לאורך הדרך כמו הלולאה של AreaScene. null = נתקע */
function go(f: Field, open: Set<string>, from: P, to: P): { p: P | null; long: number } {
  const t0 = performance.now(), { path } = route(f, open, from, to)
  slowest = Math.max(slowest, performance.now() - t0); sum += performance.now() - t0; count.walks++
  let p = from, long = 0
  for (const q of path) for (let d = Math.hypot(q.x - p.x, q.y - p.y); d >= .01; d = Math.hypot(q.x - p.x, q.y - p.y)) {
    const m = Math.min(12, d), n = walk(f, open, p, (q.x - p.x) / d * m, (q.y - p.y) / d * m)
    if (Math.hypot(n.x - p.x, n.y - p.y) < m * .2) return { p: null, long }
    p = n; long += m
  }
  return { p, long }
}
const near = (p: P | null, to: P, d = 3) => !!p && Math.hypot(p.x - to.x, p.y - to.y) <= d

/** המקומות הפנויים בקטע i שאין מהם דרך לשביל */
function lost(f: Field, open: Set<string>, i: number) {
  const S = 10, x0 = i ? f.barriers[i - 1].x : 0, W = Math.ceil(((f.barriers[i]?.x ?? f.length) - x0) / S), H = Math.ceil((f.bottom - f.top) / S), seen = new Uint8Array(W * H), at = (n: number) => ({ x: x0 + Math.floor(n / H) * S + 3, y: f.top + (n % H) * S + 1 })
  const p = roadOf(f, i)[roadOf(f, i).length >> 1], todo = [Math.round((p.x - x0) / S) * H + Math.round((p.y - f.top) / S)]
  for (let n = 0; n < W * H; n++) seen[n] = free(f, open, at(n)) ? 0 : 1
  while (todo.length) {
    const n = todo.pop()!
    for (const [m, fits] of [[n - H, n >= H], [n + H, n + H < W * H], [n - 1, n % H > 0], [n + 1, n % H < H - 1]] as const) if (fits && !seen[m]) { seen[m] = 2; todo.push(m) }
  }
  return Array.from(seen.keys()).filter(n => !seen[n]).map(at)
}

for (const v of only) world.areas.forEach((area, turn) => {
  const [name, w, h, phone] = SIZES[v], place = placeOf(world.places, turn), f = viewFor(w, h, phone, area.stations, turn, place).field, at = `${area.id} ${name}`
  const open = new Set(area.stations), none = new Set<string>(), r = rng(turn * 57 + v + 1), start = before(f, 0, Math.max(190, f.step * .2))
  count.trees += f.trees.flat().length
  // לכל עץ וציון דרך יש שטח שחוסם: עצם שחסר ב-WIDE (places.ts) יוצא NaN ולא חוסם כלום
  for (const t of f.trees.flat()) if (!(t.x1 - t.x0 > 20 && t.y1 - t.y0 > 20)) wrong.solid.push(at)
  // השביל עצמו פנוי, ומה שאפשר לחפש בו לא חוסם
  f.roads.forEach((road, i) => { if (road.some(p => p.x > 60 && f.trees[i].some(t => p.x > t.x0 - 4 && p.x < t.x1 + 4 && p.y > t.y0 - 4 && p.y < t.y1 + 4))) wrong.road.push(`${at} ${i}`) })
  // כל דמות, דלת, מציאה והפורטל: מתחילת האזור, אחד אחרי השני, כשהמעברים פתוחים
  let p = start
  const visit = (to: P, list: string[], what: string, d = 3) => { const e = go(f, open, p, to); if (near(e.p, to, d)) p = e.p!; else list.push(`${at} ${what} (${[p.x, p.y, to.x, to.y].map(Math.round)})`); return e }
  f.roads.forEach((_, i) => {
    for (const s of f.land[i].filter(s => s.id)) { count.finds++; visit(findSpot(s, p), wrong.find, s.id!, 60); if (Math.hypot(p.x - s.x, (p.y - s.y) * 1.2) > 86) wrong.find.push(`${at} ${s.id} רחוק`) }
    for (const s of f.land[i].filter(s => !s.id && tallOf(s) < LOW)) if (f.trees[i].some(t => t.x0 < s.x - 60 && t.x1 > s.x + 60 && t.y0 < s.y - 60 && t.y1 > s.y + 60)) wrong.low.push(at)
    for (const h of f.houses.filter(h => h.stretch === i)) visit(h.door, wrong.door, h.id)
    const plot = f.plots.find(p => p.stretch === i)
    if (plot) { const g = { ...f, temple: plot }, a = roadOf(f, i)[Math.floor(roadOf(f, i).length * r())], from = settle(g, open, a), e = go(g, open, from, plot.door); if (!near(e.p, plot.door)) wrong.temple.push(`${at} ${i}`); const back = go(g, open, plot.door, a); if (!back.p) wrong.temple.push(`${at} ${i} חזרה`) }
    const b = f.barriers[i]
    if (b) visit(meetAt(f, b, true), wrong.guard, b.id)
  })
  visit(f.portal, wrong.portal, 'פורטל')
  // מעברים סגורים: מגיעים לדמות שבמעבר, משני הצדדים, ולא עוברים אותה
  f.barriers.forEach((b, i) => {
    const shut = new Set(area.stations.filter(id => id !== b.id)), left = i ? meetAt(f, f.barriers[i - 1], true) : start, right = i + 1 < f.barriers.length ? { x: f.barriers[i + 1].x - 130, y: f.barriers[i + 1].gap } : f.portal
    for (const [a, far] of [[left, right], [right, left]]) { const to = meetAt(f, b, false, a); if (!near(go(f, shut, a, to).p, to)) wrong.closed.push(`${at} ${b.id}`); const past = go(f, shut, a, far).p; if (!past || Math.sign(past.x - b.x) !== Math.sign(a.x - b.x)) wrong.closed.push(`${at} ${b.id} עבר`) }
  })
  // רווח קטן שסגור בין עצים, גם אחרי שהמקדש הופיע: מי שנמצא שם עובר החוצה, ומי שלוחץ עליו נעצר לידו
  f.roads.forEach((road, i) => { for (const temple of [undefined, f.plots.find(p => p.stretch === i)]) {
    const g = { ...f, temple }, on = settle(g, open, road[road.length >> 1])
    for (const q of lost(g, open, i).filter((_, n) => n % 7 === 0)) { count.lost++; const out = settle(g, open, q); if (!near(go(g, open, out, on).p, on) || !go(g, open, on, q).p) wrong.pocket.push(`${at} ${i} (${Math.round(q.x)},${Math.round(q.y)})`) }
  } })
  // לחיצות על כל מקום, גם על עץ: הולכים בלי להיתקע, ובלי סיבוב גדול
  for (let k = 0; k < 40; k++) {
    const x = Math.max(40, Math.min(f.length - 40, p.x + (r() - .5) * f.step * 2)), to = { x, y: f.top + (f.bottom - f.top) * r() }, e = go(f, open, p, to)
    if (!e.p) { wrong.any.push(`${at} (${[p.x, p.y, to.x, to.y].map(Math.round)})`); continue }
    if (free(f, open, to) && !near(e.p, to, 70)) wrong.any.push(`${at} לא הגיע (${[p.x, p.y, to.x, to.y].map(Math.round)})`)
    if (e.long > Math.hypot(p.x - to.x, p.y - to.y) * 2.2 + 1500) wrong.long.push(`${at} ${Math.round(e.long)} במקום ${Math.round(Math.hypot(p.x - to.x, p.y - to.y))} (${[p.x, p.y, to.x, to.y].map(Math.round)})`)
    p = e.p
  }
  // חצים אקראיים: אף פעם לא בתוך עץ, ותמיד אפשר לצאת ולהמשיך לשביל
  p = start
  let side = 0
  for (let k = 0; k < 160; k++) {
    const a = Math.floor(r() * 8) * Math.PI / 4, from = p
    for (let n = 0; n < 40; n++) { const s = stroll(f, open, p, Math.cos(a) * 9, Math.sin(a) * 9, side); p = s.p; side = s.side; count.arrows++; if (!free(f, open, p)) { wrong.arrows.push(`${at} בתוך משהו`); break } }
    if (k % 20 === 0) { const road = roadOf(f, stretchAt(f, p.x)), to = road[Math.floor(road.length / 2)]; if (!near(go(f, open, p, to).p, to)) wrong.arrows.push(`${at} (${Math.round(p.x)},${Math.round(p.y)})`) }
    if (near(p, from, .01) && ![0, 1, 2, 3].some(n => !near(walk(f, open, p, Math.cos(n * Math.PI / 2) * 9, Math.sin(n * Math.PI / 2) * 9), p, 1))) wrong.arrows.push(`${at} תקוע`)
  }
  // שינוי גודל מכל מקום: נעמדים במקום פנוי שיש ממנו דרך
  const [, w2, h2, phone2] = SIZES[(v + 1) % SIZES.length], g = viewFor(w2, h2, phone2, area.stations, turn, place).field
  for (let k = 0; k < 20; k++) {
    const q = settle(f, open, { x: 60 + (f.length - 120) * r(), y: f.top + (f.bottom - f.top) * r() }), m = settle(g, open, carry(f, g, q)), road = roadOf(g, stretchAt(g, m.x)), to = road[Math.floor(road.length / 2)]
    if (!free(g, open, m) || !near(go(g, open, m, to).p, to)) wrong.resize.push(`${at} (${Math.round(m.x)},${Math.round(m.y)})`)
  }
  if (f.barriers.some(b => !free(f, open, meetAt(f, b, true)) || !free(f, open, guardAt(f, b, true)) || !free(f, none, meetAt(f, b, false))) || solids(f).some(h => !free(f, open, h.door)) || !free(f, none, start)) wrong.guard.push(`${at} מקום תפוס`)
})
if (only.length) {
  ok('לכל עץ וציון דרך יש שטח חוסם', wrong.solid)
  ok('השביל פנוי מעצים', wrong.road, `${count.trees} חוסמים`)
  ok('מגיעים לכל דמות', wrong.guard)
  ok('מעבר סגור: מגיעים לדמות משני הצדדים, ולא עוברים', wrong.closed)
  ok('מגיעים לכל דלת של בית', wrong.door)
  ok('מגיעים לכל מקדש שעומד, וחוזרים לשביל', wrong.temple)
  ok('מגיעים לכל מציאה, מספיק קרוב כדי לגעת בה', wrong.find, count.finds)
  ok('מגיעים לפורטל', wrong.portal)
  ok('אבן, פרח ושיח לא חסומים בתוך משהו', wrong.low)
  ok('רווח סגור בין עצים: לא ננעלים בו', wrong.pocket, count.lost)
  ok('לחיצה על כל מקום: מגיעים או נעצרים לידו, בלי להיתקע', wrong.any, `${count.walks} הליכות`)
  ok('העקיפה לא ארוכה מדי', wrong.long)
  ok('חצים אקראיים: לא נכנסים לעץ ולא נתקעים', wrong.arrows, `${count.arrows} צעדים`)
  ok('שינוי גודל: נעמדים במקום פנוי שיש ממנו דרך', wrong.resize)
  console.log(`חישוב הדרך: ${(sum / count.walks).toFixed(1)} אלפיות שנייה בממוצע, ${Math.round(slowest)} לכל היותר`)
  console.log(bad ? `\n${bad} נכשלו` : '\nהכול עבר')
  process.exit(bad ? 1 : 0)
}
