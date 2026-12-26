// ספרי הקסמים (ה22): ספר סגור עם כריכת עור עבה, וספר פתוח וישן. מצוירים בקוד בפאות, כמו שאר הארט. יפתח עוד לא ראה.
import { rng } from '@/lib/worlds/trail'
import { css } from './areaArt'
import type { RGB } from './placeArt'

/** צבעי הכריכות: כהים, ולכל ספר בשורה צבע אחר. glow = הזוהר שמאחוריו */
export const COVERS: { leather: RGB; glow: string }[] = [
  { leather: [112, 34, 48], glow: '255,150,120' },
  { leather: [38, 62, 116], glow: '130,185,255' },
  { leather: [28, 88, 70], glow: '120,235,190' },
]
const BRONZE: RGB = [150, 116, 62], PAPER: RGB = [214, 192, 150]
/** k חיובי = בהיר יותר, שלילי = כהה יותר */
const tint = (c: RGB, k: number) => css(c.map(v => (k > 0 ? v + (255 - v) * k : v * (1 + k))) as RGB)
const poly = (q: number[][], fill: string, more = '') => `<polygon points="${q.map(p => p.map(v => +v.toFixed(1)).join()).join(' ')}" fill="${fill}"${more}/>`
const line = (q: number[][], stroke: string, w: number) => `<polyline points="${q.map(p => p.join()).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`
/** מלבן עם פינות קטומות */
const cut = (x0: number, y0: number, x1: number, y1: number, c: number) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]]

/** הספר הסגור: הכריכה מלפנים, השדרה מימין (ספר בעברית), והדפים מלמטה בין שתי הכריכות */
export const BOOK = { w: 200, h: 252, /** אמצע ההטבעה וגודלה */ x: 88, y: 109, size: 104 }
export function closedBook(i: number): string {
  const { leather: c } = COVERS[i % COVERS.length], r = rng(i * 91 + 5), X0 = 10, X1 = 166, Y0 = 8, Y1 = 214, DX = 26, DY = 30, B = .2
  const at = (x: number, y: number, k: number) => [x + DX * k, y + DY * k]   // k = לעומק הספר: 0 הכריכה הקדמית, 1 האחורית
  let s = ''
  // הכריכה האחורית, הדפים, והתחתית של הכריכה הקדמית
  s += poly([at(X0, Y1, 1 - B), at(X1, Y1, 1 - B), at(X1, Y1, 1), at(X0, Y1, 1)], tint(c, -.5))
  s += poly([at(X0 + 7, Y1 - 5, B), at(X1, Y1 - 5, B), at(X1, Y1 - 5, 1 - B), at(X0 + 7, Y1 - 5, 1 - B)], tint(PAPER, -.12))
  for (let n = 1; n < 6; n++) { const k = B + (1 - 2 * B) * n / 6; s += line([at(X0 + 7, Y1 - 5, k), at(X1, Y1 - 5, k)], tint(PAPER, n % 2 ? -.4 : .25), 1) }
  s += poly([at(X0, Y1, 0), at(X1, Y1, 0), at(X1, Y1, B), at(X0, Y1, B)], tint(c, -.42))
  // השדרה: מעוגלת מעט, עם רצועות בולטות
  const side = (y0: number, y1: number, k0: number, k1: number, f: string) => poly([at(X1, y0, k0), at(X1, y0, k1), at(X1, y1, k1), at(X1, y1, k0)], f)
  s += side(Y0, Y1, 0, .4, tint(c, -.22)) + side(Y0, Y1, .4, .75, tint(c, -.38)) + side(Y0, Y1, .75, 1, tint(c, -.55))
  for (const y of [34, 78, 134, 178]) s += side(y, y + 9, 0, .4, tint(c, .04)) + side(y, y + 9, .4, 1, tint(c, -.3)) + side(y + 9, y + 12, 0, 1, tint(c, -.68))
  // העור: פאות גדולות, ופס של אור לאורך הקצה
  const mx = X0 + 84 + r() * 16, my = 96 + r() * 26, e = [[X0, Y0], [X0 + 92, Y0], [X1, Y0], [X1, 120], [X1, Y1], [X0 + 66, Y1], [X0, Y1], [X0, 88]]
  const shade = [.13, .07, -.02, -.12, -.16, -.08, .01, .09]
  e.forEach((p, n) => { const f = tint(c, shade[n]); s += poly([p, e[(n + 1) % e.length], [mx, my]], f, ` stroke="${f}" stroke-width=".6"`) })
  s += poly([[X0, Y0], [X1, Y0], [X1 - 4, Y0 + 4], [X0 + 4, Y0 + 4]], tint(c, .34)) + poly([[X0, Y0], [X0 + 4, Y0 + 4], [X0 + 4, Y1 - 4], [X0, Y1]], tint(c, .24))
    + poly([[X0, Y1], [X0 + 4, Y1 - 4], [X1 - 4, Y1 - 4], [X1, Y1]], tint(c, -.34)) + poly([[X1, Y0], [X1, Y1], [X1 - 4, Y1 - 4], [X1 - 4, Y0 + 4]], tint(c, -.26))
  // החריץ שליד השדרה, ומסגרת חרוטה
  s += poly([[X1 - 15, Y0 + 4], [X1 - 10, Y0 + 4], [X1 - 10, Y1 - 4], [X1 - 15, Y1 - 4]], tint(c, -.4)) + poly([[X1 - 10, Y0 + 4], [X1 - 8.5, Y0 + 4], [X1 - 8.5, Y1 - 4], [X1 - 10, Y1 - 4]], tint(c, .2))
  const ring = (d: number, w: number) => { const q = cut(X0 + d, Y0 + d, X1 - 15 - d + 4, Y1 - d, 12); return line([...q, q[0]].map(([x, y]) => [x + 1, y + 1]), tint(c, .26), w) + line([...q, q[0]], tint(c, -.52), w) }
  s += ring(15, 1.8) + ring(20, .8)
  // השקע שההטבעה יושבת בו
  const { x, y } = BOOK, oct = (R: number, d = 0) => Array.from({ length: 8 }, (_, n) => { const a = (n + .5) * Math.PI / 4; return [x - 6 + d + Math.cos(a) * R, y + 2 + d + Math.sin(a) * R] })
  s += poly(oct(59, 1.4), tint(c, .24)) + poly(oct(59), tint(c, -.5)) + poly(oct(56, .8), tint(c, -.14))
  // פינות של ברונזה ישנה
  const corner = (cx: number, cy: number, sx: number, sy: number, k: number) => poly([[cx, cy], [cx + 25 * sx, cy], [cx + 16 * sx, cy + 11 * sy], [cx + 11 * sx, cy + 16 * sy], [cx, cy + 25 * sy]], tint(BRONZE, k)) + poly([[cx, cy], [cx + 11 * sx, cy + 16 * sy], [cx, cy + 25 * sy]], tint(BRONZE, k - .2)) + poly([[cx + 6 * sx, cy + 6 * sy], [cx + 10 * sx, cy + 6 * sy], [cx + 10 * sx, cy + 10 * sy], [cx + 6 * sx, cy + 10 * sy]], tint(BRONZE, .35))
  s += corner(X0 - 1, Y0 - 1, 1, 1, .05) + corner(X0 - 1, Y1 + 1, 1, -1, -.18)
  // אבזם שסוגר את הספר
  s += poly([[X0 - 4, 98], [X0 + 17, 100], [X0 + 21, 109], [X0 + 17, 118], [X0 - 4, 120]], tint(BRONZE, -.1)) + poly([[X0 - 4, 98], [X0 + 17, 100], [X0 + 21, 109], [X0 - 4, 109]], tint(BRONZE, .18)) + poly([[X0 + 7, 105], [X0 + 13, 109], [X0 + 7, 113], [X0 + 2, 109]], tint(BRONZE, -.6))
  return s
}

