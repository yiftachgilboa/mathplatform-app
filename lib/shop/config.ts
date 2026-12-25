// הגדרות החנות והתגמולים (content/shop/shop.json) + חישובי מחיר. בטוח לשרת וללקוח.
// כל המספרים בקובץ אחד. לכל צבע קופסה מחיר משלו (boxes[].price, 50–150), ומשלמים כשפותחים את הקופסה.
import shop from '@/content/shop/shop.json'

export type RewardKind = keyof typeof shop.rewards
export type Slot = 'shirt' | 'pants' | 'shoes' | 'hair' | 'glasses' | 'hat' | 'beard' | 'back' | 'held'
export type Worn = { color: string; kind?: string }
export type Look = Partial<Record<Slot, Worn>>
/** פריט שיצא מקופסה ומחכה להחלטה */
export type PendingItem = Worn & { slot: Slot; box: string }
/** החפץ הראשון של הסיפור: הקופסה הבאה היא מתנה, וממנה יוצא הפריט הזה בצבע של הקופסה שנבחרה */
export type FirstItem = { slot: Slot; kind?: string }
export type ShopState = { coins: number; look: Look; pending: PendingItem | null; gifts: number; started: boolean; first?: FirstItem; firstGiven?: boolean }

export const SHOP = shop
export const SHOP_UI = shop.ui
export const BOXES = shop.boxes
export const GIFT_BOX = 'gift'
/** מחיר הקופסה לפי הצבע (קופסת מתנה — 0) */
export const boxPrice = (id: string) => (id === GIFT_BOX ? 0 : shop.boxes.find(b => b.id === id)?.price ?? 0)

/** המחיר הממוצע של קופסה (קופסת המתנה לא נספרת) */
export const averageBox = shop.boxes.reduce((s, b) => s + b.price, 0) / shop.boxes.length

/** תגמול: סכום קבוע (first / repeat), או ofBox = חלק ממחיר קופסה ממוצעת, מ־עד (0.3–0.4 = בין 30% ל־40%) */
type RewardDef = { first?: number; repeat?: number; ofBox?: number[]; repeatPerDay: number }
const REWARDS: Record<RewardKind, RewardDef> = shop.rewards
/** הסכום הכי קטן והכי גדול לתגמול מסוג כזה */
export function rewardRange(kind: RewardKind): [number, number] {
  const r = REWARDS[kind]
  if (!r.ofBox) return [r.first ?? 0, r.first ?? 0]
  return [Math.round(averageBox * r.ofBox[0]), Math.round(averageBox * r.ofBox[1])]
}
/** כמה מטבעות לתת עכשיו: סכום אקראי בטווח, או — במשחק שאוספים בו מטבעות — מה שנאסף, בתוך אותו טווח */
export function rewardAmount(kind: RewardKind, collected?: number): number {
  const [lo, hi] = rewardRange(kind)
  if (collected != null) return Math.max(lo, Math.min(hi, Math.round(collected) || 0))
  return lo + Math.floor(Math.random() * (hi - lo + 1))
}
/** על חזרה באותו יום: אותו סכום (ofBox) או repeat; ועד כמה פעמים */
export const repeatAmount = (kind: RewardKind, amount: number) => (REWARDS[kind].ofBox ? amount : REWARDS[kind].repeat ?? 0)
export const repeatsPerDay = (kind: RewardKind) => REWARDS[kind].repeatPerDay

const middle = (kind: RewardKind) => Math.round((rewardRange(kind)[0] + rewardRange(kind)[1]) / 2)
/** מטבעות לסיום תרגול — אמצע הטווח (מוצג במשחק רק כשהשרת לא ענה בזמן) */
export const practiceReward = middle('practice')
/** מטבעות לקרב בעולמות: רמה 1 נותנת כמו משחק במתיקה, 2 פי 2 ו-3 פי 3. סכום קבוע, כי הוא כתוב על התיבה של הרמה */
export const duelCoins = (level: number) => level * middle('platformGame')
/** מטבעות לשלב, לפי מספרו (2 התנסות, 3 תרגול, 4 העשרה) */
export const stageRewards = { 2: middle('interactive'), 3: practiceReward, 4: middle('enrichment') }

