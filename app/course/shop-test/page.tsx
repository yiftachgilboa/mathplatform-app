'use client'
import { useCallback, useLayoutEffect, useState } from 'react'
import Shop from '@/components/course/Shop'
import PracticeStage from '@/components/course/PracticeStage'
import { HeroCard, HeroStrip, useHeroPose } from '@/components/course/HeroCard'
import { SHOP, mockShop, practiceReward, type ShopState } from '@/lib/shop/config'
import { shareLook, type ShopReply } from '@/lib/shop/client'

/**
 * זמני — עמוד בדיקה של קונספט החנות: בלי כניסה ובלי שמירה (הכול בזיכרון הדף).
 * אותם רכיבים בדיוק כמו בקורס, והמשחק למטה מקבל את הדמות כמו בקורס.
 */
export default function ShopTestPage() {
  const [shop, setShop] = useState<ShopState>({ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true })
  const [open, setOpen] = useState(true)
  // ?first=1 — כניסה ראשונה לחנות (הדמות אומרת לבחור קופסה, יד, ואחרי הקנייה הראשונה — יד על ה-X)
  const [first] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('first'))
  const [happy, setHappy] = useState(0)
  const [game, setGame] = useState(false)
  const act = useHeroPose(happy)

  useLayoutEffect(() => { shareLook('shop-test', shop.look) }, [shop.look])

  const onAction = useCallback(async (a: { action: string; box?: string; take?: boolean }): Promise<ShopReply> => {
    const { result, shop: next } = mockShop(shop, a)
    setShop(next)
    await new Promise(r => setTimeout(r, 400))   // מדמה את זמן השרת
    return { result, shop: next }
  }, [shop])

  const btn: React.CSSProperties = { minHeight: 48, padding: '0 18px', borderRadius: 999, fontSize: 17, fontWeight: 500 }
  return (
    <>
      <header className="c-header" data-strip>
        <HeroStrip shop={shop} act={act} onShop={() => setOpen(true)} onHero={() => setHappy(n => n + 1)} />
        <span className="hello hi">עמוד בדיקה — חנות</span>
      </header>
      <div className="c-wrap">
        <div className="c-side"><HeroCard shop={shop} act={act} onShop={() => setOpen(true)} onHero={() => setHappy(n => n + 1)} /></div>
        <main className="c-main">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="press c-light" style={btn} onClick={() => { setShop(s => ({ ...s, coins: s.coins + practiceReward })); setHappy(n => n + 1) }}>סיימתי תרגול (+{practiceReward})</button>
            <button type="button" className="press c-light" style={btn} onClick={() => setShop(s => ({ ...s, coins: s.coins + 500 }))}>+500 מטבעות</button>
            <button type="button" className="press c-light" style={btn} onClick={() => setShop(s => ({ ...s, gifts: s.gifts + 1 }))}>קופסת מתנה על יעד</button>
            <button type="button" className="press c-light" style={btn} onClick={() => setGame(g => !g)}>{game ? 'לסגור את המשחק' : 'לראות את הדמות במשחק'}</button>
          </div>
          {game && <section className="c-stage"><PracticeStage src="/practices/climb.html?childId=shop-test" enlargeLabel="להגדיל" shrinkLabel="להקטין" startLabel="בואו נתחיל" paused={open} onComplete={() => {}} onNext={() => {}} /></section>}
        </main>
      </div>
      {open && <Shop shop={shop} first={first} onAction={onAction} onClose={() => { setOpen(false); setHappy(n => n + 1) }} />}
    </>
  )
}
