// מה עומד בשטח של אזור: עצים, אשכולות, סלעים וציוני דרך, קטע אחרי קטע. נתונים בלבד, והציור ב-components/worlds/areaArt.ts.
// קטע i = הדרך מהדמות הקודמת עד דמות i. האחרון נגמר בפורטל. כל קטע מחושב לבד, ולכן אפשר לבנות רק את מה שליד הילד.
import { HOUSE_SHOPS } from '@/lib/shop/config'
import { guardAt, layout, meetAt, roadOf, type Box, type Field, type House, type P, type Site } from './field'
import { isFlat, widthOf, type Place, type Thing } from './places'
import { rng, smooth } from './trail'

/** עצם אחד בקבוצה. dx, dy = ביחס לרגליים של הקבוצה, v = גרסת הציור */
type Part = { t: Thing; h: number; v: number; dx: number; dy: number }
/** קבוצה שעומדת במקום אחד. id = רק למה שהילד יכול למצוא (finds): קבוע לאזור, בכל גודל מסך */
export type Spot = { id?: string; x: number; y: number; parts: Part[] }

export const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)

/** כמה דברים אפשר למצוא בכל קטע. אותו מספר בטלפון ובמחשב */
export const FINDS = 5
/** המזהה של מציאה n בקטע i. הקטע שאחרי הדמות האחרונה: end */
export const findId = (ids: string[], i: number, n: number) => `${i < ids.length ? ids[i] : ids[i - 1] + ':end'}:${n}`

/** מידות הבית: הרוחב של הקיר, הגובה על המסך, העומק, הדלת ביחס לאמצע, וכמה השלט בולט מימין */
export const HOUSE = { w: 180, tall: 184, deep: 32, door: -40, sign: 92 }

const one = (t: Thing, r: () => number, h = t.h): Part[] => [{ t, h, v: Math.floor(r() * 3), dx: 0, dy: 0 }]
/** אשכול: אחד גדול, והשאר קטנים סביבו */
const bunch = (t: Thing, r: () => number): Part[] => Array.from({ length: 4 + Math.floor(r() * 3) }, (_, n) => {
  const a = n * 2.4 + r(), d = n ? 13 + r() * 20 : 0
  return { t, h: Math.round(n ? t.h * .7 : t.h), v: n % 3, dx: Math.cos(a) * d, dy: Math.sin(a) * d * .5 }
}).sort((a, b) => a.dy - b.dy)

/** הקטע הפנוי, בלי המחסומים שבקצוות ובלי מה שמטיל צל על נחל */
const span = (f: Field, i: number) => ({ from: i ? f.barriers[i - 1].x + 130 : 60, to: i < f.barriers.length ? f.barriers[i].x - 150 : f.portal.x - 60 })

/** מה שעצם לא מסתיר: השביל, והמקום שהדמות והילד עומדים בו אחרי שהמעבר נפתח */
const viewOf = (f: Field, i: number): P[] => { const b = f.barriers[i]; return b ? [...roadOf(f, i), guardAt(f, b, true), meetAt(f, b, true)] : roadOf(f, i) }
/** נקודה שמתאימה לעצם שגבוה h: לא על השביל ולא מסתירה אותו */
const offRoad = (road: P[], x: number, y: number, h: number) => !road.some(p => Math.abs(p.x - x) < 60 && p.y > y - h - 26 && p.y < y + 44)

/**
 * בתים בדרך (ה12): אחד לכל שתי דמויות, בקטע שאחרי הראשונה או אחרי השנייה שבהן. הקטע והסוג קבועים לאזור בכל גודל מסך.
 * עומדים ליד השביל ולא מסתירים אותו. turn = מספר האזור
 */
function houses(f: Field, turn: number): House[] {
  const n = f.barriers.length, r = rng(turn * 613 + 29), out: House[] = []
  for (let k = 0; k * 2 + 1 < n; k++) {
    const stretch = k * 2 + 1 + (r() < .5 ? 1 : 0), jitter = r(), at = lot(f, stretch, jitter), shop = HOUSE_SHOPS[(turn * 2 + k) % HOUSE_SHOPS.length]
    if (at) out.push({ id: `${f.barriers[k * 2].id}:house`, slot: shop.slot, stretch, ...at })
  }
  return out
}
/** המקדש (ה13, ה21). tall = הגובה המלא. במסך נמוך הוא נמוך יותר, ועד low הרוחב לא משתנה. הוא מופיע רק כשמד הקסם מלא, ולכן לכל קטע יש מגרש ששמור לו תמיד */
export const TEMPLE = { w: 232, tall: 432, low: 330 }
export const tallAt = (t: Site) => t.tall ?? TEMPLE.tall
export const TEMPLE_ID = 'temple'

