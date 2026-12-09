'use client'
import { useEffect, useRef } from 'react'

type Act = { lessonId: string; stage: number } | null
export type SendTime = (lessonId: string, stage: number, seconds: number, beacon: boolean) => void

/**
 * מודד כמה זמן הילד בתוך פעילות: רק כשהדף גלוי והפעילות לא בהשהיה (חנות).
 * שולח בסוף הפעילות, וגם כשהדף מוסתר (טלפון שנסגר / לשונית אחרת) — כדי שלא ילך לאיבוד.
 */
export function useActivityTime(act: Act, paused: boolean, send: SendTime) {
  const cur = useRef<{ lessonId: string; stage: number; ms: number; since: number | null } | null>(null)
  const sendRef = useRef(send)
  const pausedRef = useRef(paused)
  useEffect(() => { sendRef.current = send; pausedRef.current = paused })

  const run = (on: boolean) => {
    const c = cur.current
    if (!c) return
    const now = performance.now()
    if (on && c.since == null) c.since = now
    if (!on && c.since != null) { c.ms += now - c.since; c.since = null }
  }
  const flush = (beacon: boolean) => {
    const c = cur.current
    if (!c) return
    run(false)
    const s = Math.round(c.ms / 1000)
    c.ms = 0
    if (s >= 2) sendRef.current(c.lessonId, c.stage, s, beacon)
  }

  useEffect(() => {
    if (!act) return
    cur.current = { lessonId: act.lessonId, stage: act.stage, ms: 0, since: null }
    run(!pausedRef.current && !document.hidden)
    return () => { flush(false); cur.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act])

  useEffect(() => { run(!paused && !document.hidden) }, [paused, act])

  useEffect(() => {
    const vis = () => { if (document.hidden) flush(true); else run(!pausedRef.current) }
    const hide = () => flush(true)
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('pagehide', hide)
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', hide) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
