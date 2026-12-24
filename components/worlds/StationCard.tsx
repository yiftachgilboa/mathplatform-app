import { fill } from '@/lib/course/content'
import { MAX_STARS, WORLD_UI, type Station } from '@/lib/worlds/content'

/** כרטיס המידע: התחנה שנבחרה, מה לומדים בה, כוכבים וכניסה */
export default function StationCard({ station, number, stars, onStart }: { station: Station; number: number; stars: number; onStart: () => void }) {
  const ready = station.games.length > 0
  return (
    <section className="lp-lesson w-card" aria-live="polite">
      <div className="w-cardtop">
        <p className="lp-num">{fill(WORLD_UI.station, { n: number })}</p>
        <Stars n={stars} />
      </div>
      <div className="w-text">
        <h1 className="w-title">{station.name}</h1>
        <p className="w-line">{station.line.split(/\{([^}]*)\}/).map((t, i) => (i % 2 ? <bdi key={i} dir="ltr">{t}</bdi> : t))}</p>
      </div>
      <button type="button" className="press c-primary w-start" disabled={!ready} onClick={onStart}>{ready ? WORLD_UI.start : WORLD_UI.soon}</button>
    </section>
  )
}

function Stars({ n }: { n: number }) {
  return (
    <span className="w-stars" role="img" aria-label={fill(WORLD_UI.stars, { n, max: MAX_STARS })}>
      {Array.from({ length: MAX_STARS }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" data-on={i < n || undefined}><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" /></svg>
      ))}
    </span>
  )
}
