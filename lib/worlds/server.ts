// שרת בלבד — הרשאה, קריאה ושמירה של ההתקדמות בעולמות (supabase/migrations/20261225_worlds_bosses.sql).
import { adminClient, currentUser } from '@/lib/course/admin'
import { hasProductAccess } from '@/lib/product-access'
import { DUEL_QUESTIONS, LEVELS, fromLevels, getStation, hasDuel, levelOf, starsFor, type Answer, type Play, type Progress } from './content'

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
  const { data, error } = await adminClient().from('topic_progress').select('*')
    .eq('child_id', childId).order('updated_at', { ascending: false })
  if (error) {
    console.error('[worlds] load', error.code, error.message)
    return { best: {}, played: [], skipped: [] }
  }
  return {
    // רק המיגרציה הראשונה רצה: אין עדיין best_1 עד best_3, ומה שנשמר לפניהם לא נעלם
    best: Object.fromEntries(data.map(r => [r.topic_id, 'best_1' in r ? [r.best_1, r.best_2, r.best_3] : fromLevels(r.stars)]).filter(([, b]) => Math.max(...b))),
    played: data.filter(r => r.played).map(r => r.topic_id),
    skipped: data.filter(r => !r.played).map(r => r.topic_id),
    last: data[0]?.topic_id,
  }
}

/** מה שהגיע מהדפדפן: תחנה קיימת, וחמש שאלות שונות שלה. אחרת null */
export function cleanPlay(b: Record<string, unknown>): (Play & { roundId: string }) | null {
  const { topicId, roundId, answers } = b, level = levelOf(b)
  const station = typeof topicId === 'string' ? getStation(topicId) : undefined
  if (!station || typeof roundId !== 'string' || !UUID.test(roundId) || !Array.isArray(answers)) return null
  if (!LEVELS.includes(level)) return null
  if (answers.length !== (hasDuel(station) ? DUEL_QUESTIONS : 0)) return null
  const list: Answer[] = answers.map(a => ({ id: String(a?.id), tries: Number(a?.tries) }))
  const own = (a: Answer) => a.id.startsWith(station.id + '-') && /^\d+$/.test(a.id.slice(station.id.length + 1))
  if (!list.every(a => own(a) && [1, 2, 3].includes(a.tries)) || new Set(list.map(a => a.id)).size !== list.length) return null
  return { topicId: station.id, roundId: roundId.toLowerCase(), level, answers: list }
}

/** תחנה שהתחילו בה קרב. נשמרת כשורה עם played = false, ושורה שכבר קיימת לא משתנה. false = לא נשמר */
export async function recordSkip(childId: string, topicId: string): Promise<boolean> {
  const { error } = await adminClient().from('topic_progress')
    .upsert({ child_id: childId, topic_id: topicId, played: false }, { onConflict: 'child_id,topic_id', ignoreDuplicates: true })
  if (error) console.error('[worlds] skip', error.code, error.message)
  return !error
}

/** רושם קרב (או מעבר שנפתח). אותו roundId פעם שנייה לא משנה כלום. null = לא נשמר */
export async function recordPlay(childId: string, p: Play & { roundId: string }): Promise<{ best: number[] } | null> {
  const { data, error } = await adminClient().rpc('record_duel', {
    p_child: childId, p_topic: p.topicId, p_round: p.roundId, p_game: 'wordduel', p_level: p.level, p_stars: starsFor(p.answers), p_answers: p.answers,
  })
  if (error) console.error('[worlds] save', error.code, error.message)
  return error ? null : data
}
