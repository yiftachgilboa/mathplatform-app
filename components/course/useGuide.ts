'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Course } from '@/lib/course/content'
import type { CourseState } from '@/lib/course/progress'
import { guideText, type GuideEvent, type GuidePoint, type TipKey } from '@/lib/course/guide'
import { canSpeak, speakParts } from '@/lib/course/speak'

const SETTLE = 250            // מחכים רגע אחרי מעבר, שהמסך יתייצב (וגם הכתובת בטעינה). היה 600 — הדיבור התחיל מאוחר
const CLOSE_AFTER = 30_000    // בועה שלא הוקראה (הדפדפן לא הרשה קול) נסגרת לבד
const CLOSE_SAID = 1_200      // הדמות סיימה לדבר → הבועה נסגרת אחרי רגע
const MUTE_KEY = 'kidodo-guide-muted'   // ההשתקה נשמרת במכשיר עד שמשחררים אותה
const readTime = (text: string) => Math.max(5_000, text.length * 90)   // מושתק: זמן קריאה ואז נסגרת
const EVENTS = ['pointerdown', 'pointermove', 'keydown'] as const
const REMIND_AFTER = 60_000   // בלי נגיעה, בלי משחק פתוח: תזכורת אחת לכל שלב

/**
 * בועת ההוראות של הדמות: מה כתוב בה, מתי היא נפתחת ומתי היא מדברת.
 * נפתחת בכניסה, במעבר שיעור או שלב, בסיום שלב, בחזרה מהחנות, בנגיעה בדמות, ופעם אחת כשהילד תקוע.
 * נסגרת כשהדמות מסיימת לדבר, אחרי זמן קריאה כשהקול מושתק, לבד אחרי 30 שניות אם לא הוקראה, בנגיעה בשלב, וכשמשחק או סרטון מתחילים (busy).
 */
