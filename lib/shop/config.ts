// הגדרות החנות והתגמולים (content/shop/shop.json) + חישובי מחיר. בטוח לשרת וללקוח.
// כל המספרים בקובץ אחד. פתיחת קופסה חינם; לכל פריט שיוצא מחיר אקראי (itemPrice), ומשלמים רק כשמאשרים את הקנייה (וי).
import shop from '@/content/shop/shop.json'

export type RewardKind = keyof typeof shop.rewards
export type Slot = 'shirt' | 'pants' | 'shoes' | 'hair' | 'glasses' | 'hat'
export type Worn = { color: string; kind?: string }
export type Look = Partial<Record<Slot, Worn>>
/** פריט שיצא מקופסה ומחכה להחלטה. price = כמה יעלה אם קונים (קופסת מתנה — 0) */
export type PendingItem = Worn & { slot: Slot; box: string; price: number }
export type ShopState = { coins: number; look: Look; pending: PendingItem | null; gifts: number; started: boolean }

export const SHOP = shop
export const SHOP_UI = shop.ui
export const BOXES = shop.boxes
export const GIFT_BOX = 'gift'

/** מטבעות לסיום תרגול (מוצג גם בתוך המשחקים) */
export const practiceReward = shop.rewards.practice.first
/** מטבעות לשלב, לפי מספרו (2 התנסות, 3 תרגול, 4 העשרה) */
export const stageRewards = { 2: shop.rewards.interactive.first, 3: shop.rewards.practice.first, 4: shop.rewards.enrichment.first }

type ItemDef = { slot: string; name: string; weight: number; kinds?: string[] }
const ITEMS: ItemDef[] = shop.items
export const itemName = (slot: string, kind?: string) =>
  (ITEMS.find(i => i.slot === slot && (kind ? i.kinds?.includes(kind) : !i.kinds)) ?? ITEMS.find(i => i.slot === slot))?.name ?? ''
export const boxColor = (id: string) => shop.boxes.find(b => b.id === id)?.color ?? '#f1c43e'

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

/** מחיר אקראי בטווח itemPrice, בקפיצות של step */
function rollPrice() {
  const { min, max, step } = shop.itemPrice
  return min + Math.floor(Math.random() * (Math.floor((max - min) / step) + 1)) * step
}

/** פריט אקראי בצבעי הקופסה, עם מחיר. לא אותו דבר בדיוק שהילד כבר לובש. */
export function rollItem(boxId: string, look: Look): PendingItem | null {
  const box = boxId === GIFT_BOX ? pick(BOXES) : BOXES.find(b => b.id === boxId)
  if (!box) return null
  const bag = ITEMS.flatMap(it => Array<ItemDef>(it.weight).fill(it))
  for (let i = 0; i < 40; i++) {
    const it = pick(bag), slot = it.slot as Slot, color = pick(box.shades)
    const kind = it.kinds ? pick(it.kinds) : undefined
    const cur = look[slot]
    if (cur && cur.color === color && cur.kind === kind) continue
    return { slot, color, ...(kind ? { kind } : {}), box: boxId, price: boxId === GIFT_BOX ? 0 : rollPrice() }
  }
  return null
}

/** המצב אחרי וי / איקס. וי בלי מספיק מטבעות — לא משתנה כלום */
export function afterDecide(s: ShopState, take: boolean): ShopState {
  if (!s.pending) return s
  const { slot, color, kind, price = 0 } = s.pending
  if (!take) return { ...s, pending: null }
  if (s.coins < price) return s
  return { ...s, pending: null, coins: s.coins - price, look: { ...s.look, [slot]: kind ? { color, kind } : { color } } }
}

/** חנות בזיכרון (עמודי הבדיקה, בלי שרת): אותם כללים כמו בשרת */
export function mockShop(cur: ShopState, a: { action?: unknown; box?: unknown; take?: unknown }): { result: string; shop: ShopState } {
  if (a.action === 'buy' && typeof a.box === 'string') {
    const gift = a.box === GIFT_BOX
    if (gift && !cur.pending && cur.gifts < 1) return { result: 'nogift', shop: cur }
    const pending = rollItem(a.box, cur.look)
    return { result: 'ok', shop: { ...cur, pending, gifts: cur.gifts - (gift && !cur.pending ? 1 : 0) } }
  }
  if (a.action === 'decide') {
    const poor = a.take === true && !!cur.pending && cur.coins < cur.pending.price
    return { result: poor ? 'poor' : 'ok', shop: afterDecide(cur, a.take === true) }
  }
  return { result: 'ok', shop: cur }
}
