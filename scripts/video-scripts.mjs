// מעתיק את תסריטי סרטוני ההסבר מ-kidodo-videos (שאינו ב-GitHub) לקובץ אחד כאן,
// בשביל העמוד /course/scripts. מריצים אחרי כל שינוי ב-kidodo-videos/narration:
//   node scripts/video-scripts.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..', '..', 'kidodo-videos', 'narration')
const out = {}
for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const { lines } = JSON.parse(readFileSync(join(dir, f), 'utf8'))
  out[f.replace(/\.json$/, '')] = lines.map(({ id, say, cap }) => (cap && cap !== say ? { id, say, cap } : { id, say }))
}
writeFileSync(join(import.meta.dirname, '..', 'content', 'videos', 'scripts.json'), JSON.stringify(out, null, 1) + '\n')
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join('\n'))