/** המגרשים של המקדש: תמיד מעל השביל, כדי שיראו שמגיעים אליו, וגבוה ככל שהמסך מרשה. קרוב ככל האפשר לדמות שעברו, ולא על בית או על השבילון שלו */
function plots(f: Field): Site[] {
  return f.roads.flatMap((_, i) => {
    const { from, to } = span(f, i), road = roadOf(f, i), home = houseIn(f, i), half = TEMPLE.w / 2, wish = from + (to - from) * -.1
    let best: { x: number; y: number; tall: number; score: number } | null = null
    for (let x = from + half + 40; x < to - half - 30; x += 20) {
      const ys = road.filter(p => Math.abs(p.x - x) < half + 40).map(p => p.y)
      if (!ys.length) continue
      // הכי נמוך שאפשר: צמוד לשביל. כשיש מקום הוא מתרחק, ורואים את השביל הקצר שמוביל אליו
      const near = Math.min(...ys) - 80, y = Math.max(Math.min(near, TEMPLE.tall + 12), near - 60), tall = Math.min(TEMPLE.tall, Math.round(y - 6)), score = tall * 3 - Math.abs(x - wish)
      if (y < f.top + 4 || tall < TEMPLE.low * .7 || score <= (best?.score ?? -Infinity)) continue
      if (!home || !(meets(home, x, y, tall) || home.path.some(p => Math.abs(p.x - x) < half + 30 && p.y > y - tall && p.y < y + 60))) best = { x, y, tall, score }
    }
    if (!best) return []
    const { x, y, tall } = best, door = { x, y: y + 22 }, gate = road.filter(p => p.y > y + 66).reduce((a, p) => (Math.hypot((p.x - x) * 1.6, p.y - y) < Math.hypot((a.x - x) * 1.6, a.y - y) ? p : a)), down = gate.y - door.y
    // מאחור אי אפשר ללכת: שם המקדש היה מסתיר את הילד
    const y0 = y - tall + 110
    return [{ id: TEMPLE_ID, stretch: i, x, y, tall, door, path: smooth([gate, { x: x + (gate.x - x) * .45, y: door.y + down * .72 }, { x, y: door.y + down * .3 }, door]), box: { x0: x - half - 12, x1: x + half + 12, y0: y0 < f.top + 30 ? f.top - 1 : y0, y1: y + 6 } }]
  })
}
const meets = (h: House, x: number, y: number, tall: number) => x + TEMPLE.w / 2 + 20 > h.x - HOUSE.w / 2 && x - TEMPLE.w / 2 - 20 < h.x + HOUSE.w / 2 + HOUSE.sign && y + 60 > h.y - HOUSE.tall && y - tall < h.y + 60
export const plotIn = (f: Field, i: number) => f.plots.find(p => p.stretch === i)

