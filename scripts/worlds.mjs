// רשימת התחנות של כיתה: docs/worlds/curriculum.md ← content/worlds/g<כיתה>.json
//   node scripts/worlds.mjs 2
// האזורים, המזהים, השמות, התחום והסדר באים מהמסמך. line (מה שהדמות אומרת), games, encounter ו-character נערכים ב-JSON ונשמרים לפי המזהה.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו']
const grade = Number(process.argv[2])
if (!LETTERS[grade - 1]) { console.error('node scripts/worlds.mjs <1-6>'); process.exit(1) }

const root = join(import.meta.dirname, '..')
const file = join(root, 'content', 'worlds', `g${grade}.json`)
const kept = new Map(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).stations.map(s => [s.id, s]) : [])

const doc = readFileSync(join(root, 'docs', 'worlds', 'curriculum.md'), 'utf8').replace(/\r/g, '')
const section = doc.split(/^## /m).find(s => s.startsWith(`כיתה ${LETTERS[grade - 1]}׳`)) ?? ''
const stations = [], areas = []
// הדמויות של LP.cast לפי התור, בלי חזרה בתוך אזור של עד 8. אפרור הוא היריב של הסיפור ולא עומד בדרך
const CAST = ['wizard', 'huntress', 'footballer', 'dancer', 'giantess', 'superhero', 'unicorn', 'warlock']
let domain = ''
for (const row of section.split('\n')) {
  const head = row.match(/^\*\*\d+\. (.*)\*\* · `(\w+)`(?: · `(g\d-area-[\w-]+)`)?/)
  if (head) { domain = head[2]; areas.push({ id: head[3] ?? '', name: head[1], domain, stations: [] }) }
  const m = row.match(/^\| (\d+) \| `(g\d-[\w-]+)` \| (.+?) \|/)
  if (!m) continue
  const old = kept.get(m[2])
  stations.push({ id: m[2], name: m[3].replace(/\s*✱/, ''), domain, line: old?.line ?? '', games: old?.games ?? [],
    encounter: old?.encounter ?? 'duel', character: old?.character ?? CAST[stations.length % CAST.length] })
  areas.at(-1)?.stations.push(m[2])
}

const problems = []
if (!stations.length) problems.push('לא נמצאו תחנות (הכיתה עוד לא פוצלה לפי הכלל שבמסמך?)')
const ids = new Set(stations.map(s => s.id))
if (ids.size !== stations.length) problems.push('מזהה שחוזר פעמיים')
for (const id of kept.keys()) if (!ids.has(id)) problems.push(`${id}: ב-JSON ולא במסמך (המזהה קבוע)`)
for (const a of areas) {
  if (!a.id) problems.push(`אזור ״${a.name}״: חסר מזהה קבוע`)
  if (!a.stations.length) problems.push(`אזור ״${a.name}״: בלי תחנות`)
}
if (new Set(areas.map(a => a.id)).size !== areas.length) problems.push('מזהה אזור שחוזר פעמיים')
for (const s of stations) {
  if (!s.domain) problems.push(`${s.id}: בלי תחום`)
  if (!s.line) problems.push(`${s.id}: חסר משפט לכרטיס`)
  // תרגיל נכתב בתוך {} כדי שיוצג משמאל לימין
  if (/[+−×=<>]|\d : \d/.test(s.line.replace(/\{[^}]*\}/g, ''))) problems.push(`${s.id}: תרגיל בלי {}`)
}
if (problems.length) console.error(problems.join('\n'))
if (stations.length && ids.size >= kept.size) {
  writeFileSync(file, `{\n "grade": ${grade},\n "areas": [\n${areas.map(a => '  ' + JSON.stringify(a)).join(',\n')}\n ],\n "stations": [\n${stations.map(s => '  ' + JSON.stringify(s)).join(',\n')}\n ]\n}\n`)
  console.log(`g${grade}.json: ${areas.length} אזורים, ${stations.length} תחנות`)
}
process.exitCode = problems.length ? 1 : 0
