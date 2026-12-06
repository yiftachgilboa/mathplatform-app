'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fill, mediaUrl, type Course } from '@/lib/course/content'
import { currentLessonIndex, type CourseState } from '@/lib/course/progress'
import { clearMap, loadMap, pathStages, recommend, saveMap, TEST, type MapSave } from '@/lib/course/path'
import { practiceUrl, prefetch, PRACTICE_ASSETS, warmSpeech } from '@/lib/course/practice'
import { GIFT_BOX, SHOP, boxPrice, rollItem, type ShopState } from '@/lib/shop/config'
import { afterDecide, shareLook, shopAction, tone, type ShopReply } from '@/lib/shop/client'
import CourseHeader from './CourseHeader'
import { HeroCard, HeroStrip, flyCoins, useHeroPose } from './HeroCard'
import { useIdleAct } from './Hero'
import Shop from './Shop'
import VideoStage from './VideoStage'
import PracticeStage from './PracticeStage'
import WorldMap from './WorldMap'
import LessonPath from './LessonPath'

type Activity = { lessonId: string; stage: number; started: number }

/**
 * עמוד הילד: מפה + ״התחל״. המערכת בוחרת מה עושים (סרטון / התנסות / תרגול / מבחן), הילד רק מתחיל,
 * ובסוף כל פעילות הדמות צועדת תחנה במפה. test = עמוד בדיקה בלי כניסה: הכול בזיכרון הדף ובמכשיר, בלי שרת.
 */