/** המגרש: מעל השביל או מתחתיו, עם מקום לעמוד מול הדלת. where = איפה בקטע מעדיפים, 0 עד 1 */
function lot(f: Field, i: number, where: number): Omit<Site, 'id' | 'stretch'> | null {
  const { from, to } = span(f, i), road = roadOf(f, i), half = HOUSE.w / 2, wish = from + (to - from) * (.25 + .5 * where)
  let best: { x: number; y: number; score: number } | null = null
  for (let x = from + half + 40; x < to - half - HOUSE.sign; x += 20) {
    const ys = road.filter(p => p.x > x - half - 40 && p.x < x + half + HOUSE.sign + 10).map(p => p.y)
    if (!ys.length) continue
    // y0, y1 = הטווח שהקיר הקדמי יכול לעמוד בו. מעל השביל נשאר מקום לעמוד מול הדלת
    for (const [y0, y1, near] of [[f.top + 4, Math.min(...ys) - 78, 1], [Math.max(...ys) + HOUSE.tall + 26, f.bottom - 30, 0]]) {
      if (y1 < y0) continue
      const y = near ? Math.max(y0, y1 - 90) : Math.min(y1, y0 + 50), score = -Math.abs(x - wish)
      if (score > (best?.score ?? -Infinity)) best = { x, y, score }
    }
  }
  if (!best) return null
  const { x, y } = best, door = { x: x + HOUSE.door, y: y + 22 }, over = road.some(p => Math.abs(p.x - x) < half && p.y < y)
  const side = over ? { x: x - half - 60, y } : door, gate = road.reduce((a, p) => (Math.hypot(p.x - side.x, p.y - side.y) < Math.hypot(a.x - side.x, a.y - side.y) ? p : a))
  const path = smooth(over ? [gate, { x: side.x, y: y + 34 }, { x: side.x + 50, y: y + 42 }, { x: door.x, y: y + 36 }, door] : [gate, { x: door.x, y: door.y + (gate.y - door.y) * .4 }, door])
  return { x, y, door, path, box: { x0: x - half - 12, x1: x + half + 12, y0: y - HOUSE.deep < f.top + 30 ? f.top - 1 : y - HOUSE.deep - 8, y1: y + 6 } }   // מאחור אין רצועה צרה שנתקעים בה
}
/** עצם בגובה h ליד הבית: לא בתוכו, לא צמוד אליו ולא מסתיר אותו או את השבילון שלו */
const offHouse = (g: House | undefined, x: number, y: number, h: number) => !g || !((x > g.x - HOUSE.w / 2 - 46 && x < g.x + HOUSE.w / 2 + HOUSE.sign + 30 && y > g.y - HOUSE.tall * .7 && y < g.y + 40 + h) || g.path.some(p => Math.abs(p.x - x) < 46 && y > p.y - 24 && y < p.y + h + 16))
/** על המגרש של המקדש, על השביל שלו, או במקום שיסתיר אותו או יוסתר מאחוריו */
const offPlot = (g: Site | undefined, x: number, y: number, h: number) => !g || !((Math.abs(x - g.x) < TEMPLE.w / 2 + 34 && y > g.y - tallAt(g) * .85 && y < g.y + 44 + h) || g.path.some(p => Math.abs(p.x - x) < 50 && y > p.y - 24 && y < p.y + h + 16))
const houseIn = (f: Field, i: number) => f.houses.find(h => h.stretch === i)

/** כמה יחידות עולם נכנסות בחלון, והשטח. במחשב הדמויות קטנות ב-50% ובטלפון לא. המרחק ביניהן: רוחב המסך ועוד השלט, כדי שלא יראו שתיים יחד */
export function viewFor(w: number, h: number, phone: boolean, ids: string[], turn: number, place: Place) {
  const part = (n: number) => Math.min(1, Math.max(0, n)), small = 1 - .5 * part((Math.min(w, h * 1.5) - 480) / 380)
  const scale = Math.min(w / (510 + 714 * part((w - 360) / 740)), h / 540) * small, H = h / scale
  const top = Math.max(200, Math.min(290, H * .36), H * .28), step = Math.max(ROOM, (w + (phone ? 100 : 172)) / scale), field = layout(ids, top, H - 44, turn, place.blocks.length, step)
  field.houses = houses(field, turn)
  field.plots = plots(field)
  field.land = field.roads.map((_, i) => openLand(field, i, place, turn + 1))
  field.trees = field.land.map(list => list.flatMap(s => s.parts.flatMap(p => (standsIn(place, p.t) ? [footOf(p, s, place.tall.includes(p.t))] : []))))
  return { scale, H, VW: w / scale, field }
}
/** המרחק הקטן ביותר בין דמות לדמות, כדי שגם בטלפון יהיה מקום לעיקול */
const ROOM = 960

/** ציוני הדרך שבתוך האזור. בלי בית רגיל: באזור בית הוא תמיד חנות (ה12), ואחד שלא נפתח מבלבל (ה16). במפת העולם הוא נשאר */
const sightsOf = (place: Place): Thing[] => [place.landmark, ...place.sights].filter(t => t.mk !== 'house')

