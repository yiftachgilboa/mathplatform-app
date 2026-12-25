import { NextResponse } from 'next/server'
import { loadShop, rewardDuel } from '@/lib/shop/wallet'
import { getStation, hasDuel } from '@/lib/worlds/content'
import { authorizeLearner, cleanPlay, recordPlay, recordSkip } from '@/lib/worlds/server'

/**
 * POST { childId, topicId, roundId, level, answers: [{ id, tries }] } → { saved, best, coins, shop }
 * קרב שנגמר בעולמות. level = הרמה שנבחרה, והשרת מחשב ממנו את המטבעות ומהתשובות את הכוכבים.
 * בטוח לשלוח שוב: אותו roundId לא משנה כוכבים ומשולם פעם אחת (rewardDuel). אין הגבלת מטבעות ליום.
 * עם skip: true: קרב שהתחיל. רק המעבר נפתח, בלי כוכבים ובלי מטבעות → { saved }
 * saved: false = הטבלאות עוד לא קיימות, או תקלה. הדפדפן שומר את הקרב ושולח שוב.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) ?? {}
  const auth = await authorizeLearner(String(b.childId ?? ''))
  if ('status' in auth) return NextResponse.json({ error: 'forbidden' }, { status: auth.status })
  if (b.skip === true) {
    const station = getStation(String(b.topicId))
    if (!station || !hasDuel(station)) return NextResponse.json({ error: 'bad skip' }, { status: 400 })
    return NextResponse.json({ saved: await recordSkip(auth.child.id, station.id) })
  }
  const play = cleanPlay(b)
  if (!play) return NextResponse.json({ error: 'bad play' }, { status: 400 })

  const done = await recordPlay(auth.child.id, play)
  if (!done) return NextResponse.json({ saved: false })
  // גם כשהקרב כבר רשום: אם השרת נפל בין הרישום לתשלום, השליחה הבאה משלמת
  const coins = play.answers.length ? await rewardDuel(auth.child.id, play.roundId, play.level) ?? 0 : 0
  return NextResponse.json({ saved: true, best: done.best, coins, shop: await loadShop(auth.child.id) })
}
