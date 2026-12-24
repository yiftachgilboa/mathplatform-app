import { NextResponse } from 'next/server'
import { loadShop, reward } from '@/lib/shop/wallet'
import { authorizeLearner, cleanPlay, recordPlay } from '@/lib/worlds/server'

/**
 * POST { childId, topicId, roundId, stars, answers: [{ id, tries }] } → { saved, stars, coins, shop }
 * קרב שנגמר בעולמות. בטוח לשלוח שוב: אותו roundId לא מוסיף כוכב ולא מטבעות.
 * מטבעות רק על קרב שנשמר עכשיו, כמו משחק במתיקה (platformGame): פעם ראשונה ועוד עד 3 ביום לכל תת־נושא.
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
  const coins = done.fresh ? await reward(auth.child.id, 'platformGame', `topic:${play.topicId}`) ?? 0 : 0
  return NextResponse.json({ saved: true, stars: done.stars, coins, shop: await loadShop(auth.child.id) })
}