/** קרחת: ציון דרך רחוק מהשביל, ושבילון של אבנים שמוביל אליו. at = הרגליים שלו, path = השבילון */
const SIGHT = 1.2   // גדול קצת מהרגיל, כדי שיזמין לבוא
export type Clearing = { at: P; thing: Thing; path: P[] }
/** בערך בכל קטע שלישי, איפה שיש הכי הרבה מקום. בלי מקום אין קרחת, וגם לא בקטע שיש בו בית */
export function clearing(f: Field, i: number, place: Place, seed: number): Clearing | null {
  if ((i + seed) % 3 !== 1 || !i || i >= f.barriers.length || houseIn(f, i)) return null
  const { from, to } = span(f, i), road = roadOf(f, i), things = sightsOf(place).filter(t => !isFlat(t)), thing = things[(i + seed) % things.length], tall = thing.h * 1.36 * SIGHT, plot = plotIn(f, i)
  let best: { at: P; score: number } | null = null
  for (let x = from + 130; x < to - 130; x += 40) {
    const ys = road.filter(p => Math.abs(p.x - x) < 130).map(p => p.y)
    if (!ys.length) continue
    const up = Math.min(...ys) - f.top, down = f.bottom - Math.max(...ys) - tall
    for (const [room, above] of [[up, true], [down, false]] as const) {
      // הרבה מקום, ולא צמוד למחסום
      const far = Math.min(room - 30, 430), score = far - Math.abs(x - (from + to) / 2) * .12
      const y = above ? f.top + room - far : f.bottom - room + far
      if (far > 100 && score > (best?.score ?? -Infinity) && (!plot || Math.abs(x - plot.x) > 250 || y < plot.y - tallAt(plot) - 30 || y > plot.y + tall + 50)) best = { score, at: { x, y } }
    }
  }
  if (!best) return null
  // מהשביל אל הצד של ציון הדרך, ואז לחזית שלו
  const { at } = best, door = { x: at.x, y: at.y + 24 }, side = (i + seed) % 2 ? 1 : -1
  const gate = road.reduce((a, p) => (Math.hypot(p.x - at.x - side * 130, p.y - at.y) < Math.hypot(a.x - at.x - side * 130, a.y - at.y) ? p : a))
  return { at, thing, path: smooth([gate, { x: at.x + side * 120, y: gate.y + (door.y - gate.y) * .6 }, { x: at.x + side * 70, y: door.y + 6 }, door]) }
}

/** מה שהילד יכול למצוא בקטע: עצם אחד או אשכול, לפעמים ליד השביל ולפעמים בקצה השטח. האחרון ליד הקרחת, אם יש */
export function finds(f: Field, i: number, place: Place, seed: number): Spot[] {
  const { from, to } = span(f, i), road = viewOf(f, i), kinds = [...place.bunch, ...place.low].filter(t => !isFlat(t)), ids = f.barriers.map(b => b.id), glade = clearing(f, i, place, seed), home = houseIn(f, i), plot = plotIn(f, i), out: Spot[] = []
  for (let n = 0; n < FINDS; n++) {
    const id = findId(ids, i, n), r = rng(hash(id)), t = kinds[Math.floor(r() * kinds.length)], parts = place.bunch.includes(t) ? bunch(t, r) : one(t, r), close = r() < .5, spot = { id, x: 0, y: 0, parts }
    // מנסים מקומות עד שאחד פנוי. בקטע צפוף מוותרים על המרחק מהשכנים, ובסוף מחפשים בכל הקטע
    for (let k = 0; k < 240; k++) {
      spot.x = from + (to - from) * (k < 80 ? (n + r()) / FINDS : r()); spot.y = f.top + 34 + (f.bottom - f.top - 34) * r()
      if (close && k < 40) { const p = road[Math.floor(r() * (road.length - 2))]; spot.x = p.x + (r() - .5) * 160; spot.y = p.y + (r() < .5 ? -1 : 1) * (60 + r() * 60) }
      if (glade && n === FINDS - 1 && k < 40) { spot.x = glade.at.x + (r() < .5 ? -1 : 1) * (100 + r() * 60); spot.y = glade.at.y + 10 + r() * 50 }
      if (home && n === FINDS - 1 && k < 40) { spot.x = r() < .5 ? home.x - 145 - r() * 60 : home.x + HOUSE.sign + 125 + r() * 60; spot.y = home.y - 10 + r() * 60 }
      if (spot.x < from || spot.x > to || spot.y < f.top + 24 || spot.y > f.bottom || !offRoad(road, spot.x, spot.y, t.h * 1.36) || !offHouse(home, spot.x, spot.y, t.h * 1.36) || !offPlot(plot, spot.x, spot.y, t.h * 1.36)) continue
      if (k > 60 || !(onGlade(glade, spot.x, spot.y, n === FINDS - 1 ? 60 : 130) || out.some(s => Math.hypot(s.x - spot.x, s.y - spot.y) < 120))) break
    }
    out.push(spot)
  }
  return out
}
/** על ציון הדרך של הקרחת, או על השבילון */
const onGlade = (g: Clearing | null, x: number, y: number, room: number) => !!g && (Math.hypot(g.at.x - x, (g.at.y - 20 - y) * 1.2) < room || g.path.some(p => Math.hypot(p.x - x, p.y - y) < 44))

