import type { MapSave } from './path'

/** בדיקת מפה שהגיעה מהדפדפן או מהמסד: צורה נכונה וגודל סביר, אחרת null */
export function cleanMap(v: unknown): MapSave | null {
  if (!v || typeof v !== 'object') return null
  const m = v as Record<string, unknown>
  const steps = Number(m.steps)
  if (!Number.isInteger(steps) || steps < 0 || steps > 5000) return null
  if (!Array.isArray(m.worlds) || m.worlds.length > 5001 || !m.worlds.every(w => typeof w === 'string' && w.length < 40)) return null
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
  return { steps, worlds: m.worlds as string[], last, ...(warm ? { warm } : {}), ...(check ? { check } : {}) }
}
