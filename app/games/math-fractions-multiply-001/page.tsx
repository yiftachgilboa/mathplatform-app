// ״פנדלים — כפל שבר בשלם״ (כיתה ו׳) — עמוד HTML מ-practices/fracmul.html (נבנה ל-public/practices/ ב-npm run build-practices).
// לוח הילד פותח /games/<id>?childId=… — מעבירים לעמוד עם gameId, ו-kidodo-practice.js שומר את התוצאה ב-progress כמו כל משחק במתיקה.
import { redirect } from 'next/navigation'

const GAME_ID = 'math-fractions-multiply-001'

export default async function FractionTimesWholeGame({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const q = new URLSearchParams({ gameId: GAME_ID })
  if (typeof sp.childId === 'string') q.set('childId', sp.childId)
  redirect(`/practices/fracmul.html?${q}`)
}
