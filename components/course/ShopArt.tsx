import type { HouseShop } from '@/lib/shop/config'
import LowPoly from './LowPoly'

// ציורי החנות בקוד (SVG שטוח): מטבע, אייקון לכל פריט ואייקון החנות. זמני — עד שנבחר עיצוב לחנות.

export function CoinIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flex: 'none', display: 'block' }}>
      <circle cx="12" cy="12" r="11" fill="#c98f17" /><circle cx="12" cy="12" r="9.2" fill="#FFC531" />
      <path d="M12 2.8a9.2 9.2 0 0 1 9.2 9.2L12 12z" fill="#ffe07a" /><path d="M12 21.2A9.2 9.2 0 0 1 2.8 12L12 12z" fill="#dba528" />
      <path d="M12 6.4l1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z" fill="#fff3c0" />
    </svg>
  )
}

// פריטים שיש להם אייקון שטוח; כל השאר מצוירים מהספרייה עצמה (LP.item), בדיוק כמו על הדמות
const FLAT = new Set(['stripes', 'coat', 'round', 'square', 'patch', 'sun', 'mask', 'eye', 'cap', 'party', 'crown', 'tricorn', 'bandana', 'fedora', 'wizard', 'bear', 'fox', 'rabbit'])
/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */
function Item3D({ slot, kind, color }: { slot: string; kind: string; color: string }) {
  const make = (LP: any) => LP.item(slot, { kind, color })
  return <LowPoly tilt={.25} dep={slot + kind + color} build={make} viewBox={LP => {
    const b = LP.bounds(LP.facets(make(LP), LP.camera({ a: .25 }))), s = Math.max(b.w, b.h) * 1.04
    return [b.x + b.w / 2 - s / 2, b.y + b.h / 2 - s / 2, s, s].join(' ')
  }} />
}

