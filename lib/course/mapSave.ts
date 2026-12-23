import type { MapSave, Track } from './path'
import { BUILDINGS } from './buildings'

/** בדיקת מפה שהגיעה מהדפדפן או מהמסד: צורה נכונה וגודל סביר, אחרת null */
export function cleanMap(v: unknown): MapSave | null {
  if (!v || typeof v !== 'object') return null
  const m = v as Record<string, unknown>
  const steps = Number(m.steps)
  if (!Number.isInteger(steps) || steps < 0 || steps > 5000) return null
  if (!Array.isArray(m.worlds) || m.worlds.length > 5001 || !m.worlds.every(w => typeof w === 'string' && w.length < 40)) return null
  const kinds = Array.isArray(m.kinds) ? m.kinds.slice(0, 5001).map(k => (typeof k === 'string' && (BUILDINGS as string[]).includes(k) ? k : '')) : undefined
  let last: MapSave['last'] = null
  const l = m.last as Record<string, unknown> | null | undefined
  if (l && typeof l === 'object') {
    if (typeof l.lessonId !== 'string' || l.lessonId.length > 40 || !Number.isInteger(l.stage) || typeof l.ok !== 'boolean') return null
    last = { lessonId: l.lessonId, stage: l.stage as number, ok: l.ok }
  }
  let warm: MapSave['warm']
  const w = m.warm as Record<string, unknown> | null | undefined
  if (w && typeof w === 'object') {
    const day = typeof w.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.day) ? w.day : undefined
    const at: Record<string, number> = {}
    if (w.at && typeof w.at === 'object') for (const [k, v] of Object.entries(w.at as Record<string, unknown>).slice(0, 40))
      if (k.length < 40 && typeof v === 'number' && Number.isFinite(v)) at[k] = v
    warm = { day, at }
  }
  let check: MapSave['check']
  const c = m.check as Record<string, unknown> | null | undefined
  if (c && typeof c === 'object' && typeof c.at === 'number' && Number.isFinite(c.at)) {
    check = { at: c.at }
    if (Number.isInteger(c.level) && (c.level as number) > 0 && (c.level as number) < 100) check.level = c.level as number
    if (Array.isArray(c.known)) check.known = c.known.filter((k): k is string => typeof k === 'string' && k.length < 40).slice(0, 40)
    if (c.stopped === true) check.stopped = true
    if (c.skipped === true) check.skipped = true
  }
  let games: MapSave['games']
  const g = m.games as Record<string, unknown> | null | undefined
  if (g && typeof g === 'object') {
    const at: Record<string, number> = {}
    if (g.at && typeof g.at === 'object') for (const [k, v] of Object.entries(g.at as Record<string, unknown>).slice(0, 60))
      if (k.length < 80 && typeof v === 'number' && Number.isFinite(v)) at[k] = v
    games = { at }
  }
  let track: MapSave['track']
  if (m.track && typeof m.track === 'object') {
    track = {}
    for (const [id, v] of Object.entries(m.track as Record<string, unknown>).slice(0, 40)) {
      if (id.length >= 40 || !v || typeof v !== 'object') continue
      const t = v as Record<string, unknown>, one: Track = {}
      if (Array.isArray(t.games)) one.games = t.games.filter((p): p is string => typeof p === 'string' && p.length < 80).slice(0, 20)
      if (t.learn === 'later' || t.learn === 'now') one.learn = t.learn
      if (Array.isArray(t.closed)) one.closed = t.closed.filter((p): p is string => typeof p === 'string' && p.length < 80).slice(0, 20)
      if (Number.isInteger(t.video) && (t.video as number) > 0) one.video = Math.min(t.video as number, 99)
      if (t.extra === true) one.extra = true
      track[id] = one
    }
  }
  const pick = Array.isArray(m.pick)
    ? m.pick.filter((p): p is { id: string; stage: number } => !!p && typeof p === 'object' && typeof (p as { id?: unknown }).id === 'string'
        && (p as { id: string }).id.length < 40 && Number.isInteger((p as { stage?: unknown }).stage)).map(p => ({ id: p.id, stage: p.stage })).slice(-2)
    : undefined
  let story: MapSave['story']
  const st = m.story as Record<string, unknown> | null | undefined
  if (st && typeof st === 'object' && typeof st.track === 'string' && st.track.length < 40 && Number.isInteger(st.seen) && (st.seen as number) >= -1 && (st.seen as number) < 100) {
    const picks: Record<string, number> = {}
    if (st.picks && typeof st.picks === 'object') for (const [k, v] of Object.entries(st.picks as Record<string, unknown>).slice(0, 40))
      if (/^\d{1,2}$/.test(k) && (v === 0 || v === 1)) picks[k] = v
    story = { track: st.track, seen: st.seen as number, picks }
  }
  return { steps, worlds: m.worlds as string[], ...(pick?.length ? { pick } : {}), ...(kinds ? { kinds } : {}), last, ...(warm ? { warm } : {}), ...(check ? { check } : {}), ...(games ? { games } : {}), ...(track ? { track } : {}), ...(story ? { story } : {}) }
}
