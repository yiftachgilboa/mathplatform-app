import { NextResponse } from 'next/server'
import { authorizeChild } from '@/lib/course/admin'
import { authorizeLearner } from '@/lib/worlds/server'
import { slotOf } from '@/lib/shop/config'
import { buyBox, buyFirst, decide, loadShop, startShop, testBonus } from '@/lib/shop/wallet'

/**
 * POST { childId, courseId, action, … } (מהעולמות: world: true במקום courseId, כי ילד במתיקה לא חייב להיות רשום לקורס)
 *   → { result, shop } (decide: { result, look })
 *   start           — כניסה ראשונה לחנות (מטבעות פתיחה, פעם אחת)
 *   buy    { box }  — פותח קופסה ומשלם את מחיר הצבע; הפריט מוגרל בשרת ומחכה ב-shop.pending
 *   buy    { box, slot } — רק פריט מהמקום הזה (הבתים בעולמות). slot חסר או לא מוכר = החנות הרגילה
 *   buy    { box, first: true } — החפץ הראשון של הסיפור: מתנה, פעם אחת (result: 'given' = כבר ניתן)
 *   decide { take } — וי (נלבש) / איקס (נעלם)
 *   bonus           — לבדיקות: מטבעות בדאבל־קליק (להסיר לפני השקה)
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const childId = String(b.childId ?? '')
  // ההרשאה והמצב נטענים יחד; שום דבר לא נשלח או נכתב לפני שההרשאה עברה
  const [auth, state] = await Promise.all([
    b.world === true ? authorizeLearner(childId).then(a => 'child' in a) : authorizeChild(childId, String(b.courseId ?? '')),
    b.action === 'buy' && childId ? loadShop(childId) : null,
  ])
  if (!auth) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  if (b.action === 'buy') return NextResponse.json(b.first === true ? await buyFirst(childId, String(b.box ?? ''), state) : await buyBox(childId, String(b.box ?? ''), state, slotOf(b.slot)))
  if (b.action === 'decide') {
    const look = await decide(childId, b.take === true)
    return NextResponse.json({ result: look ? 'ok' : 'error', shop: null, look })
  }
  if (b.action === 'bonus') {
    const ok = await testBonus(childId)
    return NextResponse.json({ result: ok ? 'ok' : 'error', shop: await loadShop(childId) })
  }
  if (b.action === 'start') {
    const ok = await startShop(childId)
    return NextResponse.json({ result: ok ? 'ok' : 'error', shop: await loadShop(childId) })
  }
  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
