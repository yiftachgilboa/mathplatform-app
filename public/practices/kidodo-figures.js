/*
 * השרטוטים של שאלות העולמות: SVG שנבנה מהמספרים של השאלה, בקנה מידה. קובץ המקור, נערך ביד.
 *   KidodoFigures.svg(figure)      ← מחרוזת SVG ברוחב 300 שנמתחת לרוחב ההורה
 *   KidodoFigures.sides(figure)    ← הצלעות כמו שצוירו: [{ label, drawn }], לבודק
 *   KidodoFigures.problems(figure) ← מה לא תקין בשרטוט, לבודק
 * סוגים:
 *   line  { from, to, step, ask: [ערכים], labels: [ערכים] }   בלי labels: כל השנתות מסומנות חוץ מהחסרות
 *   rect  { w, h, cut: [רוחב, גובה] }                          cut: פינה חתוכה, מתקבלות 6 צלעות
 *   poly  { sides: [אורכים] }                                  כל מצולע קמור לפי אורכי הצלעות
 * לצורות מצטרף unit, והוא כתוב ליד כל אורך.
 */
(function (root, make) {
  var api = make()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.KidodoFigures = api
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'
  var W = 300, FONT = 16
  // design/README.md: ink, הזוג הכחול לצורה והזוג הצהוב למה ששואלים עליו
  var INK = '#33373B', FILL = '#DFF3FF', EDGE = '#176FBE', ASK = '#FFF0B8', ASK_INK = '#9B6A00'

  function r1(n) { return Math.round(n * 10) / 10 }
  function wrap(h, alt, body) {
    return '<svg viewBox="0 0 ' + W + ' ' + Math.ceil(h) + '" width="100%" role="img" aria-label="' + alt.replace(/"/g, '״') + '" style="display:block" font-family="Rubik,Arial,sans-serif" font-size="' + FONT + '" font-weight="500" fill="' + INK + '">' + body + '</svg>'
  }
  function words(x, y, s, more) { return '<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="middle" dominant-baseline="central"' + (more || '') + '>' + s + '</text>' }

  /* ---- ישר מספרים ---- */
  function ticks(f) { var out = []; for (var n = f.from; n <= f.to; n += f.step) out.push(n); return out }
  function labels(f) { return f.labels || ticks(f).filter(function (n) { return f.ask.indexOf(n) < 0 }) }
  function line(f) {
    var pad = 30, y = 50, shown = labels(f)
    function x(n) { return pad + (n - f.from) / (f.to - f.from) * (W - 2 * pad) }
    var s = '<path d="M6 ' + y + 'H294M12 ' + (y - 5) + 'L6 ' + y + 'l6 5M288 ' + (y - 5) + 'l6 5-6 5" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ticks(f).forEach(function (n) {
      var ask = f.ask.indexOf(n) >= 0
      s += '<path d="M' + r1(x(n)) + ' ' + (y - 8) + 'v16" stroke="' + (ask ? ASK_INK : INK) + '" stroke-width="2" stroke-linecap="round"/>'
      if (ask) s += '<rect x="' + r1(x(n) - 15) + '" y="8" width="30" height="28" rx="8" fill="' + ASK + '" stroke="' + ASK_INK + '" stroke-width="2"/>' + words(x(n), 23, '?', ' fill="' + ASK_INK + '"')
      else if (shown.indexOf(n) >= 0) s += words(x(n), y + 22, n)
    })
    return wrap(86, 'ישר מספרים. מסומנים: ' + shown.join(', '), s)
  }
  function lineProblems(f) {
    var out = [], all = ticks(f), shown = labels(f), gap = (W - 60) / (all.length - 1)
    if (!(f.step > 0) || !(f.to > f.from) || (f.to - f.from) % f.step) return ['הישר לא מתחלק לדילוגים שלמים']
    if (all.length > 11) out.push('יותר מ-11 שנתות')
    if (!f.ask.length) out.push('אין מספר חסר על הישר')
    f.ask.forEach(function (n) { if (all.indexOf(n) < 0) out.push('המספר החסר ' + n + ' לא על שנתה') })
    shown.forEach(function (n) {
      if (all.indexOf(n) < 0) out.push('המספר ' + n + ' לא על שנתה')
      if (f.ask.indexOf(n) >= 0) out.push('התשובה ' + n + ' כתובה על הישר')
      if (shown.indexOf(n + f.step) >= 0 && (String(n).length + String(n + f.step).length) / 2 * 9.6 + 3 > gap) out.push('המספרים ' + n + ' ו-' + (n + f.step) + ' צפופים')
    })
    if (shown.length < 2) out.push('פחות משני מספרים על הישר')
    return out
  }

  /* ---- צורות: נקודות ביחידות של השאלה, והאורך שכתוב ליד כל צלע ---- */
  function rectShape(f) {
    var w = f.w, h = f.h, c = f.cut
    if (!c) return { p: [[0, 0], [w, 0], [w, h], [0, h]], n: [w, h, w, h] }
    return { p: [[0, 0], [w - c[0], 0], [w - c[0], c[1]], [w, c[1]], [w, h], [0, h]], n: [w - c[0], c[1], c[0], h - c[1], w, h], inside: 2 }
  }
  /* מצולע שקודקודיו על מעגל: לכל רשימת אורכים אפשרית יש אחד כזה, והוא תמיד קמור */
  function polyShape(f) {
    var s = f.sides, max = Math.max.apply(null, s), big = s.indexOf(max)
    function angle(l, r) { return 2 * Math.asin(Math.min(1, l / (2 * r))) }
    function turn(r) { return s.reduce(function (t, l) { return t + angle(l, r) }, 0) }
    var far = turn(max / 2) < 2 * Math.PI   // מרכז המעגל מחוץ למצולע, מעבר לצלע הארוכה
    function over(r) { return far ? turn(r) - 2 * angle(max, r) : 2 * Math.PI - turn(r) }
    var lo = max / 2, hi = max * 1e4
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (over(mid) < 0) lo = mid; else hi = mid }
    var a = 0, p = s.map(function (l, k) {
      var at = [hi * Math.cos(a), hi * Math.sin(a)]
      a += far && k === big ? 2 * Math.PI - angle(l, hi) : angle(l, hi)
      return at
    })
    // הצלע הארוכה היא הבסיס
    var q = p[(big + 1) % s.length], t = Math.PI - Math.atan2(q[1] - p[big][1], q[0] - p[big][0])
    return { p: p.map(function (v) { return [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)] }), n: s }
  }
  function shape(f) { return f.type === 'rect' ? rectShape(f) : polyShape(f) }
  function box(p) {
    var x = p.map(function (v) { return v[0] }), y = p.map(function (v) { return v[1] })
    var a = Math.min.apply(null, x), b = Math.min.apply(null, y)
    return { x: a, y: b, w: Math.max.apply(null, x) - a, h: Math.max.apply(null, y) - b }
  }
  /* המקום של הצורה ושל האורכים על המסך. half: חצי רוחב של אורך כתוב */
  function layout(f) {
    var sh = shape(f), b = box(sh.p), half = f.unit ? 34 : 14, top = 26
    var k = Math.min((W - 4 * half - 16) / b.w, 130 / b.h), x0 = (W - b.w * k) / 2
    var p = sh.p.map(function (v) { return [x0 + (v[0] - b.x) * k, top + (v[1] - b.y) * k] })
    var texts = p.map(function (v, i) {
      var q = p[(i + 1) % p.length], l = Math.hypot(q[0] - v[0], q[1] - v[1]), nx = (q[1] - v[1]) / l, ny = (v[0] - q[0]) / l
      if (sh.inside === i) { nx = -nx; ny = -ny }
      var d = 6 + Math.abs(nx) * half + Math.abs(ny) * 9, x = (v[0] + q[0]) / 2 + nx * d
      if (sh.inside === i) x = Math.min(x, Math.max(v[0], q[0]) - 6 - half)   // אורך שכתוב בתוך הצורה לא נוגע בצלע שלידו
      return { x: x, y: (v[1] + q[1]) / 2 + ny * d, s: sh.n[i] + (f.unit ? ' ' + f.unit : '') }
    })
    return { p: p, texts: texts, half: half, h: top * 2 + b.h * k, n: sh.n }
  }
  function drawShape(f) {
    var o = layout(f)
    var s = '<path d="M' + o.p.map(function (v) { return r1(v[0]) + ' ' + r1(v[1]) }).join('L') + 'Z" fill="' + FILL + '" stroke="' + EDGE + '" stroke-width="3" stroke-linejoin="round"/>'
    o.texts.forEach(function (t) { s += words(t.x, t.y, t.s, ' direction="rtl"') })
    return wrap(o.h, 'צורה עם ' + o.p.length + ' צלעות. האורכים: ' + o.n.join(', '), s)
  }
  /* אורכים שיוצאים מהשרטוט, עולים זה על זה או על צלע */
  function crowded(f) {
    var o = layout(f), hw = o.half - 2, hh = 7
    return o.texts.some(function (t, i) {
      if (t.x - hw < 0 || t.x + hw > W || t.y - hh < 0 || t.y + hh > o.h) return true
      if (o.texts.some(function (u, j) { return j > i && Math.abs(t.x - u.x) < 2 * hw && Math.abs(t.y - u.y) < 2 * hh })) return true
      return o.p.some(function (v, j) {
        var q = o.p[(j + 1) % o.p.length]
        for (var n = 0; n <= 40; n++) if (Math.abs(v[0] + (q[0] - v[0]) * n / 40 - t.x) < hw && Math.abs(v[1] + (q[1] - v[1]) * n / 40 - t.y) < hh) return true
        return false
      })
    })
  }
  function sides(f) {
    var sh = shape(f)
    return sh.p.map(function (v, i) { var q = sh.p[(i + 1) % sh.p.length]; return { label: sh.n[i], drawn: Math.hypot(q[0] - v[0], q[1] - v[1]) } })
  }
  function shapeProblems(f) {
    var nums = f.type === 'rect' ? [f.w, f.h].concat(f.cut || []) : f.sides, out = []
    if (nums.some(function (n) { return !(n > 0) })) return ['אורך צלע שאינו חיובי']
    if (f.cut && (f.cut[0] >= f.w || f.cut[1] >= f.h)) return ['הפינה החתוכה גדולה מהצורה']
    if (f.sides) {
      var max = Math.max.apply(null, f.sides), sum = f.sides.reduce(function (a, n) { return a + n }, 0)
      if (f.sides.length < 3 || 2 * max >= sum) return ['אין מצולע עם האורכים ' + f.sides.join(', ')]
    }
    var b = box(shape(f).p)
    if (Math.min(b.w, b.h) / Math.max(b.w, b.h) < .2) out.push('הצורה שטוחה מדי')
    if (crowded(f)) out.push('האורכים הכתובים צפופים')
    sides(f).forEach(function (s) { if (Math.abs(s.drawn - s.label) > .01) out.push('צלע שכתוב לידה ' + s.label + ' צוירה באורך ' + r1(s.drawn)) })
    return out
  }

  return {
    svg: function (f) { return f.type === 'line' ? line(f) : drawShape(f) },
    problems: function (f) { return f.type === 'line' ? lineProblems(f) : f.type === 'rect' || f.type === 'poly' ? shapeProblems(f) : ['סוג שרטוט לא מוכר: ' + f.type] },
    sides: sides, labels: labels,
  }
})
