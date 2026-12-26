// בודק את המגרשים של המקדש (ה13): שיש איפה להופיע, שהם פנויים, ושאי אפשר להיתקע כשהמקדש עומד.
//   npx tsx scripts/check-temple.ts        (פחות מדקה)
import { getWorld } from '@/lib/worlds/content'
import { carry, free, guardAt, meetAt, roadOf, route, settle, walk, type Field, type P } from '@/lib/worlds/field'
import { HOUSE, TEMPLE, clearing, tallAt, openLand, viewFor } from '@/lib/worlds/land'
import { placeOf } from '@/lib/worlds/places'
import { rng } from '@/lib/worlds/trail'

let bad = 0
const ok = (name: string, wrong: unknown[], got: unknown = '') => { if (wrong.length) bad++; console.log(`${wrong.length ? '✗' : '✓'} ${name} ${got}${wrong.length ? `\n    ${wrong.length}: ${wrong.slice(0, 6).join(' · ')}` : ''}`) }
const world = getWorld(2)!
const SIZES: [string, number, number, boolean][] = [['מחשב', 860, 640, false], ['מסך מלא', 1920, 1080, false], ['מסך מלא קטן', 1280, 800, false], ['375', 359, 560, true], ['360', 344, 440, true], ['טלפון שוכב', 480, 300, false], ['טאבלט', 620, 850, false]]
const wrong: Record<string, string[]> = Object.fromEntries(['first', 'gap', 'road', 'wall', 'house', 'things', 'stuck', 'door', 'carry', 'high', 'path'].map(k => [k, []]))
const talls: number[][] = SIZES.map(() => [])
let plots = 0, stretches = 0, walks = 0

/** הולך לאורך הדרך כמו הלולאה של AreaScene. null = נתקע */
function go(f: Field, open: Set<string>, from: P, to: P): P | null {
  let p = from
  for (const q of route(f, open, from, to).path) for (let d = Math.hypot(q.x - p.x, q.y - p.y); d >= .01; d = Math.hypot(q.x - p.x, q.y - p.y)) {
    const m = Math.min(12, d), n = walk(f, open, p, (q.x - p.x) / d * m, (q.y - p.y) / d * m)
    if (Math.hypot(n.x - p.x, n.y - p.y) < m * .2) return null
    p = n
  }
  return p
}