/** השטח הפתוח בקטע: המציאות והקרחת, ומסביבן חורשות ואשכולות, בלי להסתיר את השביל */
export function openLand(f: Field, i: number, place: Place, seed: number): Spot[] {
  const r = rng(seed * 977 + i * 31 + 7), { from, to } = span(f, i), road = viewOf(f, i), out = finds(f, i, place, seed), singles = [...place.low, ...place.bunch].filter(t => !isFlat(t)), glade = clearing(f, i, place, seed), home = houseIn(f, i), plot = plotIn(f, i)
  /** h = הגובה שמעל הרגליים: עץ שעומד מתחת לשביל לא מכסה אותו, וגם לא את השבילון */
  const fits = (x: number, y: number, room: number, h: number) => x > from && x < to && y > f.top + 24 && y < f.bottom
    && !out.some(s => Math.hypot(s.x - x, (s.y - y) * 1.5) < room) && offRoad(road, x, y, h) && !onGlade(glade, x, y, 190) && (!glade || offRoad(glade.path, x, y, h)) && offHouse(home, x, y, h) && offPlot(plot, x, y, h)
  /** עץ לא עומד איפה שנעמדים כדי לחפש במציאה */
  const shuts = (x: number, y: number, p: Part) => { const t = footOf(p, { x, y }, true); return out.some(s => s.id && [-50, 50].some(d => s.x + d > t.x0 - 6 && s.x + d < t.x1 + 6 && s.y + 8 > t.y0 - 6 && s.y + 8 < t.y1 + 6)) }
  const put = (x: number, y: number, room: number, parts: Part[], h: number) => { if (fits(x, y, room, h) && !(place.tall.includes(parts[0].t) && shuts(x, y, parts[0]))) out.push({ x, y, parts }) }
  for (let cy = f.top + 70; cy < f.bottom; cy += 150) for (let cx = from + 60; cx < to; cx += 200) {
    const x = cx + (r() - .5) * 170, y = cy + (r() - .5) * 120, kind = r(), wood = Math.sin(x / 260 + seed * 1.7) + Math.sin(y / 190 + seed + i * 2)
    // גלים רחבים: חורשה ממין אחד, אחר כך שטח עם אשכולות, וביניהם שטח ריק
    if (wood > .5 && kind < place.dense * 1.7) {
      const t = place.tall[(seed + i) % place.tall.length], n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) put(x + (k - (n - 1) / 2) * 54 + (r() - .5) * 20, y + (k % 2 ? 30 : 0) + (r() - .5) * 14, 44, one(t, r, Math.round(t.h * (k ? .84 : 1))), t.h * 1.3)
    } else if (kind < .34) put(x, y, 110, bunch(place.bunch[Math.floor(r() * place.bunch.length)], r), 30)
    else if (kind < .46) put(x, y, 110, one(singles[Math.floor(r() * singles.length)], r), 40)
  }
  if (glade) out.push({ ...glade.at, parts: [{ t: glade.thing, h: Math.round(glade.thing.h * SIGHT), v: 0, dx: 0, dy: 0 }] })
  return out
}

