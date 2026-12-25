// שרת בלבד — ארנק וחנות (טבלאות coin_ledger, child_shop; פונקציות ב-supabase/migrations/20261123_shop.sql).
import { adminClient } from '@/lib/course/admin'
import { randomUUID } from 'crypto'
import { FIRST_ITEM } from '@/lib/course/story'
import { BOXES, GIFT_BOX, SHOP, boxPrice, duelCoins, repeatAmount, repeatsPerDay, rewardAmount, rollItem, type Look, type PendingItem, type RewardKind, type ShopState, type Slot } from './config'

const FIRST_REF = 'gift:story'

/** מצב הארנק והחנות של ילד. null = הטבלאות עוד לא קיימות / שגיאה (הקורס עובד בלי חנות). */
export async function loadShop(childId: string): Promise<ShopState | null> {
  const db = adminClient()
  const [child, row, start] = await Promise.all([
    db.from('children').select('coins').eq('id', childId).maybeSingle(),
    db.from('child_shop').select('look, pending, gift_boxes').eq('child_id', childId).maybeSingle(),
    db.from('coin_ledger').select('ref').eq('child_id', childId).in('ref', ['start', FIRST_REF]),
  ])
  const error = child.error ?? row.error ?? start.error
  if (error || !child.data) {
    console.error('[shop] load', error?.message)
    return null
  }
  return {
    coins: child.data.coins ?? 0,
    look: (row.data?.look ?? {}) as Look,
    pending: (row.data?.pending ?? null) as PendingItem | null,
    gifts: row.data?.gift_boxes ?? 0,
    firstGiven: !!start.data?.some(r => r.ref === FIRST_REF),   // החפץ הראשון של הסיפור כבר ניתן
    started: !!start.data?.some(r => r.ref === 'start'),   // מטבעות הפתיחה ניתנו = הילד כבר היה בחנות
  }
}

/** true = שולם עכשיו, false = כבר שולם. זורק אם הטבלאות עוד לא קיימות. */
async function award(childId: string, amount: number, ref: string, boxes = 0): Promise<boolean> {
  if (amount <= 0 && boxes <= 0) return false
  const { data, error } = await adminClient().rpc('award_coins', { p_child: childId, p_amount: amount, p_ref: ref, p_boxes: boxes })
  if (error) throw new Error(error.message)
  return data === true
}

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' })

/**
 * תגמול על פעולה. base מזהה אותה (למשל "course:kidodo-g1:lesson-03:3"): פעם ראשונה (+ קופסאות מתנה אם הוגדרו), ואחר כך
 * עד repeatPerDay פעמים ביום. הסכום: rewardAmount (חלק ממחיר קופסה ממוצעת, או סכום קבוע).
 * collected = משחק שבו הילד אוסף מטבעות: מה שנאסף, בתוך הטווח של אותו סוג.
 * מחזיר כמה מטבעות נוספו, או null אם הארנק עוד לא מותקן.
 */
export async function reward(childId: string, kind: RewardKind, base: string, collected?: number): Promise<number | null> {
  const first = rewardAmount(kind, collected), again = repeatAmount(kind, first)
  return pay(childId, first, again, base, repeatsPerDay(kind), (SHOP.giftBoxes as Record<string, number>)[kind] ?? 0)
}

/** קרב בעולמות, לפי הרמה. בלי הגבלה ליום: כל קרב משולם, ואותו קרב (roundId) פעם אחת בלבד */
export async function rewardDuel(childId: string, roundId: string, level: number): Promise<number | null> {
  const coins = duelCoins(level)
  try {
    return await award(childId, coins, `duel:${roundId}`) ? coins : 0
  } catch (e) {
    console.error('[shop] duel', e)
    return null
  }
}

/** מטמון שנמצא בדרך בעולמות. ref = המציאה והיום (checkFind), ולכן היא משולמת פעם אחת. זורק כשאי אפשר לשלם עכשיו */
export const rewardFind = (childId: string, ref: string, coins: number) => award(childId, coins, ref)

/** מה שהילד כבר מצא ביום הזה, גם במכשיר אחר: המזהים של המציאות */
export async function foundOn(childId: string, day: string): Promise<string[]> {
  const { data, error } = await adminClient().from('coin_ledger').select('ref').eq('child_id', childId).like('ref', `find:%:${day}`)
  if (error) console.error('[shop] found', error.message)
  return (data ?? []).map(r => r.ref.split(':').slice(2, -1).join(':'))
}

/**
 * קסם שנלמד במקדש של העולמות (ה14). שורה של 0 מטבעות באותו פנקס: יש בו כבר מזהה לכל ילד שלא נרשם פעמיים, ולכן לא צריך טבלה חדשה.
 * false = לא נשמר
 */
export async function rememberSpell(childId: string, spell: string): Promise<boolean> {
  const { error } = await adminClient().rpc('award_coins', { p_child: childId, p_amount: 0, p_ref: `spell:${spell}`, p_boxes: 0 })
  if (error) console.error('[shop] spell', error.message)
  return !error
}
/** הקסמים שהילד למד, גם במכשיר אחר, לפי הסדר שנלמדו */
export async function learnedSpells(childId: string): Promise<string[]> {
  const { data, error } = await adminClient().from('coin_ledger').select('ref').eq('child_id', childId).like('ref', 'spell:%').order('created_at')
  if (error) console.error('[shop] spells', error.message)
  return (data ?? []).map(r => r.ref.slice('spell:'.length))
}