/** waiting = ארט שעוד לא אושר: יוצא רק בעמודי הבדיקה (mockShop), לא אצל ילדים */
type ItemDef = { slot: string; name: string; weight: number; kinds?: string[]; waiting?: boolean }
const ITEMS: ItemDef[] = shop.items
export const itemName = (slot: string, kind?: string) =>
  (ITEMS.find(i => i.slot === slot && (kind ? i.kinds?.includes(kind) : !i.kinds)) ?? ITEMS.find(i => i.slot === slot))?.name ?? ''
export const boxColor = (id: string) => shop.boxes.find(b => b.id === id)?.color ?? '#f1c43e'

/** בית בדרך (העולמות, ה12): חנות של מקום אחד על הדמות. color, kind = הציור על השלט */
export type HouseShop = { slot: Slot; name: string; color: string; kind?: string }
/** פחות סוגים מזה, והילד מקבל שוב ושוב כמעט אותו דבר: אין בית */
const ENOUGH = 6
const kindsOf = (slot: string) => ITEMS.filter(i => i.slot === slot && !i.waiting).reduce((n, i) => n + (i.kinds?.length ?? 1), 0)
export const HOUSE_SHOPS = (shop.houses as HouseShop[]).filter(h => kindsOf(h.slot) >= ENOUGH)
export const houseShop = (slot: Slot) => HOUSE_SHOPS.find(h => h.slot === slot)!
/** מה שנשלח לשרת: מקום מוכר על הדמות, או undefined = כל הפריטים */
export const slotOf = (v: unknown): Slot | undefined => ITEMS.find(i => i.slot === v)?.slot as Slot | undefined

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

/** פריט אקראי בצבעי הקופסה. לא אותו דבר בדיוק שהילד כבר לובש. only = רק מהמקום הזה, ואז גם לא אותו סוג בצבע אחר */
export function rollItem(boxId: string, look: Look, withWaiting = false, only?: Slot): PendingItem | null {
  const box = boxId === GIFT_BOX ? pick(BOXES) : BOXES.find(b => b.id === boxId)
  if (!box) return null
  const bag = ITEMS.filter(it => (withWaiting || !it.waiting) && (!only || it.slot === only)).flatMap(it => Array<ItemDef>(it.weight).fill(it))
  for (let i = 0; i < 40; i++) {
    const it = pick(bag), slot = it.slot as Slot, color = pick(box.shades)
    const kind = it.kinds ? pick(it.kinds) : undefined
    const cur = look[slot]
    if (cur && cur.kind === kind && (only || cur.color === color)) continue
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
export function mockShop(cur: ShopState, a: { action?: unknown; box?: unknown; take?: unknown; slot?: unknown }): { result: string; shop: ShopState } {
  if (a.action === 'buy' && typeof a.box === 'string') {
    const gift = a.box === GIFT_BOX, price = boxPrice(a.box), only = slotOf(a.slot)
    if (cur.pending) return { result: 'ok', shop: { ...cur, pending: rollItem(a.box, cur.look, true, only) } }   // כבר שולמה
    const box = BOXES.find(b => b.id === a.box)
    if (cur.first && box) return { result: 'ok', shop: { ...cur, first: undefined, pending: { ...cur.first, color: pick(box.shades), box: box.id } } }
    if (gift && cur.gifts < 1) return { result: 'nogift', shop: cur }
    if (cur.coins < price) return { result: 'poor', shop: cur }
    return { result: 'ok', shop: { ...cur, pending: rollItem(a.box, cur.look, true, only), coins: cur.coins - price, gifts: cur.gifts - (gift ? 1 : 0) } }
  }
  if (a.action === 'decide') return { result: 'ok', shop: afterDecide(cur, a.take === true) }
  if (a.action === 'bonus') return { result: 'ok', shop: { ...cur, coins: cur.coins + shop.testCoins } }
  return { result: 'ok', shop: cur }
}
