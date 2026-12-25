// לקוח בלבד — המראה והתגמול זמינים למשחקים (iframe מאותו מקור) דרך localStorage.
// kidodo-practice.js קורא אותם לפני הציור הראשון, ומקבל אירוע storage כשהם משתנים באמצע משחק.
import { practiceReward, stageRewards, type Look, type ShopState } from './config'
export { afterDecide } from './config'

export function shareLook(childId: string, look: Look) {
  try { localStorage.setItem(`kidodo-shop:${childId}`, JSON.stringify({ look, reward: practiceReward, rewards: stageRewards })) } catch { /* בלי אחסון — הדמות הרגילה */ }
}

/** look — רק בתשובה ל-decide */
export type ShopReply = { result: string; shop: ShopState | null; look?: Look | null }

export async function shopAction(childId: string, courseId: string, body: Record<string, unknown>): Promise<ShopReply | null> {
  try {
    const res = await fetch('/api/shop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, courseId, ...body }) })
    return res.ok ? await res.json() : null
  } catch { return null }
}

/** צלילים קצרים בקוד (Web Audio), כמו במשחקים */
let ctx: AudioContext | null = null
/** פותח את מנוע הצליל מראש: הפתיחה חוסמת את הדף, ובצעד הראשון היא תקעה את ההליכה. בטלפון הוא מתעורר רק מתוך נגיעה. מחזיר ניקוי */
export function warmSound() {
  const wake = () => { if (ctx?.state === 'suspended') ctx.resume() }
  const t = setTimeout(() => { try { ctx ??= new AudioContext() } catch { /* בלי צליל */ } }, 400)
  window.addEventListener('pointerup', wake); window.addEventListener('keydown', wake)
  return () => { clearTimeout(t); window.removeEventListener('pointerup', wake); window.removeEventListener('keydown', wake) }
}
export function tone(freq: number, dur = .18, type: OscillatorType = 'triangle', vol = .08, delay = 0) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur)
  } catch { /* בלי צליל */ }
}

/** צליל קופה אחרי קנייה: המגירה נפתחת (רעש קצר), פעמון כפול, ומטבעות מקשקשים */
export function cashRegister() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * .09), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain()
    noise.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.2; g.gain.value = .18
    noise.connect(bp).connect(g).connect(ctx.destination); noise.start(t)
  } catch { /* בלי צליל */ }
  tone(2093, .5, 'sine', .07, .08); tone(2637, .7, 'sine', .06, .16)   // הפעמון
  ;[0, 1, 2, 3].forEach(i => tone(3100 + i * 260, .05, 'square', .015, .3 + i * .05))   // מטבעות
}
