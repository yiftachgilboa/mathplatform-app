// שרת בלבד — הרשאה, קריאה ושמירה של ההתקדמות בעולמות (supabase/migrations/20261224_worlds.sql).
import { adminClient, currentUser } from '@/lib/course/admin'
import { hasProductAccess } from '@/lib/product-access'
import { DUEL_QUESTIONS, MAX_STARS, getStation, hasDuel, passes, type Answer, type Play, type Progress } from './content'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export type Learner = { id: string; name: string }

/** הילדים של ההורה */
export async function learners(parentId: string): Promise<Learner[]> {
  const { data, error } = await adminClient().from('children').select('id, name').eq('parent_id', parentId)
  if (error) throw new Error('Failed to load learner profiles', { cause: error })
  return data
}

/** בדיקה לכל API של העולמות: הורה מחובר, הילד שלו, ויש לו גישה למתיקה. אחרת קוד התשובה */
export async function authorizeLearner(childId: string): Promise<{ child: Learner } | { status: 401 | 403 }> {
  const user = await currentUser()
  if (!user) return { status: 401 }
  const [mine, access] = await Promise.all([learners(user.id), hasProductAccess(user.id, 'games')])
  const child = mine.find(c => c.id === childId)
  return child && access ? { child } : { status: 403 }
}

/** מה ששמור לילד, והתחנה האחרונה ששיחק בה. הטבלאות עוד לא קיימות ← מתחילים מאפס, והלוג אומר למה */
export async function loadProgress(childId: string): Promise<Progress & { last?: string }> {
  const { data, error } = await adminClient().from('topic_progress').select('topic_id, stars, played')
    .eq('child_id', childId).order('updated_at', { ascending: false })
  if (error) {
    console.error('[worlds] load', error.code, error.message)
    return { stars: {}, played: [] }
  }
  return {
    stars: Object.fromEntries(data.filter(r => r.stars > 0).map(r => [r.topic_id, r.stars])),
    played: data.filter(r => r.played).map(r => r.topic_id),
    last: data[0]?.topic_id,
  }
}

/** מה שהגיע מהדפדפן: תחנה קיימת, וחמש שאלות שונות שלה. אחרת null */
export function cleanPlay(b: Record<string, unknown>): (Play & { roundId: string }) | null {
  const { topicId, roundId, stars, answers } = b
  const station = typeof topicId === 'string' ? getStation(topicId) : undefined
  if (!station || typeof roundId !== 'string' || !UUID.test(roundId) || !Array.isArray(answers)) return null
  if (!Number.isInteger(stars) || (stars as number) < 0 || (stars as number) > MAX_STARS) return null
  if (answers.length !== (hasDuel(station) ? DUEL_QUESTIONS : 0)) return null
  const list: Answer[] = answers.map(a => ({ id: String(a?.id), tries: Number(a?.tries) }))
  const own = (a: Answer) => a.id.startsWith(station.id + '-') && /^\d+$/.test(a.id.slice(station.id.length + 1))
  if (!list.every(a => own(a) && [1, 2, 3].includes(a.tries)) || new Set(list.map(a => a.id)).size !== list.length) return null
  return { topicId: station.id, roundId, stars: stars as number, answers: list }
}

/** רושם קרב (או מעבר שנפתח). אותו roundId פעם שנייה: fresh = false. null = לא נשמר */
export async function recordPlay(childId: string, p: Play & { roundId: string }): Promise<{ fresh: boolean; stars: number } | null> {
  const { data, error } = await adminClient().rpc('record_topic', {
    p_child: childId, p_topic: p.topicId, p_round: p.roundId, p_game: 'wordduel', p_stars: p.stars, p_passed: passes(p.answers), p_answers: p.answers,
  })
  if (error) console.error('[worlds] save', error.code, error.message)
  return error ? null : data
}
