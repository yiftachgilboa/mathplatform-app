/**
 * הקראה בעברית של הדמות בעמוד הקורס (המשחקים מקריאים דרך public/practices/kidodo-practice.js).
 * קודם ההקלטה (/api/tts — ElevenLabs, Jessica, הוקלט מראש; אותו קול בכל מכשיר), ואם אין — קול הדפדפן. בלי שניהם הבועה נשארת טקסט בלבד.
 * מספרים נאמרים במילים (spokenNumbers) — קול הדפדפן מדלג על ספרות.
 */
import { spokenNumbers } from './hebrewNumbers'

function hebrewVoice(): SpeechSynthesisVoice | undefined {
  const he = window.speechSynthesis?.getVoices().filter(v => /^(he|iw)/i.test(v.lang)) ?? []
  return he.find(v => /hila|carmit|female|woman/i.test(v.name)) ?? he.find(v => !/avri|asaf|male/i.test(v.name)) ?? he[0]
}

/* האם יש קול בענן: נשאל פעם אחת */
let cloud: boolean | null = null
let ready: Promise<void> | null = null
function check() {
  ready ??= fetch('/api/tts').then(r => (r.ok ? r.json() : { on: false }))
    .then(j => { cloud = !!j?.on }, () => { cloud = false })
  return ready
}

let player: HTMLAudioElement | null = null
const audio = () => (player ??= new Audio())
// בטלפון צליל מתחיל רק מנגיעה: צליל שקט בנגיעה הראשונה פותח את הנגן לתמיד
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA'
if (typeof window !== 'undefined') {
  check()
  const open = () => { const a = audio(); if (!a.src || a.paused) { a.src = SILENT; a.play().catch(() => {}) } }
  for (const t of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(t, open, { capture: true, once: true })
}

/** אותו ניקוי כמו cleanText ב-app/api/tts/route.ts וב-scripts/voice.mjs — אותו משפט = אותו קובץ */
function cleanText(t: string) {
  return t.replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/[״"׳]/g, '')
    .replace(/\s+/g, ' ').replace(/\s+([!?.,:])/g, '$1').trim()
}
const BASE = process.env.NEXT_PUBLIC_SUPABASE_URL
/** כתובת ההקלטה ב-Supabase (kidodo-media/tts/el/jessica/<sha1>.mp3), או null אם אין איך לחשב (אז דרך /api/tts) */
async function recordingUrl(text: string): Promise<string | null> {
  try {
    if (!BASE || !crypto?.subtle) return null
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(cleanText(text)))
    const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
    return `${BASE}/storage/v1/object/public/kidodo-media/tts/el/jessica/${hex}.mp3`
  } catch { return null }
}

/** הדפדפן מרשה קול רק אחרי נגיעה ראשונה בעמוד */
export function canSpeak() {
  return !navigator.userActivation || navigator.userActivation.hasBeenActive
}

/**
 * מקריא. onEnd נקרא פעם אחת בסוף (לא אם הושתק). מחזיר פונקציית עצירה, או null אם אי אפשר להקריא.
 * order=false: נוסח שעוד לא נסגר (סיפור המסגרת) — משפט בלי הקלטה לא נרשם להקלטה.
 * hide: מה שלא נשלח לענן (שם הילד) — נמחק מהמשפט שבענן, וקול הדפדפן אומר אותו.
 */
export function speak(text: string, onEnd: () => void, hide?: string, order = true): (() => void) | null {
  text = spokenNumbers(text)
  try {
    if (!canSpeak()) return null
    const voice = hebrewVoice()
    if (cloud === false && !voice) return null
    let over = false, stopNow = () => {}
    const end = () => { if (!over) { over = true; clearTimeout(timer); onEnd() } }
    let timer = setTimeout(end, text.length * 130 + 6000)   // יש דפדפנים שלא מודיעים על הסוף

    let onDevice = false   // אין הקלטה: הנגן מודיע פעמיים (error וגם play נדחה) — קול הדפדפן מתחיל פעם אחת, לא מתחיל מחדש
    const device = () => {
      if (onDevice) return
      onDevice = true
      const s = window.speechSynthesis
      if (!voice || !s || over) return end()
      s.cancel()
      const u = new SpeechSynthesisUtterance(text.replace(/[״"׳]/g, ''))
      u.voice = voice
      u.lang = voice.lang
      u.rate = .95
      u.onend = u.onerror = end
      s.speak(u)
      stopNow = () => s.cancel()
    }
    const fromCloud = async () => {
      if (over) return
      if (!cloud) return device()
      const said = (hide ? text.split(hide).join('') : text).trim()
      // ישר לקובץ ב-Supabase (אותו שם כמו בשרת: sha1 של המשפט הנקי) — בלי הסיבוב דרך /api/tts ו-302, שעיכב את תחילת הדיבור
      const direct = await recordingUrl(said)
      if (over) return
      const a = audio()
      a.onended = end
      a.onerror = () => {
        // אין הקלטה: השרת רושם את המשפט כחסר (יוקלט ב-npm run voice), ובינתיים קול הדפדפן
        if (order && direct && !onDevice) fetch(`/api/tts?v=jessica&t=${encodeURIComponent(said)}`).catch(() => {})
        device()
      }
      a.src = direct ?? `/api/tts?v=jessica&t=${encodeURIComponent(said)}`
      a.play().catch(e => { if ((e as Error)?.name !== 'AbortError') a.onerror?.(new Event('error')) })
      stopNow = () => { a.onended = a.onerror = null; a.pause() }
      clearTimeout(timer)
      timer = setTimeout(end, said.length * 130 + 6000)
    }
    if (cloud === null) check().then(fromCloud)
    else fromCloud()
    return () => { if (!over) { over = true; clearTimeout(timer); stopNow() } }
  } catch {
    return null
  }
}

/**
 * מקריא כמה משפטים ברצף, כל אחד מההקלטה שלו (בועת הדמות: פתיחה + באיזה שיעור + מה עושים).
 * כך כל צירוף נשמע בקול של הדמות בלי להקליט את הצירוף עצמו; משפט שחסר — קול הדפדפן רק לו, ונרשם להקלטה.
 * onEnd פעם אחת, אחרי האחרון (לא אם הושתק). null אם אי אפשר להקריא.
 */
export function speakParts(parts: string[], onEnd: () => void): (() => void) | null {
  const list = parts.map(p => p.trim()).filter(Boolean)
  if (list.length < 2) return speak(list[0] ?? '', onEnd)
  let over = false, i = 0
  let stop: (() => void) | null = null
  const next = () => {
    if (over) return
    if (i >= list.length) { over = true; onEnd(); return }
    stop = speak(list[i++], next)
    if (!stop) { over = true; onEnd() }   // הדפדפן הפסיק להרשות קול באמצע
  }
  stop = speak(list[i++], next)
  if (!stop) return null
  // ההקלטות הבאות נטענות כבר עכשיו, שלא יהיה רווח בין משפט למשפט
  if (cloud !== false) for (const p of list.slice(1)) recordingUrl(spokenNumbers(p).trim()).then(u => { if (u) fetch(u).catch(() => {}) })
  return () => { if (!over) { over = true; stop?.() } }
}