/** אייקון לפריט, בצבע שלו */
export function ItemArt({ slot, kind, color }: { slot: string; kind?: string; color: string }) {
  if (kind && !FLAT.has(kind)) return <Item3D slot={slot} kind={kind} color={color} />
  const shade = <g fill="#000" opacity=".13">{
    slot === 'shirt' && kind !== 'coat' ? <path d="M60 24v78H34V56l-14 8-10-22 30-18z" />
      : slot === 'pants' ? <path d="M60 20v22l-8 62H28l4-84z" />
      : slot === 'hat' && kind === 'party' ? <path d="M60 14v86c-16 0-30-3-36-8z" />
      : slot === 'hat' && kind === 'crown' ? <path d="M60 30v66H24l-8-56 22 22z" />
      : slot === 'hat' && (!kind || kind === 'cap') ? <path d="M60 30v54H20C20 52 38 30 60 30z" />
      : null}</g>
  let body: React.ReactNode
  const dark = '#33373b'
  if (slot === 'shirt' && kind === 'coat') body = (<>   {/* מעיל הבלשים: ארוך, חגורה ודשים */}
    <path d="M42 14c5 8 31 8 36 0l28 16-8 26-10-6v62H32V50l-10 6-8-26z" fill={color} strokeLinejoin="round" />
    <path d="M42 14l18 30 18-30-4 40H46z" fill="#000" opacity=".16" />
    <path d="M32 70h56v10H32z" fill={dark} /><path d="M54 68h12v14H54z" fill="#FFC531" />
  </>)
  else if (slot === 'shirt') body = (<>
    <path d="M40 24c6 12 34 12 40 0l30 18-10 22-14-8v46H34V56l-14 8-10-22z" fill={color} strokeLinejoin="round" />
    {kind === 'stripes' && <path d="M34 62h52v10H34zM34 84h52v10H34z" fill="#fff" />}
  </>)
  else if (slot === 'pants') body = <path d="M32 20h56l4 84H68l-8-56-8 56H28z" fill={color} />
  else if (slot === 'shoes') body = (<>
    <path d="M12 44h26c2 16 14 20 22 24v16H12z" fill={color} /><path d="M12 80h48v8H12z" fill="#fff" stroke="#33373b" strokeOpacity=".2" />
    <path d="M62 60h26c2 16 14 20 22 24v16H62z" fill={color} /><path d="M62 96h48v8H62z" fill="#fff" stroke="#33373b" strokeOpacity=".2" />
  </>)
  else if (slot === 'hair') body = (<>
    <path d="M14 86C8 44 34 24 46 34L40 8l20 20L74 4l4 28c24 0 34 26 28 54L92 66l-12 12-10-14-12 14-12-14-12 14-8-12z" fill={color} strokeLinejoin="round" />
    <path d="M14 86C8 44 34 24 46 34l14-6v36l-2 14-12-14-12 14-8-12z" fill="#000" opacity=".1" />
  </>)
  else if (slot === 'glasses' && kind === 'patch') body = (<>   {/* רטייה של פיראטים */}
    <path d="M8 34l104 34" stroke={dark} strokeWidth="6" strokeLinecap="round" />
    <ellipse cx="70" cy="62" rx="26" ry="22" fill={color} /><ellipse cx="62" cy="54" rx="7" ry="5" fill="#fff" opacity=".35" />
  </>)
  else if (slot === 'glasses' && kind === 'sun') body = (<>   {/* משקפי שמש */}
    <path d="M6 44h108" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <path d="M10 44h44q0 36-22 36T10 44zM66 44h44q0 36-22 36T66 44z" fill={dark} stroke={color} strokeWidth="8" strokeLinejoin="round" />
    <path d="M22 52h12l-8 16zM78 52h12l-8 16z" fill="#fff" opacity=".28" />
  </>)
  else if (slot === 'glasses' && kind === 'mask') body = (<>   {/* מסכת גיבורים */}
    <path d="M4 30q30 14 56 12 26 2 56-12-2 52-34 54-14 0-22-16-8 16-22 16Q6 82 4 30z" fill={color} strokeLinejoin="round" />
    <ellipse cx="36" cy="58" rx="13" ry="12" fill="#fff" /><ellipse cx="84" cy="58" rx="13" ry="12" fill="#fff" /><path d="M60 42v26q-8 16-22 16Q6 82 4 30q30 14 56 12z" fill="#000" opacity=".1" />
  </>)
  else if (slot === 'glasses' && kind === 'eye') body = (<>   {/* עין אחת גדולה */}
    <ellipse cx="60" cy="60" rx="42" ry="48" fill="#fff" stroke={dark} strokeWidth="9" /><ellipse cx="60" cy="62" rx="27" ry="32" fill={color} />
    <ellipse cx="60" cy="62" rx="15" ry="19" fill={dark} /><circle cx="68" cy="50" r="7" fill="#fff" />
  </>)
  else if (slot === 'glasses') body = (
    <g fill={color} fillOpacity=".22" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
      {kind === 'square' ? (<><rect x="12" y="42" width="40" height="36" rx="5" /><rect x="68" y="42" width="40" height="36" rx="5" /></>)
        : (<><circle cx="33" cy="60" r="21" /><circle cx="87" cy="60" r="21" /></>)}
      <path d="M54 58q6-6 12 0" fill="none" />
    </g>)
  else if (kind === 'party') body = (<><path d="M60 14l36 78c-18 11-54 11-72 0z" fill={color} strokeLinejoin="round" /><circle cx="60" cy="14" r="10" fill="#f2f4f6" stroke="#33373b" strokeOpacity=".15" /></>)
  else if (kind === 'tricorn') body = (<>   {/* כובע פיראטים עם שלוש פינות */}
    <path d="M28 66c0-24 14-38 32-38s32 14 32 38z" fill={color} />
    <path d="M4 82l14-40q42 26 84 0l14 40q-56-16-112 0z" fill={color} strokeLinejoin="round" />
    <path d="M18 42q42 26 84 0" fill="none" stroke="#FFC531" strokeWidth="5" strokeLinecap="round" />
    <path d="M60 28c-18 0-32 14-32 38v-4q-12-6-10-20L4 82q28-8 56-8z" fill="#000" opacity=".13" />
  </>)
  else if (kind === 'bandana') body = (<>   {/* בנדנה: כיפה, קשר ושני קצוות */}
    <path d="M14 84c0-32 20-52 46-52s46 20 46 52z" fill={color} /><circle cx="104" cy="74" r="9" fill={color} />
    <path d="M104 74l12 22-9 4zM104 74l2 26-10-2z" fill={color} /><path d="M60 32c-26 0-46 20-46 52h46z" fill="#000" opacity=".13" />
  </>)
  else if (kind === 'fedora') body = (<>   {/* כובע הבלשים */}
    <path d="M34 76l5-40c8-8 34-8 42 0l5 40z" fill={color} /><path d="M35 64h50v10H35z" fill={dark} />
    <path d="M6 78q54-14 108 0q-54 18-108 0z" fill={color} /><path d="M6 78q54 18 108 0q-54 8-108 0z" fill="#000" opacity=".18" />
    <path d="M60 30c-9 0-17 2-21 6l-5 40h26z" fill="#000" opacity=".13" />
  </>)
  else if (kind === 'wizard') body = (<>   {/* כובע קוסמים */}
    <path d="M30 94L54 10q30 26 36 84z" fill={color} strokeLinejoin="round" /><path d="M54 10L30 94h30z" fill="#000" opacity=".13" />
    <path d="M8 96q52-16 104 0q-52 14-104 0z" fill={color} /><path d="M8 96q52 14 104 0q-52 6-104 0z" fill="#000" opacity=".18" />
  </>)
  else if (kind === 'bear') body = (<>   {/* אוזני דוב */}
    <path d="M18 96q42-56 84 0" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <circle cx="28" cy="50" r="22" fill={color} /><circle cx="92" cy="50" r="22" fill={color} /><circle cx="28" cy="52" r="11" fill="#F6C99A" /><circle cx="92" cy="52" r="11" fill="#F6C99A" />
  </>)
  else if (kind === 'fox') body = (<>   {/* אוזני שועל */}
    <path d="M18 96q42-56 84 0" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <path d="M14 78L26 12l34 52zM106 78L94 12 60 64z" fill={color} strokeLinejoin="round" /><path d="M24 66l4-36 16 26zM96 66l-4-36-16 26z" fill="#fff" opacity=".55" />
  </>)
  else if (kind === 'rabbit') body = (<>   {/* אוזני ארנב */}
    <path d="M18 104q42-50 84 0" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <ellipse cx="40" cy="44" rx="14" ry="38" transform="rotate(-12 40 44)" fill={color} /><ellipse cx="80" cy="44" rx="14" ry="38" transform="rotate(12 80 44)" fill={color} />
    <ellipse cx="40" cy="46" rx="7" ry="28" transform="rotate(-12 40 46)" fill="#F6C99A" /><ellipse cx="80" cy="46" rx="7" ry="28" transform="rotate(12 80 46)" fill="#F6C99A" />
  </>)
  else if (kind === 'crown') body = <path d="M16 40l22 22 22-32 22 32 22-22-8 56H24z" fill={color} strokeLinejoin="round" />
  else body = (<><path d="M20 84c0-32 18-54 40-54s40 22 40 54z" fill={color} /><circle cx="60" cy="28" r="6" fill={color} /><path d="M14 82h76c14 0 22 6 24 14H14z" fill={color} /><path d="M14 82h76c14 0 22 6 24 14H14z" fill="#000" opacity=".18" /></>)
  return <svg viewBox="0 0 120 120" aria-hidden style={{ width: '100%', height: '100%', display: 'block' }}>{body}{shade}</svg>
}

/** השלט של בית בעולמות: מה מוכרים בו */
export const HouseIcon = ({ shop }: { shop: HouseShop }) => <ItemArt slot={shop.slot} kind={shop.kind} color={shop.color} />

/** חנות: גגון מפוספס, חלון ודלת */
export function StoreIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 12v8h15v-8" fill="#fff" />
      <path d="M4 3.5h16l1.5 5.5H2.5z" fill="currentColor" fillOpacity=".25" />
      <path d="M2.5 9a2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0z" fill="currentColor" fillOpacity=".55" />
      <path d="M13.5 20v-5h3.5v5M7 15h3.5v2.5H7z" />
    </svg>
  )
}
