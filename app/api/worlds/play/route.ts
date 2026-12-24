import { NextResponse } from 'next/server'
import { loadShop, rewardDuel } from '@/lib/shop/wallet'
import { authorizeLearner, cleanPlay, recordPlay } from '@/lib/worlds/server'

/**
 * POST { childId, topicId, roundId, level, answers: [{ id, tries }] } → { saved, best, coins, shop }
 * קרב שנגמר בעולמות. level = הרמה שנבחרה, והשרת מחשב ממנו את המטבעות ומהתשובות את הכוכבים.
 * בטוח לשלוח שוב: אותו roundId לא משנה כוכבים ולא מוסיף מטבעות. תקרה יומית: rewardDuel.
 * saved: false = הטבלאות עוד לא קיימות, או תקלה. הדפדפן שומר את הקרב ושולח שוב.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) ?? {}
  const auth = await authorizeLearner(String(b.childId ?? ''))
  if ('status' in auth) return NextResponse.json({ error: 'forbidden' }, { status: auth.status })
  const play = cleanPlay(b)
  if (!play) return NextResponse.json({ error: 'bad play' }, { status: 400 })

  const done = await recordPlay(auth.child.id, play)
  if (!done) return NextResponse.json({ saved: false })
  const coins = done.fresh ? await rewardDuel(auth.child.id, play.topicId, play.level) ?? 0 : 0
  return NextResponse.json({ saved: true, best: done.best, coins, shop: await loadShop(auth.child.id) })
}
