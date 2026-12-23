// התמונה של מסך הסיפור: הקרחת, מעגל אבני הכוח, היער שמקבל צבע אבן אחרי אבן, והטירה של אפרור מעליו.
// סטטי בשלב הזה. הכול מספריית הארט (art/lowpoly.js); 1200×800.
import type { StoryScene } from '@/lib/course/story'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל */
const STONES = 12
// x, y, size, kind: from the circle outward, the order in which they get their colour
const TREES: [number, number, number, string][] = [[-330, 60, 210, 'round'], [335, 75, 200, 'pine'], [-420, -40, 225, 'pine'], [430, -30, 230, 'round'], [-225, 205, 180, 'pine'], [470, 215, 175, 'round'], [-500, 110, 230, 'tall'], [520, 120, 235, 'pine'], [-90, 265, 150, 'round'], [100, 275, 160, 'pine'], [-560, -20, 240, 'round'], [585, 10, 235, 'tall'], [-360, 235, 185, 'round'], [375, 245, 190, 'pine'], [-640, 180, 230, 'pine'], [660, 190, 225, 'round'], [-530, -190, 60, 'bush'], [500, -200, 56, 'bush'], [-300, -215, 40, 'bush'], [330, -225, 44, 'bush']]

/** n = כמה אבנים חזרו (0–12); icons = הסמלים שעליהן, לפי הסדר */
export function storyScene(LP: any, n: number, icons: string[], look: any, sc: StoryScene): string {
  const M = LP.make, ap = sc.aphror, theme = (name: string) => LP['useTheme'](name)
  const T = theme(LP.fadeTheme(n / STONES)), OX = 600, OY = 600, cam = LP.camera({ ox: OX, oy: OY }), put = (o: any, c = cam) => LP.drawLayered(o, c)
  let s = LP.scenes.meadow({ id: 'sty', clear: [-200, 1400] })
  s += `<defs><radialGradient id="pow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd76a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>`
  const land = M.island({ rx: 980, ry: 600, depth: 700, seed: 31 }); s += LP.draw(land, cam)
  const things: { y: number; o: any; after?: string }[] = TREES.map(([x, y, size, kind], i) => { theme(i / TREES.length < n / STONES ? 'day' : LP.fadeTheme(0))
    const o = { x, y, size, seed: 40 + i * 3, detail: 0 }; return { y, o: kind === 'pine' ? M.pine(o) : kind === 'bush' ? M.bush(o) : M.tree({ ...o, kind }) }; })
  theme(LP.fadeTheme(n / STONES))
  // thirteen places in the circle, twelve stones: the thirteenth is the gap at the back (the secret of chapter 9)
  const glows: string[] = []
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI / 2 + (i + .5) / 13 * Math.PI * 2, x = Math.cos(a) * 205, y = Math.sin(a) * 165 - 20
    const spot = LP.project([x, y, 0], cam)
    s += `<ellipse cx="${spot[0].toFixed(1)}" cy="${spot[1].toFixed(1)}" rx="31" ry="13" fill="${T.shadow}" opacity=".32"/>`
    if (i === 6) continue
    const k = i < 6 ? i : i - 1; if (k >= icons.length) continue
    const st = M.rock({ x, y, size: 58, h: 1.45, seed: 300 + i, mat: LP.themes.day.mat.stone }), c = LP.project([x, y - 20, 36], cam)
    glows.push(`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="62" fill="url(#pow)"/>`)
    things.push({ y, o: st, after: `<g transform="translate(${(c[0] - 13).toFixed(1)},${(c[1] - 13).toFixed(1)}) scale(1.08)" fill="none" stroke="#ffe9a0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></g>` })
  }
  const who = (o: any, y: number) => things.push({ y, o })
  who(LP.character('huntress', { pose: 'stand', t: .2, rot: .35, size: 118, x: -95, y: -20 }), -20)
  who(LP.hero(look, { pose: n === STONES ? 'cheer' : 'stand', t: .3, rot: -.3, size: 118, x: 30, y: -40 }), -40)
  if (sc.twoYaaras) who(LP.character('huntress', { pose: 'stand', t: .2, rot: -.35, size: 118, x: 150, y: -30 }), -30)
  if (sc.kotz) who(M.hedgehog({ size: 72, x: 125, y: -30, pose: 'stand', t: .2, rot: -.35 }), -30)
  // on the ground he comes without his staff
  if (ap?.at === 'ground') who(LP.hero({ ...LP.cast.aphror.look, held: undefined }, { ...LP.cast.aphror.o, size: 118, x: 300, y: -60, t: .2, rot: -.4, pose: ap.pose, expression: ap.expression }), -60)
  things.sort((a, b) => b.y - a.y)
  s += `<g fill="${T.shadow}" opacity=".3">${things.map(t => LP.castShadow(t.o, cam)).join('')}</g>`
  // the castle hangs over the forest; with the last stones it comes down, a little crooked
  const drop = Math.max(0, n - 9) / 3, far = LP.camera({ a: .24, ox: 850, oy: n === STONES ? 392 : 352 + 40 * drop })
  const cs = M.castle({ size: 305, tilt: n >= 10 ? -.07 : 0, landed: n === STONES, links: n === STONES ? 0 : 7 })
  const back = things.filter(t => t.y > 150), front = things.filter(t => t.y <= 150)
  s += put(cs, far)
  if (ap?.at === 'castle') s += put(LP.character('aphror', { size: 92, x: -92, y: -78, t: .2, rot: -.3, pose: ap.pose, expression: ap.expression }), far)
  s += back.map(t => put(t.o) + (t.after || '')).join('') + glows.join('') + front.map(t => put(t.o) + (t.after || '')).join('')
  theme('day')
  return s
}
