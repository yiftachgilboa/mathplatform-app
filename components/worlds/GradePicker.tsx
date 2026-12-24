import { fill } from '@/lib/course/content'
import { GRADES, WORLD_UI, getWorld, gradeLetter } from '@/lib/worlds/content'

/** א׳ עד ו׳. כיתה שעוד לא נבנתה: ״בקרוב״ */
export default function GradePicker({ grade, onPick }: { grade: number; onPick: (grade: number) => void }) {
  return (
    <div className="w-grades" role="group" aria-label={WORLD_UI.pickGrade}>
      {GRADES.map(g => {
        const ready = !!getWorld(g), name = fill(WORLD_UI.grade, { g: gradeLetter(g) })
        return (
          <button key={g} type="button" className="press w-grade" disabled={!ready} aria-pressed={g === grade}
            aria-label={ready ? name : `${name}, ${WORLD_UI.soon}`} onClick={() => onPick(g)}>
            <b>{gradeLetter(g)}</b>
            {!ready && <span>{WORLD_UI.soon}</span>}
          </button>
        )
      })}
    </div>
  )
}
