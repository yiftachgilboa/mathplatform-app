'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { availableStages, fill, mediaUrl, type Course } from '@/lib/course/content'
import { currentLessonIndex, windowAccuracy, type CourseState } from '@/lib/course/progress'
import { useActivityTime } from './useActivityTime'
import { gamePlayed, pickGame } from '@/lib/course/games'
import { clearMap, loadMap, pathStages, saveMap, TEST, type MapSave } from '@/lib/course/path'
import { gameDone, gamesProgress, leftMidway, markGames, practiceDone, recommend, shownDone, testDone } from '@/lib/course/track'
import { practiceUrl, prefetch, PRACTICE_ASSETS, warmSpeech } from '@/lib/course/practice'
import { FIRST_ITEM, KNOWN_PAGE, SHOP_LINE, STORY, STORY_ID, STORY_LIVE, STORY_SKY, stonePage, storyPage, type StoryPart } from '@/lib/course/story'
import { SHOP, SHOP_UI, mockShop, type ShopState } from '@/lib/shop/config'
import { speak } from '@/lib/course/speak'
import { afterDecide, shareLook, shopAction, tone, type ShopReply } from '@/lib/shop/client'
import CourseHeader from './CourseHeader'
import { GuideBubble, HeroCard, HeroStrip, flyCoins, useHeroPose } from './HeroCard'
import { useIdleAct } from './Hero'
import { useGuide } from './useGuide'
import Shop from './Shop'
import GuideHand from './GuideHand'
import VideoStage, { videoPos } from './VideoStage'
import PracticeStage, { type PracticeResult } from './PracticeStage'
import WorldMap from './WorldMap'
import { useWayBack } from '@/lib/worlds/wayBack'
import { BOOST_BUILDING, WARM_BUILDING, buildingOf, type Building } from '@/lib/course/buildings'
import LessonPath from './LessonPath'
import LessonMini from './LessonMini'
import LessonPathLP from './LessonPathLP'
import { WARM, WARM_ID, WARM_ICON, CHECK_ID, CHECK_ICON, checkLessons, checkUrl, exerciseKey, today, warmDone, warmupLessons, warmupUrl } from '@/lib/course/warmup'

/** game: שלב 3 — המשחק שנבחר בהתחלה (lib/course/games.ts), כדי שלא יתחלף באמצע */
type Activity = { lessonId: string; stage: number; started: number; game?: { page: string; key: string | null }; story?: { part: StoryPart; page: string; sky?: string } }

/**
 * עמוד הילד: מפה + ״התחל״. המערכת בוחרת מה עושים (סרטון / התנסות / תרגול / מבחן), הילד רק מתחיל,
 * ובסוף כל פעילות הדמות צועדת תחנה במפה. test = עמוד בדיקה בלי כניסה: הכול בזיכרון הדף ובמכשיר, בלי שרת.
 */
