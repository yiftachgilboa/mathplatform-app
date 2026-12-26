/*
 * השרטוטים של שאלות העולמות: SVG שנבנה מהמספרים של השאלה, בקנה מידה. קובץ המקור, נערך ביד.
 * כל הסוגים, השדות והדוגמאות: docs/worlds/figures.md. לראות: /worlds-test/figures
 *   KidodoFigures.svg(figure, size)      ← מחרוזת SVG שנמתחת לרוחב ההורה. size: בלי = שרטוט של שאלה, 'answer' = תשובה מצוירת, 'step' = צעד בהסבר
 *   KidodoFigures.problems(figure, size) ← מה לא תקין בשרטוט, לבודק
 *   KidodoFigures.facts(figure)          ← מה רואים בשרטוט, במספרים: { hour, min } בשעון, { p, side1… } במלבן. לבודק
 *   KidodoFigures.numbers(figure, size)  ← כל המספרים שכתובים בו
 *   KidodoFigures.sides(figure)          ← הצלעות של rect ו-poly כמו שצוירו: [{ label, drawn }]
 */
(function (root, make) {
  var api = make()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.KidodoFigures = api
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'
  var FONT = 16, SMALL = 13
  // הגודל הכי גדול ביחידות של השרטוט. שאלה: כל הלוח בטלפון, תשובה: כפתור, צעד בהסבר: נמוך, כי מעליו השאלה והמשפט
  var SIZES = { question: [300, 182], answer: [100, 84], step: [300, 100] }
  // design/README.md: ink, הזוג הכחול לצורה, הזוג הצהוב למה ששואלים עליו, והכתום לחלק שמצביעים עליו
  var INK = '#33373B', FILL = '#DFF3FF', EDGE = '#176FBE', ASK = '#FFF0B8', ASK_INK = '#9B6A00', MARK = '#FF9E42'
  var GREEN = '#DFF6EE', GREEN_INK = '#23866E', PURPLE = '#E9DFFF', PURPLE_INK = '#7656B4', CREAM = '#F7F3EC', STONE = '#D4CDC3', LIGHT = '#F4F8FF', SOFT = '#D6E3ED', DUSK = '#B0A79C'
  var LETTERS = 'אבגדהו'
  var SECOND = '#FFC531'   // הסדרה השנייה בדיאגרמה כפולה

  function r1(n) { return Math.round(n * 10) / 10 }
  function sum(a) { return a.reduce(function (t, n) { return t + n }, 0) }
  function whole(n, a, b) { return Number.isInteger(n) && n >= a && n <= b }
  function range(n) { var out = []; for (var i = 0; i < n; i++) out.push(i); return out }

  /* ---- הלוח: צוברים עליו ציור, וזוכרים איפה כל טקסט כדי לבדוק שהם לא עולים זה על זה ---- */
  function board(w, h) { return { w: w, h: h, s: '', t: [] } }
  function wide(s, size) {
    return size * sum(String(s).split('').map(function (ch) { return /[ .:״׳'וין]/.test(ch) ? .34 : /[שםמטעא]/.test(ch) ? .7 : /[+−×=<>]/.test(ch) ? .64 : .6 }))
  }
  function words(x, y, s, more) { return '<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="middle" dominant-baseline="central"' + (more || '') + '>' + String(s).replace(/</g, '&lt;') + '</text>' }
  function write(c, x, y, s, o) {
    o = o || {}
    var size = o.size || FONT, w = wide(s, size)
    if (o.end) x += o.end * w / 2   // end: 1 = הטקסט מתחיל ב-x והולך ימינה, ‎-1 = שמאלה
    c.s += words(x, y, s, (size !== FONT ? ' font-size="' + size + '"' : '') + (o.fill ? ' fill="' + o.fill + '"' : '') + (/[א-ת]/.test(s) ? ' direction="rtl"' : ''))
    c.t.push({ x: x - w / 2, y: y - size * .4, w: w, h: size * .8, s: String(s) })
  }
  /* ריבוע צהוב עם סימן שאלה או אות */
  function tag(c, x, y, s, w, h) {
    w = w || 30; h = h || 28
    c.s += '<rect x="' + r1(x - w / 2) + '" y="' + r1(y - h / 2) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + Math.min(8, r1(h / 3)) + '" fill="' + ASK + '" stroke="' + ASK_INK + '" stroke-width="2"/>' +
      words(x, y + 1, s, (h < 24 ? ' font-size="' + SMALL + '"' : '') + ' fill="' + ASK_INK + '"')
    c.t.push({ x: x - w / 2, y: y - h / 2, w: w, h: h, s: s })
  }
  function path(d, stroke, width, more) { return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/>' }
  function poly(p, open) { return 'M' + p.map(function (v) { return r1(v[0]) + ' ' + r1(v[1]) }).join('L') + (open ? '' : 'Z') }
  function area(p, fill, stroke, width) { return '<path d="' + poly(p) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linejoin="round"/>' }
  /* גזרה שמסמנת זווית: הקודקוד v והכיוונים אל שתי השוקיים */
  function wedge(v, a, b, r, fill) {
    var s = Math.atan2(a[1] - v[1], a[0] - v[0]), d = Math.atan2(b[1] - v[1], b[0] - v[0]) - s
    d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
    var p = [v]; for (var i = 0; i <= 16; i++) p.push([v[0] + r * Math.cos(s + d * i / 16), v[1] + r * Math.sin(s + d * i / 16)])
    return '<path data-wedge="1" d="' + poly(p) + '" fill="' + fill + '"/>'
  }
  function dot(x, y, r, fill) { return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" fill="' + fill + '"/>' }
  function box(p) {
    var x = p.map(function (v) { return v[0] }), y = p.map(function (v) { return v[1] })
    var a = Math.min.apply(null, x), b = Math.min.apply(null, y)
    return { x: a, y: b, w: Math.max.apply(null, x) - a, h: Math.max.apply(null, y) - b }
  }
  function far(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]) }
  function spin(p, deg) { var a = deg * Math.PI / 180, s = Math.sin(a), k = Math.cos(a); return p.map(function (v) { return [v[0] * k - v[1] * s, v[0] * s + v[1] * k] }) }
  /* טקסט שצלע עוברת דרכו. hw, hh: חצי רוחב וחצי גובה */
  function crossed(t, hw, hh, p, open) {
    return p.some(function (v, j) {
      if (open && j === p.length - 1) return false
      var q = p[(j + 1) % p.length]
      for (var n = 0; n <= 40; n++) if (Math.abs(v[0] + (q[0] - v[0]) * n / 40 - t.x) < hw && Math.abs(v[1] + (q[1] - v[1]) * n / 40 - t.y) < hh) return true
      return false
    })
  }

  /* ---- ישר מספרים ---- */
  function ticks(f) { var out = []; for (var n = f.from; n <= f.to; n += f.step) out.push(n); return out }
  function labels(f) { return f.labels || ticks(f).filter(function (n) { return (f.ask || []).indexOf(n) < 0 }) }
  function hour(n, twelve) { var h = Math.floor(n), m = Math.round((n - h) * 60); return (twelve ? (h + 11) % 12 + 1 : h) + ':' + (m < 10 ? '0' : '') + m }
  function onLine(f, n) { return f.time === 60 ? hour(n / 60) : f.time ? hour(n, f.time === 12) : n }   // time 60: המספרים הם דקות מחצות
  function linePad(c) { return c.w < 200 ? 16 : 30 }
  /* קשתות הקפיצה. נוחתות 9 יחידות מעל y */
  function hops(c, f, x, y) {
    if (f.jumps) range(f.jumps[2]).forEach(function (i) {
      var a = x(f.jumps[0] + i * f.jumps[1]), b = x(f.jumps[0] + (i + 1) * f.jumps[1]), s = b > a ? 1 : -1
      c.s += path('M' + r1(a) + ' ' + (y - 9) + 'Q' + r1((a + b) / 2) + ' ' + (y - 53) + ' ' + r1(b) + ' ' + (y - 9) + 'm' + (-7 * s) + ' -3l' + (7 * s) + ' 3l' + (-1 * s) + ' -8', EDGE, 2.5)
    })
  }
  /* אותו ישר בדמות של הסיפור (look). המקום של כל מספר, השנתות והסימונים זהים; רק מה שמסביב משתנה */
  var LOOKS = {
    /* סרט מדידה: שנתות מהשפה העליונה, מספרים על הסרט. מתחיל בקצה מתכת כשיש 0, וחתוך בזיגזג במקום שבו הוא ממשיך */
    tape: function (c, f, x) {
      var W = c.w, ask = f.ask || [], shown = labels(f), top = f.dots ? 48 : f.jumps ? 32 : 3, end = top + 44, zero = f.from === 0, left = zero ? x(0) - 16 : 7, right = W - 7
      function cut(at, s) { return range(5).map(function (i) { return [at + (i % 2 ? 4 * s : 0), s > 0 ? top + 11 * i : end - 11 * i] }) }
      var edge = cut(right, 1).concat(zero ? [[left, end], [left, top]] : cut(left, -1))
      c.s += area(edge, '#FFD95A', '#FFD95A', 1) + area([[left, top + 40], [W * .4, top + 30], [right, top + 36], [right, end], [left, end]], '#FFC531', '#FFC531', 0)
      if (zero) c.s += area([[left, top], [left + 8, top], [left + 8, end], [left, end]], DUSK, DUSK, 0) + area([[left, top + 24], [left + 8, top + 16], [left + 8, end], [left, end]], '#8F867C', '#8F867C', 0)
      c.s += path(poly(edge), ASK_INK, 1.5)
      ticks(f).forEach(function (n) {
        var q = ask.indexOf(n) >= 0
        c.s += path('M' + r1(x(n)) + ' ' + top + 'v11', INK, 2)
        if (q) tag(c, x(n), top + 28, '?', 28, 26)
        else if (shown.indexOf(n) >= 0) write(c, x(n), top + 28, n)
      })
      ;(f.dots || []).forEach(function (n, i) { c.s += path('M' + r1(x(n)) + ' 34V' + (top - 5), ASK_INK, 2) + dot(x(n), top, 5, ASK_INK); tag(c, x(n), 20, LETTERS[i], 26, 26) })
      hops(c, f, x, top + 7)
      c.h = end + 4
    },
    /* שביל: ליד כל שנתה עומד שלט. שלט בלי מספר ריק, וכשהם צפופים עומד במקומו עמוד קטן. האותיות מתחת, על השביל */
    path: function (c, f, x) {
      var W = c.w, ask = f.ask || [], shown = labels(f), b = f.jumps ? 41 : 14, y = b + 32, gap = x(f.from + f.step) - x(f.from)
      var room = 2 * (gap - boardWidth(f, shown) / 2 - 3), blank = Math.min(24, room, gap - 4)
      c.s += area([[0, y - 14], [W * .3, y - 18], [W * .7, y - 13], [W, y - 17], [W, y + 18], [W * .6, y + 21], [W * .25, y + 17], [0, y + 20]], '#B7E8D7', '#B7E8D7', 0) +
        area([[0, y + 9], [W * .5, y + 13], [W, y + 8], [W, y + 18], [W * .6, y + 21], [W * .25, y + 17], [0, y + 20]], '#58C9AD', '#58C9AD', 0) +
        area([[0, y - 7], [W * .35, y - 8], [W * .75, y - 6], [W, y - 8], [W, y + 10], [W * .65, y + 11], [W * .3, y + 9], [0, y + 11]], '#FFDDB8', '#FFDDB8', 0) +
        area([[0, y + 5], [W * .45, y + 2], [W, y + 5], [W, y + 10], [W * .65, y + 11], [W * .3, y + 9], [0, y + 11]], '#F6C99A', '#F6C99A', 0)
      ticks(f).forEach(function (n) {
        var q = ask.indexOf(n) >= 0, text = shown.indexOf(n) >= 0, board = text ? wide(n, FONT) + 9 : blank
        c.s += '<path data-post="1" d="M' + r1(x(n)) + ' ' + (q || text || blank >= 14 ? b + 12 : y - 18) + 'V' + (y - 4) + '" stroke="#8F867C" stroke-width="3.5" stroke-linecap="round"/>'
        if (q) tag(c, x(n), b, '?', 28, 25)
        else if (text || blank >= 14) c.s += '<rect x="' + r1(x(n) - board / 2) + '" y="' + (b - 12) + '" width="' + r1(board) + '" height="24" rx="4" fill="#FFFFFF" stroke="' + EDGE + '" stroke-width="2"/>'
        if (text) write(c, x(n), b + 1, n)
      })
      ;(f.dots || []).forEach(function (n, i) { c.s += path('M' + r1(x(n)) + ' ' + (y + 7) + 'V' + (y + 24), ASK_INK, 2) + dot(x(n), y + 2, 5, ASK_INK); tag(c, x(n), y + 37, LETTERS[i], 26, 26) })
      hops(c, f, x, b - 5)
      c.h = f.dots ? y + 52 : y + 22
    },
  }
  function boardWidth(f, shown) { return Math.max.apply(null, shown.map(function (n) { return wide(n, FONT) + 9 }).concat(f.ask ? 28 : 0)) }
  var line = {
    fields: ['from', 'to', 'step', 'ask', 'labels', 'dots', 'jumps', 'time', 'look'],
    draw: function (c, f) {
      var W = c.w, pad = linePad(c), ask = f.ask || [], shown = labels(f), up = f.jumps ? 4 : 50, y = up + (f.jumps ? 34 : 0)
      function x(n) { return pad + (n - f.from) / (f.to - f.from) * (W - 2 * pad) }
      if (f.look) return LOOKS[f.look](c, f, x)
      c.s += '<path d="M6 ' + y + 'H' + (W - 6) + 'M12 ' + (y - 5) + 'L6 ' + y + 'l6 5M' + (W - 12) + ' ' + (y - 5) + 'l6 5-6 5" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
      ticks(f).forEach(function (n) {
        var q = ask.indexOf(n) >= 0
        c.s += '<path d="M' + r1(x(n)) + ' ' + (y - 8) + 'v16" stroke="' + (q ? ASK_INK : INK) + '" stroke-width="2" stroke-linecap="round"/>'
        if (q) tag(c, x(n), f.jumps ? y + 26 : 22, '?')
        else if (shown.indexOf(n) >= 0) write(c, x(n), y + 22, onLine(f, n))
      })
      ;(f.dots || []).forEach(function (n, i) { c.s += path('M' + r1(x(n)) + ' 34V' + (y - 5), ASK_INK, 2) + dot(x(n), y, 5, ASK_INK); tag(c, x(n), 20, LETTERS[i], 26, 26) })
      hops(c, f, x, y)
      c.h = y + (f.jumps ? 44 : 36)
    },
    alt: function (f) { return ({ tape: 'סרט מדידה', path: 'שביל עם שלטים' }[f.look] || 'ישר מספרים') + '. מסומנים: ' + labels(f).map(function (n) { return onLine(f, n) }).join(', ') },
    facts: function (f) {
      var o = { from: f.from, to: f.to, step: f.step }
      ;(f.ask || []).forEach(function (n, i) { o['ask' + (i + 1)] = n })
      ;(f.dots || []).forEach(function (n, i) { o['dot' + (i + 1)] = n })
      if (f.jumps) { o.start = f.jumps[0]; o.jump = f.jumps[1]; o.jumps = f.jumps[2]; o.land = f.jumps[0] + f.jumps[1] * f.jumps[2] }
      return o
    },
    problems: function (f, c) {
      var out = [], all = ticks(f), shown = labels(f), ask = f.ask || [], dots = f.dots || [], gap = (c.w - 2 * linePad(c)) / (all.length - 1)
      if (!(f.step > 0) || !(f.to > f.from) || (f.to - f.from) % f.step) return ['הישר לא מתחלק לדילוגים שלמים']
      if (f.look && (!LOOKS[f.look] || f.time)) return ['look הוא tape או path, בלי time']
      if (f.look && c.w < 200) out.push('סרט ושביל לא נכנסים בתשובה מצוירת')
      if (gap < (f.look ? 16 : 9)) out.push('השנתות צפופות: ' + all.length)
      ask.forEach(function (n) { if (all.indexOf(n) < 0) out.push('המספר החסר ' + n + ' לא על שנתה') })
      dots.forEach(function (n) {
        if (n < f.from || n > f.to) out.push('הנקודה ' + n + ' מחוץ לישר')
        if (shown.indexOf(n) >= 0) out.push('הנקודה ' + n + ' יושבת על מספר כתוב')
        else if (all.indexOf(n) < 0) { var part = (n - f.from) % f.step / f.step; if (part < .15 || part > .85) out.push('הנקודה ' + n + ' קרובה מדי לשנתה') }
      })
      shown.forEach(function (n, i) {
        if (all.indexOf(n) < 0) out.push('המספר ' + n + ' לא על שנתה')
        if (ask.indexOf(n) >= 0) out.push('התשובה ' + n + ' כתובה על הישר')
        var m = shown[i + 1]
        if (m != null && (String(onLine(f, n)).length + String(onLine(f, m)).length) / 2 * 9.6 + 3 > gap * Math.abs(m - n) / f.step) out.push('המספרים ' + n + ' ו-' + m + ' צפופים')
      })
      if (f.look === 'path') {   // השלט רחב מהמספר שעליו
        var signs = shown.concat(ask).sort(function (a, b) { return a - b })
        signs.forEach(function (n, i) { var m = signs[i + 1]; if (m != null && (boardWidth({ ask: ask.indexOf(n) >= 0 }, [n]) + boardWidth({ ask: ask.indexOf(m) >= 0 }, [m])) / 2 + 3 > gap * (m - n) / f.step) out.push('השלטים ' + n + ' ו-' + m + ' צפופים') })
      }
      if (f.jumps) {
        var j = f.jumps, end = j[0] + j[1] * j[2]
        if (j.length !== 3 || !whole(j[2], 1, 12) || !j[1]) out.push('jumps הוא [התחלה, גודל הקפיצה, כמה קפיצות]')
        else {
          if (Math.min(j[0], end) < f.from || Math.max(j[0], end) > f.to) out.push('הקפיצות יוצאות מהישר')
          if (all.indexOf(j[0]) < 0 || j[1] % f.step) out.push('הקפיצות לא נוחתות על שנתות')
          if (Math.abs(j[1]) / f.step * gap < 16) out.push('הקפיצות קטנות מדי')
        }
        if (dots.length) out.push('נקודות וקפיצות לא באותו ישר')
      }
      if (shown.length < 2) out.push('פחות משני מספרים על הישר')
      return out
    },
  }

  /* ---- צורות עם אורכים: נקודות ביחידות של השאלה, והאורך שכתוב ליד כל צלע ---- */
  function rectShape(f) {
    var w = f.w, h = f.h, c = f.cut
    if (!c) return { p: [[0, 0], [w, 0], [w, h], [0, h]], n: [w, h, w, h] }
    return { p: [[0, 0], [w - c[0], 0], [w - c[0], c[1]], [w, c[1]], [w, h], [0, h]], n: [w - c[0], c[1], c[0], h - c[1], w, h], inside: 2 }
  }
  /* מצולע שקודקודיו על מעגל: לכל רשימת אורכים אפשרית יש אחד כזה, והוא תמיד קמור */
  var solved = {}   // הפתרון האחרון: אותו מצולע נבדק ומצויר כמה פעמים ברצף
  function polyShape(f) {
    var id = f.sides.join() + '|' + (f.turn || 0)
    if (solved.id !== id) solved = { id: id, shape: polySolve(f) }
    return solved.shape
  }
  function polySolve(f) {
    var s = f.sides, max = Math.max.apply(null, s), big = s.indexOf(max)
    function angle(l, r) { return 2 * Math.asin(Math.min(1, l / (2 * r))) }
    function turn(r) { return s.reduce(function (t, l) { return t + angle(l, r) }, 0) }
    var out = turn(max / 2) < 2 * Math.PI   // מרכז המעגל מחוץ למצולע, מעבר לצלע הארוכה
    function over(r) { return out ? turn(r) - 2 * angle(max, r) : 2 * Math.PI - turn(r) }
    var lo = max / 2, hi = max * 1e4
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (over(mid) < 0) lo = mid; else hi = mid }
    var a = 0, p = s.map(function (l, k) {
      var at = [hi * Math.cos(a), hi * Math.sin(a)]
      a += out && k === big ? 2 * Math.PI - angle(l, hi) : angle(l, hi)
      return at
    })
    // הצלע הארוכה היא הבסיס
    var q = p[(big + 1) % s.length], t = Math.PI - Math.atan2(q[1] - p[big][1], q[0] - p[big][0])
    p = p.map(function (v) { return [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)] })
    return { p: f.turn ? spin(p, f.turn) : p, n: s }
  }
  function sideShape(f) { return f.type === 'rect' ? rectShape(f) : polyShape(f) }
  function silent(f) { return f.bare || f.grid || f.ruler }
  function sideScale(f, W, H) {
    var b = box(sideShape(f).p), half = f.unit ? 34 : 14
    if (f.ruler) return Math.min((W - 48) / b.w, (H - 46) / b.h)
    if (silent(f)) return Math.min((W - 12) / b.w, (H - 12) / b.h)
    return Math.min((W - 4 * half - 16) / b.w, (H - 52) / b.h)
  }
  /* המקום של הצורה ושל האורכים על המסך. half: חצי רוחב של אורך כתוב */
  function layout(f, c) {
    var sh = sideShape(f), b = box(sh.p), quiet = silent(f), half = f.unit ? 34 : 14, top = quiet ? 6 : 26
    var k = c.k || sideScale(f, c.w, c.h), x0 = f.ruler ? (c.w - b.w * k) / 2 + 12 : (c.w - b.w * k) / 2
    var p = sh.p.map(function (v) { return [x0 + (v[0] - b.x) * k, top + (v[1] - b.y) * k] })
    var texts = quiet ? [] : p.map(function (v, i) {
      var q = p[(i + 1) % p.length], l = far(v, q), nx = (q[1] - v[1]) / l, ny = (v[0] - q[0]) / l
      if (sh.inside === i) { nx = -nx; ny = -ny }
      var d = 6 + Math.abs(nx) * half + Math.abs(ny) * 9, x = (v[0] + q[0]) / 2 + nx * d
      if (sh.inside === i) x = Math.min(x, Math.max(v[0], q[0]) - 6 - half)   // אורך שכתוב בתוך הצורה לא נוגע בצלע שלידו
      var ask = (f.hide || []).indexOf(i + 1) >= 0
      return { x: x, y: (v[1] + q[1]) / 2 + ny * d, ask: ask, s: ask ? '?' : sh.n[i] + (f.unit ? ' ' + f.unit : '') }
    })
    return { p: p, texts: texts, half: half, h: top * 2 + b.h * k + (f.ruler ? 34 : 0), n: sh.n, k: k }
  }
  function grid(x, y, w, h, k) {
    var d = '', i
    for (i = 0; i <= w; i++) d += 'M' + r1(x + i * k) + ' ' + r1(y) + 'v' + r1(h * k)
    for (i = 0; i <= h; i++) d += 'M' + r1(x) + ' ' + r1(y + i * k) + 'h' + r1(w * k)
    return '<path d="' + d + '" data-grid="' + r1(k) + '" stroke="' + DUSK + '" stroke-width="1" fill="none"/>'
  }
  /* כתם שמסתיר משבצות שלמות: [טור, שורה, רוחב, גובה], מהפינה השמאלית העליונה */
  function blot(x, y, w, h) {
    var p = [], n = 9
    ;[[x, y, 1, 0, w], [x + w, y, 0, 1, h], [x + w, y + h, -1, 0, w], [x, y + h, 0, -1, h]].forEach(function (s, j) {
      for (var i = 0; i < n; i++) { var out = i ? 1.5 + 2.2 * ((i * 5 + j * 3) % 4) / 3 : 0, t = s[4] * i / n; p.push([s[0] + s[2] * t + s[3] * out, s[1] + s[3] * t - s[2] * out]) }
    })
    return '<path data-blot="1" d="' + poly(p) + '" fill="' + PURPLE_INK + '" stroke="' + PURPLE_INK + '" stroke-width="2" stroke-linejoin="round"/>'
  }
  /* מלבן שקו מחלק לשני מלבנים בשני צבעים. split: אחרי כמה טורים, splitRows: אחרי כמה שורות. על משבצות סופרים, בלי משבצות האורכים כתובים */
  function splitScale(f, W, H) { return f.grid ? Math.min((W - 12) / f.w, (H - 12) / f.h) : Math.min((W - 76) / f.w, (H - 34) / f.h) }
  function halves(c, f) {
    var k = c.k || splitScale(f, c.w, c.h), w = f.w * k, h = f.h * k, x = (c.w - w) / 2, y = f.grid ? 6 : f.split ? 28 : 6, at = (f.split || f.splitRows) * k
    function part(i, x, y, w, h) { c.s += '<path data-part="' + i + '" d="' + poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) + '" fill="' + (i === 1 ? FILL : ASK) + '"/>' }
    if (f.split) { part(1, x, y, at, h); part(2, x + at, y, w - at, h) } else { part(1, x, y, w, at); part(2, x, y + at, w, h - at) }
    if (f.grid) c.s += grid(x, y, f.w, f.h, k)
    c.s += path(poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), EDGE, 3) + path(f.split ? 'M' + r1(x + at) + ' ' + r1(y) + 'v' + r1(h) : 'M' + r1(x) + ' ' + r1(y + at) + 'h' + r1(w), MARK, 4)
    if (!f.grid) {
      if (f.split) { write(c, x + at / 2, y - 14, f.split); write(c, x + (at + w) / 2, y - 14, f.w - f.split); write(c, x - 18, y + h / 2, f.h) }
      else { write(c, x - 18, y + at / 2, f.splitRows); write(c, x - 18, y + (at + h) / 2, f.h - f.splitRows); write(c, x + w / 2, y + h + 14, f.w) }
    }
    c.h = f.grid ? h + 12 : h + 34
  }
  var sided = {
    draw: function (c, f) {
      if (f.split || f.splitRows) return halves(c, f)
      var o = layout(f, c), b = box(o.p)
      c.h = o.h
      c.s += '<path d="' + poly(o.p) + '" fill="' + FILL + '" stroke="' + EDGE + '" stroke-width="3" stroke-linejoin="round"/>'
      if (f.grid) c.s += grid(b.x, b.y, f.w, f.h, o.k) + path(poly(o.p), EDGE, 3)
      if (f.cover) c.s += blot(b.x + f.cover[0] * o.k, b.y + f.cover[1] * o.k, f.cover[2] * o.k, f.cover[3] * o.k)
      if (f.ruler) { strip(c, b.x, b.y + b.h + 5, 0, f.w, o.k); strip(c, b.x - 5, b.y + b.h, 0, f.h, o.k, true) }
      o.texts.forEach(function (t) {
        if (t.ask) return tag(c, t.x, t.y, '?', 24, 22)
        c.s += words(t.x, t.y, t.s, ' direction="rtl"')
        c.t.push({ x: t.x - o.half + 2, y: t.y - 7, w: 2 * o.half - 4, h: 14, s: t.s })
      })
    },
    alt: function (f) {
      var n = sideShape(f).n
      return 'צורה עם ' + n.length + ' צלעות' + (silent(f) ? '' : '. האורכים: ' + n.map(function (v, i) { return (f.hide || []).indexOf(i + 1) >= 0 ? '?' : v }).join(', '))
    },
    facts: function (f) {
      var sh = sideShape(f), o = polygonFacts(sh.p)
      o.p = sum(sh.n)
      if (f.type === 'rect' && !f.cut) o.total = f.w * f.h
      if (f.cover) { o.hidden = f.cover[2] * f.cover[3]; o.shown = o.total - o.hidden }
      if (f.split || f.splitRows) { o.part1 = f.split ? f.split * f.h : f.splitRows * f.w; o.part2 = o.total - o.part1 }
      sh.n.forEach(function (n, i) { o['side' + (i + 1)] = n })
      ;(f.hide || []).forEach(function (n, i) { o['ask' + (i + 1)] = sh.n[n - 1] })
      return o
    },
    scale: function (f, W, H) { return f.split || f.splitRows ? splitScale(f, W, H) : sideScale(f, W, H) },
    problems: function (f, c) {
      var nums = f.type === 'rect' ? [f.w, f.h].concat(f.cut || []) : f.sides || [], out = []
      if (!nums.length || nums.some(function (n) { return !(n > 0) })) return ['אורך צלע שאינו חיובי']
      if (nums.some(function (n) { return !Number.isInteger(n) })) out.push('אורך צלע שאינו מספר שלם')
      if (f.cut && (f.cut[0] >= f.w || f.cut[1] >= f.h)) return ['הפינה החתוכה גדולה מהצורה']
      if (f.sides) {
        var max = Math.max.apply(null, f.sides)
        if (f.sides.length < 3 || 2 * max >= sum(f.sides)) return ['אין מצולע עם האורכים ' + f.sides.join(', ')]
      }
      if (f.split || f.splitRows) {
        if (f.split && f.splitRows || f.cut || f.hide || f.cover || f.ruler || f.bare) return ['split או splitRows, ואפשר רק grid לידם']
        if (!whole(f.split || f.splitRows, 1, (f.split ? f.w : f.h) - 1)) return ['הקו צריך לעבור בתוך המלבן']
        var sk = c.k || splitScale(f, c.w, c.h), small = f.split ? Math.min(f.split, f.w - f.split) : Math.min(f.splitRows, f.h - f.splitRows)
        if (Math.min(f.w, f.h) / Math.max(f.w, f.h) < .2) out.push('הצורה שטוחה מדי')
        return out.concat(f.grid ? sk < 9 ? ['המשבצות קטנות מדי'] : [] : small * sk < 14 ? ['חלק צר מדי'] : [])
      }
      if (f.cover) {
        var v = f.cover
        if (!f.grid || f.cut) return ['cover רק על מלבן עם grid']
        if (v.length !== 4 || !whole(v[0], 0, f.w) || !whole(v[1], 0, f.h) || !whole(v[2], 1, f.w - v[0]) || !whole(v[3], 1, f.h - v[1])) return ['cover הוא [טור, שורה, רוחב, גובה] בתוך המלבן']
        if (v[2] >= f.w || v[3] >= f.h) return ['הכתם צריך להשאיר שורה וטור שלמים']
      }
      if (f.ruler && f.cut) return ['ruler רק למלבן בלי פינה חתוכה']
      var o = layout(f, c), b = box(o.p), n = o.n.length
      if (!(o.k > 0)) return ['אין מקום לאורכים']
      if (Math.min(b.w, b.h) / Math.max(b.w, b.h) < .2) out.push('הצורה שטוחה מדי')
      if (f.grid && o.k < 9) out.push('המשבצות קטנות מדי')
      if ((f.hide || []).some(function (i) { return !whole(i, 1, n) })) out.push('hide הוא מספר של צלע, מ-1 עד ' + n)
      if (f.hide && silent(f)) out.push('אין אורכים כתובים, ולכן אין מה להסתיר')
      if (o.texts.some(function (t, i) {
        var hw = t.ask ? 12 : o.half - 2, hh = t.ask ? 11 : 7
        return crossed(t, hw, hh, o.p) || o.texts.some(function (u, j) { return j > i && Math.abs(t.x - u.x) < 2 * hw && Math.abs(t.y - u.y) < 2 * hh })
      })) out.push('האורכים הכתובים צפופים')
      if (silent(f)) almost(sideShape(f).p, out)
      sides(f).forEach(function (s) { if (Math.abs(s.drawn - s.label) > .01) out.push('צלע שכתוב לידה ' + s.label + ' צוירה באורך ' + r1(s.drawn)) })
      return out
    },
  }
  function sides(f) {
    var sh = sideShape(f)
    return sh.p.map(function (v, i) { return { label: sh.n[i], drawn: far(v, sh.p[(i + 1) % sh.p.length]) } })
  }

  /* ---- תכונות של מצולע לפי הקודקודים ---- */
  function lengths(p) { return p.map(function (v, i) { return far(v, p[(i + 1) % p.length]) }) }
  function angles(p) {
    return p.map(function (v, i) {
      var a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]
      return Math.acos(((a[0] - v[0]) * (b[0] - v[0]) + (a[1] - v[1]) * (b[1] - v[1])) / far(v, a) / far(v, b)) * 180 / Math.PI
    })
  }
  function angleKind(a) { return Math.abs(a - 90) < 1e-4 ? 2 : a < 90 ? 1 : a < 180 ? 3 : 4 }   // 1 חדה, 2 ישרה, 3 קהה, 4 שטוחה
  function alike(a, b) { return Math.abs(a - b) < 1e-6 * Math.max(a, b, 1) }
  function place(p, i) {   // 1 = הקודקוד הראשון, 1.5 = אמצע הצלע שאחריו
    var a = p[(Math.floor(i) - 1) % p.length], b = p[Math.floor(i) % p.length]
    return i % 1 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a
  }
  function mirrored(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, size = Math.max(box(p).w, box(p).h)
    return p.every(function (v) {
      var t = ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / l, m = [2 * (a[0] + t * dx) - v[0], 2 * (a[1] + t * dy) - v[1]]
      return p.some(function (u) { return far(u, m) < size * 1e-6 })
    })
  }
  function polygonFacts(p) {
    var l = lengths(p), o = { sides: p.length, corners: p.length }
    o.equal = Math.max.apply(null, l.map(function (a) { return l.filter(function (b) { return alike(a, b) }).length }))
    if (o.equal === 1) o.equal = 0
    o.right = angles(p).filter(function (a) { return Math.abs(a - 90) < 1e-4 }).length
    o.folds = 0
    for (var i = 1; i <= p.length; i += .5) for (var j = i + .5; j < p.length + 1; j += .5) if (far(place(p, i), place(p, j)) > 1e-9 && mirrored(p, place(p, i), place(p, j)) && Math.abs(j - i - p.length / 2) < .26) o.folds++
    return o
  }
  /* מה שהעין לא יכולה להכריע בו */
  function almost(p, out) {
    var l = lengths(p)
    if (l.some(function (a) { return l.some(function (b) { return !alike(a, b) && Math.min(a, b) / Math.max(a, b) > .9 }) })) out.push('צלעות כמעט שוות: בעין אי אפשר להכריע')
    if (angles(p).some(function (a) { return Math.abs(a - 90) > 1e-4 && Math.abs(a - 90) < 9 })) out.push('זווית כמעט ישרה: בעין אי אפשר להכריע')
  }

  /* ---- צורות בלי אורכים ---- */
  function regular(n) { return range(n).map(function (i) { var a = (i * 2 - 1) * Math.PI / n + Math.PI / 2; return [Math.cos(a), Math.sin(a)] }) }
  var KINDS = {
    square: [[0, 0], [1, 0], [1, 1], [0, 1]], rect: [[0, 0], [1.8, 0], [1.8, 1], [0, 1]],
    'tri-equal': regular(3), 'tri-iso': [[0, 3], [1, 0], [2, 3]], 'tri-scalene': [[0, 2.09], [2.155, 0], [5.8, 2.09]],
    'tri-right': [[0, 0], [0, 3], [4.6, 3]], 'tri-right-iso': [[0, 0], [0, 1], [1, 1]],
    parallelogram: [[1, 0], [4, 0], [3, 2], [0, 2]], rhombus: [[1, 0], [2, 1.7], [1, 3.4], [0, 1.7]], trapezoid: [[1, 0], [3, 0], [4, 2], [0, 2]],
    kite: [[1, 0], [2, 1], [1, 3], [0, 1]], quad: [[0, .8], [2, 0], [4.4, 2.6], [.4, 2.6]], arrow: [[0, 0], [2, 1.2], [0, 2.4], [.7, 1.2]],
    pentagon: regular(5), hexagon: regular(6), octagon: regular(8),
  }
  var ROUND = {   // לא מצולעים
    circle: { b: [2, 2], d: function (x, y, k) { return 'M' + r1(x) + ' ' + r1(y + k) + 'a' + r1(k) + ' ' + r1(k) + ' 0 1 1 ' + r1(2 * k) + ' 0a' + r1(k) + ' ' + r1(k) + ' 0 1 1 ' + r1(-2 * k) + ' 0Z' } },
    oval: { b: [3, 2], d: function (x, y, k) { return 'M' + r1(x) + ' ' + r1(y + k) + 'a' + r1(1.5 * k) + ' ' + r1(k) + ' 0 1 1 ' + r1(3 * k) + ' 0a' + r1(1.5 * k) + ' ' + r1(k) + ' 0 1 1 ' + r1(-3 * k) + ' 0Z' } },
    'half-circle': { b: [2, 1], d: function (x, y, k) { return 'M' + r1(x) + ' ' + r1(y + k) + 'a' + r1(k) + ' ' + r1(k) + ' 0 0 1 ' + r1(2 * k) + ' 0Z' } },
    curvy: { b: [2, 2], d: function (x, y, k) { return 'M' + r1(x) + ' ' + r1(y + 2 * k) + 'L' + r1(x + k) + ' ' + r1(y) + 'Q' + r1(x + 2.4 * k) + ' ' + r1(y + .6 * k) + ' ' + r1(x + 2 * k) + ' ' + r1(y + 2 * k) + 'Z' } },
    open: { b: [2, 2], open: 1, d: function (x, y, k) { return 'M' + r1(x + 1.2 * k) + ' ' + r1(y + 2 * k) + 'H' + r1(x) + 'L' + r1(x + k) + ' ' + r1(y) + 'L' + r1(x + 2 * k) + ' ' + r1(y + 2 * k) } },
  }
  function plain(f) {
    var p = f.points ? range(f.points.length / 2).map(function (i) { return [f.points[2 * i], f.points[2 * i + 1]] }) : KINDS[f.kind]
    return p && f.turn ? spin(p, f.turn) : p
  }
  function split(p, a, b) {
    function walk(from, to) {
      var out = [place(p, from)], i = Math.floor(from) + 1, end = to > from ? to : to + p.length
      for (; i < end; i++) out.push(p[(i - 1) % p.length])
      return out.concat([place(p, to)])
    }
    return [walk(a, b), walk(b, a)]
  }
  var shape = {
    fields: ['kind', 'points', 'turn', 'cut', 'fold', 'part', 'angle'],
    draw: function (c, f) {
      var round = ROUND[f.kind], pad = 8
      if (round) {
        var kr = Math.min((c.w - 2 * pad) / round.b[0], (c.h - 2 * pad) / round.b[1])
        c.h = round.b[1] * kr + 2 * pad
        c.s += '<path d="' + round.d((c.w - round.b[0] * kr) / 2, pad, kr) + '" fill="' + (round.open ? 'none' : FILL) + '" stroke="' + EDGE + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'
        return
      }
      var p = plain(f), b = box(p), k = c.k || shape.scale(f, c.w, c.h), x0 = (c.w - b.w * k) / 2
      p = p.map(function (v) { return [x0 + (v[0] - b.x) * k, pad + (v[1] - b.y) * k] })
      c.h = b.h * k + 2 * pad
      if (f.angle) {   // הזווית מסומנת בגזרה צהובה, והמסגרת מעליה
        var va = p[f.angle - 1], vb = p[(f.angle + p.length - 2) % p.length], vc = p[f.angle % p.length]
        c.s += area(p, FILL, FILL, 0) + wedge(va, vb, vc, Math.min(far(va, vb), far(va, vc), 64) * .42, '#FFD95A') + '<path d="' + poly(p) + '" fill="none" stroke="' + EDGE + '" stroke-width="3" stroke-linejoin="round"/>'
      } else c.s += area(p, FILL, EDGE, 3)
      if (f.cut) c.s += path(poly([place(p, f.cut[0]), place(p, f.cut[1])], true), MARK, 3.5)
      if (f.fold) {
        var a = place(p, f.fold[0]), z = place(p, f.fold[1]), l = far(a, z), ex = (z[0] - a[0]) / l * 6, ey = (z[1] - a[1]) / l * 6
        c.s += path(poly([[a[0] - ex, a[1] - ey], [z[0] + ex, z[1] + ey]], true), MARK, 3, ' stroke-dasharray="7 6"')
      }
      if (f.part === 'side') c.s += path(poly([p[0], p[1]], true), MARK, 7)
      if (f.part === 'corner') c.s += dot(p[0][0], p[0][1], 7, MARK)
    },
    alt: function () { return 'צורה' },
    facts: function (f) {
      if (!plain(f)) return { polygon: 0 }
      var p = plain(f), o = polygonFacts(p)
      o.polygon = 1
      angles(p).forEach(function (a) { var k = angleKind(a); o.acute = (o.acute || 0) + (k === 1); o.obtuse = (o.obtuse || 0) + (k === 3) })
      if (f.angle) o.angle1 = angleKind(angles(p)[f.angle - 1])   // 1 חדה, 2 ישרה, 3 קהה
      if (f.cut) split(p, f.cut[0], f.cut[1]).forEach(function (q, i) { var g = polygonFacts(q); o['piece' + (i + 1)] = q.length; o['right' + (i + 1)] = g.right })
      if (f.fold) o.mirror = +mirrored(p, place(p, f.fold[0]), place(p, f.fold[1]))
      return o
    },
    scale: function (f, W, H) { if (ROUND[f.kind]) return 1e9; var b = box(plain(f)); return Math.min((W - 16) / b.w, (H - 16) / b.h) },
    shares: function (f) { return !!f.points },   // נקודות על אותה רשת: אותו קנה מידה בכל השורה
    problems: function (f, c) {
      var out = []
      if (f.points ? f.points.length < 6 || f.points.length % 2 : !KINDS[f.kind] && !ROUND[f.kind]) return ['אין צורה כזו: ' + (f.kind || 'points צריך לפחות 3 זוגות')]
      if (ROUND[f.kind]) return f.cut || f.fold || f.part || f.angle ? ['cut, fold, part ו-angle רק במצולע'] : []
      var p = plain(f), n = p.length, b = box(p)
      function side(o, a, v) { return Math.sign((a[0] - o[0]) * (v[1] - o[1]) - (a[1] - o[1]) * (v[0] - o[0])) }
      p.forEach(function (a, i) {
        var a2 = p[(i + 1) % n]
        if (!side(a, a2, p[(i + 2) % n])) out.push('שלושה קודקודים על קו אחד')
        for (var j = i + 2; j < n; j++) if ((j + 1) % n !== i) { var q = p[j], q2 = p[(j + 1) % n]; if (side(a, a2, q) !== side(a, a2, q2) && side(q, q2, a) !== side(q, q2, a2)) out.push('הצלעות חוצות זו את זו') }
      })
      if (Math.min(b.w, b.h) / Math.max(b.w, b.h) < .2) out.push('הצורה שטוחה מדי')
      ;['cut', 'fold'].forEach(function (key) {
        var v = f[key]
        if (v && (v.length !== 2 || v[0] >= v[1] || v.some(function (i) { return !(i >= 1 && i < n + 1) || i * 2 % 1 }) || (v[1] - v[0] <= 1 && Math.floor(v[0]) === Math.ceil(v[1]) - 1))) out.push(key + ' הוא שני מקומות על ההיקף, מהקטן לגדול, שלא על אותה צלע')
      })
      if (f.part && ['side', 'corner'].indexOf(f.part) < 0) out.push('part הוא side או corner')
      if (f.angle && !whole(f.angle, 1, n)) out.push('angle הוא מספר של קודקוד')
      if (Math.min.apply(null, lengths(p)) * (c.k || shape.scale(f, c.w, c.h)) < 9) out.push('צלע קצרה מדי')
      if (!out.length) almost(p, out)
      return out
    },
  }

  /* ---- זווית ----
   * arms (רשות): אורך כל שוק, 0.4 עד 1. part: corner או side מסומן. arc: הפתיחה צבועה. kind: curve או gap, קווים שאינם זווית */
  var angle = {
    fields: ['deg', 'turn', 'note', 'arms', 'part', 'arc', 'kind'],
    draw: function (c, f) {
      var arms = f.arms || [1, 1], gap = f.kind === 'gap' ? .34 : 0
      var t = -(f.turn || 0), p = spin([[arms[0], 0], [0, 0], spin([[arms[1], 0]], -f.deg)[0]], t), n = spin([[0, 0], [.42, 0], [.42, -.42], [0, -.42]], t)
      var bend = spin(spin([[arms[1] * .55, arms[1] * .5]], -f.deg), t)[0], extra = f.note ? n : f.kind === 'curve' ? [bend] : f.arc || f.deg === 180 ? spin(range(9).map(function (i) { return spin([[.3, 0]], -f.deg * i / 8)[0] }), t) : []
      var b = box(p.concat(extra)), l = Math.min((c.w - 16) / b.w, (c.h - 16) / b.h, Math.min(c.w, c.h) * .8)
      function big(v) { return [v[0] * l, v[1] * l] }
      p = p.map(big); n = n.map(big); extra = extra.map(big); b = box(p.concat(extra))
      var x = (c.w - b.w) / 2 - b.x, y = 8 - b.y
      function at(v) { return [v[0] + x, v[1] + y] }
      if (f.note) c.s += area(n.map(at), ASK, ASK_INK, 1.5)
      if (f.arc) c.s += wedge(at(p[1]), at(p[0]), at(p[2]), l * .3, '#FFD95A')
      if (f.kind === 'curve') { var q = p.map(at), m = at(big(bend)); c.s += path('M' + r1(q[0][0]) + ' ' + r1(q[0][1]) + 'L' + r1(q[1][0]) + ' ' + r1(q[1][1]) + 'Q' + r1(m[0]) + ' ' + r1(m[1]) + ' ' + r1(q[2][0]) + ' ' + r1(q[2][1]), EDGE, 4) }
      else if (gap) c.s += path([p[0], p[2]].map(function (v) { return poly([at([v[0] * gap, v[1] * gap]), at(v)], true) }).join(''), EDGE, 4)
      else c.s += path(poly(p.map(at), true), EDGE, 4)
      if (f.part === 'side') c.s += path(poly([at(p[0]), at(p[1])], true), MARK, 7)
      if (f.part === 'corner' || f.deg === 180) { var v = at(p[1]); c.s += dot(v[0], v[1], f.part === 'corner' ? 7 : 5, f.part === 'corner' ? MARK : EDGE) }
      c.h = b.h + 16
    },
    alt: function () { return 'זווית' },
    facts: function (f) { var k = angleKind(f.deg); return { deg: f.deg, right: +(f.deg === 90), angle: +!f.kind, size: k } },   // size: 1 חדה, 2 ישרה, 3 קהה, 4 שטוחה
    problems: function (f) {
      if (!whole(f.deg, 25, 155) && f.deg !== 180) return ['זווית בין 25 ל-155, או 180']
      if (f.kind && ['curve', 'gap'].indexOf(f.kind) < 0) return ['kind הוא curve או gap']
      if (f.arms && (f.arms.length !== 2 || f.arms.some(function (n) { return !(n >= .4 && n <= 1) }))) return ['arms: אורך לכל שוק, בין 0.4 ל-1']
      if (f.part && ['side', 'corner'].indexOf(f.part) < 0) return ['part הוא side או corner']
      if (f.note && f.deg === 180 || f.kind && (f.note || f.arc || f.part || f.deg === 180)) return ['note, arc ו-part רק בזווית, ו-note לא בשטוחה']
      return f.deg !== 90 && Math.abs(f.deg - 90) < 15 ? ['זווית כמעט ישרה: בעין אי אפשר להכריע'] : []
    },
  }

  /* ---- קו שבור ---- */
  function bends(f) { return f.dirs || f.sides.map(function (_n, i) { return f.grid ? [0, 90, 0, -90][i % 4] : i % 2 ? -40 : 35 }) }
  function trail(f) {
    var at = [0, 0]
    return [at].concat(f.sides.map(function (n, i) { var a = bends(f)[i] * Math.PI / 180; return at = [at[0] + n * Math.cos(a), at[1] - n * Math.sin(a)] }))
  }
  var broken = {
    fields: ['sides', 'dirs', 'hide', 'grid', 'bare'],
    lay: function (f, c) {
      var p = trail(f), b = box(p), quiet = f.grid || f.bare, px = quiet ? 12 : f.unit ? 40 : 24, py = quiet ? 10 : 30
      var w = b.w || 1, h = b.h, k = c.k || broken.scale(f, c.w, c.h), x0 = (c.w - w * k) / 2
      p = p.map(function (v) { return [x0 + (v[0] - b.x) * k, py + (v[1] - b.y) * k] })
      var half = f.unit ? 32 : 12
      return { p: p, k: k, h: h * k + 2 * py, half: half, px: px, b: b, texts: quiet ? [] : f.sides.map(function (n, i) {
        var v = p[i], q = p[i + 1], l = far(v, q), nx = (q[1] - v[1]) / l, ny = (v[0] - q[0]) / l
        // מחוץ לפינה: בצד שהקו לא מתכופף אליו
        var t = p[i + 2] || p[i - 1], inward = t ? (t[0] - v[0]) * nx + (t[1] - v[1]) * ny : -1
        if (inward > .01) { nx = -nx; ny = -ny }
        var d = 7 + Math.abs(nx) * half + Math.abs(ny) * 8, ask = (f.hide || []).indexOf(i + 1) >= 0
        return { x: (v[0] + q[0]) / 2 + nx * d, y: (v[1] + q[1]) / 2 + ny * d, ask: ask, s: ask ? '?' : n + (f.unit ? ' ' + f.unit : '') }
      }) }
    },
    draw: function (c, f) {
      var o = broken.lay(f, c), b = box(o.p)
      c.h = o.h
      if (f.grid) {   // הרשת מתחילה משבצת אחת לפני הקו
        var left = Math.floor((b.x - 2) / o.k), right = Math.floor((c.w - b.x - b.w - 2) / o.k)
        c.s += grid(b.x - left * o.k, b.y, Math.round(b.w / o.k) + left + right, Math.round(b.h / o.k), o.k)
      }
      c.s += path(poly(o.p, true), EDGE, 4)
      o.p.forEach(function (v) { c.s += dot(v[0], v[1], 4.5, EDGE) })
      o.texts.forEach(function (t) { if (t.ask) tag(c, t.x, t.y, '?', 24, 22); else write(c, t.x, t.y, t.s) })
    },
    alt: function (f) { return 'קו שבור מ-' + f.sides.length + ' קטעים' + (f.grid || f.bare ? '' : ': ' + f.sides.map(function (n, i) { return (f.hide || []).indexOf(i + 1) >= 0 ? '?' : n }).join(', ')) },
    facts: function (f) {
      var o = { parts: f.sides.length, total: sum(f.sides) }
      f.sides.forEach(function (n, i) { o['side' + (i + 1)] = n })
      ;(f.hide || []).forEach(function (n, i) { o['ask' + (i + 1)] = f.sides[n - 1] })
      return o
    },
    scale: function (f, W, H) {
      var b = box(trail(f)), quiet = f.grid || f.bare
      return Math.min((W - 2 * (quiet ? 12 : f.unit ? 40 : 24)) / (b.w || 1), b.h ? (H - 2 * (quiet ? 10 : 30)) / b.h : 1e9)
    },
    problems: function (f, c) {
      if (!f.sides || f.sides.length < 2 || f.sides.some(function (n) { return !whole(n, 1, 1000) })) return ['קו שבור צריך לפחות שני קטעים באורך שלם']
      if (bends(f).length !== f.sides.length) return ['dirs צריך כיוון לכל קטע']
      var out = [], o = broken.lay(f, c), p = o.p
      if (!(o.k > 0)) return ['אין מקום לאורכים']
      bends(f).forEach(function (d, i, all) { if (i && Math.abs(((d - all[i - 1]) % 360 + 540) % 360 - 180) < 20) out.push('שני קטעים כמעט על קו אחד') })
      if (f.grid && bends(f).some(function (d) { return d % 90 })) out.push('על משבצות הכיוונים הם 0, 90, 180 ו-270')
      if (f.grid && o.k < 9) out.push('המשבצות קטנות מדי')
      if (Math.min.apply(null, f.sides) * o.k < 14) out.push('קטע קצר מדי')
      for (var i = 0; i < p.length - 1; i++) for (var j = i + 2; j < p.length - 1; j++) for (var n = 0; n <= 20; n++) for (var m = 0; m <= 20; m++)
        if (Math.hypot(p[i][0] + (p[i + 1][0] - p[i][0]) * n / 20 - p[j][0] - (p[j + 1][0] - p[j][0]) * m / 20, p[i][1] + (p[i + 1][1] - p[i][1]) * n / 20 - p[j][1] - (p[j + 1][1] - p[j][1]) * m / 20) < 8) { out.push('הקו חוצה את עצמו'); n = m = 21; j = i = p.length }
      if (o.texts.some(function (t) { return crossed(t, t.ask ? 12 : wide(t.s, FONT) / 2, t.ask ? 11 : 7, p, true) })) out.push('האורכים הכתובים צפופים')
      if ((f.hide || []).some(function (i) { return !whole(i, 1, f.sides.length) })) out.push('hide הוא מספר של קטע')
      return out
    },
  }

  /* ---- סרגל ---- */
  /* פס של סרגל שהמספר from שלו ב-(x, y). up: סרגל עומד, שהולך למעלה */
  function strip(c, x, y, from, to, k, up) {
    var n = to - from, len = n * k
    c.s += '<rect x="' + r1(up ? x - 24 : x - 6) + '" y="' + r1(up ? y - len - 6 : y) + '" width="' + r1(up ? 24 : len + 12) + '" height="' + r1(up ? len + 12 : 26) + '" rx="3" fill="' + CREAM + '" stroke="' + DUSK + '" stroke-width="1.5"/>'
    var d = ''
    for (var i = 0; i <= 2 * n; i++) { var at = i * k / 2, l = i % 2 ? 4 : 8; d += up ? 'M' + r1(x) + ' ' + r1(y - at) + 'h' + -l : 'M' + r1(x + at) + ' ' + r1(y) + 'v' + l }
    c.s += '<path d="' + d + '" data-ruler="' + r1(k) + '" stroke="' + INK + '" stroke-width="1.5" fill="none"/>'
    for (i = 0; i <= n; i++) write(c, up ? x - 15 : x + i * k, up ? y - i * k : y + 17, from + i, { size: SMALL })
  }
  function segs(f) { return range((f.segs || []).length / 2).map(function (i) { return [f.segs[2 * i], f.segs[2 * i + 1]] }) }
  var ruler = {
    fields: ['from', 'to', 'segs', 'bare'],
    scale: function (f, W) { return (W - (segs(f).length > 1 ? 52 : 24)) / (f.to - f.from) },
    draw: function (c, f) {
      var list = segs(f), many = list.length > 1, k = c.k || ruler.scale(f, c.w), x0 = many ? 34 : (c.w - (f.to - f.from) * k) / 2, y0 = 16, gap = 26, base = y0 + (list.length - 1) * gap + 22
      function x(n) { return x0 + (n - f.from) * k }
      if (!f.bare) list.forEach(function (v, i) { c.s += path('M' + r1(x(v[0])) + ' ' + (y0 + i * gap) + 'V' + base + 'M' + r1(x(v[1])) + ' ' + (y0 + i * gap) + 'V' + base, DUSK, 1.5, ' stroke-dasharray="3 4"') })
      list.forEach(function (v, i) {
        var y = y0 + i * gap
        c.s += '<path d="M' + r1(x(v[0])) + ' ' + y + 'H' + r1(x(v[1])) + '" data-seg="' + (i + 1) + '" stroke="' + EDGE + '" stroke-width="4"/>' + dot(x(v[0]), y, 4.5, EDGE) + dot(x(v[1]), y, 4.5, EDGE)
        if (many) write(c, 12, y, LETTERS[i])
      })
      if (!f.bare) strip(c, x0, base, f.from, f.to, k)
      c.h = f.bare ? base - 6 : base + 32
    },
    alt: function (f) { return (f.segs.length > 2 ? f.segs.length / 2 + ' קטעים' : 'קטע') + (f.bare ? '' : ' וסרגל מ-' + f.from + ' עד ' + f.to) },
    facts: function (f) { var o = {}; segs(f).forEach(function (v, i) { o['start' + (i + 1)] = v[0]; o['end' + (i + 1)] = v[1]; o['len' + (i + 1)] = Math.round((v[1] - v[0]) * 100) / 100 }); return o },
    problems: function (f) {
      var out = [], list = segs(f)
      if (!whole(f.from, 0, 1000) || !whole(f.to, f.from + 1, 1000)) return ['הסרגל צריך from ו-to שלמים']
      if (!list.length || f.segs.length % 2 || list.length > 4) return ['segs הוא זוגות של התחלה וסוף, עד 4 קטעים']
      list.forEach(function (v) {
        if (!(v[1] > v[0])) out.push('קטע בלי אורך')
        if (v[0] < f.from || v[1] > f.to) out.push('הקטע יוצא מהסרגל')
        v.forEach(function (n) { var part = n % 1; if (part && (part < .2 || part > .8)) out.push('קצה הקטע קרוב מדי לשנתה: ' + r1(n)) })
      })
      if (f.bare) list.forEach(function (v, i) { list.slice(i + 1).forEach(function (u) { var a = v[1] - v[0], b = u[1] - u[0]; if (a !== b && Math.min(a, b) / Math.max(a, b) > .88) out.push('שני קטעים כמעט באותו אורך') }) })
      return out
    },
  }

  /* ---- בדידי עשר: לוח של מאה, עמודה של עשר וקובייה של אחת, באותו קנה מידה ---- */
  function blockPlan(f, W, H, k) {
    var h = f.hundreds || 0, t = f.tens || 0, o = f.ones || 0, best = { u: 0 }, g = W < 200 ? 3 : 5, part = W < 200 ? 8 : 16
    ;[1, 2, 3, 4, 5].forEach(function (a) {
      ;[5, 10].forEach(function (b) {
        ;[2, 3, 5].forEach(function (d) {
          var ca = Math.min(a, h), ra = Math.ceil(h / a), cb = Math.min(b, t), rb = Math.ceil(t / b), cd = Math.min(d, o), rd = Math.ceil(o / d)
          var parts = (h > 0) + (t > 0) + (o > 0), gaps = (Math.max(0, ca - 1) + Math.max(0, cb - 1) + Math.max(0, cd - 1)) * g + (parts - 1) * part
          var u = Math.min((W - 8 - gaps) / (10 * ca + cb + cd), (H - 8 - g * (Math.max(ra, rb, 1) - 1)) / (10 * Math.max(ra, rb)), rd ? (H - 8 - g * (rd - 1)) / rd : 1e9, k || 13)
          if (u > best.u + .01) best = { u: u, g: g, part: part, a: a, b: b, d: d, w: (10 * ca + cb + cd) * u + gaps, h: Math.max(10 * ra * u + g * (ra - 1), 10 * rb * u + g * (rb - 1), rd * u + g * (rd - 1)) }
        })
      })
    })
    return best
  }
  var blocks = {
    fields: ['hundreds', 'tens', 'ones'],
    scale: function (f, W, H) { return blockPlan(f, W, H).u },
    draw: function (c, f) {
      var m = blockPlan(f, c.w, c.h, c.k), u = m.u, x = (c.w - m.w) / 2, y = 4
      function block(x, y, w, h, kind, fill, ink) {
        var d = 'M' + r1(x) + ' ' + r1(y) + 'h' + r1(w * u) + 'v' + r1(h * u) + 'h' + r1(-w * u) + 'Z', i
        for (i = 1; i < w; i++) d += 'M' + r1(x + i * u) + ' ' + r1(y) + 'v' + r1(h * u)
        for (i = 1; i < h; i++) d += 'M' + r1(x) + ' ' + r1(y + i * u) + 'h' + r1(w * u)
        c.s += '<path data-block="' + kind + '" d="' + d + '" fill="' + fill + '" stroke="' + ink + '" stroke-width="' + (u < 7 ? .8 : 1.2) + '"/>'
      }
      ;[[f.hundreds || 0, m.a, 10, 10, 100, FILL, EDGE], [f.tens || 0, m.b, 1, 10, 10, GREEN, GREEN_INK], [f.ones || 0, m.d, 1, 1, 1, ASK, ASK_INK]].forEach(function (g) {
        if (!g[0]) return
        range(g[0]).forEach(function (i) { block(x + (i % g[1]) * (g[2] * u + m.g), y + Math.floor(i / g[1]) * (g[3] * u + m.g), g[2], g[3], g[4], g[5], g[6]) })
        var n = Math.min(g[0], g[1])
        x += n * g[2] * u + (n - 1) * m.g + m.part
      })
      c.h = m.h + 8
    },
    alt: function (f) { return 'בדידים. לוחות של מאה: ' + (f.hundreds || 0) + ', עמודות של עשר: ' + (f.tens || 0) + ', קוביות של אחת: ' + (f.ones || 0) },
    facts: function (f) { var h = f.hundreds || 0, t = f.tens || 0, o = f.ones || 0; return { hundreds: h, tens: t, ones: o, n: 100 * h + 10 * t + o } },
    problems: function (f, c) {
      if (!whole(f.hundreds || 0, 0, 10) || !whole(f.tens || 0, 0, 20) || !whole(f.ones || 0, 0, 20) || !(f.hundreds || f.tens || f.ones)) return ['עד 10 מאות, 20 עשרות ו-20 יחידות']
      return blockPlan(f, c.w, c.h).u < 4.5 ? ['הבדידים קטנים מדי'] : []
    },
  }

  /* ---- ספרות בטבלת אלפים, מאות, עשרות ויחידות ---- */
  var PLACES = [[10000, 'רבבות'], [1000, 'אלפים'], [100, 'מאות'], [10, 'עשרות'], [1, 'יחידות']]
  var digits = {
    fields: ['n', 'hide', 'mark'],
    draw: function (c, f) {
      var list = PLACES.slice(-String(f.n).length), w = Math.min(68, (c.w - 8) / list.length), x = (c.w - w * list.length) / 2
      list.forEach(function (p, i) {
        var mark = (f.mark || []).indexOf(p[0]) >= 0
        c.s += '<rect x="' + r1(x + i * w) + '" y="4" width="' + r1(w) + '" height="26" fill="' + LIGHT + '" stroke="' + EDGE + '" stroke-width="2"/><rect x="' + r1(x + i * w) + '" y="30" width="' + r1(w) + '" height="50" fill="' + (mark ? ASK : '#FFFFFF') + '" stroke="' + EDGE + '" stroke-width="2"/>'
        write(c, x + (i + .5) * w, 17, p[1], { size: 14 })
        if ((f.hide || []).indexOf(p[0]) >= 0) tag(c, x + (i + .5) * w, 55, '?')
        else write(c, x + (i + .5) * w, 56, String(f.n)[i], { size: 32 })
      })
      c.h = 84
    },
    alt: function (f) { return 'טבלת ספרות: ' + String(f.n).split('').map(function (d, i, all) { var p = PLACES[PLACES.length - all.length + i]; return ((f.hide || []).indexOf(p[0]) >= 0 ? '?' : d) + ' ' + p[1] }).join(', ') },
    facts: function (f) { var o = { n: f.n, thousands: Math.floor(f.n / 1000) % 10, hundreds: Math.floor(f.n / 100) % 10, tens: Math.floor(f.n / 10) % 10, ones: f.n % 10 }; (f.hide || []).forEach(function (p, i) { o['ask' + (i + 1)] = Math.floor(f.n / p) % 10 }); return o },
    problems: function (f) {
      if (!whole(f.n, 0, 10000)) return ['מספר שלם מ-0 עד 10,000']
      return (f.hide || []).concat(f.mark || []).some(function (p) { return [1, 10, 100, 1000, 10000].indexOf(p) < 0 || p > f.n && p > 1 }) ? ['hide ו-mark הם 1, 10, 100 או 1000, ורק ספרה שיש במספר'] : []
    },
  }

  /* ---- חפצים קטנים, ביחידות של חצי גודל ---- */
  var COLORS = { blue: [FILL, EDGE], green: [GREEN, GREEN_INK], yellow: [ASK, ASK_INK], purple: [PURPLE, PURPLE_INK] }
  var STAR = range(10).map(function (i) { var a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .42 : 1; return r1(r * Math.cos(a) * 100) / 100 + ' ' + r1(r * Math.sin(a) * 100) / 100 }).join('L')
  function fig(d, fill, ink, w) { return '<path d="' + d + '" fill="' + fill + '"' + (ink ? ' stroke="' + ink + '" stroke-width="' + (w || .16) + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>' }
  function ring(x, y, r, fill, ink) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (ink ? ' stroke="' + ink + '" stroke-width=".16"' : '') + '/>' }
  var ITEMS = {
    circle: function (f, i) { return ring(0, 0, .86, f, i) },
    square: function (f, i) { return fig('M-.8 -.8H.8V.8H-.8Z', f, i) },
    triangle: function (f, i) { return fig('M0 -.86L.92 .76H-.92Z', f, i) },
    star: function (f, i) { return fig('M' + STAR + 'Z', f, i, .12) },
    apple: function () { return fig('M0 -.45C.3 -.75 .95 -.6 .9 .1C.86 .65 .45 1 .15 .9Q0 .85 -.15 .9C-.45 1 -.86 .65 -.9 .1C-.95 -.6 -.3 -.75 0 -.45Z', '#EF5C55') + fig('M0 -.45Q0 -.8 .15 -.98', 'none', ASK_INK) },
    cookie: function () { return ring(0, 0, .92, '#F6C99A', ASK_INK) + ring(-.35, -.3, .15, ASK_INK) + ring(.35, -.1, .15, ASK_INK) + ring(-.1, .42, .15, ASK_INK) },
    flower: function () { return range(5).map(function (i) { var a = i * Math.PI * .4 - Math.PI / 2; return ring(r1(Math.cos(a) * 5.2) / 10, r1(Math.sin(a) * 5.2) / 10, .4, '#825DCC') }).join('') + ring(0, 0, .3, '#FDBD22') },
    fish: function () { return fig('M-.95 0Q-.2 -.85 .5 0Q-.2 .85 -.95 0Z', MARK) + fig('M.35 0L.95 -.5V.5Z', MARK) + ring(-.55, -.1, .1, INK) },
    cup: function () { return fig('M-.6 -.8H.6L.42 .85H-.42Z', FILL, EDGE) + fig('M-.53 -.25H.53', 'none', EDGE, .12) },
    sock: function () { return fig('M-.3 -.9H.4V.15L.4 .5Q.35 .9 -.1 .9H-.6Q-.95 .9 -.9 .55Q-.85 .3 -.5 .25L-.3 .1Z', '#58C9AD') + fig('M-.3 -.9H.4V-.55H-.3Z', GREEN_INK) },
    child: function () { return fig('M-.6 .95V.35Q-.6 -.1 0 -.1Q.6 -.1 .6 .35V.95Z', '#4F92CE') + ring(0, -.5, .42, '#F6C99A') },
    cube: function () { return fig('M0 -.95L.85 -.48V.48L0 .95L-.85 .48V-.48Z', FILL, EDGE, .12) + fig('M-.85 -.48L0 0L.85 -.48M0 0V.95', 'none', EDGE, .12) },
  }
  function isItem(name) { var p = String(name).split(':'); return !!ITEMS[p[0]] && (!p[1] || !!COLORS[p[1]]) }
  function item(name, x, y, r) {
    var p = (name || 'circle').split(':'), k = COLORS[p[1] || (p[0] === 'star' ? 'yellow' : 'blue')]
    return '<g data-item="' + p[0] + '" transform="translate(' + r1(x) + ' ' + r1(y) + ') scale(' + r1(r * 10) / 10 + ')">' + ITEMS[p[0]](k[0], k[1]) + '</g>'
  }
  function badItem(f) { return f.item && !isItem(f.item) ? ['אין חפץ כזה: ' + f.item] : [] }

  /* kind1…: מספר לכל צורה, אותה צורה = אותו מספר. next: מה שבא במקום ה-? לפי הדגם שחוזר */
  function listFacts(list) {
    var id = list.map(function (n) { var p = String(n).split(':'); return n === '?' ? 0 : Object.keys(ITEMS).indexOf(p[0]) * 10 + Object.keys(COLORS).indexOf(p[1] || 'blue') + 1 }), o = { count: list.length }, at = id.indexOf(0)
    id.forEach(function (n, i) { if (n) o['kind' + (i + 1)] = n })
    for (var k = 1; at >= 0 && k <= at && !o.next; k++) if (2 * k <= list.length && id.every(function (n, i) { return !n || i + k >= id.length || !id[i + k] || n === id[i + k] })) o.next = id[at - k]
    return o
  }
  /* חפצים בשורות: count, או list של שמות לסדרה */
  function rowPlan(f, W, H) {
    var n = f.list ? f.list.length : f.count, top = f.first ? 24 : 0, best = { r: 0 }
    range(n).forEach(function (i) {
      var per = f.per || i + 1, pairGap = f.pairs ? .9 : 0
      if (f.pairs && per % 2) return
      if ((f.first || f.list) && per !== n) return
      if (!f.per && Math.ceil(n / per) > per) return   // שורות ארוכות, לא מגדל
      if (!f.per && !f.mess && !f.first && !f.list && n > 10 && per !== 5 && per !== 10) return   // בלי per: שורות של 5 או 10, כדי שיהיה קל למנות
      var rows = Math.ceil(n / per), r = Math.min((W - 12) / (per * 2.5 + (Math.ceil(per / 2) - 1) * pairGap), (H - 8 - top) / (rows * 2.5), 16)
      if (r > best.r + .01) best = { r: r, per: per, rows: rows, gap: pairGap, top: top }
    })
    return best
  }
  var items = {
    fields: ['count', 'item', 'list', 'per', 'pairs', 'mess', 'mark', 'first'],
    draw: function (c, f) {
      var m = rowPlan(f, c.w, c.h), r = m.r, n = f.list ? f.list.length : f.count, seed = f.mess || 0
      function shake() { seed = (seed * 16807 + 11) % 2147483647; return (seed % 1000 / 1000 - .5) * r }
      function wideOf(k) { return k * 2.5 * r + (Math.ceil(k / 2) - 1) * m.gap * r }
      c.h = m.rows * 2.5 * r + 8 + m.top
      range(n).forEach(function (i) {
        var col = i % m.per, row = Math.floor(i / m.per), x = (c.w - wideOf(m.per)) / 2 + (col + .5) * 2.5 * r + Math.floor(col / 2) * m.gap * r, y = 4 + m.top + (row + .5) * 2.5 * r
        if (f.first) x = c.w - x   // תור מתחיל מימין
        if (f.mess) { x += shake() * .8; y += shake() * .8 }
        if ((f.mark || []).indexOf(i + 1) >= 0) c.s += '<rect x="' + r1(x - 1.2 * r) + '" y="' + r1(y - 1.2 * r) + '" width="' + r1(2.4 * r) + '" height="' + r1(2.4 * r) + '" rx="' + r1(r * .5) + '" fill="' + ASK + '" stroke="' + ASK_INK + '" stroke-width="2"/>'
        if (f.list && f.list[i] === '?') tag(c, x, y, '?', 2.1 * r, 2.1 * r)
        else c.s += item(f.list ? f.list[i] : f.item, x, y, f.mess ? r * .8 : r)
        if (f.first && !i) write(c, Math.min(x, c.w - 24), 14, 'ראשון', { size: 14 })
      })
    },
    alt: function (f) { return f.list ? 'סדרה של צורות' : 'חפצים בשורות' },
    facts: function (f) { var o = f.list ? listFacts(f.list) : { count: f.count }; (f.mark || []).forEach(function (n, i) { o['mark' + (i + 1)] = n }); return o },
    problems: function (f, c) {
      if (f.list ? f.list.length < 1 || f.list.length > 12 : !whole(f.count, 1, 100)) return ['עד 100 חפצים, או רשימה של עד 12']
      var bad = f.list ? f.list.filter(function (n) { return n !== '?' && !isItem(n) }).map(function (n) { return 'אין חפץ כזה: ' + n }) : badItem(f)
      if (bad.length) return bad
      var n = f.list ? f.list.length : f.count, r = rowPlan(f, c.w, c.h).r
      if ((f.mark || []).some(function (i) { return !whole(i, 1, n) })) bad.push('mark מחוץ לשורה')
      if (r < 5) bad.push('החפצים קטנים מדי')
      if (f.list && f.list.indexOf('?') >= 0 && r < 9) bad.push('החפצים קטנים מדי')
      return bad
    },
  }

  /* ---- קבוצות: groups ו-each, או counts לקבוצות שאינן שוות ---- */
  function counts(f) { return f.counts || range(f.groups).map(function () { return f.each }) }
  function groupPlan(f, W, H) {
    var n = counts(f), max = Math.max.apply(null, n.concat(1)), best = { r: 0 }
    range(n.length).forEach(function (i) {
      range(Math.min(max, 5)).forEach(function (j) {
        var cols = i + 1, rows = Math.ceil(n.length / cols), ic = j + 1, ir = Math.ceil(max / ic)
        if (max === 10 && ic !== 5) return   // עשר תמיד כמו שתי ידיים
        var r = Math.min(((W - 4) / cols - 18) / (ic * 2.3), ((H - 4) / rows - 16) / (ir * 2.3), 13)
        if (r > best.r + .01) best = { r: r, cols: cols, rows: rows, ic: ic, ir: ir, w: ic * 2.3 * r + 12, h: ir * 2.3 * r + 10 }
      })
    })
    return best
  }
  var groups = {
    fields: ['groups', 'each', 'counts', 'item'],
    draw: function (c, f) {
      var n = counts(f), m = groupPlan(f, c.w, c.h), r = m.r, gx = 6, gy = 6
      n.forEach(function (k, i) {
        var row = Math.floor(i / m.cols), here = Math.min(m.cols, n.length - row * m.cols), x = (c.w - here * m.w - (here - 1) * gx) / 2 + (i % m.cols) * (m.w + gx), y = 3 + row * (m.h + gy)
        c.s += '<rect data-group="' + (i + 1) + '" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(m.w) + '" height="' + r1(m.h) + '" rx="' + r1(Math.min(14, m.h / 3)) + '" fill="' + LIGHT + '" stroke="' + EDGE + '" stroke-width="2"/>'
        var rows = Math.ceil(k / m.ic)
        range(k).forEach(function (j) {
          var ir = Math.floor(j / m.ic), inRow = Math.min(m.ic, k - ir * m.ic)
          c.s += item(f.item, x + m.w / 2 + (j % m.ic - (inRow - 1) / 2) * 2.3 * r, y + m.h / 2 + (ir - (rows - 1) / 2) * 2.3 * r, r)
        })
      })
      c.h = m.rows * m.h + (m.rows - 1) * gy + 6
    },
    alt: function (f) { return counts(f).length + ' קבוצות של חפצים' },
    facts: function (f) { var n = counts(f), o = { groups: n.length, total: sum(n), same: +n.every(function (k) { return k === n[0] }) }; if (o.same) o.each = n[0]; n.forEach(function (k, i) { o['group' + (i + 1)] = k }); return o },
    problems: function (f, c) {
      var n = f.counts || f.groups ? counts(f) : []
      if (!whole(n.length, 1, 12) || n.some(function (k) { return !whole(k, 0, 20) })) return ['עד 12 קבוצות, ועד 20 חפצים בכל אחת']
      if (sum(n) > 100) return ['יותר מ-100 חפצים בקבוצות']
      return badItem(f).concat(!f.item || isItem(f.item) ? groupPlan(f, c.w, c.h).r < 4.6 ? ['החפצים קטנים מדי'] : [] : [])
    },
  }
  var array = {
    fields: ['rows', 'cols', 'item'],
    draw: function (c, f) {
      var s = Math.min((c.w - 8) / f.cols, (c.h - 6) / f.rows, 34), x0 = (c.w - s * f.cols) / 2
      range(f.rows).forEach(function (i) { range(f.cols).forEach(function (j) { c.s += item(f.item, x0 + (j + .5) * s, 3 + (i + .5) * s, s * .4) }) })
      c.h = f.rows * s + 6
    },
    alt: function () { return 'חפצים מסודרים בשורות ובטורים' },
    facts: function (f) { return { rows: f.rows, cols: f.cols, total: f.rows * f.cols } },
    problems: function (f, c) {
      if (!whole(f.rows, 1, 10) || !whole(f.cols, 1, 10)) return ['עד 10 שורות ו-10 טורים']
      return badItem(f).concat(Math.min((c.w - 8) / f.cols, (c.h - 6) / f.rows) < 12 ? ['החפצים קטנים מדי'] : [])
    },
  }

  /* ---- כסף ---- */
  var NOTES = { 20: [ASK, ASK_INK], 50: [GREEN, GREEN_INK], 100: [PURPLE, PURPLE_INK], 200: [FILL, EDGE] }, COINS = { 1: 13, 2: 15, 5: 17, 10: 16 }
  var money = {
    fields: ['pieces'],
    lay: function (f, W) {
      var rows = [[]], x = 0, gap = 10
      f.pieces.forEach(function (n) {
        var w = NOTES[n] ? 66 : 2 * COINS[n]
        if (x + w > W - 8 && x) { rows.push([]); x = 0 }
        rows[rows.length - 1].push([n, x + w / 2, w]); x += w + gap
      })
      return rows
    },
    draw: function (c, f) {
      var rows = money.lay(f, c.w)
      rows.forEach(function (row, i) {
        var last = row[row.length - 1], x0 = (c.w - last[1] - last[2] / 2) / 2, y = 22 + i * 42
        row.forEach(function (p) {
          var x = x0 + p[1], k = NOTES[p[0]]
          c.s += '<g data-money="' + p[0] + '">' + (k ? '<rect x="' + r1(x - 33) + '" y="' + (y - 17) + '" width="66" height="34" rx="3" fill="' + k[0] + '" stroke="' + k[1] + '" stroke-width="2"/>'
            : '<circle cx="' + r1(x) + '" cy="' + y + '" r="' + COINS[p[0]] + '" fill="' + (p[0] === 10 ? '#FFD95A' : '#E6EAF0') + '" stroke="' + (p[0] === 10 ? ASK_INK : '#6B7177') + '" stroke-width="2"/>') + '</g>'
          write(c, x, y, p[0], { size: k ? 20 : 15 })
        })
      })
      c.h = rows.length * 42 + 2
    },
    alt: function (f) { return 'שטרות ומטבעות: ' + f.pieces.join(', ') },
    facts: function (f) { return { sum: sum(f.pieces), pieces: f.pieces.length, notes: f.pieces.filter(function (n) { return NOTES[n] }).length, coins: f.pieces.filter(function (n) { return COINS[n] }).length } },
    problems: function (f) {
      if (!f.pieces || !f.pieces.length) return ['חסר pieces']
      return f.pieces.filter(function (n) { return !NOTES[n] && !COINS[n] }).map(function (n) { return 'אין שטר או מטבע של ' + n })
    },
  }

  /* ---- שעון ---- */
  var clock = {
    fields: ['hour', 'min', 'digital', 'ticks'],
    draw: function (c, f) {
      if (f.digital) {
        var size = Math.min(46, c.w * .27), w = size * 3.2, h = size * 1.55
        c.s += '<rect x="' + r1((c.w - w) / 2) + '" y="4" width="' + r1(w) + '" height="' + r1(h) + '" rx="8" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>'
        write(c, c.w / 2, 5 + h / 2, hour(f.hour + (f.min || 0) / 60), { size: r1(size) })
        c.h = h + 8
        return
      }
      var r = Math.min(c.w, c.h) / 2 - 4, x = c.w / 2, y = r + 4, big = r > 60, font = big ? 16 : 11, at = r - (big ? 17 : 10.5), long = at - font * .6 - 2, d = ''
      c.s += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" fill="#FFFFFF" stroke="' + EDGE + '" stroke-width="3"/>'
      range(12).forEach(function (i) {
        var a = (i + 1) * Math.PI / 6, s = Math.sin(a), k = -Math.cos(a)
        d += 'M' + r1(x + s * (r - 2)) + ' ' + r1(y + k * (r - 2)) + 'L' + r1(x + s * (r - (big ? 7 : 4))) + ' ' + r1(y + k * (r - (big ? 7 : 4)))
        write(c, x + s * at, y + k * at, i + 1, { size: font })
      })
      if (f.ticks) {   // שנתה לכל דקה, קצרה מהשנתות של המספרים
        var t = ''
        range(60).forEach(function (i) { if (i % 5) { var a = i * Math.PI / 30, s = Math.sin(a), k = -Math.cos(a), l = r - (big ? 5.5 : 3.6); t += 'M' + r1(x + s * (r - 1.5)) + ' ' + r1(y + k * (r - 1.5)) + 'L' + r1(x + s * l) + ' ' + r1(y + k * l) } })
        c.s += path(t, INK, big ? 1 : .7, ' data-ticks="1"')
      }
      c.s += path(d, INK, 1.5)
      function hand(kind, deg, len, w, ink) { var a = deg * Math.PI / 180; c.s += '<path data-hand="' + kind + '" d="M' + r1(x) + ' ' + r1(y) + 'L' + r1(x + Math.sin(a) * len) + ' ' + r1(y - Math.cos(a) * len) + '" stroke="' + ink + '" stroke-width="' + w + '" stroke-linecap="round"/>' }
      var m = f.min || 0
      hand('hour', (f.hour % 12) * 30 + m / 2, long * .62, big ? 7 : 4.5, INK)
      hand('min', m * 6, long, big ? 4 : 3, EDGE)
      c.s += dot(x, y, big ? 6 : 4, INK)
      c.h = 2 * r + 8
    },
    alt: function (f) {
      if (f.digital) return 'שעון דיגיטלי: ' + hour(f.hour + (f.min || 0) / 60)
      var h = (f.hour + 11) % 12 + 1, m = f.min || 0
      return 'שעון מחוגים. המחוג הקצר ' + (m ? 'בין ' + h + ' ל-' + (h % 12 + 1) : 'על ' + h) + ', המחוג הארוך על ' + (m ? r1(m / 5) : 12)
    },
    facts: function (f) { return { hour: f.hour, min: f.min || 0 } },
    problems: function (f) { return !whole(f.hour, 0, 23) || !whole(f.min || 0, 0, 59) || (!f.digital && !whole(f.hour, 1, 12)) ? ['שעה מ-1 עד 12 (בדיגיטלי 0 עד 23), ודקות עד 59'] : !f.digital && !f.ticks && (f.min || 0) % 5 ? ['דקה שאינה כפולה של 5 צריכה ticks: שנתה לכל דקה'] : [] },
  }

  /* ---- טבלה, דיאגרמת עמודות ופיקטוגרם. הקטגוריה הראשונה תמיד מימין או למעלה ---- */
  function cell(v) { return typeof v === 'string' ? v : String(v) }
  function tablePlan(f, W) {
    var all = (f.heads ? [f.heads] : []).concat(f.rows), n = all[0].length
    var need = range(n).map(function (j) { return Math.max.apply(null, all.map(function (r) { return wide(cell(r[j]), 15) + 14 })) }), spare = Math.min(W - 6, 300) - sum(need)
    return { all: all, w: need.map(function (w) { return w + Math.min(spare / n, 36) }), h: 27, spare: spare }
  }
  var table = {
    fields: ['heads', 'rows'],
    draw: function (c, f) {
      var m = tablePlan(f, c.w), x0 = (c.w + sum(m.w)) / 2, h = Math.min(m.h, (c.h - 6) / m.all.length)
      m.all.forEach(function (row, i) {
        var x = x0
        row.forEach(function (v, j) {
          x -= m.w[j]
          var head = f.heads && !i
          c.s += '<rect x="' + r1(x) + '" y="' + r1(3 + i * h) + '" width="' + r1(m.w[j]) + '" height="' + r1(h) + '" fill="' + (head ? FILL : j ? '#FFFFFF' : LIGHT) + '" stroke="' + EDGE + '" stroke-width="1.5"/>'
          if (v === '?') tag(c, x + m.w[j] / 2, 3 + (i + .5) * h, '?', 24, 20)
          else write(c, x + m.w[j] / 2, 4 + (i + .5) * h, cell(v), { size: 15 })
        })
      })
      c.h = m.all.length * h + 6
    },
    alt: function (f) { return 'טבלה. ' + (f.heads ? [f.heads] : []).concat(f.rows).map(function (r) { return r.join(' ') }).join('; ') },
    facts: function (f) {
      var o = {}
      f.rows.forEach(function (r, i) { r.forEach(function (v, j) { if (typeof v === 'number') { o['r' + (i + 1) + 'c' + (j + 1)] = v; o['sum' + (j + 1)] = (o['sum' + (j + 1)] || 0) + v } }) })
      return o
    },
    problems: function (f, c) {
      if (!f.rows || !f.rows.length || f.rows.some(function (r) { return !Array.isArray(r) || r.length !== (f.heads || f.rows[0]).length })) return ['לכל שורה בטבלה אותו מספר תאים כמו בכותרת']
      var m = tablePlan(f, c.w)
      return (m.spare < 0 ? ['הטבלה רחבה מדי'] : []).concat((c.h - 6) / m.all.length < 22 ? ['יותר מדי שורות בטבלה'] : [])
    },
  }
  function dataFacts(f) {
    var o = { sum: sum(f.values), most: Math.max.apply(null, f.values), least: Math.min.apply(null, f.values) }
    f.values.forEach(function (v, i) { o['v' + (i + 1)] = v })
    return o
  }
  function dataProblems(f) { return !f.names || !f.values || f.names.length !== f.values.length || f.names.length < 2 || f.names.length > 6 ? ['names ו-values: 2 עד 6 קטגוריות, ומספר לכל שם'] : f.values.some(function (v) { return !whole(v, 0, 10000) }) ? ['ערך שאינו מספר שלם עד 10,000'] : [] }
  function same3(f) { return f.names.map(function (n, i) { return n + ' ' + f.values[i] }).join(', ') }
  function barTop(f) { return f.max || Math.ceil(Math.max.apply(null, f.values.concat(f.values2 || [])) / f.step) * f.step || f.step }
  function barLeft(f, W) { var base = W < 200 ? 20 : 30, w = wide(barTop(f), SMALL); return w + 3 <= base ? base : w + 6 }   // מקום למספר הארוך שליד הציר
  function barHead(f) { return f.values2 ? 30 : 10 }   // מעל דיאגרמה כפולה: המקרא
  var bars = {
    fields: ['names', 'values', 'step', 'max', 'ask', 'values2', 'series', 'ask2'],
    draw: function (c, f) {
      var top = barTop(f), left = barLeft(f, c.w), y0 = c.h - 24, k = (y0 - barHead(f)) / top, slot = (c.w - left - 4) / f.names.length, bw = f.values2 ? Math.min(26, slot * .38) : Math.min(34, slot * .6)
      for (var n = 0; n <= top; n += f.step) {
        c.s += '<path data-level="' + n + '" d="M' + left + ' ' + r1(y0 - n * k) + 'H' + (c.w - 4) + '" stroke="' + (n ? SOFT : INK) + '" stroke-width="' + (n ? 1.5 : 2) + '"/>'
        write(c, left - 4, y0 - n * k, n, { size: SMALL, end: -1 })
      }
      f.names.forEach(function (name, i) {
        var x = c.w - 4 - (i + .5) * slot
        if (f.values2) {   // הסדרה הראשונה מימין
          ;[[f.values, f.ask, x + bw / 2, '#4F92CE', 1], [f.values2, f.ask2, x - bw / 2, SECOND, 2]].forEach(function (q) {
            var v = q[0][i]
            if ((q[1] || []).indexOf(i + 1) >= 0) tag(c, q[2], y0 - 14, '?', bw - 2, 24)
            else if (v) c.s += '<rect data-bar="' + (i + 1) + '" data-series="' + q[4] + '" x="' + r1(q[2] - bw / 2) + '" y="' + r1(y0 - v * k) + '" width="' + r1(bw) + '" height="' + r1(v * k) + '" fill="' + q[3] + '" stroke="' + INK + '" stroke-width=".8"/>'
          })
          return write(c, x, y0 + 13, name, { size: 15 })
        }
        if ((f.ask || []).indexOf(i + 1) >= 0) tag(c, x, y0 - 18, '?')
        else if (f.values[i]) c.s += '<rect data-bar="' + (i + 1) + '" x="' + r1(x - bw / 2) + '" y="' + r1(y0 - f.values[i] * k) + '" width="' + r1(bw) + '" height="' + r1(f.values[i] * k) + '" fill="#4F92CE"/>'
        write(c, x, y0 + 13, name, { size: c.w < 200 ? SMALL : 15 })
      })
      c.s += path('M' + left + ' ' + (f.values2 ? 26 : 6) + 'V' + y0, INK, 2)
      if (f.values2) {
        var at = c.w - 6
        ;['#4F92CE', SECOND].forEach(function (fill, i) {
          c.s += '<rect data-legend="' + (i + 1) + '" x="' + r1(at - 14) + '" y="5" width="14" height="14" rx="2" fill="' + fill + '" stroke="' + INK + '" stroke-width=".8"/>'
          write(c, at - 19, 12, f.series[i], { size: 14, end: -1 }); at -= 19 + wide(f.series[i], 14) + 16
        })
      }
    },
    alt: function (f) { return 'דיאגרמת עמודות: ' + f.names.join(', ') + '. הקווים הם דילוגים של ' + f.step },
    facts: function (f) {
      var o = dataFacts(f)
      o.step = f.step
      if (f.values2) { var q = dataFacts({ values: f.values2 }); f.values2.forEach(function (v, i) { o['w' + (i + 1)] = v }); o.sum2 = q.sum; o.most2 = q.most; o.least2 = q.least }
      return o
    },
    problems: function (f, c) {
      var out = dataProblems(f)
      if (f.values2) { out = out.concat(dataProblems({ names: f.names, values: f.values2 })); if (!f.series || f.series.length !== 2) out.push('series: שם לכל אחת משתי הסדרות'); if (c.w < 200) out.push('דיאגרמה כפולה לא נכנסת בתשובה מצוירת או בשורה') }
      if (out.length) return out
      if (!whole(f.step, 1, 5000)) return ['חסר step: הדילוג בין הקווים']
      var top = barTop(f)
      if (top % f.step || top < Math.max.apply(null, f.values.concat(f.values2 || []))) out.push('max קטן מהעמודות או לא מתחלק ב-step')
      if ((c.h - 24 - barHead(f)) / (top / f.step) < 11.5) out.push('יותר מדי קווים בדיאגרמה')
      if (f.values.concat(f.values2 || []).some(function (v) { return v * 2 % f.step })) out.push('עמודה שנגמרת בין הקווים, ולא באמצע: אי אפשר לקרוא אותה')
      if ((f.ask || []).concat(f.ask2 || []).some(function (i) { return !whole(i, 1, f.names.length) })) out.push('ask הוא מספר של עמודה')
      return out
    },
  }
  function pictoPlan(f, W, H) {
    var each = f.each || 1, name = Math.max.apply(null, f.names.map(function (n) { return wide(n, 14) })) + 10, most = Math.max.apply(null, f.values.concat(1).map(function (v) { return Math.ceil(v / each) }))
    var h = Math.min(30, (H - (each > 1 ? 30 : 6)) / f.names.length)
    return { each: each, name: name, h: h, r: Math.min((W - name - 10) / (most * 2.2), h * .42) }
  }
  var picto = {
    fields: ['names', 'values', 'each', 'item'],
    draw: function (c, f) {
      var m = pictoPlan(f, c.w, c.h), n = f.names.length
      f.names.forEach(function (name, i) {
        var y = 3 + (i + .5) * m.h, x = c.w - m.name - 4
        if (i) c.s += path('M4 ' + r1(3 + i * m.h) + 'H' + (c.w - 4), SOFT, 1.5)
        write(c, c.w - 4, y, name, { size: 14, end: -1 })
        range(Math.ceil(f.values[i] / m.each)).forEach(function (j) {
          var cx = x - (j + .5) * 2.2 * m.r, half = f.values[i] - j * m.each < m.each, one = item(f.item, cx, y, m.r)
          c.s += '<g data-row="' + (i + 1) + '"' + (half ? ' data-half="1"' : '') + '>' + (half ? '<svg x="' + r1(cx) + '" y="' + r1(y - m.r - 1) + '" width="' + r1(m.r + 1) + '" height="' + r1(2 * m.r + 2) + '" viewBox="' + [cx, y - m.r - 1, m.r + 1, 2 * m.r + 2].map(r1).join(' ') + '">' + one + '</svg>' : one) + '</g>'
        })
      })
      c.s += path('M' + r1(c.w - m.name - 2) + ' 3V' + r1(3 + n * m.h), INK, 2)
      c.h = n * m.h + 6
      if (m.each > 1) {   // המפתח: כל ציור שווה כמה
        var y = c.h + 12, text = 'שווה ' + m.each, w = 28 + 22 + wide(text, 15), x = (c.w + w) / 2
        write(c, x, y, 'כל', { size: 15, end: -1 })
        c.s += '<g data-key="' + m.each + '">' + item(f.item, x - 34, y, 9) + '</g>'
        write(c, x - 50, y, text, { size: 15, end: -1 })
        c.h += 24
      }
    },
    alt: function (f) { return 'פיקטוגרם: ' + f.names.join(', ') + '. כל ציור שווה ' + (f.each || 1) },
    facts: function (f) { var o = dataFacts(f); o.each = f.each || 1; f.values.forEach(function (v, i) { o['icons' + (i + 1)] = v / o.each }); return o },
    problems: function (f, c) {
      var out = dataProblems(f).concat(badItem(f)), each = f.each || 1
      if (out.length) return out
      if (!whole(each, 1, 1000)) return ['each הוא מספר שלם עד 1,000']
      if (f.values.some(function (v) { return v * 2 % each })) out.push('כמות שאי אפשר לצייר בציורים שלמים ובחצאים')
      if (pictoPlan(f, c.w, c.h).r < 5) out.push('הציורים קטנים מדי')
      return out
    },
  }

  /* ---- לוח מספרים ---- */
  var numbers = {
    fields: ['from', 'step', 'rows', 'cols', 'ask', 'blank'],
    draw: function (c, f) {
      var h = Math.min(30, (c.h - 4) / f.rows), w = Math.min(46, (c.w - 4) / f.cols), x0 = (c.w - w * f.cols) / 2, step = f.step || 1, size = Math.min(16, Math.max(SMALL, Math.floor(h * .72)))
      range(f.rows * f.cols).forEach(function (i) {
        var x = x0 + i % f.cols * w, y = 2 + Math.floor(i / f.cols) * h, n = f.from + i * step, ask = (f.ask || []).indexOf(n) >= 0
        c.s += '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="' + (ask ? ASK : '#FFFFFF') + '" stroke="' + EDGE + '" stroke-width="1"/>'
        if (ask) write(c, x + w / 2, y + h / 2 + .5, '?', { size: size, fill: ASK_INK })
        else if ((f.blank || []).indexOf(n) < 0) write(c, x + w / 2, y + h / 2 + .5, n, { size: size })
      })
      c.h = f.rows * h + 4
    },
    alt: function (f) { return 'לוח מספרים, ' + f.cols + ' בכל שורה' },
    facts: function (f) { var o = { from: f.from, step: f.step || 1, cols: f.cols, last: f.from + (f.rows * f.cols - 1) * (f.step || 1) }; (f.ask || []).forEach(function (n, i) { o['ask' + (i + 1)] = n }); return o },
    problems: function (f, c) {
      var step = f.step || 1
      if (!whole(f.rows, 1, 10) || !whole(f.cols, 2, 10) || !whole(f.from, 0, 10000) || !whole(step, 1, 1000)) return ['עד 10 שורות ו-10 טורים, וממספר שלם']
      var out = [], on = range(f.rows * f.cols).map(function (i) { return f.from + i * step })
      if ((f.ask || []).concat(f.blank || []).some(function (n) { return on.indexOf(n) < 0 })) out.push('ask או blank שלא נמצאים בלוח')
      if ((c.h - 4) / f.rows < 14) out.push('יותר מדי שורות בלוח')
      return out
    },
  }

  /* ---- תרגיל במאונך ---- */
  function columnRows(f) { var r = f.minus ? f.top - f.bottom : f.top + f.bottom; return [f.top, f.bottom].concat(f.result || (f.hide && f.hide[0] === 3) ? [r] : []) }
  var column = {
    fields: ['top', 'bottom', 'minus', 'result', 'hide'],
    draw: function (c, f) {
      var rows = columnRows(f), n = Math.max.apply(null, rows.map(function (v) { return String(v).length })), w = c.w < 200 ? 24 : 30, right = c.w / 2 + n * w / 2 + (c.w < 200 ? 8 : 0), y = c.w < 200 ? [18, 50, 90] : [22, 58, 100], under = c.w < 200 ? 69 : 79
      rows.forEach(function (v, i) {
        String(v).split('').reverse().forEach(function (d, j) {
          var x = right - (j + .5) * w
          if (f.hide && f.hide[0] === i + 1 && f.hide[1] === Math.pow(10, j)) tag(c, x, y[i], '?', 26, 30); else write(c, x, y[i], d, { size: 30 })
        })
      })
      write(c, right - n * w - 12, (y[0] + y[1]) / 2, f.minus ? '−' : '+', { size: 28 })
      c.s += path('M' + r1(right - n * w - 22) + ' ' + under + 'H' + r1(right + 4), INK, 2.5)
      c.h = rows.length > 2 ? y[2] + 22 : under + 7
    },
    alt: function (f) { return 'תרגיל במאונך: ' + f.top + (f.minus ? ' פחות ' : ' ועוד ') + f.bottom },
    facts: function (f) {
      var rows = columnRows({ top: f.top, bottom: f.bottom, minus: f.minus, result: 1 }), o = { top: f.top, bottom: f.bottom, result: rows[2] }
      if (f.hide) o.digit = Math.floor(rows[f.hide[0] - 1] / f.hide[1]) % 10
      return o
    },
    problems: function (f) {
      if (!whole(f.top, 0, 9999) || !whole(f.bottom, 0, 9999) || (f.minus && f.bottom > f.top)) return ['תרגיל במאונך: שני מספרים שלמים, ותוצאה שאינה שלילית']
      var rows = columnRows(f)
      return f.hide && (!rows[f.hide[0] - 1] || [1, 10, 100, 1000].indexOf(f.hide[1]) < 0 || String(rows[f.hide[0] - 1]).length < String(f.hide[1]).length) ? ['hide הוא [שורה, 1 או 10 או 100 או 1000], ורק ספרה שיש שם'] : []
    },
  }

  /* ---- תרגיל בשורה, תמיד משמאל לימין. ? הוא המקום הריק ---- */
  function inner(t) { return /^[\d?]*\?[\d?]*$/.test(t) && t !== '?' }   // ספרה חסרה בתוך מספר: 84?6
  function sums(f) { return (f.lines || [f.text]).map(function (s) { return String(s).replace(/-/g, '−').replace(/\(\?/g, '( ?').replace(/\?\)/g, '? )').split(/\s+/).filter(Boolean) }) }
  function chars(t) { return t.split('') }
  function tokenWide(t, size) { return inner(t) ? sum(chars(t).map(function (ch) { return ch === '?' ? 1.1 * size : wide(ch, size) })) : t === '?' ? 1.1 * size : wide(t, size) }
  function sumSize(f, W) {
    var most = Math.max.apply(null, sums(f).map(function (l) { return sum(l.map(function (t) { return tokenWide(t, 1) })) + (l.length - 1) * .34 }))
    return Math.min(30, (W - 12) / most)
  }
  var math = {
    fields: ['text', 'lines'],
    draw: function (c, f) {
      var size = Math.floor(sumSize(f, c.w)), h = Math.min(Math.max(size * 1.5, 32), (c.h - 8) / sums(f).length)
      sums(f).forEach(function (l, i) {
        var w = l.map(function (t) { return tokenWide(t, size) }), gap = size * .34, x = (c.w - sum(w) - gap * (l.length - 1)) / 2, y = 4 + (i + .5) * h
        l.forEach(function (t, j) {
          if (t === '?') tag(c, x + w[j] / 2, y, '?', w[j], size * 1.15)
          else if (inner(t)) { var at = x; chars(t).forEach(function (ch) { var cw = tokenWide(ch, size); if (ch === '?') tag(c, at + cw / 2, y, '?', cw - 1, size * 1.15); else write(c, at + cw / 2, y, ch, { size: size }); at += cw }) }
          else write(c, x + w[j] / 2, y, t, { size: size })
          x += w[j] + gap
        })
      })
      c.h = sums(f).length * h + 8
    },
    alt: function (f) { return sums(f).map(function (l) { return l.join(' ') }).join('; ') },
    facts: function () { return {} },
    problems: function (f, c) {
      if (!f.text && !f.lines) return ['חסר text']
      if (/[א-ת]/.test(sums(f).join(' '))) return ['מילים כותבים בשאלה, לא בתרגיל']
      if (sums(f).length > 4) return ['עד 4 תרגילים']
      return sumSize(f, c.w) < 17 ? ['התרגיל ארוך מדי'] : []
    },
  }

  /* ---- גופים: קודקודים ופאות במרחב, ומה שמאחור בקו מקווקו ---- */
  var YAW = 27 * Math.PI / 180, PITCH = 21 * Math.PI / 180
  function look(v) {
    var x = v[0] * Math.cos(YAW) + v[2] * Math.sin(YAW), z = v[2] * Math.cos(YAW) - v[0] * Math.sin(YAW)
    return [x, -(v[1] * Math.cos(PITCH) - z * Math.sin(PITCH)), v[1] * Math.sin(PITCH) + z * Math.cos(PITCH)]
  }
  /* lie: צלע אחת ישרה למטה, כדי שמנסרה שוכבת תשב על פאה */
  function basePoints(n, lie) {
    if (n === 4) return [[0, 0], [2, 0], [2, 2], [0, 2]]
    var t = (lie ? { 3: 270, 5: 270, 6: 0 } : { 3: 100, 5: 20, 6: 8 })[n] * Math.PI / 180
    return range(n).map(function (i) { var a = t + i * 2 * Math.PI / n; return [1.25 * Math.cos(a), 1.25 * Math.sin(a)] })
  }
  function prism(base, h) {
    var n = base.length
    return { v: base.map(function (b) { return [b[0], 0, b[1]] }).concat(base.map(function (b) { return [b[0], h, b[1]] })), base: n,
      f: [range(n), range(n).map(function (i) { return i + n })].concat(range(n).map(function (i) { return [i, (i + 1) % n, (i + 1) % n + n, i + n] })) }
  }
  function pyramid(base, h, lean) {
    var n = base.length, cx = sum(base.map(function (b) { return b[0] })) / n, cz = sum(base.map(function (b) { return b[1] })) / n
    return { v: base.map(function (b) { return [b[0], 0, b[1]] }).concat([[cx + (lean || 0), h, cz]]), base: n, f: [range(n)].concat(range(n).map(function (i) { return [i, (i + 1) % n, n] })) }
  }
  var SOLIDS = {
    cube: function () { return prism(basePoints(4), 2) },
    box: function (f) { var w = f.w || 3, d = f.d || 1.6; return prism([[0, 0], [w, 0], [w, d], [0, d]], f.h || 1.7) },
    prism3: function (f) { return prism(basePoints(3, f.lie), 2.4) }, prism5: function (f) { return prism(basePoints(5, f.lie), 2) }, prism6: function (f) { return prism(basePoints(6, f.lie), 2) },
    pyramid3: function () { return pyramid(basePoints(3), 2.3) }, pyramid4: function () { return pyramid(basePoints(4), 2.5) }, pyramid5: function () { return pyramid(basePoints(5), 2.4) }, pyramid6: function () { return pyramid(basePoints(6), 2.4) },
    'pyramid-lean': function () { return pyramid(basePoints(4), 2.4, 1.7) },
  }
  var SMOOTH = { cylinder: 1, cone: 1, ball: 1 }
  function body(f) {
    var m = SOLIDS[f.kind](f)
    if (f.lie) m.v = m.v.map(function (v) { return [v[0], -v[2], v[1]] })   // הבסיס פונה קדימה
    return m
  }
  function solidScale(f, W, H) {
    if (SMOOTH[f.kind]) return 1
    var b = box(body(f).v.map(look))
    return Math.min((W - 16) / b.w, (H - 16) / b.h)
  }
  var solid = {
    fields: ['kind', 'w', 'h', 'd', 'part', 'lie'],
    shares: function (f) { return f.kind === 'box' && f.w > 0 },   // תיבות עם מידות: אותו קנה מידה בכל השורה
    scale: solidScale,
    draw: function (c, f) {
      var pad = 8, dash = ' stroke-dasharray="4 5"', w = c.w < 200 ? 2 : 2.5
      if (SMOOTH[f.kind]) {
        var r = Math.min((c.w - 16) / 2, (c.h - 16) / (f.kind === 'ball' ? 2 : 2.7)), x = c.w / 2, ry = r * Math.sin(PITCH), rx = r1(r), e = r1(ry), l = r1(x - r), rr = r1(x + r)
        if (f.kind === 'ball') {
          var y = pad + r
          c.s += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + rx + '" fill="' + FILL + '" stroke="' + EDGE + '" stroke-width="' + w + '"/>' + path('M' + l + ' ' + r1(y) + 'A' + rx + ' ' + e + ' 0 0 0 ' + rr + ' ' + r1(y), EDGE, 1.5) + path('M' + l + ' ' + r1(y) + 'A' + rx + ' ' + e + ' 0 0 1 ' + rr + ' ' + r1(y), EDGE, 1.5, dash)
          c.h = 2 * r + 16
          return
        }
        var tall = c.h - 16 - (f.kind === 'cone' ? ry : 2 * ry), bottom = pad + tall + (f.kind === 'cone' ? 0 : ry), hot = f.part === 'base' ? ASK : FILL
        if (f.kind === 'cylinder') {
          var top = pad + ry
          c.s += '<path d="M' + l + ' ' + r1(top) + 'V' + r1(bottom) + 'A' + rx + ' ' + e + ' 0 0 0 ' + rr + ' ' + r1(bottom) + 'V' + r1(top) + 'Z" fill="' + FILL + '" stroke="' + EDGE + '" stroke-width="' + w + '" stroke-linejoin="round"/>' + path('M' + l + ' ' + r1(bottom) + 'A' + rx + ' ' + e + ' 0 0 1 ' + rr + ' ' + r1(bottom), EDGE, 1.5, dash) +
            '<ellipse cx="' + r1(x) + '" cy="' + r1(top) + '" rx="' + rx + '" ry="' + e + '" fill="' + (hot === ASK ? ASK : LIGHT) + '" stroke="' + EDGE + '" stroke-width="' + w + '"/>'
        } else {   // הצד משיק לאליפסה של הבסיס
          var s = -ry / tall, tx = r * Math.sqrt(1 - s * s), ty = bottom + ry * s
          if (hot === ASK) c.s += '<ellipse cx="' + r1(x) + '" cy="' + r1(bottom) + '" rx="' + rx + '" ry="' + e + '" fill="' + ASK + '"/>'
          c.s += '<path d="M' + r1(x) + ' ' + pad + 'L' + r1(x - tx) + ' ' + r1(ty) + 'A' + rx + ' ' + e + ' 0 1 0 ' + r1(x + tx) + ' ' + r1(ty) + 'Z" fill="' + FILL + '"' + (hot === ASK ? ' fill-opacity=".4"' : '') + ' stroke="' + EDGE + '" stroke-width="' + w + '" stroke-linejoin="round"/>' + path('M' + r1(x - tx) + ' ' + r1(ty) + 'A' + rx + ' ' + e + ' 0 0 1 ' + r1(x + tx) + ' ' + r1(ty), EDGE, 1.5, dash)
          if (f.part === 'corner') c.s += dot(x, pad, 6, MARK)
        }
        return
      }
      var m = body(f), k = c.k || solidScale(f, c.w, c.h), flat = m.v.map(look), b = box(flat), x0 = (c.w - b.w * k) / 2, y0 = pad
      var p = flat.map(function (v) { return [x0 + (v[0] - b.x) * k, y0 + (v[1] - b.y) * k] })
      var mid = [0, 1, 2].map(function (i) { return sum(m.v.map(function (v) { return v[i] })) / m.v.length }), edges = {}
      var faces = m.f.map(function (ids, i) {
        var a = m.v[ids[0]], u = [0, 1, 2].map(function (j) { return m.v[ids[1]][j] - a[j] }), t = [0, 1, 2].map(function (j) { return m.v[ids[2]][j] - a[j] })
        var n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]
        if (sum([0, 1, 2].map(function (j) { return n[j] * (a[j] - mid[j]) })) < 0) n = n.map(function (q) { return -q })
        var seen = look(n)[2] > 1e-9
        ids.forEach(function (v, j) { var z = ids[(j + 1) % ids.length], key = Math.min(v, z) + '-' + Math.max(v, z); edges[key] = edges[key] || seen })
        return { ids: ids, seen: seen, up: n[1] / Math.hypot(n[0], n[1], n[2]), side: look(n)[0] > 0, base: i < (m.f.length - m.base) }
      })
      var hot = f.part === 'base' ? faces.filter(function (q) { return q.base }).sort(function (a, z) { return z.seen - a.seen })[0] : f.part === 'face' ? faces.filter(function (q) { return q.seen && !q.base }).sort(function (a, z) { return box(z.ids.map(function (i) { return p[i] })).w - box(a.ids.map(function (i) { return p[i] })).w })[0] : null
      if (hot && !hot.seen) c.s += '<path d="' + poly(hot.ids.map(function (i) { return p[i] })) + '" fill="' + ASK + '"/>'
      faces.forEach(function (q) { if (q.seen) c.s += '<path d="' + poly(q.ids.map(function (i) { return p[i] })) + '" fill="' + (q === hot ? ASK : q.up > .9 ? LIGHT : q.side ? '#BFE8EC' : FILL) + '"' + (hot && !hot.seen ? ' fill-opacity=".45"' : '') + '/>' })
      Object.keys(edges).sort(function (a, z) { return edges[a] - edges[z] }).forEach(function (key) {
        var e = key.split('-')
        c.s += '<path data-edge="' + (edges[key] ? 'front' : 'back') + '" d="' + poly([p[e[0]], p[e[1]]], true) + '" stroke="' + EDGE + '" stroke-width="' + (edges[key] ? w : 1.5) + '" stroke-linecap="round"' + (edges[key] ? '' : dash) + '/>'
      })
      var front = Object.keys(edges).filter(function (e) { return edges[e] })
      if (f.part === 'edge') { var long = front.sort(function (a, z) { function l(e) { e = e.split('-'); return far(p[e[0]], p[e[1]]) } return l(z) - l(a) })[0].split('-'); c.s += path(poly([p[long[0]], p[long[1]]], true), MARK, 6) }
      if (f.part === 'corner') { var i = m.v.length - 1; c.s += dot(p[i][0], p[i][1], 6, MARK) }
      c.h = b.h * k + 2 * pad
    },
    alt: function () { return 'גוף' },
    facts: function (f) {
      if (SMOOTH[f.kind]) return { smooth: 1, corners: f.kind === 'cone' ? 1 : 0 }   // פאות ומקצועות של גוף עגול לא שואלים
      var m = body(f), n = m.base, tall = m.f.length === n + 2
      var o = { smooth: 0, faces: m.f.length, corners: m.v.length, edges: tall ? 3 * n : 2 * n, base: n, prism: +tall }
      if (f.kind === 'box' && f.w) { o.w = f.w; o.h = f.h; o.d = f.d }
      return o
    },
    problems: function (f, c) {
      if (!SOLIDS[f.kind] && !SMOOTH[f.kind]) return ['אין גוף כזה: ' + f.kind]
      if (f.part && ['face', 'edge', 'corner', 'base'].indexOf(f.part) < 0) return ['part הוא face, edge, corner או base']
      if (SMOOTH[f.kind]) return f.lie || (f.part && !(f.part === 'base' && f.kind !== 'ball') && !(f.part === 'corner' && f.kind === 'cone')) ? ['אין חלק כזה בגוף עגול'] : []
      if ((f.w || f.h || f.d) && (f.kind !== 'box' || !(f.w > 0 && f.h > 0 && f.d > 0))) return ['w, h ו-d ביחד, ורק לתיבה']
      if (f.lie && !/^(prism|box)/.test(f.kind)) return ['lie רק למנסרה או לתיבה']
      var k = c.k || solidScale(f, c.w, c.h), p = body(f).v.map(look), out = []
      if (p.some(function (a, i) { return p.some(function (b, j) { return j > i && far(a, b) * k < 6 }) })) out.push('קודקודים שעולים זה על זה')
      return out
    },
  }

  /* ---- מבנה מקוביות: map = גובה בכל מקום, השורה הראשונה מאחור. או תיבה w על d על h ---- */
  function heights(f) { return f.map || range(f.d).map(function () { return range(f.w).map(function () { return f.h }) }) }
  function towers(f) { var out = []; heights(f).forEach(function (r, y) { r.forEach(function (h, x) { out.push([x, y, h]) }) }); return out }
  var COS = Math.sqrt(3) / 2
  function iso(v) { return [(v[0] - v[1]) * COS, (v[0] + v[1]) / 2 - v[2]] }
  function cubesBox(f) {
    var p = []
    towers(f).forEach(function (t) { if (t[2]) [0, 1].forEach(function (a) { [0, 1].forEach(function (b) { p.push(iso([t[0] + a, t[1] + b, 0]), iso([t[0] + a, t[1] + b, t[2]])) }) }) })
    return box(p)
  }
  /* האם רואים את המשולש half (0 שמאל, 1 ימין) של ריבוע אופקי בגובה z: מכל נקודה הולכים אל העין, באלכסון */
  function open(f, x, y, z, half) {
    var m = heights(f), px = x + (half ? .66 : .33), py = y + (half ? .33 : .66)
    for (var t = .01; t < 20; t += .02) { var r = m[Math.floor(py + t)], h = r && r[Math.floor(px + t)]; if (h > z + t) return false }
    return true
  }
  var cubes = {
    fields: ['map', 'w', 'd', 'h', 'layer'],
    scale: function (f, W, H) { var b = cubesBox(f); return Math.min((W - 10) / b.w, (H - 10) / b.h, 34) },
    draw: function (c, f) {
      var b = cubesBox(f), k = c.k || cubes.scale(f, c.w, c.h), x0 = (c.w - b.w * k) / 2, y0 = 5, m = heights(f), top = Math.max.apply(null, towers(f).map(function (t) { return t[2] }))
      function at(v) { var p = iso(v); return [x0 + (p[0] - b.x) * k, y0 + (p[1] - b.y) * k] }
      function tall(x, y) { return m[y] && m[y][x] || 0 }
      var list = []
      towers(f).forEach(function (t) { range(t[2]).forEach(function (z) { list.push([t[0], t[1], z]) }) })
      list.sort(function (a, z) { return sum(a) - sum(z) }).forEach(function (v) {
        var x = v[0], y = v[1], z = v[2], hot = f.layer && z === top - 1
        function face(kind, q, fill) { c.s += '<path data-face="' + kind + '" d="' + poly(q.map(at)) + '" fill="' + (hot ? kind === 'top' ? ASK : '#FFDDB8' : fill) + '" stroke="' + EDGE + '" stroke-width="' + (k < 14 ? 1.2 : 1.8) + '" stroke-linejoin="round"/>' }
        if (tall(x, y + 1) <= z) face('left', [[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], FILL)
        if (tall(x + 1, y) <= z) face('right', [[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], '#4F92CE')
        if (z === tall(x, y) - 1) face('top', [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], LIGHT)
      })
      c.h = b.h * k + 10
    },
    alt: function () { return 'מבנה מקוביות' },
    facts: function (f) {
      var t = towers(f), top = Math.max.apply(null, t.map(function (v) { return v[2] })), o = { total: sum(t.map(function (v) { return v[2] })), layers: top }
      range(top).forEach(function (z) { o['layer' + (z + 1)] = t.filter(function (v) { return v[2] > z }).length })   // layer1 = השכבה התחתונה
      return o
    },
    problems: function (f, c) {
      var m = f.map
      if (m ? !Array.isArray(m) || !m.length || m.some(function (r) { return !Array.isArray(r) || r.length !== m[0].length || r.some(function (h) { return !whole(h, 0, 6) }) }) : ![f.w, f.d, f.h].every(function (n) { return whole(n, 1, 10) })) return ['map הוא שורות של גבהים עד 6, או w, d ו-h עד 10']
      if (!cubes.facts(f).total) return ['אין קוביות']
      var out = []
      towers(f).forEach(function (t) { if (!open(f, t[0], t[1], t[2], 0) && !open(f, t[0], t[1], t[2], 1)) out.push(t[2] ? 'קוביות שלא רואים במבנה' : 'מקום ריק שלא רואים במבנה') })
      if ((c.k || cubes.scale(f, c.w, c.h)) < 9) out.push('הקוביות קטנות מדי')
      return out
    },
  }

  /* ---- צורה מאריחים שווים, או על דף משבצות ----
   * cells: שורות של תווים. # ריבוע, . ריק, ו-a b c d חצי ריבוע שהפינה הישרה שלו למעלה משמאל, למעלה מימין, למטה מימין ולמטה משמאל.
   * או rows: [התחלה, אורך] לכל שורה, במספרים של השאלה. tile: 'triangle' = כל ריבוע הוא שני אריחים משולשים */
  var HALF = { a: [[0, 0], [1, 0], [0, 1]], b: [[0, 0], [1, 0], [1, 1]], c: [[1, 0], [1, 1], [0, 1]], d: [[0, 0], [1, 1], [0, 1]] }
  function tileList(f) {
    var out = []
    if (f.rows) f.rows.forEach(function (r, y) { range(r[1]).forEach(function (i) { out.push([r[0] + i, y, '#']) }) })
    else f.cells.forEach(function (s, y) { s.split('').forEach(function (ch, x) { if (ch !== '.') out.push([x, y, ch]) }) })
    return out
  }
  function tilePoly(t) { return (t[2] === '#' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : HALF[t[2]]).map(function (v) { return [t[0] + v[0], t[1] + v[1]] }) }
  /* הצלעות של הצורה: כל קטע ששייך לאריח אחד בלבד */
  function tileEdges(f) {
    var all = {}
    tileList(f).forEach(function (t) { var p = tilePoly(t); p.forEach(function (v, i) { var q = p[(i + 1) % p.length], key = [v, q].map(String).sort().join('|'); all[key] = (all[key] || []).concat([[v, q]]) }) })
    return Object.keys(all).filter(function (k) { return all[k].length === 1 }).map(function (k) { return all[k][0] })
  }
  function tileBox(f) { var p = []; tileList(f).forEach(function (t) { p = p.concat(tilePoly(t)) }); return box(p) }
  var tiles = {
    fields: ['cells', 'rows', 'tile', 'grid', 'bare'],
    scale: function (f, W, H) { var b = tileBox(f), g = f.grid ? 1 : 0; return Math.min((W - 8) / (b.w + g), (H - 8) / (b.h + g), 34) },
    draw: function (c, f) {
      var b = tileBox(f), k = c.k || tiles.scale(f, c.w, c.h), g = f.grid ? .5 : 0, x0 = (c.w - b.w * k) / 2 - b.x * k, y0 = 4 + g * k - b.y * k
      function at(v) { return [x0 + v[0] * k, y0 + v[1] * k] }
      c.h = (b.h + 2 * g) * k + 8
      tileList(f).forEach(function (t) {
        c.s += '<path data-tile="1" d="' + poly(tilePoly(t).map(at)) + '" fill="' + FILL + '"' + (f.bare ? ' stroke="' + FILL + '" stroke-width="1"' : f.grid ? '' : ' stroke="' + EDGE + '" stroke-width="1.5" stroke-linejoin="round"') + '/>'
        if (f.tile === 'triangle' && t[2] === '#') c.s += path(poly([at([t[0], t[1]]), at([t[0] + 1, t[1] + 1])], true), EDGE, 1.5, ' data-cross="1"')
      })
      if (f.grid) {
        var m = '', left = Math.floor((x0 + b.x * k - 2) / k), right = Math.floor((c.w - x0 - (b.x + b.w) * k - 2) / k), i
        for (i = b.x - left; i <= b.x + b.w + right; i++) m += 'M' + r1(x0 + i * k) + ' ' + r1(y0 + (b.y - g) * k) + 'v' + r1((b.h + 2 * g) * k)
        for (i = b.y; i <= b.y + b.h; i++) m += 'M' + r1(x0 + (b.x - left) * k) + ' ' + r1(y0 + i * k) + 'h' + r1((b.w + left + right) * k)
        c.s += '<path d="' + m + '" data-grid="' + r1(k) + '" stroke="' + DUSK + '" stroke-width="1" fill="none"/>'
      }
      c.s += '<path data-outline="1" d="' + tileEdges(f).map(function (e) { return poly(e.map(at), true) }).join('') + '" fill="none" stroke="' + EDGE + '" stroke-width="3" stroke-linecap="round"/>'
    },
    alt: function (f) { return f.grid ? 'צורה על דף משבצות' : 'צורה מכוסה באריחים' },
    facts: function (f) {
      var t = tileList(f), n = t.filter(function (q) { return q[2] === '#' }).length, h = t.length - n, o = { squares: n, halves: h, count: f.tile === 'triangle' ? 2 * n + h : t.length, area: n + h / 2 }
      if (!h) o.p = tileEdges(f).length
      return o
    },
    problems: function (f, c) {
      if (!f.cells === !f.rows) return ['cells או rows, אחד מהם']
      if (f.rows ? f.rows.some(function (r) { return !Array.isArray(r) || r.length !== 2 || !whole(r[0], 0, 30) || !whole(r[1], 1, 30) }) : f.cells.some(function (s) { return !/^[#.abcd]+$/.test(s) })) return ['cells הוא שורות של # . a b c d, ו-rows הוא [התחלה, אורך] לכל שורה']
      if (f.tile && ['square', 'triangle'].indexOf(f.tile) < 0) return ['tile הוא square או triangle']
      var t = tileList(f), out = [], seen = [0], near = {}
      if (!t.length) return ['אין אריחים']
      if (f.tile !== 'triangle' && !f.grid && !f.bare && t.some(function (q) { return q[2] !== '#' })) out.push('אריח חצוי: tile triangle, או grid')
      t.forEach(function (q, i) { var p = tilePoly(q); p.forEach(function (v, j) { var key = [v, p[(j + 1) % p.length]].map(String).sort().join('|'); near[key] = (near[key] || []).concat(i) }) })
      for (var i = 0; i < seen.length; i++) for (var key in near) if (near[key].indexOf(seen[i]) >= 0) near[key].forEach(function (j) { if (seen.indexOf(j) < 0) seen.push(j) })
      if (seen.length < t.length) out.push('הצורה לא מחוברת')
      if ((c.k || tiles.scale(f, c.w, c.h)) < 9) out.push('האריחים קטנים מדי')
      return out
    },
  }

  /* ---- שני מלבנים זה על זה, מיושרים לפינה השמאלית התחתונה: a הכחול מתחת, b הצהוב מעליו ---- */
  var overlay = {
    fields: ['a', 'b', 'grid'],
    scale: function (f, W, H) { return Math.min((W - 12) / Math.max(f.a[0], f.b[0]), (H - 12) / Math.max(f.a[1], f.b[1])) },
    draw: function (c, f) {
      var k = c.k || overlay.scale(f, c.w, c.h), w = Math.max(f.a[0], f.b[0]) * k, h = Math.max(f.a[1], f.b[1]) * k, x = (c.w - w) / 2, y = 6 + h
      ;[[f.a, FILL, EDGE, 'a'], [f.b, '#FFD95A', ASK_INK, 'b']].forEach(function (q) { c.s += '<path data-sheet="' + q[3] + '" d="' + poly([[x, y], [x + q[0][0] * k, y], [x + q[0][0] * k, y - q[0][1] * k], [x, y - q[0][1] * k]]) + '" fill="' + q[1] + '"' + (q[3] === 'b' ? ' fill-opacity=".72"' : '') + ' stroke="' + q[2] + '" stroke-width="3" stroke-linejoin="round"/>' })
      if (f.grid) c.s += grid(x, y - h, Math.max(f.a[0], f.b[0]), Math.max(f.a[1], f.b[1]), k)
      c.h = h + 12
    },
    alt: function () { return 'מלבן כחול, ועליו מלבן צהוב' },
    facts: function (f) {
      var a = f.a, b = f.b
      return { area1: a[0] * a[1], area2: b[0] * b[1], over: Math.min(a[0], b[0]) * Math.min(a[1], b[1]), inside: a[0] === b[0] && a[1] === b[1] ? 3 : b[0] <= a[0] && b[1] <= a[1] ? 2 : a[0] <= b[0] && a[1] <= b[1] ? 1 : 0 }   // inside: 2 הצהוב בתוך הכחול, 1 להפך, 3 שווים, 0 אף אחד
    },
    problems: function (f, c) {
      if (![f.a, f.b].every(function (s) { return Array.isArray(s) && s.length === 2 && s.every(function (n) { return whole(n, 1, 30) }) })) return ['a ו-b הם [רוחב, גובה]']
      var k = c.k || overlay.scale(f, c.w, c.h), out = []
      if ([0, 1].some(function (i) { var d = Math.abs(f.a[i] - f.b[i]); return d && d * k < 10 })) out.push('ההבדל בין המלבנים קטן מדי')
      if (f.grid && k < 9) out.push('המשבצות קטנות מדי')
      return out
    },
  }

  /* ---- פריסה של תיבה: map הוא איפה יש פאה, # או . כמו בפריסה של קובייה. w, h ו-d: מידות התיבה, והפאה הראשונה היא w על h ----
   * המידות של כל פאה באות מגלגול התיבה על הדף, ולכן כל שתי פאות צמודות באותו אורך. odd: [פאה, אורך] פאה במידה לא נכונה */
  function netFaces(f) {
    var X = f.w || 1, Y = f.h || 1, Z = f.d || 1, m = f.map, id = {}, list = [], start = [0, m[0].indexOf('#')]
    m.forEach(function (s, y) { s.split('').forEach(function (ch, x) { if (ch === '#') { id[y + ',' + x] = list.length; list.push([y, x]) } }) })
    var done = {}, out = [], queue = [{ y: start[0], x: start[1], s: { c: 1, o: 2, l: 3, r: 4, u: 5, b: 6 }, X: X, Y: Y, Z: Z, px: 0, py: 0 }], links = 0
    done[start.join()] = 1
    while (queue.length) {
      var q = queue.shift(), s = q.s, i = id[q.y + ',' + q.x], kids = 0
      var next = [
        [0, 1, { c: s.r, o: s.l, l: s.c, r: s.o, u: s.u, b: s.b }, q.Z, q.Y, q.X, function (n) { return [q.px + q.X, q.py] }],
        [0, -1, { c: s.l, o: s.r, r: s.c, l: s.o, u: s.u, b: s.b }, q.Z, q.Y, q.X, function (n) { return [q.px - n.X, q.py] }],
        [-1, 0, { c: s.u, o: s.b, b: s.c, u: s.o, l: s.l, r: s.r }, q.X, q.Z, q.Y, function (n) { return [q.px, q.py - n.Y] }],
        [1, 0, { c: s.b, o: s.u, u: s.c, b: s.o, l: s.l, r: s.r }, q.X, q.Z, q.Y, function (n) { return [q.px, q.py + q.Y] }],
      ]
      next.forEach(function (n) {
        var key = (q.y + n[0]) + ',' + (q.x + n[1])
        if (id[key] == null) return
        links++
        if (done[key]) return
        done[key] = 1; kids++
        var one = { y: q.y + n[0], x: q.x + n[1], s: n[2], X: n[3], Y: n[4], Z: n[5] }
        if (f.odd && f.odd[0] === id[key] + 1) { if (n[1]) one.X = f.odd[1]; else one.Y = f.odd[1] }
        var at = n[6](one); one.px = at[0]; one.py = at[1]
        queue.push(one)
      })
      out[i] = { x: q.px, y: q.py, w: q.X, h: q.Y, side: s.c, kids: kids }
    }
    return { faces: out, count: list.length, reached: Object.keys(done).length, links: links / 2 }
  }
  function netBox(f) { var p = []; netFaces(f).faces.forEach(function (q) { p.push([q.x, q.y], [q.x + q.w, q.y + q.h]) }); return box(p) }
  var OPPOSITE = [0, 2, 1, 4, 3, 6, 5]
  var net = {
    fields: ['map', 'w', 'h', 'd', 'odd', 'mark', 'letters'],
    scale: function (f, W, H) { var b = netBox(f); return Math.min((W - 8) / b.w, (H - 8) / b.h, 48) },
    draw: function (c, f) {
      var b = netBox(f), k = c.k || net.scale(f, c.w, c.h), x0 = (c.w - b.w * k) / 2 - b.x * k, y0 = 4 - b.y * k
      netFaces(f).faces.forEach(function (q, i) {
        var x = x0 + q.x * k, y = y0 + q.y * k, at = (f.letters || []).indexOf(i + 1)
        c.s += '<rect data-side="' + (i + 1) + '" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(q.w * k) + '" height="' + r1(q.h * k) + '" fill="' + (f.mark === i + 1 ? '#FFD95A' : FILL) + '" stroke="' + EDGE + '" stroke-width="' + (c.w < 200 ? 2 : 2.5) + '" stroke-linejoin="round"/>'
        if (at >= 0) write(c, x + q.w * k / 2, y + q.h * k / 2 + 1, LETTERS[at], { size: 18 })
      })
      c.h = b.h * k + 8
    },
    alt: function (f) { return 'פריסה, ' + netFaces(f).count + ' מלבנים צמודים' },
    facts: function (f) {
      var n = netFaces(f), sides = n.faces.map(function (q) { return q.side }), o = { faces: n.count, squares: n.faces.filter(function (q) { return q.w === q.h }).length }
      o.folds = +(n.count === 6 && !f.odd && [1, 2, 3, 4, 5, 6].every(function (s) { return sides.indexOf(s) >= 0 }))
      o.cube = +n.faces.every(function (q) { return q.w === q.h && q.w === n.faces[0].w })
      if (f.mark && f.letters) o.facing = f.letters.indexOf(sides.indexOf(OPPOSITE[sides[f.mark - 1]]) + 1) + 1   // האות של הפאה שמול המסומנת
      return o
    },
    problems: function (f, c) {
      if (!Array.isArray(f.map) || !f.map.length || f.map.some(function (s) { return !/^[#.]+$/.test(s) }) || f.map[0].indexOf('#') < 0) return ['map הוא שורות של # ו-., ובשורה הראשונה יש פאה']
      if ((f.w || f.h || f.d) && ![f.w, f.h, f.d].every(function (n) { return whole(n, 1, 12) })) return ['w, h ו-d ביחד, עד 12']
      var n = netFaces(f), out = [], same = !f.w || f.w === f.h && f.h === f.d
      if (n.count < 4 || n.count > 7) out.push('בפריסה 4 עד 7 פאות')
      if (n.reached < n.count) return out.concat('הפאות לא צמודות')
      if (n.links > n.count - 1 && (!same || f.odd)) return out.concat('פאות בריבוע של 2 על 2: רק בקובייה')
      if (f.odd && (!whole(f.odd[0], 1, n.count) || n.faces[f.odd[0] - 1].kids || f.odd[1] === (n.faces[f.odd[0] - 1].w) && f.odd[1] === n.faces[f.odd[0] - 1].h)) out.push('odd הוא [פאה שבקצה, אורך אחר]')
      n.faces.forEach(function (a, i) { n.faces.slice(i + 1).forEach(function (z) { if (a.x < z.x + z.w - .01 && z.x < a.x + a.w - .01 && a.y < z.y + z.h - .01 && z.y < a.y + a.h - .01) out.push('פאות שעולות זו על זו') }) })
      if (f.mark && !whole(f.mark, 1, n.count) || (f.letters || []).some(function (i) { return !whole(i, 1, n.count) })) out.push('mark ו-letters הם מספרי פאות')
      if (Math.min.apply(null, n.faces.map(function (q) { return Math.min(q.w, q.h) })) * (c.k || net.scale(f, c.w, c.h)) < 8) out.push('הפאות קטנות מדי')
      return out
    },
  }

  /* ---- כמה שרטוטים זה ליד זה, מימין לשמאל. מה שמשווים לפי גודל נשאר באותו קנה מידה ---- */
  function cells(f, c) {
    var n = f.of.length, w = (c.w - (n - 1) * 8) / n, h = c.h - (f.names || f.letters ? 22 : 0), scale = {}
    f.of.forEach(function (g) {
      var t = TYPES[g.type]
      if (n > 1 && t && t.scale && (!t.shares || t.shares(g))) { try { scale[g.type] = Math.min(scale[g.type] || 1e9, t.scale(g, w, h)) } catch (e) { /* הבעיה של השרטוט עצמו נמצאת ב-problems */ } }
    })
    return f.of.map(function (g, i) {
      var t = TYPES[g.type], b = board(w, h)
      if (t && t.scale && (!t.shares || t.shares(g)) && scale[g.type]) b.k = scale[g.type]
      return { g: g, b: b, x: c.w - w - i * (w + 8), name: f.names ? f.names[i] : f.letters ? LETTERS[i] : '' }
    })
  }
  var row = {
    fields: ['of', 'names', 'letters'],
    draw: function (c, f) {
      var list = cells(f, c), h = 0
      list.forEach(function (q) { TYPES[q.g.type].draw(q.b, q.g); h = Math.max(h, q.b.h) })
      list.forEach(function (q) {
        var y = q.g.type === 'solid' || q.g.type === 'cubes' ? h - q.b.h : (h - q.b.h) / 2   // גופים עומדים על אותה רצפה
        c.s += '<g data-cell="1" transform="translate(' + r1(q.x) + ' ' + r1(y) + ')">' + q.b.s + '</g>'
        q.b.t.forEach(function (t) { c.t.push({ x: t.x + q.x, y: t.y + y, w: t.w, h: t.h, s: t.s }) })
        if (q.name) write(c, q.x + q.b.w / 2, h + 11, q.name)
      })
      c.h = h + (f.names || f.letters ? 22 : 0)
    },
    alt: function (f) { return f.of.map(function (g, i) { return (f.names ? f.names[i] + ': ' : f.letters ? LETTERS[i] + ': ' : '') + TYPES[g.type].alt(g) }).join('. ') },
    facts: function (f) { var o = {}; f.of.forEach(function (g, i) { var q = TYPES[g.type].facts(g); for (var k in q) o['abcd'[i] + '_' + k] = q[k] }); return o },
    problems: function (f, c) {
      if (!Array.isArray(f.of) || f.of.length < 2 || f.of.length > 4) return ['of הוא 2 עד 4 שרטוטים']
      if (f.of.some(function (g) { return !g || !TYPES[g.type] || g.type === 'row' })) return ['סוג שרטוט לא מוכר בתוך row']
      if (f.names && f.names.length !== f.of.length) return ['names צריך שם לכל שרטוט']
      var out = []
      cells(f, c).forEach(function (q) { out = out.concat(check(q.g, q.b)) })
      return out
    },
  }

  var TYPES = {
    line: line, rect: { fields: ['w', 'h', 'cut', 'hide', 'bare', 'grid', 'ruler', 'cover', 'split', 'splitRows'] }, poly: { fields: ['sides', 'hide', 'bare', 'turn'] }, shape: shape, angle: angle, path: broken, ruler: ruler,
    blocks: blocks, digits: digits, items: items, groups: groups, array: array, money: money, clock: clock,
    table: table, bars: bars, picto: picto, numbers: numbers, column: column, math: math, solid: solid, cubes: cubes, tiles: tiles, overlay: overlay, net: net, row: row,
  }
  ;['rect', 'poly'].forEach(function (t) { for (var k in sided) TYPES[t][k] = sided[k] })

  /* מה לא תקין: שדות, המידות של הסוג, וטקסטים שיוצאים מהציור או עולים זה על זה */
  function check(f, c) {
    var t = TYPES[f.type], out = [], w = c.w, h = c.h
    if (!t) return ['סוג שרטוט לא מוכר: ' + f.type]
    for (var key in f) if (key !== 'type' && key !== 'unit' && t.fields.indexOf(key) < 0) out.push('שדה לא מוכר ב-' + f.type + ': ' + key)
    if (JSON.stringify(f).indexOf('null') >= 0) return out.concat('ערך שאינו מספר בשרטוט')
    try { out = out.concat(t.problems(f, c)) } catch (e) { return out.concat('חסר שדה ב-' + f.type) }
    if (out.length) return out
    t.draw(c, f)
    if (c.h > h + .5) out.push('השרטוט גבוה מדי: ' + Math.round(c.h) + ' מתוך ' + h)
    c.t.forEach(function (a, i) {
      if (a.x < -1 || a.x + a.w > w + 1 || a.y < -1 || a.y + a.h > c.h + 1) out.push('הטקסט ' + a.s + ' יוצא מהשרטוט')
      c.t.slice(i + 1).forEach(function (b) { if (a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5) out.push('הטקסטים ' + a.s + ' ו-' + b.s + ' עולים זה על זה') })
    })
    return out
  }
  function sheet(size) { var s = SIZES[size || 'question']; return board(s[0], s[1]) }
  function drawn(f, size) { var c = sheet(size); c.sheet = c.h; TYPES[f.type].draw(c, f); return c }

  return {
    types: Object.keys(TYPES), shapes: Object.keys(KINDS).concat(Object.keys(ROUND)), solids: Object.keys(SOLIDS).concat(Object.keys(SMOOTH)), items: Object.keys(ITEMS), letters: LETTERS,
    svg: function (f, size) {
      var c = drawn(f, size), h = size === 'answer' ? c.sheet : Math.ceil(c.h)   // שלוש תשובות מצוירות תמיד באותו קנה מידה
      return '<svg viewBox="0 ' + (size === 'answer' ? r1((c.h - h) / 2) : 0) + ' ' + c.w + ' ' + h + '" width="100%" role="img" aria-label="' + TYPES[f.type].alt(f).replace(/"/g, '״').replace(/</g, '&lt;') + '" style="display:block" direction="ltr" font-family="Rubik,Arial,sans-serif" font-size="' + FONT + '" font-weight="500" fill="' + INK + '">' + c.s + '</svg>'
    },
    problems: function (f, size) { return check(f, sheet(size)) },
    facts: function (f) { return TYPES[f.type].facts(f) },
    numbers: function (f, size) { return drawn(f, size).t.reduce(function (all, t) { return all.concat((t.s.match(/-?\d+(\.\d+)?/g) || []).map(Number)) }, []) },
    sides: sides, labels: labels,
  }
})
