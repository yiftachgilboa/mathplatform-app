/** כמה מהשיעורים של האזור כבר נפתחו: קובייה לכל שיעור. הטקסט לקורא מסך הוא בתווית של הכפתור */
export default function Meter({ n, max }: { n: number; max: number }) {
  return (
    <span className="w-meter" data-full={n === max || undefined} aria-hidden>
      {Array.from({ length: max }, (_, i) => <i key={i} data-on={i < n || undefined} />)}
      {n === max && <svg viewBox="0 0 20 20"><path d="M5.5 10.3l3 3 6-6.3" /></svg>}
    </span>
  )
}