export default function MapCourse({ course, childId, childName, avatar, initialState, initialShop, initialMap = null, test = false }: {
  course: Course
  childId: string
  childName: string
  avatar: string
  initialState: CourseState
  initialShop: ShopState | null
  /** המפה מהשרת (לכל ילד) — null: אין עדיין / העמודה עוד לא קיימת */
  initialMap?: MapSave | null
  test?: boolean
}) {
  const ui = course.ui, mui = ui.map
  // עיצוב ״Low Poly UI״ — ברירת המחדל לכולם (12.12.2026, יפתח). ?ui=classic מחזיר את הישן (נזכר במכשיר), ?ui=lowpoly מבטל
  const [lpui, setLpui] = useState(true)
  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search).get('ui')
      if (q === 'classic') localStorage.setItem(CLASSIC_KEY, '1')
      if (q === 'lowpoly') localStorage.removeItem(CLASSIC_KEY)
      localStorage.removeItem('kidodo-ui-lowpoly')   // המתג הישן של הניסוי
      setLpui(localStorage.getItem(CLASSIC_KEY) !== '1')
    } catch { /* */ }
  }, [])
  function toggleLpui() {
    setLpui(on => { try { if (on) localStorage.setItem(CLASSIC_KEY, '1'); else localStorage.removeItem(CLASSIC_KEY) } catch { /* */ } return !on })
  }
  const [state, setState] = useState(initialState)
  /** סיפור המסגרת (lib/course/story.ts). בלי חנות (הטבלאות לא ענו) אין סיפור: הפתיחה שלו עוברת דרכה */
  const story = test || (STORY_LIVE && !!initialShop)
  // שיעור קודם / הבא (הורה, תמיכה, ילד גדול): בחירה ידנית עד שהשיעור הבא מושג
  const [lessonPick, setLessonPick] = useState<number | null>(null)
  const lessonIdx = lessonPick ?? currentLessonIndex(course, state)
  const lesson = course.lessons[lessonIdx]
  const done = useMemo(() => state.done[lesson.id] ?? [], [state.done, lesson.id])

  // ---- המפה: נשמרת בשרת לכל ילד (וגם במכשיר, כגיבוי ולעמוד הבדיקה) ----
  const [map, setMap] = useState<MapSave | null>(null)
  const mapSynced = useRef('')   // מה שהשרת כבר יודע
  useEffect(() => {
    const local = loadMap(course.courseId, childId, lesson.id)
    // השרת קובע; אם במכשיר יש יותר צעדים (נשמר לפני שהיה שרת / השמירה נכשלה) — לוקחים אותו ומעדכנים את השרת
    const pick = !test && initialMap && initialMap.steps >= local.steps ? initialMap : local
    if (!test && initialMap) mapSynced.current = JSON.stringify(initialMap)
    setMap(pick)
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  [])
  useEffect(() => {
    if (!map) return
    saveMap(course.courseId, childId, map)
    if (test) return
    const body = JSON.stringify(map)
    if (body === mapSynced.current) return
    const t = setTimeout(() => {
      fetch('/api/course/map', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ childId, courseId: course.courseId, map }) })
        .then(r => r.json()).then(o => { if (o?.ok) mapSynced.current = body }).catch(() => { /* יישמר בצעד הבא */ })
    }, 400)
    return () => clearTimeout(t)
  }, [map, course.courseId, childId, test])
  // עמוד הבדיקה: גם ההתקדמות נשמרת במכשיר (אין שרת), כדי שרענון לא יחזיר להתחלה
  const stateKey = `kidodo-map-state:${course.courseId}:${childId}`
  useEffect(() => {
    if (!test) return
    try { const s = JSON.parse(localStorage.getItem(stateKey) ?? 'null'); if (s?.done) setState(s) } catch { /* */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  }, [])
  useEffect(() => { if (test) try { localStorage.setItem(stateKey, JSON.stringify(state)) } catch { /* */ } }, [test, stateKey, state])

  // ---- חימום: בכניסה הראשונה של היום, אם יש שיעור שכבר נלמד (lib/course/warmup.ts). ״ויתור״ = עד מחר ----
  const wui = mui.warm
  // weak: הבדיקה נגמרה, והשיעורים האלה צריכים חיזוק (ההתנסות שלהם) — הלוח מציע ״חיזוק״ מתחת לבדיקה
  // check: בדיקת הידע (שיעור 0) — פעם אחת, בכניסה הראשונה למפה; אותו לוח ואותו משחק (?mode=check)
  const [warm, setWarm] = useState<{ forced: boolean; weak?: { id: string; stage: number }[]; check?: boolean } | null>(null)
  const cui = mui.check
  const checkRes = useRef<{ level: number; known: string[]; stopped: boolean } | null>(null)
  const warmWeak = useRef<string[]>([])
  const warmChecked = useRef(false)
  const warmList = useRef<ReturnType<typeof warmupLessons>>([])
  useEffect(() => {
    if (!map || warmChecked.current) return
    warmChecked.current = true
    const fresh = !map.check && map.steps === 0 && !state.mastered.length && !Object.values(state.done).some(d => d?.length)
    if (fresh && checkLessons(course).length) setWarm({ forced: false, check: true })
    else if (map.warm?.day !== today() && warmupLessons(course, state, map).length) setWarm({ forced: false })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק כשהמפה נטענה (הכניסה)
  }, [map])

  // ---- הלוח מימין: אחרי מבחן הוא מתחלף רק כשהדמות הגיעה לעולם החדש (מתקפל למעלה, יד מכניסה את החדש) ----
  const panelTarget = warm ? (warm.check ? CHECK_ID : WARM_ID) : lesson.id
  const [shownId, setShownId] = useState(lesson.id)
  const [swap, setSwap] = useState<'fold' | 'in' | null>(null)
  const swapPending = useRef(false)
  const lessonIdRef = useRef(lesson.id)
  useEffect(() => { lessonIdRef.current = panelTarget })
  useEffect(() => {   // טעינה / איפוס / רענון מהשרת: בלי אנימציה
    if (!swapPending.current && !swap && shownId !== panelTarget) setShownId(panelTarget)
  }, [panelTarget, shownId, swap])
  function swapPanel() {
    if (!swapPending.current) return
    swapPending.current = false
    if (lessonIdRef.current === shownId) return
    setSwap('fold')
    setTimeout(() => { setShownId(lessonIdRef.current); setSwap('in') }, 600)
    setTimeout(() => setSwap(null), 600 + 1300)
  }

  const stages = pathStages(lesson)
  const rec = recommend(course, lesson, done, map)
  /** הווי בלוח: משחק — כשכל הסבב שוחק (שיעור שהסתיים — הכול כמו שהיה) */
  const panelDone = state.mastered.includes(lesson.id) ? done : shownDone(course, lesson, done, map)
  const [pick, setPick] = useState<number | null>(null)     // הורה / ילד גדול הזיז את החץ
  const arrow = pick != null && stages.includes(pick) ? pick : rec
  // הבר של כל שלב: סרטון — כמה נצפה; התנסות — הדיוק (90% = בר מלא); משחק — כמה מהמשחקים של הסבב שוחקו; מבחן — הציון
  const goal = course.mastery.practice.accuracy
  const videoKey = (id: string) => `kidodo-video-pos:${childId}:${id}`
  const [videoFrac, setVideoFrac] = useState(0)
  function stageBar(s: number): number {
    if (s === 1) return done.includes(1) ? 1 : videoFrac
    if (s === TEST) return state.mastered.includes(lesson.id) ? 1 : Math.min(1, (state.testScore[lesson.id] ?? 0) / (goal * 100))
    if (s === 3) return state.mastered.includes(lesson.id) ? 1 : gamesProgress(course, lesson, map)
    if (s === 2 && done.includes(2) && !panelDone.includes(2)) return 0   // ההתנסות חוזרת: מתחילים אותה מחדש
    const acc = state.stageAccuracy?.[lesson.id]?.[s]
    return acc != null ? Math.min(1, acc / goal) : done.includes(s) ? 1 : 0
  }
  const progress = stageBar(arrow)
  // המבנה של התחנה: מה שהילד עומד להתחיל (חזרה/בדיקה = מקדש, חיזוק = משטרה, סרטון = קולנוע, משחק לפי סוגו, מבחן = בית הכדורגל)
  const gameNow = useMemo(() => (arrow === 3 ? pickGame(course, lesson, map) : null), [arrow, course, lesson, map])
  const curKind: Building = warm ? (warm.weak?.length ? BOOST_BUILDING : WARM_BUILDING) : buildingOf(arrow, gameNow?.page)
  const enterRef = useRef<((kind?: Building) => Promise<void>) | null>(null)
  const entering = useRef(false)
  /** הדמות הולכת לדלת ונכנסת, ורק אז הפעילות נפתחת (בלי מפה פנויה / בתנועה מופחתת — מיד) */
  function begin(kind: Building, go: () => void) {
    const enter = enterRef.current
    if (!enter || entering.current || act) { go(); return }
    entering.current = true
    enter(kind).then(() => { entering.current = false; go() })
  }
  /** הצעד במפה: המבנה של מה שנעשה בתחנה שעוזבים נשמר */
  const kindsAt = (m: MapSave, k: string) => {
    const a = [...(m.kinds ?? [])]
    while (a.length < m.steps) a.push('')
    a[m.steps] = k
    return a
  }
  // תשובות מהמשחק שפתוח: הבר זז מיד (השרת מתעדכן ברענון)
  const answers = useRef<Record<string, boolean[]>>({})
  function onAnswer(lessonId: string, stage: number, correct: boolean) {
    const k = lessonId + ':' + stage
    const list = answers.current[k] = [correct, ...(answers.current[k] ?? [])]
    const acc = windowAccuracy(list, course.mastery.practice.window)
    setState(prev => ({ ...prev, stageAccuracy: { ...prev.stageAccuracy, [lessonId]: { ...prev.stageAccuracy?.[lessonId], [stage]: acc } } }))
  }

  // ---- סיפור המסגרת: מי בהתחלה ----
  /** ילד שעוד לא עשה כלום: הסיפור מוביל אותו מהפתיחה דרך החנות ובדיקת הידע. לפני שהמפה נטענה — לפי מה שהגיע מהשרת */
  const startsNow = (m: MapSave | null) => !m?.steps && !m?.check && !state.mastered.length && !Object.values(state.done).some(d => d?.length)
  const atStart = story && startsNow(map ?? initialMap)
  const [shopFromStory] = useState(atStart)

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
      const gift = a.action === 'buy' && !!shop?.first   // החפץ הראשון של הסיפור: השרת נותן אותו פעם אחת
      const r = await shopAction(childId, course.courseId, gift ? { ...a, first: true } : a)
      if (r?.shop) { const got = r.shop, used = gift && r.result !== 'error'; coinsRef.current = got.coins; setShop(s => ({ ...got, first: used ? undefined : s?.first })) }
      else if (r?.look) setShop(s => s && { ...s, look: r.look!, pending: null })
      return r
    }
    // עמוד הבדיקה: חנות בזיכרון, כמו /course/shop-test
    const cur = shop ?? { coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true }
    const { result, shop: next } = mockShop(cur, a)
    setShop(next)
    return { result, shop: next }
  }, [test, childId, course.courseId, shop])

  // ---- הזמנה לחנות: לא אחרי כל פעילות, אלא אחרי nudgeAfter (3) התנסויות / משחקים מכל סוג (נספר במכשיר) ----
  // הדמות אומרת כמה מטבעות יש ומזמינה לקופסאות (בועה + הקראה), כפתור החנות פועם, ובסוף הדיבור החנות נפתחת
  const nudgeKey = `kidodo-shop-nudge:${childId}`
  const [nudge, setNudge] = useState<string | null>(null)
  const [nudgeTalk, setNudgeTalk] = useState(false)
  const [nudgeWait, setNudgeWait] = useState(false)   // ההזמנה בדרך (אחרי שהמטבעות מגיעים): בועת ההדרכה מחכה
  const nudgeOff = useRef<() => void>(() => {})
  const stopNudge = useCallback(() => { nudgeOff.current(); nudgeOff.current = () => {}; setNudge(null); setNudgeTalk(false); setNudgeWait(false) }, [])
  const toShopRef = useRef(false)
  const openShop = useCallback(() => {
    stopNudge()
    try { localStorage.setItem(nudgeKey, '0') } catch { /* */ }
    if (toShopRef.current) {   // החפץ הראשון של הסיפור מחכה בחנות
      setShop(s => s && (s.pending || s.firstGiven ? s : { ...s, first: FIRST_ITEM }))
    }
    setShopOpen(true)
  }, [stopNudge, nudgeKey])
  const nudgeLast = useRef(-1)
  const sayNudge = useCallback((text: string) => {
    let muted = false
    try { muted = localStorage.getItem('kidodo-guide-muted') === '1' } catch { /* */ }
    let timer = setTimeout(openShop, 30_000)
    const later = (ms: number) => { clearTimeout(timer); timer = setTimeout(openShop, ms) }
    const stop = muted ? null : speak(text, () => { setNudgeTalk(false); later(700) })
    if (stop) setNudgeTalk(true)
    else later(Math.max(4_000, text.length * 75))   // מושתק / אין קול: זמן קריאה
    nudgeOff.current = () => { clearTimeout(timer); stop?.() }
  }, [openShop])
  const countPractice = useCallback(() => {
    let n = 0
    try { n = (Number(localStorage.getItem(nudgeKey)) || 0) + 1; localStorage.setItem(nudgeKey, String(n)) } catch { /* */ }
    if (n < SHOP.nudgeAfter) return
    setNudgeWait(true)
    const t = setTimeout(() => {   // אחרי שהמטבעות של הפעילות הגיעו לארנק
      let i = Math.floor(Math.random() * SHOP_UI.nudge.length)
      if (i === nudgeLast.current) i = (i + 1) % SHOP_UI.nudge.length
      nudgeLast.current = i
      const text = fill(SHOP_UI.nudge[i], { n: coinsRef.current })
      setNudge(text)
      setNudgeWait(false)
      sayNudge(text)
    }, 2_000)
    nudgeOff.current = () => clearTimeout(t)
  }, [nudgeKey, sayNudge])
  const muteNudge = useCallback(() => {
    try { localStorage.setItem('kidodo-guide-muted', '1') } catch { /* */ }
    nudgeOff.current(); setNudgeTalk(false)
    const t = setTimeout(openShop, 2_500)
    nudgeOff.current = () => clearTimeout(t)
  }, [openShop])
  useEffect(() => () => nudgeOff.current(), [])

  // כניסה ראשונה: ישר לחנות (יצירת הדמות), כמו בעמוד הקורס. עם הסיפור מטבעות הפתיחה ניתנים, והחנות נפתחת רק כשהוא שולח אליה
  useEffect(() => {
    if (initialShop && !initialShop.started) { if (!shopFromStory) setShopOpen(true); onShop({ action: 'start' }) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק בכניסה
  }, [])

  // ---- רענון מהשרת (משחקים שומרים את עצמם). pending: הדמות מחכה לו לפני שהיא אומרת מה הלאה ----
  const pending = useRef<Promise<void> | null>(null)
  const fetchState = useCallback(async () => {
    if (test) return
    const res = await fetch(`/api/course/progress?childId=${childId}&courseId=${course.courseId}`, { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) return
    const { shop: fresh, ...rest }: CourseState & { shop?: ShopState | null } = await res.json()
    setState(rest)
    takeShop(fresh)
  }, [test, childId, course.courseId, takeShop])
  const refresh = useCallback(() => {
    const p = fetchState().catch(() => {}).finally(() => { if (pending.current === p) pending.current = null })
    pending.current = p
    return p
  }, [fetchState])

  // ---- הפעילות ----
  const [act, setAct] = useState<Activity | null>(null)
  const ok = useRef(false)
  const testRes = useRef<boolean | undefined>(undefined)   // a test that is a game (the penalties): passed or not, from its complete()
  const result = useRef<PracticeResult>({})   // מה שההתנסות / המבחן סיפרו בסיום, להחלטה מה הלאה (lib/course/track.ts)
  const [cheer, setCheer] = useState(false)
  const [worldDone, setWorldDone] = useState<string | null>(null)
  // זמן בתוך כל פעילות (לדוח ההורה). בעמוד הבדיקה — רק נרשם בדף
  useActivityTime(act?.stage === WARM || act?.stage === STORY ? null : act, shopOpen, (lessonId, stage, seconds, beacon) => {
    const row = { childId, courseId: course.courseId, lessonId, stage, seconds }
    if (test) { const w = window as unknown as { __kidodoTime?: unknown[] }; (w.__kidodoTime ??= []).push(row); return }
    const body = JSON.stringify(row)
    if (beacon && navigator.sendBeacon) navigator.sendBeacon('/api/course/time', new Blob([body], { type: 'application/json' }))
    else fetch('/api/course/time', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
  })

  const srcOf = (stage: number, of: typeof lesson = lesson, game = stage === 3 ? pickGame(course, of, map) : null) => {
    const st = of.stages
    const page = stage === 2 ? st.interactive?.page : stage === 3 ? game?.page : stage === TEST ? st.test?.page : undefined
    if (!page) return null
    return practiceUrl(page, childId, course.courseId, of.id) + (stage === 3 ? '&courseStage=3' + (game?.key ? `&key=${game.key}` : '') : stage === TEST ? '&courseStage=5' : '')
  }
  useEffect(() => {   // טעינה מוקדמת של מה שיתחיל ב״התחל״
    const s = srcOf(arrow)
    if (s?.startsWith('/practices/')) prefetch([s, ...PRACTICE_ASSETS])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrow, lesson.id, gameNow?.page])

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

  /** stage: השלב שנבחר בלוח / בכרטיס; בלי — מה שהחץ מסמן (לחיצה על התחנה) */
  function start(stage = arrow) {
    if (entering.current) return
    tapStation()
    if (warm || stage === 2 || stage === 3) warmSpeech()   // רק בלחיצה הדפדפן מרשה קול
    if (!learned) { setLearned(true); try { localStorage.setItem(learnedKey, '1') } catch { /* */ } }
    const kind = warm ? (warm.weak?.length ? BOOST_BUILDING : WARM_BUILDING) : buildingOf(stage, stage === 3 ? pickGame(course, lesson, map)?.page : null)
    begin(kind, () => launch(stage))
  }
  function launch(stage: number) {
    ok.current = false
    testRes.current = undefined
    result.current = {}
    if (warm?.weak?.length) {   // החיזוק: ההתנסות של השיעור הראשון שצריך חיזוק
      setAct({ lessonId: warm.weak[0].id, stage: warm.weak[0].stage, started: performance.now() })
      return
    }
    if (warm?.check) {
      checkRes.current = null
      setCheckLine(null); checkStop.current()
      setAct({ lessonId: CHECK_ID, stage: WARM, started: performance.now() })
      return
    }
    if (warm) {
      warmWeak.current = []
      warmList.current = warmupLessons(course, state, map, warm.forced)
      setAct({ lessonId: WARM_ID, stage: WARM, started: performance.now() })
      return
    }
    setAct({ lessonId: lesson.id, stage, started: performance.now(), ...(stage === 3 ? { game: pickGame(course, lesson, map) ?? undefined } : {}) })
  }

  /** בחירת שלב בלוח מימין (או נגיעה בכרטיס בטלפון) = מתחילים אותו מיד, בלי לחיצה נוספת על המפה (יפתח, 15.12.2026) */
  const stageRef = useRef<HTMLElement>(null)
  function pickAndStart(stage: number) {
    if (swap || worldDone || shopOpen) return
    if (act) {   // פעילות פתוחה: בחירה בשלב אחר מחליפה אותה (אותו שלב / חזרה קצרה — לא קורה כלום)
      if (warm || act.stage === stage) return
      const passed = act.stage === TEST && testRes.current === true
      finish()   // נסגרת כמו ב-X: מה שהצליח נשמר
      if (passed) return   // המבחן כבר עבר: עוברים לשיעור הבא
    }
    if (!warm) setPick(stage)
    start(stage)
    // טלפון: הלוח המלא מתחת למפה — גוללים אל הפעילות
    const top = stageRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) stageRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  /** ״ויתור״: החימום לא מוצע שוב עד מחר; הלוח מתחלף לשיעור */
  function skipWarm() {
    if (act || swap) return
    tapStage()
    if (warm?.weak) { endWarm(false); return }   // הבדיקה כבר נעשתה (והצעד שלה): מוותרים על החיזוק, בלי צעד
    if (warm?.check) { setCheckLine(null); checkStop.current() }
    setMap(m => m && (warm?.check ? { ...m, check: { at: Date.now(), skipped: true } } : warmDone(m, null)))
    swapPending.current = true
    setWarm(null)
    setTimeout(swapPanel, 30)
  }
  /** החזרה נגמרה (בדיקה, ואם צריך חיזוק): צעד במפה, והלוח מתחלף לשיעור כשהדמות מגיעה */
  function endWarm(step = true) {
    swapPending.current = true
    setWarm(null)
    const wk = warm?.weak?.length ? BOOST_BUILDING : WARM_BUILDING
    setMap(m => m && (step ? { ...warmDone(m, warmList.current), steps: m.steps + 1, worlds: [...m.worlds.slice(0, m.steps + 1), lesson.id], kinds: kindsAt(m, wk) } : warmDone(m, warmList.current)))
    if (step) setHappy(n => n + 1)
    else setTimeout(swapPanel, 30)
  }
  /** כל פעילות שהסתיימה בחזרה (הבדיקה, החיזוק) = צעד במפה, כמו בשיעור */
  function warmStep() {   // הבדיקה נעשתה היום: גם אם יוצאים לפני החיזוק, היא לא מוצעת שוב עד מחר
    setMap(m => m && { ...warmDone(m, warmList.current), steps: m.steps + 1, worlds: [...m.worlds.slice(0, m.steps + 1), lesson.id], kinds: kindsAt(m, WARM_BUILDING) })
    setHappy(n => n + 1)
  }
  /** כפתור ״חימום״ בכותרת: פותח את החימום מתי שרוצים (גם אחרי שנעשה היום) */
  function openWarm() {
    if (act || swap || warm) return
    tapStage(); setPick(null)
    swapPending.current = true
    setWarm({ forced: true })
    setTimeout(swapPanel, 30)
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

  /** סוף פעילות: הדמות צועדת. הצליח ← השלב שאחרי זה שנעשה (גם אם דילגו על קודמים); נסגר באמצע ← גם אז תחנה קדימה, ושם מה שהמסלול מציע (leftMidway). עבר מבחן ← העולם הושלם, וממשיכים לשיעור הבא (יפתח, 16.12.2026) */
  function finish(passedTest?: boolean) {
    if (!act) return
    if (act.stage === STORY) {   // הסיפור נגמר (או נסגר ב-X): יוצאים מהפורטל במפה — ומשם לחנות / למשימה הראשונה / בעולם הבא
      const part = act.story?.part
      setAct(null); setPortal(true)
      if (part !== 'stone') setMap(m => m && { ...m, story: act.story?.page === KNOWN_PAGE ? 'done' : part === 'mission' ? 'ready' : part === 'path' ? 'done' : 'seen' })
      return
    }
    if (act.stage === WARM && warm?.check) {   // בדיקת הידע נגמרה: צעד במפה, והתוצאה נשמרת (לא מוצעת שוב). יצא באמצע = נשארת
      if (ok.current) {
        const r = checkRes.current
        endWarm()
        setMap(m => m && { ...m, check: { at: Date.now(), ...(r ? { level: r.level, known: r.known, stopped: r.stopped } : {}) } })
        if (story) {   // במקום מסך סיום ובועה: הסרטון על ארבעת האתגרים, והוא מוציא בתחנה הבאה
          swapPending.current = false   // הכרטיס עוד ריק: מתחלף לשיעור בלי אנימציה
          setMap(m => m && { ...m, story: 'path' })
          openStory('path', pathPage)
          return
        }
      }
      setAct(null)
      return
    }
    if (act.stage === WARM) {   // הבדיקה נגמרה: בלי טעויות חוזרות = צעד במפה; אבנים שצריכות חיזוק = ״חיזוק״ בלוח. יצא באמצע = נשארים
      if (ok.current) {
        const found = warmWeak.current.map(k => warmList.current.find(l => exerciseKey(l) === k)?.id).filter((id): id is string => !!id && !!course.lessons.find(l => l.id === id)?.stages.interactive?.page)
          .map(id => ({ id, stage: 2 }))
        // מה שההורה סימן בדוח: כל שלב שסימן (סרטון, התנסות, משחק, מבחן) נכנס לחזרה גם בלי טעויות
        const marked = (map?.pick ?? []).filter(p => { const l = course.lessons.find(x => x.id === p.id); return !!l && availableStages(l).includes(p.stage) })
        const weak = [...marked, ...found].filter((b, i, a) => a.findIndex(x => x.id === b.id && x.stage === b.stage) === i)
        if (weak.length) { setWarm(w => w && { ...w, weak }); warmStep() }   // הבדיקה נגמרה = צעד, והחיזוק מחכה בלוח
        else endWarm()
      }
      setAct(null)
      return
    }
    if (warm?.weak) {   // החיזוק נגמר (או יצא ממנו באמצע — אז נשארים, החיזוק עוד מחכה)
      if (ok.current) {
        const rest = warm.weak.slice(1)
        if (rest.length) { setWarm(w => w && { ...w, weak: rest }); warmStep() }   // עוד שלב שהוריד סימן: הלוח עובר אליו
        else endWarm()
      }
      setAct(null)
      return
    }
    const gameTest = act.stage === TEST && !!course.lessons.find(l => l.id === act.lessonId)?.stages.test?.page
    if (gameTest) passedTest = testRes.current
    const success = act.stage === TEST ? !!passedTest : ok.current
    // הגיע לסוף: הצליח, או מבחן (עבר או לא; מבחן־משחק — רק אם נגמר). הצעד במפה הוא בכל מקרה, גם ביציאה באמצע (יפתח, 21.12.2026)
    const engaged = success || (act.stage === TEST && (!gameTest || testRes.current !== undefined))
    let mastered = state.mastered
    if (act.stage === TEST && success) swapPending.current = true
    if (act.stage === TEST && success && !mastered.includes(act.lessonId)) {
      mastered = [...mastered, act.lessonId]
      setState(prev => ({ ...prev, mastered }))
    }
    if (act.stage === TEST && !test && !gameTest) {   // a game test already sent its score (kidodo-practice.js → /api/course/test)
      fetch('/api/course/test', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, courseId: course.courseId, lessonId: act.lessonId, correct: success ? 1 : 0, total: 1 }) })
        .then(() => refresh()).catch(() => {})
    }
    // בחרו שיעור אחר מהשיעור הלינארי ← נשארים בו (ובעולם שלו), ואחרי מבחן ← השיעור שאחריו
    const away = lessonPick != null && lessonPick !== currentLessonIndex(course, state)
    const awayIdx = success && act.stage === TEST ? Math.min(lessonIdx + 1, course.lessons.length - 1) : lessonIdx
    const nextLesson = course.lessons[away ? awayIdx : currentLessonIndex(course, { ...state, mastered })]
    const { correct = 0, wrong = 0, lastOk = true } = result.current   // לפני setMap: הפעילות הבאה מאפסת אותו
    const score = { correct, wrong }
    setMap(m => {
      if (!m) return m
      const steps = m.steps + 1
      const worlds = [...m.worlds.slice(0, steps), nextLesson.id]
      let next: MapSave = { ...m, steps, worlds, kinds: kindsAt(m, buildingOf(act.stage, act.game?.page)), last: { lessonId: act.lessonId, stage: act.stage, ok: success } }
      const of = course.lessons.find(l => l.id === act.lessonId)
      if (!of) return next
      if (!engaged) return leftMidway(next, course, of, done, act.stage, act.game?.page).map
      if (act.stage === TEST) return testDone(next, of, success, score)
      if (act.stage === 2) return practiceDone(next, course, of, lastOk)
      if (act.game) next = gamePlayed(gameDone(next, of, act.game.page), act.game.page)
      return next
    })
    setAct(null)
    if (success) guide.noteDone(act.stage)
    else if (act.stage === TEST && engaged) guide.noteFail()
    if (act.stage !== TEST || gameTest) refresh()
    if (success && act.stage >= 2 && act.stage <= 4) countPractice()   // סיום התנסות / משחק ← נספר; השלישי ← הדמות מזמינה לחנות
    if (success && act.stage === TEST) { setPick(null); setLessonPick(away ? awayIdx : null) }   // השיעור הבא, מההתחלה
    else if (success && state.mastered.includes(act.lessonId)) setPick(stages.find(s => s > act.stage) ?? null)   // חוזרים על שיעור שכבר הסתיים: פשוט לפי הסדר
    else setPick(engaged || !map ? null : leftMidway(map, course, lesson, done, act.stage, act.game?.page).stage)   // המסלול מחליט (lib/course/track.ts)
    if (success && act.stage === TEST && !state.mastered.includes(act.lessonId) && stoneStory(act.lessonId, mastered)) { /* הסיפור במקום החגיגה */ }
    else if (success && act.stage === TEST) {
      setWorldDone(act.lessonId); setCheer(true)
      setTimeout(() => { setWorldDone(null); setCheer(false) }, 3200)
    } else if (success) setHappy(n => n + 1)
  }

  /** לבדיקה: דאבל־קליק על העיגול שליד שלב בלוח מסמן שהוא נעשה, ועוד דאבל־קליק מחזיר. מבחן = השיעור הושג ועוברים לעולם הבא (חזרה — ״איפוס״) */
  useEffect(() => {
    if (act) return
    const v = videoPos(videoKey(lesson.id))
    setVideoFrac(v ? Math.min(1, v.t / v.d) : 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- videoKey נגזר מ-childId
  }, [act, lesson.id, childId])

  function toggleDone(stage: number) {
    setPick(null)
    // נשמר בשרת, כדי שרענון / כניסה ממכשיר אחר יזכרו את הסימון (כמו סיום אמיתי)
    const save = (on: boolean) => {
      if (!test) fetch('/api/course/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, courseId: course.courseId, lessonId: lesson.id, stage, on }) }).catch(() => { /* */ })
    }
    if (stage === TEST) {
      const mastered = [...state.mastered, lesson.id]
      save(true)
      setState(prev => ({ ...prev, mastered }))
      const next = course.lessons[currentLessonIndex(course, { ...state, mastered })]
      setMap(m => m && { ...m, worlds: [...m.worlds.slice(0, m.steps), next.id], last: null })
      swapPending.current = true
      if (!stoneStory(lesson.id, mastered)) setTimeout(swapPanel, 400)   // בלי הליכה — מחליפים מיד
      return
    }
    const on = !done.includes(stage)
    save(on)
    setState(prev => {
      const d = prev.done[lesson.id] ?? []
      const acc = stage === 2 || stage === 3 ? { stageAccuracy: { ...prev.stageAccuracy, [lesson.id]: { ...prev.stageAccuracy?.[lesson.id], [stage]: on ? 1 : null } } } : {}
      return { ...prev, ...acc, done: { ...prev.done, [lesson.id]: on ? [...d, stage] : d.filter(x => x !== stage) } }
    })
    if (stage === 1 && !on) try { localStorage.removeItem(videoKey(lesson.id)) } catch { /* */ }
    if (!on) answers.current[lesson.id + ':' + stage] = []
    setMap(m => m && { ...(stage === 1 ? m : markGames(m, course, lesson, stage === 3 && on)), last: null })
  }

  function resetTest() {
    clearMap(course.courseId, childId)
    if (!test) fetch('/api/course/map', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ childId, courseId: course.courseId, map: null }) }).catch(() => { /* */ })
    setState({ done: {}, mastered: [], accuracy: {}, testScore: {} })
    setMap({ steps: 0, worlds: [course.lessons[0].id], last: null })
    setPick(null)
    storyTold.current = false
    setShop(s => s && { ...s, look: {}, first: undefined, pending: null })
    setWarm({ forced: false, check: true }); checkSaid.current = false; setCheckLine(null)
    setLessonPick(null)
    swapPending.current = false
    setShownId(CHECK_ID)
  }

  // פעילות חדשה התחילה לפני שהחנות נפתחה: ההזמנה נעצרת (המונה נשאר — היא תחזור בסיום הבא)
  useEffect(() => { if (act) stopNudge() }, [act, stopNudge])

  // ---- סיפור המסגרת (lib/course/story.ts) ----
  // כניסה ראשונה: הסיפור נפתח בחלון המשחקים; בסופו הדמות יוצאת מפורטל במפה, ואז בועה ויד ליד החנות (היא לא נפתחת לבד)
  const [portal, setPortal] = useState(false)
  const openStory = useCallback((part: StoryPart, page = storyPage(part), sky?: string) => setAct({ lessonId: STORY_ID, stage: STORY, started: performance.now(), story: { part, page, sky } }), [])
  /** מבחן עבר: מקבלים את האבן בסיפור, והפורטל שלו מוציא בעולם הבא. אחרי האבן האחרונה אין עולם הבא — נשארת החגיגה */
  function stoneStory(lessonId: string, mastered: string[]) {
    const s = story ? stonePage(course, lessonId, mastered) : null
    if (s) openStory('stone', s.page, s.sky)
    return !!s
  }
  const storyTold = useRef(false)
  useEffect(() => {
    if (!story || !map || map.story || storyTold.current) return
    // כבר באמצע הקורס: הפתיחה פעם אחת, כדי להכיר את יערה ואפרור לפני הסרטונים של האבנים
    if (!atStart && (test || !initialShop?.started || state.mastered.length >= course.lessons.length)) return
    storyTold.current = true
    if (atStart) openStory('open')
    else openStory('open', KNOWN_PAGE)
  }, [story, test, map, atStart, initialShop, state.mastered.length, course.lessons.length, openStory])
  // חזרו מהחנות עם החפץ הראשון
  const mission = story && map?.story === 'shop' && !act && !shopOpen && !portal
  /** ארבעת האתגרים, עם האבן הראשונה */
  const pathPage = storyPage('path', { key: course.lessons[0].key, icon: course.lessons[0].icon, n: 1 })
  const pathDue = story && map?.story === 'path' && !act && !shopOpen && !portal
  useEffect(() => {   // הסרטון נפתח כבר בסגירת החנות / בסוף הבדיקה; כאן רק אחרי רענון של הדף
    if (mission) openStory('mission')
    else if (pathDue) openStory('path', pathPage)
  }, [mission, pathDue, pathPage, openStory])
  const toShop = story && map?.story === 'seen' && !act && !shopOpen && !portal
  useEffect(() => { toShopRef.current = toShop })
  // הממשק נחשף רק כשהוא רלוונטי (יפתח, 23.12.2026). הכרטיסים האפורים שם מההתחלה, ריקים:
  // אחרי חלק א — הדמות, המטבעות והחנות · אחרי חלק ב — המבנה הראשון (והיד עליו) · אחרי הסרטון על ארבעת האתגרים — כרטיס השיעור.
  // כל אחד כשהדמות כבר יצאה מהפורטל
  // הסרטון על ארבעת האתגרים נראה, והשיעור הראשון עוד לא התחיל
  const firstLesson = story && map?.story === 'done' && map.steps === 1 && !state.mastered.length
  const hideHero = atStart && (!map?.story || (map.story === 'seen' && portal))
  const hideBuilding = portal ? atStart || firstLesson : atStart && map?.story !== 'ready'
  const hideLesson = atStart || (story && map?.story === 'path') || (firstLesson && portal)
  const hide = [hideHero && 'hero', hideLesson && 'lesson'].filter(Boolean).join(' ') || undefined
  // הסרטון הבא נטען מוסתר שלב לפני שצריך אותו: בדרך לחנות ובתוכה — חלק ב · בבדיקת הידע — ארבעת האתגרים · במבחן — האבן
  const testing = act?.stage === TEST && !state.mastered.includes(act.lessonId) ? course.lessons.find(l => l.id === act.lessonId) : undefined
  const storyShown = act?.stage === STORY ? act.story : undefined
  const storyAhead = !story || !map || act?.stage === STORY || portal ? null
    : map.story === 'seen' || map.story === 'shop' ? storyPage('mission')
    : act?.lessonId === CHECK_ID ? pathPage
    : testing ? stonePage(course, testing.id, [...state.mastered, testing.id])?.page ?? null : null
  const [shopTalk, setShopTalk] = useState(false)
  const shopStop = useRef<(() => void) | null>(null)
  const sayShop = useCallback(() => {
    shopStop.current?.()
    let muted = false
    try { muted = localStorage.getItem('kidodo-guide-muted') === '1' } catch { /* */ }
    shopStop.current = muted ? null : speak(SHOP_LINE, () => setShopTalk(false))
    setShopTalk(!!shopStop.current)
  }, [])
  useEffect(() => {
    if (!toShop) return
    const t = setTimeout(sayShop, 300)
    return () => { clearTimeout(t); shopStop.current?.(); setShopTalk(false) }
  }, [toShop, sayShop])

  // ---- הדמות בפינה ----
  // בועת ההדרכה (כמו בעמוד השיעור): שלום, באיזה שיעור, מה עושים עכשיו, שבח על שלב שנגמר, תזכורת.
  // ״השלב״ במפה = מה שהחץ מצביע עליו. שותקת כשפעילות / החנות / ההזמנה לחנות / סיום עולם / החזרה הקצרה על המסך
  const guide = useGuide({ enabled: !!shop, course, childId, state, lessonIdx, stage: arrow, name: childName,
    covered: toShop || mission || pathDue || portal || shopOpen || !!act || !!warm || !!worldDone || !!nudge || nudgeWait || !!swap, busy: !!act, pending, skipTips: MAP_SKIP_TIPS, onMap: true, noHello: firstLesson })
  // בדיקת הידע: כשהמפה פנויה (אחרי החנות של הכניסה הראשונה) הדמות מזמינה למגרש — בועה + הקראה, פעם אחת
  const [checkLine, setCheckLine] = useState<string | null>(null)
  const [checkTalk, setCheckTalk] = useState(false)
  const checkStop = useRef<() => void>(() => {})
  const checkSaid = useRef(false)
  // מקריא את משפט ההזמנה. לפני נגיעה ראשונה בעמוד (למשל מיד אחרי הכניסה) הדפדפן לא מרשה קול — אז בנגיעה הבאה
  const sayCheck = useCallback(() => {
    checkStop.current()
    setCheckLine(cui.say)
    let muted = false
    try { muted = localStorage.getItem('kidodo-guide-muted') === '1' } catch { /* */ }
    if (muted) return
    const go = () => {
      const stop = speak(cui.say, () => setCheckTalk(false))
      if (!stop) return false
      setCheckTalk(true); checkStop.current = () => { stop(); setCheckTalk(false) }
      return true
    }
    if (go()) return
    // the tap that unlocks the sound may be ״התחל״ itself: then the game starts and the line is not said (two voices at once)
    let t: ReturnType<typeof setTimeout> | undefined
    const later = () => { window.removeEventListener('pointerup', later); t = setTimeout(go, 200) }
    window.addEventListener('pointerup', later)
    checkStop.current = () => { window.removeEventListener('pointerup', later); clearTimeout(t) }
  }, [cui.say])
  useEffect(() => {
    if (!warm?.check || toShop || mission || portal || shopOpen || act || !shop || checkSaid.current) return
    const t = setTimeout(() => { checkSaid.current = true; sayCheck() }, 700)
    return () => clearTimeout(t)
  }, [warm?.check, toShop, mission, portal, shopOpen, act, shop, sayCheck])
  useEffect(() => () => checkStop.current(), [])
  const idle = useIdleAct(!!shop && !shopOpen && !act && !guide.talking && !checkTalk)
  const heroProps = shop && {
    shop, act: moodAct ?? idle, calm: !!act || shopOpen, onShop: openShop, talking: nudgeTalk || shopTalk || guide.talking || checkTalk, call: !!nudge || toShop,
    // בזמן שבדיקת הידע מחכה הדמות חוזרת על ההזמנה (לא ״מתחילים בסרטון״ — השיעור הראשון עוד לא התחיל)
    onHero: () => { setHappy(n => n + 1); if (toShop) sayShop(); else if (!act && !nudge) { if (warm?.check) sayCheck(); else guide.show({ type: 'remind' }) } },
    bubble: act ? null
      : toShop ? <GuideBubble key="to-shop" text={SHOP_LINE} muted={guide.muted} muteLabel={ui.guide.mute} unmuteLabel={ui.guide.unmute} onMute={guide.toggleMute} />
      : nudge ? <GuideBubble key={nudge} text={nudge} muted={false} muteLabel={ui.guide.mute} unmuteLabel={ui.guide.unmute} onMute={muteNudge} />
      : checkLine && warm?.check ? <GuideBubble key="check" text={checkLine} muted={guide.muted} muteLabel={ui.guide.mute} unmuteLabel={ui.guide.unmute} onMute={() => { checkStop.current(); guide.toggleMute() }} />
      : guide.text && <GuideBubble key={guide.id} text={guide.text} muted={guide.muted} muteLabel={ui.guide.mute} unmuteLabel={ui.guide.unmute} onMute={guide.toggleMute} />,
  }

  const lessonNo = course.lessons.findIndex(l => l.id === lesson.id) + 1
  /** שיעור קודם / הבא: החלפה מיידית של התוכן, שאר הלוח נשאר במקומו */
  function goLesson(i: number) {
    tapStage(); setPick(null)
    if (act) setAct(null)   // החלפת שיעור באמצע פעילות = סוגרים אותה, כמו X
    setLessonPick(i)   // בלי אנימציה: רק השם, המספר והציור על האבן מתחלפים
  }
  // שיעור / שלב קודם והבא (חיצים, גרירה בכרטיסים)
  const lessonNav = {
    onPrev: lessonIdx > 0 && !swap && !warm ? () => goLesson(lessonIdx - 1) : undefined,
    onNext: lessonIdx < course.lessons.length - 1 && !swap && !warm ? () => goLesson(lessonIdx + 1) : undefined,
  }
  const si = stages.indexOf(arrow)
  const stageNav = {
    onPrev: si > 0 && !swap ? () => { if (act) pickAndStart(stages[si - 1]); else { tapStage(); setPick(stages[si - 1]) } } : undefined,
    onNext: si >= 0 && si < stages.length - 1 && !swap ? () => { if (act) pickAndStart(stages[si + 1]); else { tapStage(); setPick(stages[si + 1]) } } : undefined,
  }
  const panelLesson = course.lessons.find(l => l.id === shownId) ?? lesson
  // לוח החזרה: ״בדיקה״, ואחריה ״חיזוק״ כשצריך. ״מעבר לשיעור N״ — השיעור שבו הילד עצר
  const boostLesson = warm?.weak?.length ? course.lessons.find(l => l.id === warm.weak![0].id) : undefined
  const boostStage = warm?.weak?.[0]?.stage ?? 2
  const warmStages = boostLesson ? [TEST, 2] : [TEST]
  // the panel goes by what it shows (after the check it stays until the hero arrives, when warm is already null)
  const isCheck = warm ? !!warm.check : shownId === CHECK_ID
  const warmLabels: Record<number, string> = { [TEST]: isCheck ? cui.stage : wui.stage, 2: boostLesson ? fill(boostStage === 2 ? wui.boost : wui.boostStage, { key: boostLesson.key, stage: mui.stages[String(boostStage) as '1'] }) : '' }
  const wTitle = isCheck ? cui.title : wui.title, wNumber = isCheck ? cui.number : wui.number
  const warmDoneSt = boostLesson ? [TEST] : []
  const warmArrow = boostLesson ? 2 : TEST
  const warmSkip = fill(wui.skip, { n: lessonNo })
  const actLesson = act ? course.lessons.find(l => l.id === act.lessonId) ?? lesson : null
  const worldLesson = worldDone ? course.lessons.find(l => l.id === worldDone) : null

  const topicsHref = test ? '/worlds-test' : `/worlds-test?child=${childId}`
  const worlds = useWayBack(childId, test)   // מי שהגיע מהעולמות חוזר אליהם
  return (
    <div className={lpui ? 'ui-lp' : undefined} style={{ display: 'contents' }}>
      <CourseHeader hello={fill(ui.welcome, { name: childName })} avatar={avatar} avatarLabel={ui.yourAvatar} logoutLabel={ui.logout}
        platformHref={worlds ?? `/child/${childId}`} platformLabel={ui.toPlatform}
        parentHref={test ? '/course/report-test' : `/course/${course.courseId}/parent?child=${childId}`} parentLabel={ui.parent.link} parentButton
        topicsHref={topicsHref} topicsLabel={ui.topics} warmLabel={wui.button} onWarm={openWarm} strip={heroProps && <div data-hide={hide} style={{ display: 'contents' }}><HeroStrip {...heroProps} noHero bubble={null} /></div>} />
      <div className="c-wrap m-wrap" data-hide={hide}>
        <div className="c-side">
          {heroProps && <HeroCard {...heroProps} />}
          <div className="m-panel" data-swap={swap ?? undefined}>
            {shownId === WARM_ID || shownId === CHECK_ID ? (lpui ? (
              <LessonPathLP key={shownId} title={wTitle} number={wNumber} icon={isCheck ? CHECK_ICON : WARM_ICON} stages={warmStages} labels={warmLabels}
                done={warmDoneSt} arrow={warmArrow} progress={0} progressLabel={mui.progress} onPick={s => { if (warm && s === warmArrow) pickAndStart(s) }}
                skip={warm && !act && !swap ? { label: warmSkip, onSkip: skipWarm } : undefined} />
            ) : (
              <LessonPath key={shownId} title={wTitle} number={wNumber} stages={warmStages} labels={warmLabels} done={warmDoneSt} arrow={warmArrow} progress={0}
                progressLabel={mui.progress} tint="#F7F3EC" deep="#FF9E42" onPick={s => { if (warm && s === warmArrow) pickAndStart(s) }}
                nav={{ prevLabel: '', nextLabel: warmSkip, onNext: warm && !act && !swap ? skipWarm : undefined }} />
            )) : lpui ? (
              <LessonPathLP key="lesson" title={fill(mui.key, { key: panelLesson.key })} number={fill(mui.lesson, { n: course.lessons.indexOf(panelLesson) + 1 })} icon={panelLesson.icon}
                stages={pathStages(panelLesson)} labels={mui.stages}
                done={panelLesson.id === lesson.id ? panelDone : [...(state.done[panelLesson.id] ?? []), ...(state.mastered.includes(panelLesson.id) ? [TEST] : [])]}
                arrow={panelLesson.id === lesson.id ? arrow : state.mastered.includes(panelLesson.id) ? TEST : recommend(course, panelLesson, state.done[panelLesson.id] ?? [], map)}
                progress={panelLesson.id === lesson.id ? progress : state.mastered.includes(panelLesson.id) ? 1 : 0} progressLabel={mui.progress}
                onPick={s => { if (!warm && panelLesson.id === lesson.id) pickAndStart(s) }}
                onToggle={panelLesson.id === lesson.id ? (s => !act && !swap && toggleDone(s)) : undefined}
                nav={panelLesson.id === lesson.id ? { prevLabel: mui.prevLesson, nextLabel: mui.nextLesson, ...lessonNav } : undefined}
                lessonNo={course.lessons.indexOf(panelLesson) + 1} lessonCount={course.lessons.length}
                stageSwipe={panelLesson.id === lesson.id ? stageNav : undefined} />
            ) : panelLesson.id === lesson.id ? (
              <LessonPath key="lesson" title={fill(mui.key, { key: lesson.key })} number={fill(mui.lesson, { n: lessonNo })} stages={stages}
                labels={mui.stages} done={panelDone} arrow={arrow} progress={progress} progressLabel={mui.progress}
                tint={lesson.tint} deep={lesson.deep} onPick={s => { if (!warm) pickAndStart(s) }}
                nav={{ prevLabel: mui.prevLesson, nextLabel: mui.nextLesson, ...lessonNav }} stageSwipe={stageNav} />
            ) : (   // השיעור שהסתיים, עד שהדמות מגיעה לעולם החדש
              <LessonPath key={panelLesson.id} title={fill(mui.key, { key: panelLesson.key })} number={fill(mui.lesson, { n: course.lessons.indexOf(panelLesson) + 1 })}
                stages={pathStages(panelLesson)} labels={mui.stages} done={[...(state.done[panelLesson.id] ?? []), ...(state.mastered.includes(panelLesson.id) ? [TEST] : [])]}
                arrow={state.mastered.includes(panelLesson.id) ? TEST : recommend(course, panelLesson, state.done[panelLesson.id] ?? [], map)} progress={state.mastered.includes(panelLesson.id) ? 1 : 0}
                progressLabel={mui.progress} tint={panelLesson.tint} deep={panelLesson.deep} onPick={() => {}} />
            )}
            {swap === 'in' && (
              <div className="m-push" aria-hidden>
                <svg viewBox="0 0 64 42"><g transform="rotate(-90 20 20)">{HAND}</g></svg>
              </div>
            )}
          </div>
        </div>
        <main className="c-main">
          {/* טלפון: הכרטיס המצומצם מעל המפה (המלא נשאר למטה) */}
          {warm ? (
            <LessonMini number={wNumber} title={wTitle} stageLabel={warmLabels[warmArrow]} done={false} progress={0} progressLabel={mui.progress} onStart={() => pickAndStart(warmArrow)}
              tint="#F7F3EC" deep="#FF9E42" lesson={{}} stage={{}} skip={!act && !swap ? { label: warmSkip, onSkip: skipWarm } : undefined} />
          ) : (
            <LessonMini number={fill(mui.lesson, { n: lessonNo })} title={fill(mui.key, { key: lesson.key })} stageLabel={(mui.stages as Record<string, string>)[arrow]}
              done={panelDone.includes(arrow)} progress={progress} progressLabel={mui.progress} tint={lesson.tint} deep={lesson.deep}
              lesson={lessonNav} stage={stageNav} onStart={() => pickAndStart(arrow)}
              skip={!act && !swap ? { label: wui.button, onSkip: openWarm } : undefined} />
          )}
          <section ref={stageRef} className="c-stage m-stage">
            {/* טלפון: הבועה מתחת לדמות שבמפה ולא בראש המסך (במחשב היא בכרטיס הדמות) */}
            {heroProps?.bubble && <div className="m-bubble-slot">{heroProps.bubble}</div>}
            {map && <WorldMap steps={map.steps} worlds={map.worlds} lessonId={lesson.id} look={look ?? {}} cheer={cheer} label={mui.label} paused={!!act || shopOpen} portal={portal} onPortal={() => { setPortal(false); swapPanel() }}
              onNext={!act && !worldDone && !swap && !hideLesson && !hideBuilding ? () => { tapStation(); setMap(m => m && { ...m, steps: m.steps + 1, worlds: [...m.worlds.slice(0, m.steps + 1), lesson.id], kinds: kindsAt(m, curKind), last: null }) } : undefined}
              kinds={map.kinds} kind={hideBuilding ? undefined : curKind} handOnBuilding={atStart || firstLesson} buildKey={warm ? (warm.check ? CHECK_ID : WARM_ID) : lesson.id} enterRef={enterRef}
              onArrive={swapPanel} startLabel={mui.start} onStart={act || worldDone || hideBuilding ? undefined : () => start()} hand={!act && !toShop && !mission && !portal && !worldDone && (!learned || idleHand || firstLesson || (atStart && !!warm?.check))} />}
            {(storyShown || storyAhead) && (   /* הסיפור: אותו iframe כשהוא נטען מראש (מוסתר) וכשהוא מוצג */
              <div className="m-act" style={storyShown ? undefined : { visibility: 'hidden', pointerEvents: 'none' }} aria-hidden={!storyShown || undefined}>
                {storyShown && <button type="button" className="press m-back" onClick={() => finish()} aria-label={mui.back}>{CLOSE}</button>}
                <PracticeStage key={storyShown?.page ?? storyAhead} src={practiceUrl((storyShown?.page ?? storyAhead)!, childId, course.courseId, STORY_ID)} enlargeLabel={ui.enlarge} shrinkLabel={ui.shrink} startLabel={ui.letsStart}
                  bg={storyShown?.sky ?? STORY_SKY[storyShown?.part ?? 'stone']} paused={shopOpen && !!storyShown} hold={!storyShown} autoPlay onComplete={() => {}} onNext={() => finish()} />
              </div>
            )}
            {storyShown ? null : act && actLesson ? (
              <div className="m-act panel-in">
                <button type="button" className="press m-back" onClick={() => finish()} aria-label={mui.back}>
                  {CLOSE}
                </button>
                {act.stage === 1 && <a className="press m-script" href={`/course/scripts#${actLesson.id}`} target="_blank" rel="noopener">{mui.script}</a>}
                {act.stage === 1 && (
                  <VideoStage lessonId={actLesson.id} src={mediaUrl(actLesson.stages.video?.src)} poster={mediaUrl(actLesson.stages.video?.poster)} tint={actLesson.tint}
                    playLabel={ui.playVideo} startLabel={ui.letsStart} soonLabel={ui.comingSoon} paused={shopOpen} autoStart resumeKey={videoKey(actLesson.id)}
                    onComplete={() => succeed(1)} onEnded={() => { succeed(1); setTimeout(() => finish(), 900) }} />
                )}
                {(act.stage === 2 || act.stage === 3) && srcOf(act.stage, actLesson, act.game) && (
                  <PracticeStage key={act.lessonId + act.stage} src={srcOf(act.stage, actLesson, act.game)!} enlargeLabel={ui.enlarge} shrinkLabel={ui.shrink} startLabel={ui.letsStart}
                    tint={actLesson.tint} paused={shopOpen} autoPlay onAnswer={c => onAnswer(act.lessonId, act.stage, c)} onComplete={(_, r) => { result.current = r ?? {}; if (act.lessonId === lesson.id) succeed(act.stage); else ok.current = true }}
                    onNext={() => { if (act.lessonId === lesson.id) succeed(act.stage); else ok.current = true; finish() }} />
                )}
                {act.stage === WARM && (
                  <PracticeStage key={act.lessonId} src={act.lessonId === CHECK_ID ? checkUrl(course, childId) + (story ? '&story=1' : '') : warmupUrl(course, warmList.current, childId)} enlargeLabel={ui.enlarge} shrinkLabel={ui.shrink} startLabel={ui.letsStart}
                    tint={act.lessonId === CHECK_ID ? undefined : '#F7F3EC'} paused={shopOpen} autoPlay onWeak={k => { warmWeak.current = k }} onCheck={r => { checkRes.current = r }}
                    onComplete={() => { ok.current = true }} onNext={() => { ok.current = true; finish() }} />
                )}
                {act.stage === TEST && srcOf(TEST) && (
                  <PracticeStage key={act.lessonId + act.stage} src={srcOf(TEST)!} enlargeLabel={ui.enlarge} shrinkLabel={ui.shrink} startLabel={ui.letsStart}
                    tint={actLesson.tint} paused={shopOpen} autoPlay onComplete={(p, r) => { testRes.current = !!p; result.current = r ?? {} }} onNext={() => finish()} />
                )}
                {act.stage === TEST && !srcOf(TEST) && (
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
          {!act && !storyShown && <a href={topicsHref} className="press c-light c-parentbtn m-topics">{ui.topics}</a>}
          {test && (
            <div className="m-tools">
              <span>עמוד בדיקה — המפה נשמרת במכשיר בלבד</span>
              {act && act.stage !== TEST && <button type="button" onClick={() => { succeed(act.stage); finish() }}>השלב הצליח</button>}
              {act && act.stage !== TEST && <button type="button" onClick={() => finish()}>השלב לא נגמר</button>}
              {!act && <button type="button" onClick={resetTest}>איפוס</button>}
              {!act && <button type="button" onClick={() => openStory('open')}>סיפור 1: פתיחה</button>}
              {!act && <button type="button" onClick={() => openStory('mission')}>סיפור 2: אחרי החנות</button>}
              {!act && <button type="button" onClick={() => openStory('path', pathPage)}>סיפור 3: ארבעת האתגרים</button>}
              {!act && (
                <select value="" aria-label="סיפור 4: אחרי אבן" onChange={e => { const i = +e.target.value, s = stonePage(course, course.lessons[i].id, course.lessons.slice(0, i + 1).map(l => l.id)); if (s) openStory('stone', s.page, s.sky) }}>
                  <option value="" disabled>סיפור 4: אחרי אבן…</option>
                  {course.lessons.slice(0, -1).map((l, i) => <option key={l.id} value={i}>{i + 1}. {l.key}</option>)}
                </select>
              )}
              <button type="button" onClick={toggleLpui}>{lpui ? 'עיצוב: Low Poly' : 'עיצוב: ישן'}</button>
            </div>
          )}
        </main>
      </div>
      {shopOpen && shop && <Shop shop={shop} first={!!shop.first || (!shopFromStory && !!initialShop && !initialShop.started)} onAction={onShop} onClose={() => { setShopOpen(false); setHappy(n => n + 1); if (map?.story === 'seen' && !shop.first && !shop.pending) { setMap(m => m && { ...m, story: 'shop' }); if (story) openStory('mission') } }} />}
      {toShop && <GuideHand point={SHOP_POINT} />}
    </div>
  )
}

const CLOSE = <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
const CLASSIC_KEY = 'kidodo-ui-classic'
const SHOP_POINT = { shop: true } as const
/** הסברים מעמוד השיעור שלא נכונים במפה: ״לוחצים על המשולש הכחול״ (במפה — ״התחל״ על התחנה), ו״מספיק תרגול מסיים את השיעור״ (רק המבחן) */
const MAP_SKIP_TIPS = ['play', 'goal'] as const

/** צלילים: לחיצה על תחנה (שני צלילים עולים) ועל שלב / שיעור (נקישה רכה) */
function tapStation() { tone(660, .1, 'triangle', .06); tone(990, .14, 'triangle', .05, .07) }
function tapStage() { tone(560, .06, 'triangle', .05) }

/** יד מצביעה (כמו במפה), מסובבת — דוחפת את השיעור החדש פנימה */
const HAND = (
  <>
    <polygon points="10,4 14,0 18,4 18,28 10,28" fill="#FFDDB8" /><polygon points="14,0 18,4 18,28 14,28" fill="#F6C99A" />
    <polygon points="18,16 25,15 26,28 18,28" fill="#F6C99A" /><polygon points="26,18 32,18 33,30 26,30" fill="#EBB585" />
    <polygon points="4,26 34,26 36,46 8,48" fill="#FFDDB8" /><polygon points="20,26 34,26 36,46 22,47" fill="#F6C99A" />
    <polygon points="0,30 6,27 9,38 3,39" fill="#FFDDB8" />
    <polygon points="7,47 36,45 37,60 8,62" fill="#3D6FE0" /><polygon points="22,46 36,45 37,60 23,61" fill="#2D57C2" />
  </>
)
