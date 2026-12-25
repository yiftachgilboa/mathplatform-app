// בודק את הבתים שבדרך (ה12): איפה הם עומדים, שאי אפשר ללכת דרכם או להיתקע בהם, ומה מגרילים בכל חנות.
//   npx tsx scripts/check-houses.ts        (כחצי דקה). השרת עצמו: check-worlds-server.mjs
import { BOXES, GIFT_BOX, HOUSE_SHOPS, SHOP, mockShop, rollItem, slotOf, type Look, type ShopState } from '@/lib/shop/config'
import { getWorld } from '@/lib/worlds/content'
import { carry, free, meetAt, roadOf, route, settle, walk, type Field, type P } from '@/lib/worlds/field'
import { HOUSE, finds, viewFor } from '@/lib/worlds/land'
import { placeOf } from '@/lib/worlds/places'
import { rng } from '@/lib/worlds/trail'

let bad = 0
const ok = (name: string, wrong: unknown[], got: unknown = '') => { if (wrong.length) bad++; console.log(`${wrong.length ? '✗' : '✓'} ${name} ${got}${wrong.length ? `\n    ${wrong.length}: ${wrong.slice(0, 6).join(' · ')}` : ''}`) }
const world = getWorld(2)!
const SIZES: [string, number, number, boolean][] = [['מחשב', 860, 640, false], ['מסך מלא', 1920, 1080, false], ['מסך מלא קטן', 1280, 800, false], ['375', 359, 560, true], ['360', 344, 440, true], ['טלפון שוכב', 480, 300, false], ['טאבלט', 620, 850, false]]

/** הולך לאורך הדרך כמו הלולאה של AreaScene. null = נתקע, אחרת איפה עצר */
function go(f: Field, open: Set<string>, from: P, to: P): { at: P | null; long: number; end: P } {
  const { path } = route(f, open, from, to)
  let p = from, long = 0
  for (const q of path) for (let d = Math.hypot(q.x - p.x, q.y - p.y); d >= .01; d = Math.hypot(q.x - p.x, q.y - p.y)) {
    const m = Math.min(12, d), n = walk(f, open, p, (q.x - p.x) / d * m, (q.y - p.y) / d * m)
    if (Math.hypot(n.x - p.x, n.y - p.y) < m * .2) return { at: null, long, end: p }
    p = n; long += m
  }
  return { at: p, long, end: path.at(-1)! }
}

