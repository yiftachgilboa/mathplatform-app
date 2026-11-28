// תמונת הלוח של ״אורין ודלתות האור״ — נוצרת בקוד (SVG ← webp), בלי קבצי ארט.
// אותה גאומטריה כמו בסצנת ״גשר הפנס״ במשחק (public/games/math-fractions-orin-001/index.html), בהגדלה.
// הרצה: node scripts/orin-dashboard-art.mjs  ←  public/art/games/math-fractions-orin-001-dashboard.webp
import sharp from 'sharp'
import path from 'path'

const W = 1600, H = 900
const OUT = path.join(process.cwd(), 'public', 'art', 'games', 'math-fractions-orin-001-dashboard.webp')

// אקראיות קבועה — אותה תמונה בכל הרצה
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

const out = []
const poly = (fill, ...pts) => out.push(`<polygon fill="${fill}" points="${pts.map(p => p.join(',')).join(' ')}"/>`)
const oval = (fill, x, y, rx, ry, extra = '') => out.push(`<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`)
function block(x, y, w, d, h, [top, left, right]) {
  poly(left, [x - w, y], [x, y + d], [x, y + d + h], [x - w, y + h])
  poly(right, [x, y + d], [x + w, y], [x + w, y + h], [x, y + d + h])
  poly(top, [x - w, y], [x, y - d], [x + w, y], [x, y + d])
}
function tree(x, y, h) {
  poly('#55668c', [x, y - 5], [x + 4, y - 3], [x + 4, y + 13], [x, y + 12])
  poly('#527e85', [x, y - h], [x - 17, y - 3], [x, y + 4])
  poly('#8ab39d', [x, y - h], [x + 15, y - 3], [x, y + 4])
}
function star(x, y, r, c) {
  poly(c, [x, y - r], [x + r * .22, y - r * .22], [x + r, y], [x + r * .22, y + r * .22], [x, y + r], [x - r * .22, y + r * .22], [x - r, y], [x - r * .22, y - r * .22])
}
function lantern(x, y) {
  oval('url(#glow)', x, y - 14, 34, 34)
  poly('#65446c', [x - 13, y - 4], [x + 13, y - 4], [x + 13, y], [x - 13, y])
  poly('#ffe7a2', [x - 9, y - 25], [x + 9, y - 25], [x + 9, y - 4], [x - 9, y - 4])
  star(x, y - 15, 5, '#fff8d5')
  poly('#65446c', [x, y - 36], [x + 14, y - 25], [x - 14, y - 25])
}
function bottle(x, y, color, n, d) {
  oval('#352a522b', x, y, 15, 4)
  poly('#ffe9df', [x - 12, y], [x - 12, y - 25], [x - 5, y - 34], [x - 5, y - 42], [x + 5, y - 42], [x + 5, y - 34], [x + 12, y - 25], [x + 12, y])
  const h = 24 * n / d
  poly(color, [x - 10, y - 2], [x - 10, y - 2 - h], [x + 10, y - 2 - h], [x + 10, y - 2])
  for (let i = 1; i < d; i++) { const ly = y - 2 - 24 * i / d; poly('#62517888', [x - 9, ly], [x + 9, ly], [x + 9, ly + 1], [x - 9, ly + 1]) }
}
function girl(x, y) {
  oval('#51406152', x, y + 2, 16, 5)
  poly('#4d385c', [x - 8, y - 7], [x - 4, y - 7], [x - 1, y + 2], [x - 6, y + 2])
  poly('#4d385c', [x + 3, y - 7], [x + 7, y - 7], [x + 6, y + 2], [x + 1, y + 2])
  poly('#fbf0dd', [x - 6, y - 29], [x + 7, y - 29], [x + 14, y - 2], [x - 15, y - 2])
  poly('#e7a48e', [x, y - 29], [x + 7, y - 29], [x + 14, y - 2], [x + 3, y - 2])
  oval('#efb089', x + 3, y - 35, 7, 8)
  poly('#382e54', [x - 14, y - 32], [x - 10, y - 49], [x + 5, y - 47], [x + 12, y - 39], [x - 2, y - 37], [x - 7, y - 26])
  poly('#bf537c', [x - 1, y - 27], [x - 10, y - 24], [x - 22, y - 22], [x - 12, y - 29])
}