export default function MapCourse({ course, childId, childName, avatar, initialState, initialShop, test = false }: {
  course: Course
  childId: string
  childName: string
  avatar: string
  initialState: CourseState
  initialShop: ShopState | null
  test?: boolean
}) {
  const ui = course.ui, mui = ui.map
  const [state, setState] = useState(initialState)
  const lessonIdx = currentLessonIndex(course, state)
  const lesson = course.lessons[lessonIdx]
  const done = useMemo(() => state.done[lesson.id] ?? [], [state.done, lesson.id])

  // ---- המפה (במכשיר) ----
  const [map, setMap] = useState<MapSave | null>(null)
  useEffect(() => { setMap(loadMap(course.courseId, childId, lesson.id)) },
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  [])
  useEffect(() => { if (map) saveMap(course.courseId, childId, map) }, [map, course.courseId, childId])
  // עמוד הבדיקה: גם ההתקדמות נשמרת במכשיר (אין שרת), כדי שרענון לא יחזיר להתחלה
  const stateKey = `kidodo-map-state:${course.courseId}:${childId}`
  useEffect(() => {
    if (!test) return
    try { const s = JSON.parse(localStorage.getItem(stateKey) ?? 'null'); if (s?.done) setState(s) } catch { /* */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  }, [])
  useEffect(() => { if (test) try { localStorage.setItem(stateKey, JSON.stringify(state)) } catch { /* */ } }, [test, stateKey, state])

  const stages = pathStages(lesson)
  const rec = recommend(lesson, done, map?.last ?? null)
  const [pick, setPick] = useState<number | null>(null)     // הורה / ילד גדול הזיז את החץ
  const arrow = pick != null && stages.includes(pick) ? pick : rec
  const doneCount = stages.filter(s => s !== TEST && done.includes(s)).length
  const progress = (doneCount + (state.mastered.includes(lesson.id) ? 1 : 0)) / stages.length

  // ---- ארנק, דמות וחנות ----
  const [shop, setShop] = useState<ShopState | null>(initialShop)
  const [shopOpen, setShopOpen] = useState(false)
  const [happy, setHappy] = useState(0)
  const moodAct = useHeroPose(happy)
  const look = shop?.look
  useLayoutEffect(() => { if (look) shareLook(childId, look) }, [childId, look])
  const coinsRef = useRef(initialShop?.coins ?? 0)
  const takeShop = useCallback((s: ShopState | null | undefined) => {
    if (!s) return
    const gain = s.coins - coinsRef.current
    coinsRef.current = s.coins
    if (gain > 0) { flyCoins(Math.min(12, Math.max(4, Math.round(gain / 2)))); tone(988, .1, 'triangle', .06, .9); setHappy(n => n + 1) }
    setTimeout(() => setShop(s), gain > 0 ? 900 : 0)
  }, [])

  const onShop = useCallback(async (a: Record<string, unknown>): Promise<ShopReply | null> => {
    if (!test) {
      if (a.action === 'decide') setShop(s => s && afterDecide(s, a.take === true))
      const r = await shopAction(childId, course.courseId, a)
      if (r?.shop) { coinsRef.current = r.shop.coins; setShop(r.shop) }
      else if (r?.look) setShop(s => s && { ...s, look: r.look!, pending: null })
      return r
    }
    // עמוד הבדיקה: חנות בזיכרון, כמו /course/shop-test
    const cur = shop ?? { coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true }
    let result = 'ok', next = cur
    if (a.action === 'buy' && typeof a.box === 'string') {
      const gift = a.box === GIFT_BOX
      if (cur.pending) next = { ...cur, pending: rollItem(a.box, cur.look) }
      else if (!gift && cur.coins < boxPrice) result = 'poor'
      else next = { ...cur, pending: rollItem(a.box, cur.look), coins: cur.coins - (gift ? 0 : boxPrice), gifts: cur.gifts - (gift ? 1 : 0) }
    }
    if (a.action === 'decide') next = afterDecide(cur, a.take === true)
    setShop(next)
    return { result, shop: next }
  }, [test, childId, course.courseId, shop])

  // כניסה ראשונה: ישר לחנות (יצירת הדמות), כמו בעמוד הקורס
  useEffect(() => {
    if (initialShop && !initialShop.started) { setShopOpen(true); onShop({ action: 'start' }) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  }, [])

  // ---- רענון מהשרת (משחקים שומרים את עצמם) ----
  const refresh = useCallback(async () => {
    if (test) return
    const res = await fetch(`/api/course/progress?childId=${childId}&courseId=${course.courseId}`, { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) return
    const { shop: fresh, ...rest }: CourseState & { shop?: ShopState | null } = await res.json()
    setState(rest)
    takeShop(fresh)
  }, [test, childId, course.courseId, takeShop])

  // ---- הפעילות ----
  const [act, setAct] = useState<Activity | null>(null)
  const ok = useRef(false)
  const [cheer, setCheer] = useState(false)
  const [worldDone, setWorldDone] = useState<string | null>(null)

  const srcOf = (stage: number) => {
    const st = lesson.stages
    const page = stage === 2 ? st.interactive?.page : stage === 3 ? (st.practice?.href ?? (st.practice ? `/games/${st.practice.gameId}` : undefined)) : undefined
    if (!page) return null
    return practiceUrl(page, childId, course.courseId, lesson.id) + (stage === 3 ? '&courseStage=3' : '')
  }
  useEffect(() => {   // טעינה מוקדמת של מה שיתחיל ב״התחל״
    const s = srcOf(arrow)
    if (s?.startsWith('/practices/')) prefetch([s, ...PRACTICE_ASSETS])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrow, lesson.id])

  // ---- האצבע על התחנה: עד הלחיצה הראשונה (פעם אחת לכל ילד), אחר כך רק אחרי 15 שניות בלי לחיצה ----
  const learnedKey = `kidodo-map-learned:${childId}`
  const [learned, setLearned] = useState(true)
  useEffect(() => { try { setLearned(localStorage.getItem(learnedKey) === '1') } catch { /* */ } }, [learnedKey])
  const [idleHand, setIdleHand] = useState(false)
  useEffect(() => {
    setIdleHand(false)
    if (act || worldDone) return
    let t = setTimeout(() => setIdleHand(true), 15000)
    const touch = () => { clearTimeout(t); setIdleHand(false); t = setTimeout(() => setIdleHand(true), 15000) }
    window.addEventListener('pointerdown', touch)
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', touch) }
  }, [act, worldDone, map?.steps])

  function start() {
    if (arrow === 2 || arrow === 3) warmSpeech()   // רק בלחיצה הדפדפן מרשה קול
    if (!learned) { setLearned(true); try { localStorage.setItem(learnedKey, '1') } catch { /* */ } }
    ok.current = false
    setAct({ lessonId: lesson.id, stage: arrow, started: performance.now() })
  }

  /** שלב הצליח (סרטון נצפה, משחק נגמר). השרת: הסרטון נשמר כאן, משחקים ששומרים את עצמם — ברענון */
  function succeed(stage: number) {
    if (ok.current) return
    ok.current = true
    setState(prev => {
      const d = prev.done[lesson.id] ?? []
      return d.includes(stage) ? prev : { ...prev, done: { ...prev.done, [lesson.id]: [...d, stage] } }
    })
    if (!test && stage === 1) {
      fetch('/api/course/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, courseId: course.courseId, lessonId: lesson.id, stage }) })
        .then(r => (r.ok ? r.json() : null)).then(r => takeShop(r?.shop)).catch(() => {})
    }
  }

  /** סוף פעילות: הדמות צועדת, החץ חוזר למה שהמערכת בוחרת. עבר מבחן ← העולם הושלם */
  function finish(passedTest?: boolean, forceStep = false) {
    if (!act) return
    const success = act.stage === TEST ? !!passedTest : ok.current
    const engaged = success || forceStep || performance.now() - act.started > 3000   // יציאה מיידית — לא צעד
    let mastered = state.mastered
    if (act.stage === TEST && success && !mastered.includes(act.lessonId)) {
      mastered = [...mastered, act.lessonId]
      setState(prev => ({ ...prev, mastered }))
    }
    if (act.stage === TEST && !test) {
      fetch('/api/course/test', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, courseId: course.courseId, lessonId: act.lessonId, correct: success ? 1 : 0, total: 1 }) })
        .then(() => refresh()).catch(() => {})
    }
    const nextLesson = course.lessons[currentLessonIndex(course, { ...state, mastered })]
    setMap(m => {
      if (!m) return m
      const steps = m.steps + (engaged ? 1 : 0)
      const worlds = [...m.worlds.slice(0, steps), nextLesson.id]
      return { steps, worlds, last: { lessonId: act.lessonId, stage: act.stage, ok: success } }
    })
    setPick(null)
    setAct(null)
    if (act.stage !== TEST) refresh()
    if (success && act.stage === TEST) {
      setWorldDone(act.lessonId); setCheer(true)
      setTimeout(() => { setWorldDone(null); setCheer(false) }, 3200)
    } else if (success) setHappy(n => n + 1)
  }

  /** לבדיקה: דאבל־קליק על שלב בלוח מסמן שהוא נעשה, ועוד דאבל־קליק מחזיר. מבחן = השיעור הושג ועוברים לעולם הבא (חזרה — ״איפוס״) */
  function toggleDone(stage: number) {
    setPick(null)
    if (stage === TEST) {
      const mastered = [...state.mastered, lesson.id]
      setState(prev => ({ ...prev, mastered }))
      const next = course.lessons[currentLessonIndex(course, { ...state, mastered })]
      setMap(m => m && { ...m, worlds: [...m.worlds.slice(0, m.steps), next.id], last: null })
      return
    }
    const on = !done.includes(stage)
    setState(prev => {
      const d = prev.done[lesson.id] ?? []
      return { ...prev, done: { ...prev.done, [lesson.id]: on ? [...d, stage] : d.filter(x => x !== stage) } }
    })
    setMap(m => m && { ...m, last: null })
  }

  function resetTest() {
    clearMap(course.courseId, childId)
    setState({ done: {}, mastered: [], accuracy: {}, testScore: {} })
    setMap({ steps: 0, worlds: [course.lessons[0].id], last: null })
    setPick(null)
  }

  // ---- הדמות בפינה ----
  const idle = useIdleAct(!!shop && !shopOpen && !act)
  const heroProps = shop && {
    shop, act: moodAct ?? idle, calm: !!act || shopOpen, onShop: () => setShopOpen(true), onHero: () => setHappy(n => n + 1),
  }

  const lessonNo = course.lessons.findIndex(l => l.id === lesson.id) + 1
  const actLesson = act ? course.lessons.find(l => l.id === act.lessonId)! : null
  const worldLesson = worldDone ? course.lessons.find(l => l.id === worldDone) : null

  return (
    <>
      <CourseHeader hello={fill(ui.welcome, { name: childName })} avatar={avatar} avatarLabel={ui.yourAvatar} logoutLabel={ui.logout}
        platformHref={`/child/${childId}`} platformLabel={ui.toPlatform} strip={heroProps && <HeroStrip {...heroProps} />} />
      <div className="c-wrap m-wrap">
        <div className="c-side">
          {heroProps && <HeroCard {...heroProps} />}
          <LessonPath title={fill(mui.key, { key: lesson.key })} number={fill(mui.lesson, { n: lessonNo })} stages={stages}
            labels={mui.stages} done={done} arrow={arrow} progress={progress} progressLabel={mui.progress}
            tint={lesson.tint} deep={lesson.deep} onPick={s => !act && setPick(s)} onToggle={s => !act && toggleDone(s)} />
        </div>
        <main className="c-main">
          <section className="c-stage m-stage">
            {map && <WorldMap steps={map.steps} worlds={map.worlds} lessonId={lesson.id} look={look ?? {}} cheer={cheer} label={mui.label} paused={!!act}
              startLabel={mui.start} onStart={act || worldDone ? undefined : start} hand={!act && !worldDone && (!learned || idleHand)} />}
            {act && actLesson ? (
              <div className="m-act panel-in">
                <button type="button" className="press m-back" onClick={() => finish()}>{mui.back}</button>
                {act.stage === 1 && (
                  <VideoStage lessonId={actLesson.id} src={mediaUrl(actLesson.stages.video?.src)} poster={mediaUrl(actLesson.stages.video?.poster)} tint={actLesson.tint}
                    playLabel={ui.playVideo} startLabel={ui.letsStart} soonLabel={ui.comingSoon} paused={shopOpen} autoStart
                    onComplete={() => succeed(1)} onEnded={() => { succeed(1); setTimeout(() => finish(), 900) }} />
                )}
                {(act.stage === 2 || act.stage === 3) && srcOf(act.stage) && (
                  <PracticeStage key={act.lessonId + act.stage} src={srcOf(act.stage)!} enlargeLabel={ui.enlarge} shrinkLabel={ui.shrink} startLabel={ui.letsStart}
                    tint={actLesson.tint} paused={shopOpen} autoPlay onComplete={() => succeed(act.stage)} onNext={() => { succeed(act.stage); finish() }} />
                )}
                {act.stage === TEST && (
                  <div className="box m-test" style={{ background: actLesson.tint }}>
                    <p className="m-test-title">{mui.testTitle}</p>
                    <p className="m-test-sub">{mui.testSoon}</p>
                    <button type="button" className="press c-primary m-test-done" onClick={() => finish(true)}>{mui.testDone}</button>
                    <button type="button" className="m-test-fail" onClick={() => finish(false)}>{mui.testFail}</button>
                  </div>
                )}
              </div>
            ) : worldLesson && (
              <p className="m-world pop">{fill(mui.worldDone, { key: worldLesson.key })}</p>
            )}
          </section>
          {test && (
            <div className="m-tools">
              <span>עמוד בדיקה — המפה נשמרת במכשיר בלבד</span>
              {act && act.stage !== TEST && <button type="button" onClick={() => { succeed(act.stage); finish() }}>השלב הצליח</button>}
              {act && act.stage !== TEST && <button type="button" onClick={() => finish(undefined, true)}>השלב לא נגמר</button>}
              {!act && <button type="button" onClick={resetTest}>איפוס</button>}
            </div>
          )}
        </main>
      </div>
      {shopOpen && shop && <Shop shop={shop} onAction={onShop} onClose={() => { setShopOpen(false); setHappy(n => n + 1) }} />}
    </>
  )
}
