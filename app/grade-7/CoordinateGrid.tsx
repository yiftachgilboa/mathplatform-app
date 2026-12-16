import { formatPoint, samePoint, type Point } from './content'

const ticks = [0, 1, 2, 3, 4, 5]
const xAt = (value: number) => 34 + 48 * value
const yAt = (value: number) => 274 - 48 * value

export default function CoordinateGrid({ shown, selected, correct, onSelect }: {
  shown?: Point
  selected?: Point
  correct?: Point
  onSelect?: (point: Point) => void
}) {
  return (
    <div className="g7-grid" dir="ltr" role="group" aria-label="מערכת צירים ברביע הראשון">
      <svg viewBox="0 0 306 306" role="img" aria-label={shown ? 'רשת צירים עם נקודה כחולה. לקריאה בקורא מסך, גובה הנקודה בשורה ' + shown[1] + ' ובעמודה ' + shown[0] : 'רשת צירים מ־0 עד 5'}>
        {ticks.slice(1).map(tick => (
          <g key={tick} className="g7-gridline">
            <path d={'M ' + xAt(0) + ' ' + yAt(tick) + ' H ' + xAt(5)} />
            <path d={'M ' + xAt(tick) + ' ' + yAt(0) + ' V ' + yAt(5)} />
          </g>
        ))}
        <path className="g7-axis" d="M34 18V274H290 M30 23L34 18L38 23 M285 270L290 274L285 278" />
        <g className="g7-gridlabels" textAnchor="middle">
          <text x="293" y="263">x</text>
          <text x="21" y="22">y</text>
          <text x="22" y="292">0</text>
          {ticks.slice(1).map(tick => (
            <g key={tick}>
              <text x={xAt(tick)} y="295">{tick}</text>
              <text x="17" y={yAt(tick) + 5}>{tick}</text>
            </g>
          ))}
        </g>
        {shown && <circle className="g7-given" cx={xAt(shown[0])} cy={yAt(shown[1])} r="8" />}
        {selected && !correct && <circle className="g7-picked" cx={xAt(selected[0])} cy={yAt(selected[1])} r="9" />}
        {correct && (
          <g className="g7-gridcorrect">
            <path d={'M ' + xAt(0) + ' ' + yAt(correct[1]) + ' H ' + xAt(correct[0]) + ' V ' + yAt(0)} />
            <circle cx={xAt(correct[0])} cy={yAt(correct[1])} r="9" />
          </g>
        )}
      </svg>
      {onSelect && [...ticks].reverse().flatMap(y => ticks.map(x => (
        <button
          key={x + ':' + y}
          type="button"
          className="g7-gridpoint"
          style={{ left: (xAt(x) / 306 * 100) + '%', top: (yAt(y) / 306 * 100) + '%' }}
          aria-label={formatPoint([x, y])}
          aria-pressed={selected ? samePoint(selected, [x, y]) : false}
          onClick={() => onSelect([x, y])}
        />
      )))}
    </div>
  )
}