const wrong: Record<string, string[]> = Object.fromEntries(['count', 'same', 'road', 'wall', 'stuck', 'door', 'far', 'finds', 'carry', 'near'].map(k => [k, []]))
let houses = 0, walks = 0
const kinds = new Map<string, number>()
world.areas.forEach((area, turn) => {
  const place = placeOf(world.places, turn), open = new Set(area.stations), n = area.stations.length, keys: string[] = []
  const views = SIZES.map(([, w, h, phone]) => viewFor(w, h, phone, area.stations, turn, place).field)
  views.forEach((f, v) => {
    const at = `${area.id} ${SIZES[v][0]}`, r = rng(turn * 31 + v)
    keys.push(f.houses.map(h => h.id + h.slot + h.stretch).join())
    if (f.houses.length !== Math.floor(n / 2) || new Set(f.houses.map(h => h.slot)).size !== f.houses.length) wrong.count.push(`${at}: ${f.houses.length}/${n}`)
    if (!v) f.houses.forEach(h => kinds.set(h.slot, (kinds.get(h.slot) ?? 0) + 1))
    if (turn && !v && f.houses[0].slot === viewFor(860, 640, false, world.areas[turn - 1].stations, turn - 1, place).field.houses[0].slot) wrong.near.push(at)
    for (const h of f.houses) {
      houses++
      const road = roadOf(f, h.stretch), inBox = (p: P, m = 0) => p.x > h.box.x0 - m && p.x < h.box.x1 + m && p.y > h.box.y0 - m && p.y < h.box.y1 + m
      // הציור לא מכסה את השביל, והבית לא עומד עליו
      if (road.some(p => (p.x > h.x - HOUSE.w / 2 - 10 && p.x < h.x + HOUSE.w / 2 + HOUSE.sign && p.y > h.y - HOUSE.tall && p.y < h.y + 24) || inBox(p, 16))) wrong.road.push(at)
      if (f.barriers.some(b => b.x > h.box.x0 - 60 && b.x < h.box.x1 + 60) || !free(f, open, h.door) || h.door.y > f.bottom - 4) wrong.wall.push(at)
      for (const s of finds(f, h.stretch, place, turn + 1)) if (inBox(s, 14) || Math.hypot(s.x - h.door.x, s.y - h.door.y) < 40) wrong.finds.push(`${at} ${s.id}`)
      // הליכות: אל הדלת, ממנה, ודרך הבית מצד לצד
      const x0 = h.stretch ? f.barriers[h.stretch - 1].x + 60 : 60, x1 = (f.barriers[h.stretch]?.x ?? f.length - 60) - 60
      const spot = (): P => { for (;;) { const p = { x: x0 + (x1 - x0) * r(), y: f.top + (f.bottom - f.top) * r() }; if (free(f, open, p)) return p } }
      const pairs: [P, P, boolean][] = Array.from({ length: 24 }, (_, k) => [k % 3 === 1 ? h.door : spot(), k % 3 ? spot() : h.door, k % 3 === 0])
      pairs.push([{ x: h.box.x0 - 30, y: h.y - 10 }, { x: h.box.x1 + 30, y: h.y - 10 }, false], [h.door, { x: h.x, y: h.box.y0 - 30 }, false], [spot(), { x: h.x, y: h.y - 20 }, false])
      for (const [a, b, door] of pairs) {
        if (!free(f, open, a)) continue
        walks++
        const w = go(f, open, a, b)
        if (!w.at) wrong.stuck.push(`${at} (${[a.x, a.y, b.x, b.y].map(Math.round)})`)
        else if (door && Math.hypot(w.at.x - h.door.x, w.at.y - h.door.y) > 3) wrong.door.push(at)
        else if (w.long > Math.hypot(a.x - b.x, a.y - b.y) * 2 + 620) wrong.far.push(`${at} ${Math.round(w.long)}`)
      }
      // קפיצה מהכרטיס ושינוי גודל: אף פעם לא בתוך בית
      const other = views[(v + 1) % views.length], moved = settle(other, open, carry(f, other, h.door)), twin = other.houses.find(o => o.id === h.id)!
      if (Math.hypot(moved.x - twin.door.x, moved.y - twin.door.y) > 3) wrong.carry.push(at)
    }
    for (const b of f.barriers) if (!free(f, open, meetAt(f, b, true))) wrong.wall.push(`${at} ${b.id}`)
  })
  if (new Set(keys).size > 1) wrong.same.push(area.id)
})
ok('בית לכל שתי דמויות, ובאזור אחד אין שתי חנויות מאותו סוג', wrong.count, houses)
ok('אותם בתים, אותם סוגים ואותו קטע בכל גודל מסך', wrong.same)
ok('אזור שכן לא מתחיל באותה חנות', wrong.near, [...kinds].map(k => k.join(' ')).join(', '))
ok('לא על השביל ולא מסתיר אותו', wrong.road)
ok('רחוק ממחסומים, ואפשר לעמוד מול הדלת ואחרי קפיצה מהכרטיס', wrong.wall)
ok('אין מטמון בתוך הבית או מול הדלת', wrong.finds)
ok('אף הליכה לא נתקעת', wrong.stuck, walks)
ok('ההליכה אל הדלת מגיעה אליה', wrong.door)
ok('העקיפה לא ארוכה מדי', wrong.far)
ok('שינוי גודל מול הדלת: נשארים מולה', wrong.carry)

console.log('\nההגרלה')
const looks: Look[] = [{}, { hat: { color: '#ef5c55', kind: 'cap' }, shirt: { color: '#ef5c55' }, hair: { color: '#4fae55', kind: 'long' }, glasses: { color: '#f58b2e', kind: 'round' } }]
const boxes = [...BOXES.map(b => b.id), GIFT_BOX], waiting = new Set((SHOP.items as { slot: string; kinds?: string[]; waiting?: boolean }[]).filter(i => i.waiting).flatMap(i => (i.kinds ?? ['']).map(k => i.slot + k)))
for (const { slot, name } of HOUSE_SHOPS) {
  const out: string[] = [], seen = new Set<string>()
  for (const look of looks) for (const box of boxes) for (let i = 0; i < 400; i++) {
    const it = rollItem(box, look, false, slot)
    if (!it || it.slot !== slot || it.box !== box || waiting.has(it.slot + (it.kind ?? ''))) out.push(JSON.stringify(it))
    else { seen.add(it.kind ?? ''); if (look[slot] && look[slot].kind === it.kind) out.push('מה שכבר לובשים') }
  }
  ok(`${name}: רק הסוג שלה`, out, `${seen.size} סוגים`)
}
const all = new Set(Array.from({ length: 6000 }, () => rollItem('red', {})!.slot))
ok('בלי סוג: כל הפריטים, כמו קודם', all.size === 9 ? [] : [[...all].join()])
ok('סוג לא מוכר הוא החנות הרגילה', ['', 'x', null, undefined, 3, {}, ['hat'], '__proto__'].filter(v => slotOf(v) !== undefined))
const s0: ShopState = { coins: 200, look: {}, pending: null, gifts: 0, started: true }, a = mockShop(s0, { action: 'buy', box: 'red', slot: 'hat' }).shop, b = mockShop(a, { action: 'buy', box: 'blue', slot: 'shoes' }).shop
ok('קופסה ששולמה בחנות הכובעים ונפתחת בחנות הנעליים: נעליים, בלי תשלום נוסף', a.coins === 80 && a.pending?.slot === 'hat' && b.coins === 80 && b.pending?.slot === 'shoes' && b.pending.box === 'blue' ? [] : [JSON.stringify([a, b])])
console.log(bad ? `\n${bad} נכשלו` : '\nהכול עבר')
process.exit(bad ? 1 : 0)