/** העצמים באזור גדולים מאשר במפה, כמו הילד */
export const BIG = 1.36
/** עד הגובה הזה עצם הוא פרח, שיח או סלע שאפשר לחפש בו */
export const LOW = 62
export const tallOf = (s: Spot) => Math.max(...s.parts.map(p => p.h)) * BIG
/** איפה עומדים כשמחפשים בו, למי שבא מ-from */
export const findSpot = (s: P, from: P): P => ({ x: s.x + (from.x > s.x ? 50 : -50), y: s.y + 8 })
/** חוסם את הדרך (ה17): עץ או ציון דרך. אבן, פרח, שיח ושאר מה שאפשר לחפש בו לא חוסמים */
const standsIn = (place: Place, t: Thing) => place.tall.includes(t) || sightsOf(place).includes(t)
/** השטח על הקרקע שהעצם תופס, עם מקום לגוף של הילד. ציון דרך תופס את כל הרוחב שלו, ועץ את רוב הצמרת: פחות מזה נראה כאילו הילד עובר דרכו */
function footOf({ t, h, dx, dy }: Part, s: P, tree: boolean): Box {
  const half = widthOf({ ...t, h: h * BIG }) / 2 * (tree ? .7 : .8) + 14, x = s.x + dx, y = s.y + dy
  return { x0: x - half, x1: x + half, y0: y - (tree ? 30 : 40), y1: y + 20 }
}

/** מעל הרצועה שהולכים בה: ציוני דרך בקרחות, וחורשות של מין אחד סביבם. רק נוף */
export function woods(f: Field, i: number, place: Place, seed: number): Spot[] {
  const r = rng(seed * 1009 + i * 53 + 3), { from, to } = span(f, i), edge = f.top - 26, glade = clearing(f, i, place, seed), home = houseIn(f, i)
  const x0 = i ? f.barriers[i - 1].x : -40, x1 = i < f.barriers.length ? f.barriers[i].x : f.length + 40
  const river = (n: number) => f.barriers[n] && place.blocks[f.barriers[n].kind].as === 'river'
  const wet = (x: number) => (river(i - 1) && x < x0 + 66) || (river(i) && x > x1 - 118)
  const sights = sightsOf(place).filter(t => t !== glade?.thing), n = Math.max(1, Math.round((to - from) / 1000)), marks: P[] = []
  const out: Spot[] = Array.from({ length: n }, (_, k) => {
    const t = sights[(i * n + k + seed) % sights.length], x = from + (to - from) * (k + .3 + .4 * r()) / n, y = edge - (isFlat(t) ? t.h * .7 : 0)
    return { x, y, parts: [{ t, h: Math.round(t.h * 1.4), v: 0, dx: 0, dy: 0 }] }
  }).filter(s => (!glade || glade.at.y > f.top + 260 || Math.abs(s.x - glade.at.x) > 300) && (!home || home.y > f.top + 260 || Math.abs(s.x - home.x) > 330))   // לא צמוד לקרחת או לבית
  marks.push(...out)
  for (let y = -10, odd = false; y < f.top - 24; y += 27, odd = !odd) for (let x = x0 + (odd ? 22 : 0); x < x1; x += 44) {
    const px = x + (r() - .5) * 26, wave = f.top > 300 ? 46 + 46 * Math.sin(px / 260 + seed) : 0, py = Math.min(edge, y + (r() - .5) * 14), near = py > edge - 40 - wave
    if (r() > place.dense * (near ? 1 : 1.6) || (wave && py > edge - wave) || wet(px) || marks.some(m => Math.abs(m.x - px) < 128 && py > m.y - 170)) continue
    const t = place.tall[place.tall.length > 1 && Math.sin(px / 210 + seed) > .25 ? 1 : 0]
    out.push({ x: px, y: py, parts: one(t, r) })
  }
  // בשולי היער: אשכול, או עצם אחד לבד
  for (let x = from + 80; x < to; x += 330) {
    const px = x + r() * 120, t = place.low[Math.floor(r() * place.low.length)]
    if (!marks.some(m => Math.abs(m.x - px) < 150)) out.push({ x: px, y: edge + 8, parts: r() < .4 ? one(t, r) : bunch(place.bunch.at(-1)!, r) })
  }
  return out.sort((a, b) => a.y - b.y)
}
