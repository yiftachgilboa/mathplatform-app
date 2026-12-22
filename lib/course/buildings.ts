// מבנה לכל סוג פעילות במפה (יפתח, 19.12.2026). לפי סוג, לא לפי משחק: פעילויות שמתרחשות באותו מקום חולקות מבנה.
import { TEST } from './path'

export type Building = 'cinema' | 'police' | 'temple' | 'soccer' | 'lake' | 'tower' | 'islands' | 'shop'

/** משחקים שמתרחשים באגם עם ספינה / בבניין קומות / על איים מרחפים (כל השאר — איים) */
const LAKE = ['pirates', 'pirates-add']
const TOWER = ['climb', 'pop', 'pop-elevators', 'descend', 'icetowers']
/** משחקים שמתרחשים בחנות: סופרמרקט עם עגלה על הגג */
const SHOP = ['shop']
/** קרב הקסמים: המקדש */
const MAGIC = ['magicduel']

/** המבנה של פעילות: שלב 1 סרטון, 2 התנסות, 3 משחק (page = העמוד שלו), TEST מבחן. חזרה קצרה / בדיקת ידע — temple, חיזוק — police */
export function buildingOf(stage: number, page?: string | null): Building {
  if (stage === 1) return 'cinema'
  if (stage === 2) return 'police'
  if (stage === TEST) return 'soccer'
  const id = (page ?? '').replace(/^.*\//, '').replace(/\.html.*$/, '')
  if (LAKE.includes(id)) return 'lake'
  if (TOWER.includes(id)) return 'tower'
  if (SHOP.includes(id)) return 'shop'
  if (MAGIC.includes(id)) return 'temple'
  return 'islands'
}

export const WARM_BUILDING: Building = 'temple'
export const BOOST_BUILDING: Building = 'police'
export const BUILDINGS: Building[] = ['cinema', 'police', 'temple', 'soccer', 'lake', 'tower', 'islands', 'shop']
