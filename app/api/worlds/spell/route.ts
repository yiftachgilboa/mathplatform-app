import { NextResponse } from 'next/server'
import { rememberSpell } from '@/lib/shop/wallet'
import { authorizeLearner } from '@/lib/worlds/server'
import { cleanLearned } from '@/lib/worlds/spells'

/**
 * POST { childId, learned } → { saved }
 * הקסמים שהילד למד במקדש (ה14): "storm", או "gold:storm" כשהפך לזהב. קסם הוא מראה בלבד, בלי מטבעות.
 * בטוח לשלוח שוב. 400 = אין ברשימה קסם שקיים. 503 = לא נשמר עכשיו, והדפדפן שולח שוב.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) ?? {}
  const auth = await authorizeLearner(String(b.childId ?? ''))
  if ('status' in auth) return NextResponse.json({ error: 'forbidden' }, { status: auth.status })
  const learned = cleanLearned(b.learned)
  if (!learned.length) return NextResponse.json({ error: 'bad spell' }, { status: 400 })
  // אחד אחרי השני: הסדר ברשימה הוא הסדר שבו נלמדו
  for (const id of learned) if (!(await rememberSpell(auth.child.id, id))) return NextResponse.json({ error: 'not saved' }, { status: 503 })
  return NextResponse.json({ saved: learned.length })
}