export function useGuide({ enabled, course, childId, state, lessonIdx, stage, name, covered, busy, pending, skipTips, onMap = false, noHello = false }: {
  enabled: boolean; course: Course; childId: string; state: CourseState; lessonIdx: number; stage: number; name: string; covered: boolean; busy: boolean
  /** רענון של מצב הילד מהשרת שעוד בדרך */
  pending: React.RefObject<Promise<void> | null>
  /** הסברים שלא מתאימים לעמוד הזה (במפה: ״המשולש הכחול״ — שם מתחילים ב״התחל״ על התחנה) */
  skipTips?: readonly TipKey[]
  /** המפה: stage = מה שהמסלול מציע עכשיו (lib/course/track.ts) */
  onMap?: boolean
  /** בלי ברכת הכניסה (הסיפור כבר אמר מה עושים); הבועה הבאה כרגיל */
  noHello?: boolean
}) {
  const [msg, setMsg] = useState<{ text: string; parts: string[]; id: number } | null>(null)
  const [talking, setTalking] = useState(false)
  /** על מה היד מצביעה (ההמלצה של הבועה). נשאר אחרי שהבועה נסגרת, עד הנגיעה הבאה בעמוד */
  const [point, setPoint] = useState<GuidePoint | null>(null)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(false)
  useEffect(() => {
    let m = false
    try { m = localStorage.getItem(MUTE_KEY) === '1' } catch {}
    mutedRef.current = m
    // eslint-disable-next-line react-hooks/set-state-in-effect -- נקרא מהמכשיר אחרי הטעינה
    setMuted(m)
  }, [])
  const live = useRef({ course, state, lessonIdx, stage, name })
  useEffect(() => { live.current = { course, state, lessonIdx, stage, name } })
  const stopRef = useRef<(() => void) | null>(null)
  const justDone = useRef<number | null>(null)
  const justFailed = useRef(false)
  const skip = useRef(skipTips)
  const reminded = useRef('')
  const turn = useRef(0)
  const quietStart = useRef(false)
  useEffect(() => { quietStart.current = !!noHello })
  const seen = useRef<{ lesson: number; stage: number } | null>(null)

  /** עוצר את ההקראה מיד, לפני שמשחק מתחיל לדבר (אחרת היינו קוטעים אותו) */
  const quiet = useCallback(() => { stopRef.current?.(); stopRef.current = null; setTalking(false) }, [])
  const close = useCallback(() => { turn.current++; quiet(); setMsg(null) }, [quiet])
  const show = useCallback(async (ev: GuideEvent) => {
    if (!enabled) return
    quiet()
    // קודם מצב מעודכן של הילד (עד 0.8 שנייה), ורק אז מדברים
    const mine = ++turn.current
    if (pending.current) {
      await Promise.race([pending.current, new Promise(r => setTimeout(r, 800))])
      await new Promise(r => setTimeout(r, 50))   // שהמצב החדש ייכנס לעמוד
      if (mine !== turn.current) return           // בינתיים נסגר או הוחלף
    }
    const l = live.current
    // הסברים (המשולש הכחול, 90 אחוז…) נאמרים פעם אחת לכל ילד — זוכרים במכשיר מה כבר נאמר
    const tipsKey = `kidodo-guide-tips:${childId}`
    let seen: string[] = []
    try { seen = JSON.parse(localStorage.getItem(tipsKey) ?? '[]') } catch {}
    const { text, parts, tips, point: p } = guideText(l.course, l.state, l.lessonIdx, l.stage, l.name, ev, new Set([...seen, ...(skip.current ?? [])]), onMap)
    if (tips.length) try { localStorage.setItem(tipsKey, JSON.stringify([...seen, ...tips])) } catch {}
    setMsg(m => ({ text, parts, id: (m?.id ?? 0) + 1 }))
    setPoint(p)
  }, [enabled, quiet, pending, childId, onMap])

  /** שלב הושלם: השבח נאמר במעבר לשלב הבא */
  const noteDone = useCallback((s: number) => { justDone.current = s }, [])
  /** מבחן שלא עבר: נאמר כשחוזרים לקורס (במפה — כשהמבחן נסגר) */
  const noteFail = useCallback(() => { justFailed.current = true }, [])

  const say = useCallback((parts: string[]) => {
    if (mutedRef.current) return false
    const mine = turn.current
    // onEnd = ההקראה נגמרה מעצמה (לא הושתקה) → הבועה נסגרת, אם לא נפתחה בינתיים אחרת
    const stop = speakParts(parts, () => {
      stopRef.current = null; setTalking(false)
      setTimeout(() => { if (mine === turn.current && !stopRef.current) close() }, CLOSE_SAID)
    })   // בלי שם הילד בבועה: אותו משפט (ואותה הקלטה) לכל ילד. hide לא נשלח — ילד בשם ״יופי״ היה מוחק מילה מהמשפט
    if (!stop) return false
    stopRef.current = stop
    setTalking(true)
    return true
  }, [close])
  /** רמקול: משתיק (נשאר מושתק בכל העמודים עד שמשחררים) / משחרר ומקריא את הבועה */
  const toggleMute = useCallback(() => {
    const m = !mutedRef.current
    mutedRef.current = m
    setMuted(m)
    try { if (m) localStorage.setItem(MUTE_KEY, '1'); else localStorage.removeItem(MUTE_KEY) } catch {}
    if (m) quiet()
    else if (msg) say(msg.parts)
  }, [msg, quiet, say])

  // מה פותח בועה: כניסה, שיעור, שלב, או חזרה ממסך שכיסה את הקורס
  useEffect(() => {
    if (!enabled) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- מסך מעל הקורס סוגר את הבועה
    if (covered) { close(); return }
    const t = setTimeout(() => {
      const was = seen.current
      seen.current = { lesson: lessonIdx, stage }
      const just = justDone.current, failed = justFailed.current
      justDone.current = null
      justFailed.current = false
      if (!was) { if (!quietStart.current) show({ type: 'hello' }); return }
      if (was.lesson !== lessonIdx) return show({ type: 'lesson' })
      if (failed) return show({ type: 'testFail' })
      if (was.stage === stage) return show(just !== stage ? { type: 'remind' } : onMap ? { type: 'stage', done: stage } : { type: 'done', stage })
      show({ type: 'stage', done: just === was.stage ? just : undefined })
    }, SETTLE)
    return () => clearTimeout(t)
  }, [enabled, covered, lessonIdx, stage, close, show, onMap])

  // הקראה של בועה חדשה. לפני הנגיעה הראשונה בעמוד הדפדפן לא מרשה — אז היא נאמרת מיד אחריה, אם עדיין פתוחה
  useEffect(() => {
    if (!msg) return
    let timer: ReturnType<typeof setTimeout>, dead = false
    const off = () => {
      dead = true
      clearTimeout(timer)
      window.removeEventListener('pointerup', later)
      window.speechSynthesis?.removeEventListener?.('voiceschanged', later)
    }
    const go = () => { if (!dead && say(msg.parts)) off() }
    const later = () => { clearTimeout(timer); timer = setTimeout(go, 300) }
    timer = setTimeout(go, 0)
    if (!canSpeak()) window.addEventListener('pointerup', later)
    if (!window.speechSynthesis?.getVoices().length) window.speechSynthesis?.addEventListener?.('voiceschanged', later)
    return off
  }, [msg, say])

  // עזבו את הדף או את הלשונית: שקט
  useEffect(() => {
    const onHide = () => { if (document.hidden) quiet() }
    document.addEventListener('visibilitychange', onHide)
    return () => { document.removeEventListener('visibilitychange', onHide); stopRef.current?.() }
  }, [quiet])

  // מושתק: נסגרת אחרי זמן קריאה. לא הוקראה (הדפדפן לא הרשה קול): נסגרת לבד אחרי 30 שניות
  useEffect(() => {
    if (!msg || talking) return
    const t = setTimeout(close, muted ? readTime(msg.text) : CLOSE_AFTER)
    return () => clearTimeout(t)
  }, [msg, talking, muted, close])

  // תזכורת אחת כשלא קורה כלום
  const open = !!msg
  useEffect(() => {
    if (!enabled || covered || busy || open) return
    const here = `${lessonIdx}-${stage}`
    if (reminded.current === here) return
    let t: ReturnType<typeof setTimeout>
    const remind = () => {
      if (document.hidden) { arm(); return }
      reminded.current = here
      show({ type: 'remind' })
    }
    const arm = () => { clearTimeout(t); t = setTimeout(remind, REMIND_AFTER) }
    const off = () => { clearTimeout(t); EVENTS.forEach(e => window.removeEventListener(e, arm)) }
    EVENTS.forEach(e => window.addEventListener(e, arm, { passive: true }))
    arm()
    return off
  }, [enabled, covered, busy, open, lessonIdx, stage, show])

  // היד נעלמת בנגיעה הבאה (הילד לחץ — על ההמלצה או על משהו אחר), או כשמסך מכסה את הקורס / משחק רץ
  useEffect(() => {
    if (!point) return
    if (covered || busy) { setPoint(null); return }   // eslint-disable-line react-hooks/set-state-in-effect
    const off = () => setPoint(null)
    const t = setTimeout(() => window.addEventListener('pointerdown', off, { once: true }), 300)
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', off) }
  }, [point, covered, busy])

  return { text: msg?.text ?? null, id: msg?.id ?? 0, talking, muted, point, show, close, noteDone, noteFail, toggleMute }
}
