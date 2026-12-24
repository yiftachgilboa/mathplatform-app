// רשימת התחנות של כיתה: docs/worlds/curriculum.md ← content/worlds/g<כיתה>.json
//   node scripts/worlds.mjs 2
// המזהה, השם, התחום והסדר באים מהמסמך. המשפט לכרטיס (line) והמשחקים (games) נערכים ב-JSON ונשמרים לפי המזהה.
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
const stations = []
let domain = ''
for (const row of section.split('\n')) {
  domain = row.match(/^\*\*\d+\. .*\*\* · `(\w+)`/)?.[1] ?? domain
  const m = row.match(/^\| (\d+) \| `(g\d-[\w-]+)` \| (.+?) \|/)
  if (!m) continue
  const old = kept.get(m[2])
  stations.push({ id: m[2], name: m[3].replace(/\s*✱/, ''), domain, line: old?.line ?? '', games: old?.games ?? [] })
}

const problems = []
if (!stations.length) problems.push('לא נמצאו תחנות (הכיתה עוד לא פוצלה לפי הכלל שבמסמך?)')
const ids = new Set(stations.map(s => s.id))
if (ids.size !== stations.length) problems.push('מזהה שחוזר פעמיים')
for (const id of kept.keys()) if (!ids.has(id)) problems.push(`${id}: ב-JSON ולא במסמך (המזהה קבוע)`)
for (const s of stations) {
  if (!s.domain) problems.push(`${s.id}: בלי תחום`)
  if (!s.line) problems.push(`${s.id}: חסר משפט לכרטיס`)
  // תרגיל נכתב בתוך {} כדי שיוצג משמאל לימין
  if (/[+−×=<>]|\d : \d/.test(s.line.replace(/\{[^}]*\}/g, ''))) problems.push(`${s.id}: תרגיל בלי {}`)
}
if (problems.length) console.error(problems.join('\n'))
if (stations.length && ids.size >= kept.size) {
  writeFileSync(file, `{\n "grade": ${grade},\n "stations": [\n${stations.map(s => '  ' + JSON.stringify(s)).join(',\n')}\n ]\n}\n`)
  console.log(`g${grade}.json: ${stations.length} תחנות`)
}
process.exitCode = problems.length ? 1 : 0
