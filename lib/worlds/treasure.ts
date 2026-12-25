// המטמונים בדרך (ה11): מה מוסתר בכל מציאה (finds ב-land.ts). אותו חישוב בדפדפן, שמראה את המטבע מיד, ובשרת, שמשלם.
// הכול נקבע לפי הילד, האזור, המציאה והיום, ולכן אין מה לשמור מראש, ומחר מחכים דברים אחרים.
import { areaOf } from './content'
import { FINDS, findId, hash } from './land'
import { rng } from './trail'

export type Prize = 'coin' | 'gem'
/** כמה מטבעות שווה כל אחד */
export const WORTH: Record<Prize, number> = { coin: 1, gem: 10 }
/** באיזה חלק מהעצמים יש משהו, ואיזה חלק מהם יהלום: אחד על כל עשרה מטבעות */
const FULL = .4, GEMS = 1 / 11
/** כמה ימים מציאה ששמורה במכשיר מחכה לתשלום. יום אחד קדימה: מכשיר שהשעון שלו ממהר */
const LATE = 7, EARLY = 1

const DAY = 864e5
/** התאריך בישראל. days = כמה ימים מהיום */
export const dayAt = (days = 0) => new Date(Date.now() + days * DAY).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' })

export function treasure(childId: string, areaId: string, find: string, day: string): Prize | null {
  const r = rng(hash([day, childId, areaId, find].join('|')))
  r()   // הראשון אחרי זרע חדש עוד דומה בין זרעים קרובים
  return r() >= FULL ? null : r() < GEMS ? 'gem' : 'coin'
}

/** מה שילד אומר שמצא. null = אין מציאה כזאת, היא ריקה, או שהיום לא מתאים */
export function checkFind(childId: string, find: unknown, day: unknown): { prize: Prize; ref: string } | null {
  if (typeof find !== 'string' || typeof day !== 'string') return null
  if (!Array.from({ length: LATE + EARLY + 1 }, (_, n) => dayAt(n - LATE)).includes(day)) return null
  const area = areaOf(find.split(':')[0])
  if (!area || !findIds(area.stations).includes(find)) return null
  const prize = treasure(childId, area.id, find, day)
  return prize && { prize, ref: `find:${area.id}:${find}:${day}` }
}
/** כל המציאות של אזור */
export const findIds = (ids: string[]) => Array.from({ length: (ids.length + 1) * FINDS }, (_, k) => findId(ids, Math.floor(k / FINDS), k % FINDS))
