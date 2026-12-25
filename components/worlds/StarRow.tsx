import { fill } from '@/lib/course/content'
import { MAX_STARS, WORLD_UI } from '@/lib/worlds/content'

/** כמה הצליחו בקרב, מתוך 3. מציגים רק אחרי ששיחקו: שורה ריקה נראית כמו ״צריך לחזור עוד שלוש פעמים״ */
export default function StarRow({ n }: { n: number }) {
  return (
    <span className="w-stars" role="img" aria-label={fill(WORLD_UI.stars, { n, max: MAX_STARS })}>{Array.from({ length: MAX_STARS }, (_, i) => <Star key={i} on={i < n} />)}</span>
  )
}

export const Check = () => <svg className="w-check" viewBox="0 0 24 24" aria-hidden><path d="M6 12.4l4 4 8-8.6" /></svg>

/** דמות שדילגו עליה: חץ חוזר, אפשר לשוב אליה */
export const Back = () => <svg className="w-check" data-back viewBox="0 0 24 24" aria-hidden><path d="M9 5L4.5 9.5 9 14M5 9.5h9a5 5 0 0 1 0 10h-3" /></svg>

const Star = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" data-on={on || undefined} aria-hidden><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" /></svg>
