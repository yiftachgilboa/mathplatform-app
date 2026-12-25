// בודק את המטמונים שבדרך (lib/worlds/treasure.ts): הסיכויים, השינוי מיום ליום, ומה checkFind מקבל ודוחה.
//   npx tsx scripts/check-treasure.ts                  הבדיקות (שניות ספורות)
//   npx tsx scripts/check-treasure.ts --list <ילד>     JSON של כל המציאות של הילד היום, לבדיקת השרת (check-worlds-server.mjs)
import { getWorld } from '@/lib/worlds/content'
import { FINDS } from '@/lib/worlds/land'
import { checkFind, dayAt, findIds, treasure } from '@/lib/worlds/treasure'

const areas = getWorld(2)!.areas, all = areas.flatMap(a => findIds(a.stations).map(id => ({ area: a.id, id })))
const list = process.argv.indexOf('--list')
if (list > 0) {
  console.log(JSON.stringify({ today: dayAt(), old: dayAt(-8), far: dayAt(2), finds: all.map(f => ({ ...f, prize: treasure(process.argv[list + 1], f.area, f.id, dayAt()) })) }))
  process.exit()
}

let bad = 0
const ok = (name: string, pass: boolean, got: unknown = '') => { if (!pass) bad++; console.log(`${pass ? '✓' : '✗'} ${name} ${got}`) }
const near = (name: string, got: number, want: number, off: number) => ok(name, Math.abs(got - want) < off, `${got.toFixed(4)} (${want.toFixed(4)})`)

const KIDS = 60, DAYS = 28, kid = (k: number) => `c0000000-0000-4000-8000-${String(k).padStart(12, '0')}`, day = (d: number) => `2027-02-${String(d).padStart(2, '0')}`
const start = new Map<string, number>()
let n = 0, coins = 0, gems = 0, both = 0, next = 0, kidToo = 0, sideToo = 0
const poor: number[] = []
for (let k = 0; k < KIDS; k++) for (let d = 1; d <= DAYS; d++) {
  let was = false, mine = 0
  all.forEach(({ area, id }, i) => {
    const p = treasure(kid(k), area, id, day(d))
    n++
    if (p === 'coin') coins++
    if (p === 'gem') gems++
    if (p) {
      both++; mine++
      start.set(id, (start.get(id) ?? 0) + 1)
      if (treasure(kid(k), area, id, day(d % DAYS + 1))) next++
      if (treasure(kid(k + 1), area, id, day(d))) kidToo++
    }
    if (i % FINDS && was && p) sideToo++
    was = !!p
  })
  poor.push(mine / all.length)
}
const full = (coins + gems) / n
near('חלק העצמים שיש בהם משהו', full, .4, .01)
near('יהלומים על כל מטבע', gems / coins, .1, .005)
near('מה שמלא היום מלא גם מחר, כמו במקרה', next / both, .4, .01)
near('ואצל ילד עם מזהה סמוך', kidToo / both, .4, .01)
near('ובעצם השכן', sideToo / (n * (FINDS - 1) / FINDS), .16, .01)
const share = [...start.values()].map(v => v / KIDS / DAYS)
ok('אין עצם שתמיד מלא או תמיד ריק', share.length === all.length && Math.min(...share) > .33 && Math.max(...share) < .47, `${Math.min(...share).toFixed(2)} עד ${Math.max(...share).toFixed(2)}`)
ok('אין ילד עם יום עני או עשיר מדי', Math.min(...poor) > .33 && Math.max(...poor) < .48, `${Math.min(...poor).toFixed(2)} עד ${Math.max(...poor).toFixed(2)}`)

const K = kid(1), hit = all.find(f => treasure(K, f.area, f.id, dayAt()))!, miss = all.find(f => !treasure(K, f.area, f.id, dayAt()))!
ok('מציאה אמיתית', checkFind(K, hit.id, dayAt())?.ref === `find:${hit.area}:${hit.id}:${dayAt()}`)
ok('עצם ריק', checkFind(K, miss.id, dayAt()) === null)
ok('מזהים מומצאים', ['', 'x', hit.id + '0', hit.id.replace(/\d$/, '5'), hit.id.replace(/\d$/, '-1'), hit.id.split(':')[0], 'g2-nope:0', `${areas[0].stations[0]}:end:0`, null, 3].every(f => checkFind(K, f, dayAt()) === null))
const sums = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => dayAt(from + i)).every(d => all.some(f => checkFind(K, f.id, d)))
ok('שבעה ימים אחורה ויום אחד קדימה', sums(-7, 1))
ok('ימים אחרים', [dayAt(-8), dayAt(2), '2026-12-32', '2026-1-1', 'today', '', null].every(d => all.every(f => checkFind(K, f.id, d) === null)))
console.log(bad ? `\n${bad} נכשלו` : '\nהכול עבר')
process.exit(bad ? 1 : 0)
