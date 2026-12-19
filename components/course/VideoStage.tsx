'use client'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { PlayIcon } from './art'
import LessonArt from './LessonArt'

/**
 * שלב 1 — סרטון הסבר. מסך פתיחה: איור לפי השיעור, ״בואו נתחיל״ וכפתור Play (המשולש פועם לאט).
 * הסרטון נטען רק בלחיצה. ✓ בצפייה ב-90%.
 */
export default function VideoStage({ lessonId, src, poster, tint, playLabel, startLabel, soonLabel, paused = false, autoStart = false, resumeKey, onRunning, onEnded, onComplete }: {
  /** מתחיל מיד, בלי מסך הפתיחה (עמוד הילד) */
  autoStart?: boolean
  /** שומר במכשיר איפה הסרטון נעצר וממשיך משם בפעם הבאה (עמוד הילד) */
  resumeKey?: string
  lessonId: string; src?: string; poster?: string; tint: string; playLabel: string; startLabel: string; soonLabel: string; paused?: boolean; onComplete: () => void
  onRunning?: (running: boolean) => void; onEnded?: () => void
}) {
  const [playing, setPlaying] = useState(autoStart && !!src)
  const [failed, setFailed] = useState(!src)
  // טלפון: הסרטון בשכבה על כל המסך (פורטל ל-body, כמו ב-PracticeStage)
  const [portal] = useState(() => autoStart && typeof window !== 'undefined' && window.matchMedia('(max-width:699px)').matches)
  useEffect(() => {
    if (!portal || !playing) return
    document.body.dataset.kdFull = '1'
    return () => { delete document.body.dataset.kdFull }
  }, [portal, playing])
  const sent = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  // החנות נפתחה מעל הסרטון → הסרטון נעצר (חוזרים ב-Play של הנגן)
  useEffect(() => { if (paused) videoRef.current?.pause() }, [paused])

  if (playing && !failed) {
    const node = (
      <div className="box panel-in" style={portal ? { position: 'absolute', inset: 0, background: '#000' } : { background: '#000' }}>
        <video ref={videoRef} src={src} poster={poster} autoPlay controls playsInline
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
          onError={() => { setFailed(true); setPlaying(false); onRunning?.(false) }}
          onPlay={() => onRunning?.(true)} onPause={() => onRunning?.(false)} onEnded={() => { if (resumeKey) try { localStorage.removeItem(resumeKey) } catch { /* */ } onEnded?.() }}
          onLoadedMetadata={e => {
            const at = resumeKey ? videoAt(resumeKey) : 0
            if (at > 2 && at < e.currentTarget.duration - 3) e.currentTarget.currentTime = at - 1
          }}
          onTimeUpdate={e => {
            const v = e.currentTarget
            if (resumeKey && v.duration) try { localStorage.setItem(resumeKey, JSON.stringify({ t: v.currentTime, d: v.duration })) } catch { /* */ }
            if (!sent.current && v.duration && v.currentTime / v.duration >= 0.9) { sent.current = true; onComplete() }
          }} />
      </div>
    )
    return portal ? createPortal(<div className="course" style={{ position: 'fixed', inset: 0, zIndex: 60, minHeight: 0 }}>{node}</div>, document.body) : node
  }

  return (
    <div className="box panel-in" style={{ background: tint }}>
      <LessonArt lessonId={lessonId} />
      {failed ? (
        <p style={{ position: 'relative', margin: 0, padding: '14px 26px', borderRadius: 999, background: '#fff', fontSize: 20, fontWeight: 500 }}>{soonLabel}</p>
      ) : (
        <div className="c-start">
          <p>{startLabel}</p>
          <button type="button" className="press c-play" aria-label={playLabel} onClick={() => { onRunning?.(true); setPlaying(true) }} style={{ background: '#fff' }}>
            <span className="breathe"><PlayIcon color="var(--primary)" /></span>
          </button>
        </div>
      )}
    </div>
  )
}

/** איפה הסרטון נעצר: שניות, ואחוז מהסרטון (לבר) */
export function videoAt(key: string): number { return videoPos(key)?.t ?? 0 }
export function videoPos(key: string): { t: number; d: number } | null {
  try { const v = JSON.parse(localStorage.getItem(key) ?? 'null'); return v && v.d ? v : null } catch { return null }
}
