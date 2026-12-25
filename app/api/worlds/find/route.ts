import { NextResponse } from 'next/server'
import { loadShop, rewardFind } from '@/lib/shop/wallet'
import { authorizeLearner } from '@/lib/worlds/server'
import { WORTH, checkFind } from '@/lib/worlds/treasure'

/**
 * POST { childId, find, day } → { paid, coins }
 * מטמון שהילד מצא בדרך (ה11). השרת מחשב לבד מה היה שם וכמה זה שווה. paid = כמה נוסף עכשיו, coins = כל המטבעות.
 * בטוח לשלוח שוב: אותה מציאה באותו יום משולמת פעם אחת. לא תלוי בטבלאות של העולמות.
 * 400 = אין שם מטמון. 503 = לא שולם עכשיו, והדפדפן שולח שוב.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) ?? {}
  const auth = await authorizeLearner(String(b.childId ?? ''))
  if ('status' in auth) return NextResponse.json({ error: 'forbidden' }, { status: auth.status })
  const found = checkFind(auth.child.id, b.find, b.day)
  if (!found) return NextResponse.json({ error: 'bad find' }, { status: 400 })
  try {
    const coins = WORTH[found.prize], paid = await rewardFind(auth.child.id, found.ref, coins) ? coins : 0
    const shop = await loadShop(auth.child.id)
    if (shop) return NextResponse.json({ paid, coins: shop.coins })
  } catch (e) { console.error('[worlds] find', e) }
  return NextResponse.json({ error: 'not paid' }, { status: 503 })
}
