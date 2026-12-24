// העולמות לפי כיתה (docs/worlds/README.md). כיתה חדשה = content/worlds/g<כיתה>.json + שורה ב-WORLDS.
import g2 from '@/content/worlds/g2.json'
import ui from '@/content/worlds/ui.json'

/** התחום קובע את סוג המבנה שליד הפורטל */
export type Domain = 'num' | 'ops' | 'frac' | 'geo' | 'meas' | 'data'

export type Station = {
  /** קבוע: ההתקדמות נשמרת לפיו */
  id: string
  name: string
  domain: Domain
  /** מה שהדמות אומרת כשפוגשים אותה. תרגיל בתוך {} מוצג משמאל לימין */
  line: string
  /** המשחקים בסבב של התחנה. wordduel = קרב המילים, רק כשיש מאגר ב-public/practices/questions */
  games: string[]
  /** סוג המפגש עם הדמות */
  encounter: 'duel'
  /** הדמות שעומדת במעבר (LP.cast) */
  character: string
}

/** אזור במפת העולם: תחנות לפי הסדר שפוגשים אותן */
export type Area = { id: string; name: string; domain: Domain; stations: string[] }

/** biome: העולם של הכיתה (LP.biomes) */
export type World = { grade: number; biome: string; areas: Area[]; stations: Station[] }
/** כוכבים לפי מזהה התחנה */
export type Stars = Record<string, number>
/** played = התחנות שהמעבר שלהן נפתח */
export type Progress = { stars: Stars; played: string[] }
/** שאלה אחת בקרב: באיזה ניסיון ענו נכון */
export type Answer = { id: string; tries: number }
/** קרב שנגמר. stars = הכוכבים שאיתם הוא התחיל. בלי answers: תחנה בלי שאלות, והמעבר נפתח */
export type Play = { topicId: string; stars: number; answers: Answer[] }

export const WORLD_UI = ui
export const MAX_STARS = 3
export const GRADES = [1, 2, 3, 4, 5, 6]
export const gradeLetter = (grade: number) => 'אבגדהו'[grade - 1] + '׳'

const WORLDS: Record<number, World> = { 2: { ...(g2 as Omit<World, 'biome'>), biome: 'forest' } }
/** null = הכיתה עוד לא נבנתה */
export const getWorld = (grade: number): World | null => WORLDS[grade] ?? null

/** תחנה לפי המזהה, מכל הכיתות שנבנו */
export const getStation = (id: string) => Object.values(WORLDS).flatMap(w => w.stations).find(s => s.id === id)
export const stationsOf = (world: World, area: Area) => area.stations.map(id => world.stations.find(s => s.id === id)!)
export const starsIn = (area: Area, stars: Stars) => area.stations.reduce((n, id) => n + (stars[id] ?? 0), 0)
export const hasDuel = (s: Station) => s.games.includes('wordduel')
export const DUEL_QUESTIONS = 5
/** עוברים רמה עם 4 תשובות נכונות בניסיון הראשון (PASS ב-practices/magicduel.html) */
export const passes = (answers: Answer[]) => answers.filter(a => a.tries === 1).length >= 4
/** אחרי קרב שלם המעבר פתוח בכל תוצאה, ורמה שעברו מוסיפה כוכב. אותו כלל בשרת: record_topic במיגרציה */
export const afterPlay = ({ stars, played }: Progress, { topicId: id, stars: from, answers }: Play): Progress => ({
  stars: passes(answers) && from === (stars[id] ?? 0) && from < MAX_STARS ? { ...stars, [id]: from + 1 } : stars,
  played: played.includes(id) ? played : [...played, id],
})
export const isDone = (area: Area, stars: Stars) => starsIn(area, stars) === area.stations.length * MAX_STARS