// ---- העולם (יחידות המשחק: מרכז הסצנה בערך 258,190) ----
const stone = ['#ffc69e', '#ca7795', '#946792']
oval('url(#moonGlow)', 366, 83, 120, 120)
oval('#ffe0ae', 366, 83, 43, 43)
for (let i = 0; i < 8; i++) oval('#fff4e52c', (i * 93) % 565 - 20, 57 + i * 34, 58, 5)
block(100, 269, 67, 25, 46, stone); tree(61, 270, 43)
block(386, 245, 105, 39, 55, stone); tree(443, 235, 59); tree(424, 253, 38)
for (let i = 0; i < 6; i++) block(126 + i * 23, 267 - i * 13, 31, 12, 17, stone)
block(322, 188, 106, 43, 52, stone)
block(321, 170, 66, 27, 18, stone)
tree(250, 180, 45); tree(389, 178, 54)
bottle(78, 268, '#cf618c', 1, 2); bottle(104, 274, '#d59634', 1, 4)
lantern(367, 186)
// הדלת המוארת
{
  const x = 321, y = 171
  oval('url(#doorGlow)', x, y - 60, 120, 110)
  poly(stone[2], [x + 36, y], [x + 57, y - 11], [x + 57, y - 108], [x + 36, y - 122])
  out.push(`<path fill="${stone[0]}" d="M${x - 38} ${y} V${y - 85} A38 38 0 0 1 ${x + 38} ${y - 85} V${y} Z"/>`)
  out.push(`<path fill="#fff2ac" d="M${x - 26} ${y} V${y - 84} A26 26 0 0 1 ${x + 26} ${y - 84} V${y} Z"/>`)
  for (let i = 0; i < 21; i++) { const a = i * 2.399, r = (i * 9 + 30) % 108; oval('#fff6c6', x + Math.cos(a) * r, y - 48 + Math.sin(a) * r, 2, 2) }
}
girl(241, 202)
// כוכבים קטנים עולים מהדלת
for (let i = 0; i < 9; i++) star(250 + rnd() * 160, 40 + rnd() * 90, 2.5 + rnd() * 2.5, '#fff3af')

// ---- שמיים מסביב (יחידות התמונה) ----
const sky = []
for (let i = 0; i < 70; i++) {
  const r = rnd() < .2 ? 2.4 : 1.4
  sky.push(`<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H * .75).toFixed(0)}" r="${r}" fill="#fff6cb" opacity="${(.35 + rnd() * .5).toFixed(2)}"/>`)
}
for (let i = 0; i < 9; i++) sky.push(`<ellipse cx="${(rnd() * W).toFixed(0)}" cy="${(150 + rnd() * 650).toFixed(0)}" rx="${(90 + rnd() * 160).toFixed(0)}" ry="${(6 + rnd() * 8).toFixed(0)}" fill="#fff7eb" opacity="${(.12 + rnd() * .14).toFixed(2)}"/>`)

const S = 2.4 // הגדלה: פיקסלים ליחידה
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d3c72"/><stop offset=".55" stop-color="#d29cae"/><stop offset="1" stop-color="#ffdbad"/></linearGradient>
 <radialGradient id="glow"><stop offset="0" stop-color="#ffd378" stop-opacity=".7"/><stop offset="1" stop-color="#ffd378" stop-opacity="0"/></radialGradient>
 <radialGradient id="doorGlow"><stop offset="0" stop-color="#fff2ac" stop-opacity=".75"/><stop offset="1" stop-color="#fff2ac" stop-opacity="0"/></radialGradient>
 <radialGradient id="moonGlow"><stop offset="0" stop-color="#ffe9b6" stop-opacity=".45"/><stop offset="1" stop-color="#ffe9b6" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${sky.join('\n')}
<g transform="translate(${W / 2 - 262 * S} ${H / 2 - 192 * S}) scale(${S})">
${out.join('\n')}
</g>
</svg>`

await sharp(Buffer.from(svg)).webp({ quality: 78, effort: 6 }).toFile(OUT)
const meta = await sharp(OUT).metadata()
console.log(`✓ ${path.relative(process.cwd(), OUT)} ${meta.width}x${meta.height} ${((await import("fs")).statSync(OUT).size / 1024).toFixed(1)}KB`)
