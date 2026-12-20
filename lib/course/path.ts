// עמוד הילד (המפה): מה עושים עכשיו, ובאיזה עולם. פונקציות טהורות + שמירה במכשיר (זמני).
import type { Lesson } from './content'

/** השלבים במפה: סרטון, התנסות, תרגול, מבחן (העשרה לא במסלול) */
export const TEST = 5

/** השלבים של השיעור במסלול, בסדר. סרטון שלא עלה / התנסות או משחק שאין — לא במסלול. המבחן תמיד (בינתיים מבחן לבדיקה). */
export function pathStages(lesson: Lesson): number[] {
  const st = lesson.stages
  const has: [number, boolean][] = [[1, !!st.video?.src], [2, !!(st.interactive?.page || st.interactive?.cues?.length)], [3, !!st.practice], [TEST, true]]
  return has.filter(([, h]) => h).map(([s]) => s)
}

/** הפעילות האחרונה שנגמרה: באיזה שיעור, איזה שלב, והאם הצליחה */
export type Last = { lessonId: string; stage: number; ok: boolean }

/**
 * השלב שהמערכת בוחרת (החץ):
 * - בלי פעילות קודמת בשיעור — השלב הראשון שעוד לא נעשה.
 * - הצלחה — ממשיכים קדימה מהשלב שהצליח, גם אם דילגו על משהו לפניו (ילד גדול / הורה שקפץ).
 * - כישלון (מבחן שלא עבר, משחק שלא נגמר, סרטון שנסגר) — חוזרים לשלב הראשון שדילגו עליו לפני כן;
 *   אם לא דילגו על כלום: מבחן ← תרגול, וכל השאר ← אותו שלב שוב.
 * המבחן אף פעם לא ״נעשה״ — כשעוברים אותו השיעור הושג ועוברים לעולם הבא.
 */
export function recommend(lesson: Lesson, done: number[], last: Last | null): number {
  const order = pathStages(lesson)
  const open = (s: number) => s === TEST || !done.includes(s)
  const first = order.find(open)!
  if (!last || last.lessonId !== lesson.id) return first
  if (last.ok) return order.find(s => s > last.stage && open(s)) ?? first
  const skipped = order.find(s => s < last.stage && open(s))
  if (skipped != null) return skipped
  if (last.stage === TEST) return order.includes(3) ? 3 : order.filter(s => s < TEST).pop() ?? TEST
  return last.stage
}

// ---------- העולמות: עולם לכל שיעור, מהארט שכבר יש לנו (ערכת צבע + ביומה + מבנה) ----------

export type World = {
  /** ערכת הצבע (LP.themes) */
  theme: string
  /** הביומה (LP.biomes): האדמה והקישוטים שלה */
  biome: string
  /** מבנה שמופיע לאורך הדרך (LP.make), עם האפשרויות שלו */
  landmark: [string, Record<string, unknown>]
  /** חיות שמסתובבות בעולם: critter:<kind> | bird | hedgehog | spider | alien */
  animals: string[]
}

