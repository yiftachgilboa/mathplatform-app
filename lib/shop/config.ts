// הגדרות החנות והתגמולים (content/shop/shop.json) + חישובי מחיר. בטוח לשרת וללקוח.
// כל המספרים בקובץ אחד. לכל צבע קופסה מחיר משלו (boxes[].price, 50–150), ומשלמים כשפותחים את הקופסה.
import shop from '@/content/shop/shop.json'

export type RewardKind = keyof typeof shop.rewards
export type Slot = 'shirt' | 'pants' | 'shoes' | 'hair' | 'glasses' | 'hat' | 'beard' | 'back' | 'held'
export type Worn = { color: string; kind?: string }
export type Look = Partial<Record<Slot, Worn>>
/** פריט שיצא מקופסה ומחכה להחלטה */
export type PendingItem = Worn & { slot: Slot; box: string }
export type ShopState = { coins: number; look: Look; pending: PendingItem | null; gifts: number; started: boolean }

export const SHOP = shop
export const SHOP_UI = shop.ui
export const BOXES = shop.boxes
export const GIFT_BOX = 'gift'
/** מחיר הקופסה לפי הצבע (קופסת מתנה — 0) */
export const boxPrice = (id: string) => (id === GIFT_BOX ? 0 : shop.boxes.find(b => b.id === id)?.price ?? 0)

/** מטבעות לסיום תרגול (מוצג גם בתוך המשחקים) */
export const practiceReward = shop.rewards.practice.first
/** מטבעות לשלב, לפי מספרו (2 התנסות, 3 תרגול, 4 העשרה) */
export const stageRewards = { 2: shop.rewards.interactive.first, 3: shop.rewards.practice.first, 4: shop.rewards.enrichment.first }

/** waiting = ארט שעוד לא אושר: יוצא רק בעמודי הבדיקה (mockShop), לא אצל ילדים */
type ItemDef = { slot: string; name: string; weight: number; kinds?: string[]; waiting?: boolean }
const ITEMS: ItemDef[] = shop.items
export const itemName = (slot: string, kind?: string) =>
  (ITEMS.find(i => i.slot === slot && (kind ? i.kinds?.includes(kind) : !i.kinds)) ?? ITEMS.find(i => i.slot === slot))?.name ?? ''
export const boxColor = (id: string) => shop.boxes.find(b => b.id === id)?.color ?? '#f1c43e'

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

/** פריט אקראי בצבעי הקופסה. לא אותו דבר בדיוק שהילד כבר לובש. */
export function rollItem(boxId: string, look: Look, withWaiting = false): PendingItem | null {
  const box = boxId === GIFT_BOX ? pick(BOXES) : BOXES.find(b => b.id === boxId)
  if (!box) return null
  const bag = ITEMS.filter(it => withWaiting || !it.waiting).flatMap(it => Array<ItemDef>(it.weight).fill(it))
  for (let i = 0; i < 40; i++) {
    const it = pick(bag), slot = it.slot as Slot, color = pick(box.shades)
    const kind = it.kinds ? pick(it.kinds) : undefined
    const cur = look[slot]
    if (cur && cur.color === color && cur.kind === kind) continue
    return { slot, color, ...(kind ? { kind } : {}), box: boxId }
  }
  return null
}

/** המצב אחרי וי (הדמות לובשת) / איקס (הפריט נעלם) */
export function afterDecide(s: ShopState, take: boolean): ShopState {
  if (!s.pending) return s
  const { slot, color, kind } = s.pending
  return { ...s, pending: null, look: take ? { ...s.look, [slot]: kind ? { color, kind } : { color } } : s.look }
}

/** חנות בזיכרון (עמודי הבדיקה, בלי שרת): אותם כללים כמו בשרת */
export function mockShop(cur: ShopState, a: { action?: unknown; box?: unknown; take?: unknown }): { result: string; shop: ShopState } {
  if (a.action === 'buy' && typeof a.box === 'string') {
    const gift = a.box === GIFT_BOX, price = boxPrice(a.box)
    if (cur.pending) return { result: 'ok', shop: { ...cur, pending: rollItem(a.box, cur.look, true) } }   // כבר שולמה
    if (gift && cur.gifts < 1) return { result: 'nogift', shop: cur }
    if (cur.coins < price) return { result: 'poor', shop: cur }
    return { result: 'ok', shop: { ...cur, pending: rollItem(a.box, cur.look, true), coins: cur.coins - price, gifts: cur.gifts - (gift ? 1 : 0) } }
  }
  if (a.action === 'decide') return { result: 'ok', shop: afterDecide(cur, a.take === true) }
  if (a.action === 'bonus') return { result: 'ok', shop: { ...cur, coins: cur.coins + shop.testCoins } }
  return { result: 'ok', shop: cur }
}