/** הספר הפתוח: כריכה שחוקה, ערימת דפים מכל צד, ושני עמודי קלף עם שוליים אכולים. PAGES = השטח של כל עמוד, הימני ראשון */
export const OPEN = { w: 360, h: 236, pages: [{ x: 192, y: 26, w: 136, h: 172 }, { x: 32, y: 26, w: 136, h: 172 }] }
export function openBook(): string {
  const r = rng(77), leather: RGB = [92, 58, 38], M = 180
  /** צד אחד. d = 1 ימין, -1 שמאל */
  const half = (d: number) => {
    const X = (v: number) => M + d * v
    let s = poly([[X(0), 14], [X(166), 6], [X(174), 14], [X(174), 216], [X(166), 226], [X(0), 230]], tint(leather, d > 0 ? -.2 : -.02)) + poly([[X(0), 222], [X(174), 210], [X(174), 216], [X(166), 226], [X(0), 230]], tint(leather, -.5))
    // ערימת הדפים
    for (let n = 5; n >= 0; n--) s += poly([[X(0), 22 + n], [X(154 + n * 2), 13 + n], [X(154 + n * 2), 207 + n * 1.6], [X(0), 215 + n * 1.6]], tint(PAPER, n % 2 ? -.42 : -.2))
    // הקלף: שוליים לא ישרים
    const edge: number[][] = [[0, 20], [40, 14], [84, 15], [122, 11], [153, 13]]
    for (let y = 30; y < 200; y += 14) edge.push([153 - r() * (r() < .25 ? 8 : 3), y + r() * 5])
    edge.push([152, 206], [116, 207 + r() * 3], [78, 210], [38, 211], [0, 214])
    const at = edge.map(([x, y]) => [X(x), y]), mid = [X(84), 104], tone = (n: number) => .16 - .13 * Math.abs(n / at.length - .5) * 2 + (n % 3 ? 0 : .05) - (d > 0 ? .04 : 0)
    at.slice(1).forEach((p, n) => { const f = tint(PAPER, tone(n)); s += poly([at[n], p, mid], f, ` stroke="${f}" stroke-width=".6"`) })
    const inner = tint(PAPER, .08); s += poly([at[at.length - 1], at[0], mid], inner, ` stroke="${inner}" stroke-width=".6"`)
    // הצל אל הקפל, וכתמים של זמן
    s += poly([[X(0), 20], [X(20), 17], [X(20), 212], [X(0), 214]], 'rgba(70,40,14,.16)') + poly([[X(0), 20], [X(8), 19], [X(8), 213], [X(0), 214]], 'rgba(70,40,14,.26)')
    for (const [x, y, R] of [[140, 28, 17], [130, 190, 22], [34, 196, 12]]) s += poly(Array.from({ length: 7 }, (_, n) => { const a = n / 7 * 6.283, q = R * (.7 + r() * .4); return [X(Math.min(152, x + Math.cos(a) * q)), Math.max(16, Math.min(206, y + Math.sin(a) * q))] }), 'rgba(120,76,28,.13)')
    // מסגרת דקה בדיו שדהה
    const q = cut(24, 28, 143, 196, 9).map(([x, y]) => [X(x), y])
    return s + line([...q, q[0]], 'rgba(74,44,18,.34)', 1.1)
  }
  return half(-1) + half(1) + poly([[M - 1.2, 20], [M + 1.2, 20], [M + 1.2, 214], [M - 1.2, 214]], 'rgba(50,28,10,.6)')
}
