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
  /** המשחקים בסבב של התחנה. wordduel = קרב המילים, רק כשיש מאגר ב-public/practices/questions */
  games: string[]
  /** סוג המפגש עם הדמות */
  encounter: 'duel'
  /** הדמות שעומדת במעבר (LP.cast) */
  character: string
}

/** אזור במפת העולם: תחנות לפי הסדר שפוגשים אותן */
export type Area = { id: string; name: string; domain: Domain; stations: string[] }

/** places: המקומות לפי סדר המפה, אחד לכל שני אזורים (places.ts) */
export type World = { grade: number; places: string[]; areas: Area[]; stations: Station[] }
/** הרמה שבוחרים בתחילת הקרב: 1 קל, 2 בינוני, 3 קשה */
export type Level = 1 | 2 | 3
export const LEVELS: readonly Level[] = [1, 2, 3]
/** השיא בכל רמה לפי מזהה התחנה: [קל, בינוני, קשה], מ-1 עד 3 כוכבים. 0 = עוד לא שיחקו בה */
export type Best = Record<string, number[]>
/** played = תחנות ששיחקו בהן קרב שלם. skipped = התחילו קרב ויצאו ממנו: המעבר פתוח, ושום דבר אחר לא נספר */
export type Progress = { best: Best; played: string[]; skipped: string[] }
/** שאלה אחת בקרב: באיזה ניסיון ענו נכון */
export type Answer = { id: string; tries: number }
/** קרב שנגמר. בלי answers: תחנה בלי שאלות, והמעבר נפתח */
export type Play = { topicId: string; level: Level; answers: Answer[] }

export const WORLD_UI = ui
export const MAX_STARS = 3
export const GRADES = [1, 2, 3, 4, 5, 6]
export const gradeLetter = (grade: number) => 'אבגדהו'[grade - 1] + '׳'

const WORLDS: Record<number, World> = {
  2: { ...(g2 as Omit<World, 'places'>), places: ['meadow', 'desert', 'snow', 'city', 'beach', 'forest', 'autumn', 'crystal', 'savanna', 'icelake', 'volcano', 'swamp', 'sunset', 'space'] },
}
/** null = הכיתה עוד לא נבנתה */
export const getWorld = (grade: number): World | null => WORLDS[grade] ?? null

/** תחנה לפי המזהה, מכל הכיתות שנבנו */
export const getStation = (id: string) => Object.values(WORLDS).flatMap(w => w.stations).find(s => s.id === id)
/** האזור של תחנה */
export const areaOf = (stationId: string) => Object.values(WORLDS).flatMap(w => w.areas).find(a => a.stations.includes(stationId))
export const stationsOf = (world: World, area: Area) => area.stations.map(id => world.stations.find(s => s.id === id)!)
export const hasDuel = (s: Station) => s.games.includes('wordduel')
export const DUEL_QUESTIONS = 5
/** הכוכבים הם ההצלחה בקרב, לפי מה שנענה נכון בניסיון הראשון: 5 = שלושה, 3 או 4 = שניים, פחות = אחד (starsFor ב-practices/magicduel.html) */
export function starsFor(answers: Answer[]) {
  const first = answers.filter(a => a.tries === 1).length
  return first === DUEL_QUESTIONS ? 3 : first >= 3 ? 2 : 1
}
/** אחרי קרב שלם המעבר פתוח בכל תוצאה, והשיא באותה רמה רק עולה. אותו כלל במסד: record_duel במיגרציה */
export const afterPlay = ({ best, played, skipped }: Progress, { topicId: id, level, answers }: Play): Progress => ({
  best: answers.length ? { ...best, [id]: LEVELS.map(l => Math.max(best[id]?.[l - 1] ?? 0, l === level ? starsFor(answers) : 0)) } : best,
  played: played.includes(id) ? played : [...played, id],
  skipped: skipped.filter(s => s !== id),
})
/** נרשם כשהקרב מתחיל (נבחרה רמה), ולכן כל דרך לצאת ממנו נחשבת, גם רענון. ניצחון הופך אותו ל-played */
export const afterSkip = (p: Progress, id: string): Progress => (p.played.includes(id) || p.skipped.includes(id) ? p : { ...p, skipped: [...p.skipped, id] })
/** התוצאה הכי טובה בתחנה, באיזו רמה שתהיה */
export const topStars = (best: Best, id: string) => Math.max(0, ...best[id] ?? [])
/** כמה תחנות שוחקו. מי שדילגו עליו לא נספר */
export const playedIn = (area: Area, played: string[]) => area.stations.filter(id => played.includes(id)).length
export const isDone = (area: Area, played: string[]) => playedIn(area, played) === area.stations.length

/** עד סבב הערות 1 נשמר מספר אחד לתחנה: כמה רמות עברו, כל אחת עם 4 נכונות לפחות. אותה המרה במיגרציה */
export const fromLevels = (passed: number) => LEVELS.map(l => (l <= passed ? 2 : 0))
/** קרב שנשמר במכשיר לפני סבב הערות 1 אומר כמה כוכבים היו, ולא באיזו רמה */
export const levelOf = (p: { level?: unknown; stars?: unknown }) => (p.level ?? Math.min(3, Number(p.stars) + 1)) as Level
