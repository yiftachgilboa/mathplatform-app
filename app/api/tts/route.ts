import { createHash } from 'crypto'
import { after } from 'next/server'
import { adminClient } from '@/lib/course/admin'

/*
 * הקראה מוקלטת מראש (ElevenLabs: Jessica — הדמות/הבלשית/החייזרית, George — הבלש).
 * ההקלטות נוצרות במחשב (`npm run voice`, scripts/voice.mjs) ונשמרות ב-Supabase: kidodo-media/tts/el/<קול>/<sha1>.mp3.
 * השרת לא מייצר קול ולא מכיר את המפתח של ElevenLabs — הוא רק מפנה להקלטה.
 * משפט שעוד לא הוקלט: 404 (המשחק עובר לקול הדפדפן), והמשפט נרשם ב-tts/missing/<קול>/ כדי שהסקריפט יקליט אותו בפעם הבאה.
 *
 *   GET /api/tts                         → { on }
 *   GET /api/tts?v=jessica|george&t=…    → הפניה להקלטה, או 404
 *   …&probe=1                            → כמו למעלה, אבל משפט חסר לא נרשם. כך המשחק שואל על משפט שלם עם מספרים:
 *                                          אם אין, הוא מרכיב אותו מחלקים מוקלטים (משפט + מספר), ורק החלקים נרשמים כחסרים.
 */

const VOICES = ['jessica', 'george']
const MAX = 400
const BUCKET = 'kidodo-media'
const KEEP = 'public, max-age=86400, s-maxage=31536000, immutable'

/** אותו משפט = אותו קובץ: בלי סימני כיווון, מרכאות ורווחים כפולים. זהה ל-cleanText ב-scripts/voice.mjs */
function cleanText(t: string) {
  return t.replace(/[‎‏⁦-⁩]/g, '').replace(/[״"׳]/g, '')
    .replace(/\s+/g, ' ').replace(/\s+([!?.,:])/g, '$1').trim()
}

// שמירה מפני מי שמנסה למלא את הרשימה מבחוץ: לכל מופע שרת, עד 40 משפטים חסרים בדקה
let windowStart = 0, noted = 0
function allowNote() {
  const now = Date.now()
  if (now - windowStart > 60_000) { windowStart = now; noted = 0 }
  return ++noted <= 40
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  if (!q.has('t')) {
    return Response.json({ on: true }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } })
  }
  const v = q.get('v') ?? 'jessica'
  const text = cleanText(q.get('t') ?? '')
  if (!VOICES.includes(v) || !text || text.length > MAX || !/[א-ת]/.test(text)) {
    return new Response('bad', { status: 400 })
  }
  const hash = createHash('sha1').update(text).digest('hex')
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/tts/el/${v}/${hash}.mp3`
  const saved = await fetch(url, { method: 'HEAD' }).then(x => x.ok, () => false)
  if (saved) return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': KEEP } })

  if (q.get('probe') !== '1' && allowNote()) {
    after(async () => {
      const { error } = await adminClient().storage.from(BUCKET)
        .upload(`tts/missing/${v}/${hash}.txt`, text, { contentType: 'text/plain; charset=utf-8', upsert: false })
      if (error && !/exist|duplicate/i.test(error.message)) console.error('tts: note missing', error.message)
    })
  }
  return new Response('not recorded yet', { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