async function pay(childId: string, first: number, again: number, base: string, perDay: number, boxes = 0): Promise<number | null> {
  try {
    if (await award(childId, first, base, boxes)) return first
    const day = `${base}:${today()}`
    for (let n = 1; n <= perDay; n++) {
      if (await award(childId, again, `${day}:${n}`)) return again
    }
    return 0
  } catch (e) {
    console.error('[shop] reward', e)
    return null
  }
}

/** קופסאות מתנה על יעד כלשהו (ref = היעד; פעם אחת לכל ref). לשימוש עתידי ביעדים. */
export async function giftBox(childId: string, ref: string, boxes = 1) {
  try { return await award(childId, 0, `gift:${ref}`, boxes) } catch (e) { console.error('[shop] gift', e); return false }
}

/** משחק ״מטבעות הפתעה״: מה שנאסף, עם תקרה ומספר פעמים ביום. null = הארנק עוד לא מותקן */
export async function rewardSurprise(childId: string, collected: number): Promise<number | null> {
  const amount = Math.max(0, Math.min(SHOP.surpriseGame.max, Math.round(collected) || 0))
  try {
    for (let n = 1; n <= SHOP.surpriseGame.perDay; n++) {
      if (await award(childId, amount, `surprise:${today()}:${n}`)) return amount
    }
    return 0
  } catch (e) {
    console.error('[shop] surprise', e)
    return null
  }
}

export async function startShop(childId: string) {
  const { error } = await adminClient().rpc('shop_start', { p_child: childId, p_coins: SHOP.startCoins })
  if (error) console.error('[shop] start', error.message)
  return !error
}

export type BuyResult = 'ok' | 'given' | 'pending' | 'poor' | 'nogift' | 'error'

/**
 * פתיחת קופסה = התשלום (מחיר הצבע, boxes[].price). הפריט מוגרל ומחכה ב-pending עד וי / איקס.
 * אם כבר יש קופסה משולמת שלא הוחלט עליה (הילד יצא באמצע) — היא מתחלפת בקופסה שנבחרה, בלי תשלום נוסף.
 * only = הבית בעולמות: רק פריטים מהמקום הזה. גם כשהקופסה שחיכתה שולמה בחנות אחרת
 * state = מצב הילד שכבר נטען (המצב החדש מחושב ממנו, בלי לטעון שוב)
 */
export async function buyBox(childId: string, boxId: string, state: ShopState | null, only?: Slot): Promise<{ result: BuyResult; shop: ShopState | null }> {
  const item = state && rollItem(boxId, state.look, false, only)
  if (!item) return { result: 'error', shop: state }
  if (state.pending) {
    const { error } = await adminClient().from('child_shop').update({ pending: item, updated_at: new Date().toISOString() })
      .eq('child_id', childId).not('pending', 'is', null)
    if (error) { console.error('[shop] swap', error.message); return { result: 'error', shop: state } }
    return { result: 'ok', shop: { ...state, pending: item } }
  }
  const gift = boxId === GIFT_BOX, price = boxPrice(boxId)
  const { data, error } = await adminClient().rpc('shop_buy', { p_child: childId, p_price: price, p_item: item, p_gift: gift })
  if (error) { console.error('[shop] buy', error.message); return { result: 'error', shop: state } }
  if (data !== 'ok') return { result: data as BuyResult, shop: await loadShop(childId) }
  return { result: 'ok', shop: { ...state, pending: item, coins: state.coins - price, gifts: state.gifts - (gift ? 1 : 0) } }
}

/** החפץ הראשון של הסיפור, בצבע הקופסה שנבחרה: מתנה, פעם אחת לילד (ref ב-coin_ledger). 'given' = כבר קיבל */
export async function buyFirst(childId: string, boxId: string, state: ShopState | null): Promise<{ result: BuyResult; shop: ShopState | null }> {
  const box = BOXES.find(b => b.id === boxId)
  if (!state || !box) return { result: 'error', shop: state }
  if (state.pending) return buyBox(childId, boxId, state)   // קופסה ששולמה ומחכה: היא קודמת
  try {
    if (!await award(childId, 0, FIRST_REF, 1)) return { result: 'given', shop: { ...state, firstGiven: true } }
  } catch (e) { console.error('[shop] first', e); return { result: 'error', shop: state } }
  const item: PendingItem = { ...FIRST_ITEM, color: box.shades[Math.floor(Math.random() * box.shades.length)], box: box.id }
  const { data, error } = await adminClient().rpc('shop_buy', { p_child: childId, p_price: 0, p_item: item, p_gift: true })
  // לא נפתחה: קופסת המתנה נשארת אצל הילד
  if (error || data !== 'ok') { console.error('[shop] first', error?.message ?? data); return { result: 'given', shop: await loadShop(childId) } }
  return { result: 'ok', shop: { ...state, firstGiven: true, pending: item } }
}

/** וי / איקס. מחזיר את המראה אחרי ההחלטה, או null בשגיאה */
export async function decide(childId: string, take: boolean): Promise<Look | null> {
  const { data, error } = await adminClient().rpc('shop_decide', { p_child: childId, p_take: take })
  if (error) { console.error('[shop] decide', error.message); return null }
  return data as Look
}

/** לבדיקות בלבד (דאבל־קליק על המטבעות בחנות): testCoins מטבעות. להסיר לפני השקה */
export async function testBonus(childId: string) {
  try { return await award(childId, SHOP.testCoins, 'test:' + randomUUID()) } catch (e) { console.error('[shop] bonus', e); return false }
}
