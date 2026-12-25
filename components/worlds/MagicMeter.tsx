import { useMemo } from 'react'
import { fill } from '@/lib/course/content'
import { WORLD_UI } from '@/lib/worlds/content'
import { FILL } from '@/lib/worlds/magic'
import { FLOW, flowSvg, orbUrl } from './templeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** מד הקסם: כמו הבר שמוביל לתיבת האוצר, ובמקומה כדור קסם. כשהמקדש עומד הכדור הוא כפתור שמוביל אליו. tall = עומד, כשאין מקום לרוחב */
export default function MagicMeter({ ref, LP, n, max = FILL, tall, long = 210, onTemple }: { ref?: React.Ref<HTMLDivElement>; LP: any; n: number; max?: number; tall: boolean; /** האורך של מד שוכב, בפיקסלים */ long?: number; onTemple?: () => void }) {
  const flow = useMemo(() => ({ __html: flowSvg(LP, tall) }), [LP, tall])   // אובייקט קבוע, אחרת הזרימה מתחילה מחדש בכל רינדור
  const orb = <span className="a-orb" style={{ backgroundImage: `url(${orbUrl(LP)})` }} key={n} />
  return (
    <div ref={ref} className="a-magic" data-tall={tall || undefined} data-full={n >= max || undefined} dir="rtl">
      <div className="a-flask" style={tall ? undefined : { width: long }} role="progressbar" aria-label={WORLD_UI.magic} aria-valuemin={0} aria-valuemax={max} aria-valuenow={n} aria-valuetext={n >= max ? WORLD_UI.magicFull : fill(WORLD_UI.magicOf, { n: String(n), max: String(max) })}>
        <div className="a-flow" style={{ '--p': n / max, '--flow': `${FLOW}px` } as React.CSSProperties}><div dangerouslySetInnerHTML={flow} /></div>
      </div>
      {onTemple ? <button type="button" className="a-orbbtn" aria-label={WORLD_UI.toTemple} title={WORLD_UI.toTemple} onClick={onTemple}>{orb}</button> : orb}
    </div>
  )
}
