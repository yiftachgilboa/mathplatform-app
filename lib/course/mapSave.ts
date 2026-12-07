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
  return { steps, worlds: m.worlds as string[], last }
}
