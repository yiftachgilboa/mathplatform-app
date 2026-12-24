// העולמות לפי כיתה (docs/worlds/README.md). כיתה חדשה = content/worlds/g<כיתה>.json + שורה ב-WORLDS.
import g2 from '@/content/worlds/g2.json'
import ui from '@/content/worlds/ui.json'

/** התחום קובע את סוג הבית במפה */
export type Domain = 'num' | 'ops' | 'frac' | 'geo' | 'meas' | 'data'

export type Station = {
  /** קבוע: ההתקדמות נשמרת לפיו */
  id: string
  name: string
  domain: Domain
  /** מה שהדמות אומרת כשפוגשים אותה, ובינתיים גם המשפט בכרטיס המידע. תרגיל בתוך {} מוצג משמאל לימין */
  line: string
  /** המשחקים בסבב של התחנה; בלי משחק היא ״בקרוב״ */
  games: string[]
  /** סוג המפגש עם הדמות */
  encounter: 'duel'
  /** הדמות שעומדת במעבר (LP.cast) */
  character: string
}

/** אזור במפת העולם: תחנות לפי הסדר שפוגשים אותן */
export type Area = { id: string; name: string; domain: Domain; stations: string[] }

export type World = { grade: number; areas: Area[]; stations: Station[] }

export const WORLD_UI = ui
export const MAX_STARS = 3
export const GRADES = [1, 2, 3, 4, 5, 6]
export const gradeLetter = (grade: number) => 'אבגדהו'[grade - 1] + '׳'

const WORLDS: Record<number, World> = { 2: g2 as World }
/** null = הכיתה עוד לא נבנתה */
export const getWorld = (grade: number): World | null => WORLDS[grade] ?? null

export const stationsOf = (world: World, area: Area) => area.stations.map(id => world.stations.find(s => s.id === id)!)
