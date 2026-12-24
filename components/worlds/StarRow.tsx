import { fill } from '@/lib/course/content'
import { MAX_STARS, WORLD_UI } from '@/lib/worlds/content'

/** הכוכבים של תת־נושא: אחד לכל רמה שעברו */
export default function StarRow({ n = 0 }: { n?: number }) {
  return (
    <span className="w-stars" role="img" aria-label={fill(WORLD_UI.stars, { n, max: MAX_STARS })}>{Array.from({ length: MAX_STARS }, (_, i) => <Star key={i} on={i < n} />)}</span>
  )
}

export const Star = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" data-on={on || undefined} aria-hidden><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" /></svg>