const WORLDS: Record<string, World> = {
  'lesson-03': { theme: 'day', biome: 'meadow', landmark: ['house', { roof: 'red' }], animals: ['critter:rabbit', 'critter:fox', 'bird'] },               // מדרגות: האחו של המטפסים
  'lesson-04': { theme: 'noir', biome: 'meadow', landmark: ['officeTower', { mat: 'towerBlue', windows: 'windowLight', top: 'antenna' }], animals: ['bird', 'hedgehog'] }, // מעלית: עיר לילה
  'lesson-01': { theme: 'day', biome: 'hills', landmark: ['tower', { roof: 'blue' }], animals: ['critter:bear', 'critter:rabbit'] },                // פירוק: הגבעות של הגשר
  'lesson-02': { theme: 'day', biome: 'forest', landmark: ['stumpHouse', {}], animals: ['critter:fox', 'critter:bear', 'hedgehog'] },                       // השלמה: היער של החיות
  'lesson-05': { theme: 'desert', biome: 'desert', landmark: ['stepTemple', {}], animals: ['bird', 'critter:fox'] },                    // הקטנה: מדבר ביום
  'lesson-07': { theme: 'spider', biome: 'webwood', landmark: ['mushroomHouse', {}], animals: ['spider'] },                // ירידה: עולם העכבישים
  'lesson-06': { theme: 'day', biome: 'meadow', landmark: ['palm', {}], animals: ['bird', 'critter:rabbit'] },                              // היפוך: חוף הפיראטים
  'lesson-08': { theme: 'ice', biome: 'ice', landmark: ['igloo', {}], animals: ['critter:bear', 'bird'] },                                // הדבקה: עולם השלג
  'lesson-09': { theme: 'sunset', biome: 'rocky', landmark: ['ruin', {}], animals: ['critter:fox', 'bird'] },                            // גנב: סלעים בשקיעה
  'lesson-10': { theme: 'space', biome: 'crystal', landmark: ['dome', {}], animals: ['alien'] },                           // מגלשה: החלל
  'lesson-11': { theme: 'sunset', biome: 'meadow', landmark: ['tower', { roof: 'red' }], animals: ['critter:rabbit', 'bird'] },   // קפיצות: אחו בשקיעה, ארנבים קופצים
  'lesson-12': { theme: 'noir', biome: 'meadow', landmark: ['officeTower', { mat: 'towerBlue', windows: 'windowLight', top: 'antenna' }], animals: ['bird', 'critter:fox'] }, // מעליות: עיר הלילה של הבלש, מגדלים גבוהים
}

export function worldOf(lessonId: string): World {
  return WORLDS[lessonId] ?? WORLDS['lesson-03']
}

// ---------- המפה במכשיר (זמני, עד שתהיה עמודה בשרת) ----------

export type MapSave = {
  /** כמה צעדים הדמות עשתה במפה (כל ״התחל״ שנגמר) */
  steps: number
  /** לכל תחנה במפה: השיעור (העולם) שהיה כשהדמות עמדה בה */
  worlds: string[]
  /** המבנה (lib/course/buildings.ts) של כל תחנה שהדמות כבר עזבה: kinds[i] = הפעילות שנעשתה בתחנה i */
  kinds?: string[]
  last: Last | null
  /** החימום: היום שבו הוצע ונעשה / ויתרו עליו (לא מוצע שוב עד מחר), ומתי כל שיעור חומם (lib/course/warmup.ts) */
  warm?: { day?: string; at?: Record<string, number> }
  /** בדיקת הידע (שיעור 0): נעשתה / דילגו עליה — לא מוצעת שוב. level = השיעור שהרמה מתאימה לו */
  check?: { at: number; level?: number; known?: string[]; stopped?: boolean; skipped?: boolean }
  /** שלב 3 (lib/course/games.ts): day + main = השיעורים שהמשחק הראשי שלהם נגמר היום; at = מתי כל עמוד משחק נגמר (לסבב) */
  games?: { day?: string; main?: string[]; lead?: string[]; at?: Record<string, number> }
  /** סימון ההורה בדוח (עד 2, הישן ראשון): שיעורים שנכנסים לחזרה הקצרה והחיזוק של הילד (lib/course/warmup.ts) */
  pick?: { id: string; stage: number }[]
}

const keyOf = (courseId: string, childId: string) => `kidodo-map:${courseId}:${childId}`

export function loadMap(courseId: string, childId: string, lessonId: string): MapSave {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(courseId, childId)) ?? 'null') as MapSave | null
    if (s && typeof s.steps === 'number' && Array.isArray(s.worlds)) return s
  } catch { /* ראו למטה */ }
  return { steps: 0, worlds: [lessonId], last: null }
}

export function saveMap(courseId: string, childId: string, s: MapSave) {
  try { localStorage.setItem(keyOf(courseId, childId), JSON.stringify(s)) } catch { /* מצב פרטי — המפה מתחילה מחדש בכניסה הבאה */ }
}

export function clearMap(courseId: string, childId: string) {
  try { localStorage.removeItem(keyOf(courseId, childId)) } catch { /* */ }
}