world.areas.forEach((area, turn) => {
  const place = placeOf(world.places, turn), open = new Set(area.stations), views = SIZES.map(([, w, h, phone]) => viewFor(w, h, phone, area.stations, turn, place).field)
  views.forEach((f, v) => {
    const at = `${area.id} ${SIZES[v][0]}`, r = rng(turn * 31 + v), has = new Set(f.plots.map(p => p.stretch))
    stretches += f.roads.length; plots += f.plots.length
    // ילד חדש יכול להגיע רק לקטע הראשון, ואחרי קרב אחד לשניים. קטע בלי מגרש: יש אחד בקטע שלידו
    if (!has.has(0)) wrong.first.push(at)
    f.roads.forEach((_, i) => { if (!has.has(i) && !has.has(i - 1) && !has.has(i + 1)) wrong.gap.push(`${at} ${i}`) })
    for (const t of f.plots) {
      const g: Field = { ...f, temple: t }, covers = (p: P, m = 0) => p.x > t.x - TEMPLE.w / 2 - m && p.x < t.x + TEMPLE.w / 2 + m && p.y > t.y - tallAt(t) - m && p.y < t.y + 8 + m, inBox = (p: P, m = 0) => p.x > t.box.x0 - m && p.x < t.box.x1 + m && p.y > t.box.y0 - m && p.y < t.box.y1 + m
      if (roadOf(f, t.stretch).some(p => covers(p, 8))) wrong.road.push(`${at} ${t.stretch}`)
      if (f.barriers.some(b => b.x > t.x - TEMPLE.w / 2 - 30 && b.x < t.x + TEMPLE.w / 2 + 30 || [true, false].some(o => inBox(guardAt(f, b, o), 20) || !free(g, open, meetAt(f, b, true)))) || !free(g, open, t.door) || t.door.y > f.bottom - 4) wrong.wall.push(`${at} ${t.stretch}`)
      for (const h of f.houses) if (Math.abs(h.x - t.x) < (HOUSE.w + TEMPLE.w) / 2 && h.y > t.y - tallAt(t) && h.y - HOUSE.tall < t.y || !free(g, open, h.door) || h.path.some(p => inBox(p, 4))) wrong.house.push(`${at} ${t.stretch}`)
      if (t.y - tallAt(t) < 4 || tallAt(t) < TEMPLE.low * .7 || (v < 3 && tallAt(t) < TEMPLE.tall - 32)) wrong.high.push(`${at} ${t.stretch}`)
      talls[v].push(tallAt(t))
      if (roadOf(f, t.stretch).some(p => Math.abs(p.x - t.x) < TEMPLE.w / 2 && p.y < t.door.y + 20) || go(g, open, t.door, t.path[0]) === null) wrong.path.push(`${at} ${t.stretch}`)
      const glade = clearing(f, t.stretch, place, turn + 1)
      if ([...openLand(f, t.stretch, place, turn + 1), ...(glade ? [glade.at] : [])].some(s => inBox(s, 14) || Math.hypot(s.x - t.door.x, s.y - t.door.y) < 40)) wrong.things.push(`${at} ${t.stretch}`)
      const x0 = t.stretch ? f.barriers[t.stretch - 1].x + 60 : 60, x1 = (f.barriers[t.stretch]?.x ?? f.length - 60) - 60
      const spot = (): P => { for (;;) { const p = { x: x0 + (x1 - x0) * r(), y: f.top + (f.bottom - f.top) * r() }; if (free(g, open, p)) return p } }
      const pairs: [P, P, boolean][] = Array.from({ length: 12 }, (_, k) => [k % 3 === 1 ? t.door : spot(), k % 3 ? spot() : t.door, k % 3 === 0])
      pairs.push([{ x: t.box.x0 - 30, y: t.y - 10 }, { x: t.box.x1 + 30, y: t.y - 10 }, false], [t.door, { x: t.x, y: t.box.y0 - 30 }, false], [spot(), { x: t.x, y: t.y - 20 }, false])
      for (const [a, b, door] of pairs) {
        if (!free(g, open, a)) continue
        walks++
        const end = go(g, open, a, b)
        if (!end) wrong.stuck.push(`${at} ${t.stretch} (${[a.x, a.y, b.x, b.y].map(Math.round)})`)
        else if (door && Math.hypot(end.x - t.door.x, end.y - t.door.y) > 3) wrong.door.push(at)
      }
      const other = views[(v + 1) % views.length], twin = other.plots.find(p => p.stretch === t.stretch), big = { ...other, temple: twin }, moved = settle(big, open, carry(g, big, t.door))
      if (!free(big, open, moved) || (twin && Math.hypot(moved.x - twin.door.x, moved.y - twin.door.y) > 3)) wrong.carry.push(`${at} ${t.stretch}`)
    }
  })
})
ok('יש מגרש בקטע הראשון, לילד שעוד לא עבר אף דמות', wrong.first, `${plots} מגרשים ב-${stretches} קטעים`)
ok('קטע בלי מגרש: יש אחד בקטע שלידו', wrong.gap)
ok('כולו בתוך המסך, ובמחשב בגובה המלא', wrong.high, talls.map((l, v) => `${SIZES[v][0]} ${Math.min(...l)}-${Math.max(...l)}`).join(', '))
ok('מעל השביל, והשביל הקצר פנוי', wrong.path)
ok('לא על השביל ולא מסתיר אותו', wrong.road)
ok('רחוק ממחסומים ומדמויות, ואפשר לעמוד מול הפתח', wrong.wall)
ok('לא על בית, על הדלת שלו או על השבילון', wrong.house)
ok('שום עצם או מציאה במגרש ומול הפתח', wrong.things)
ok('אף הליכה לא נתקעת כשהמקדש עומד', wrong.stuck, walks)
ok('ההליכה אל הפתח מגיעה אליו', wrong.door)
ok('שינוי גודל מול הפתח: נשארים מולו', wrong.carry)
console.log(bad ? `\n${bad} נכשלו` : '\nהכול עבר')
process.exit(bad ? 1 : 0)
