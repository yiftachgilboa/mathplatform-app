/*
 * מנוע השאלות של העולמות (docs/worlds/README.md ← ״מאגר השאלות״). קובץ המקור, נערך ביד.
 *   KidodoQuestions.make(q, rnd)       שאלה מהמאגר ← { id, level, text, choices, answer, unit, hint או explain, figure }
 *   KidodoQuestions.build(q, values)   אותו דבר במספרים נתונים, לפי סדר המאגר (answer, wrong…)
 *   KidodoQuestions.combos(q)          כל צירופי המספרים שמותרים בשאלה
 *   KidodoQuestions.draw(q, rnd)       צירוף אחד מהם, בהגרלה
 *   KidodoQuestions.round(list, level, seen)  חמש שאלות לקרב ברמה 1, 2 או 3, מהקל לקשה. seen: מה נשאל בקרבות האחרונים (key), מהישן לחדש
 *   KidodoQuestions.speech(text)       משפט להקראה בקול הדפדפן בלבד: לא נרשם כהקלטה חסרה
 *   KidodoQuestions.parts(text)        [{ s, ltr }]: תרגיל בתוך משפט (ltr) נכתב תמיד משמאל לימין
 * say (רשות): מה מוקרא במקום text, כשההקראה הייתה מגלה את התשובה
 * pick (רשות): עם choices, במקום answer. ביטוי שיוצא ממנו מספר התשובה הנכונה, 1 = הראשונה: כשהנכונה תלויה במספרים
 * explain (במקום hint): 2 או 3 צעדים שמראים את הדרך, [{ text, figure }]. האחרון נגמר ב-? והילד משלים
 * תשובה יכולה להיות גם שרטוט: { type: 'clock', … }, ואז answer ו-choices הם השרטוטים עצמם
 * עובד בדפדפן (window.KidodoQuestions) וב-Node (require), בלי eval.
 */
(function (root, make) {
  var api = make()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.KidodoQuestions = api
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'

  /* ביטוי: + - * / % ( ), השוואות, && ושמות של משתנים */
  var LEVELS = [['&&'], ['==', '!=', '<=', '>=', '<', '>'], ['+', '-'], ['*', '/', '%']]
  var OPS = {
    '&&': function (a, b) { return a && b }, '==': function (a, b) { return a === b }, '!=': function (a, b) { return a !== b },
    '<=': function (a, b) { return a <= b }, '>=': function (a, b) { return a >= b }, '<': function (a, b) { return a < b }, '>': function (a, b) { return a > b },
    '+': function (a, b) { return a + b }, '-': function (a, b) { return a - b }, '*': function (a, b) { return a * b },
    '/': function (a, b) { return a / b }, '%': function (a, b) { return a % b },
  }
  function calc(expr, vars) {
    if (typeof expr === 'number') return expr
    var toks = expr.match(/\d+|[a-z]\w*|&&|[=!<>]=|\S/gi) || [], i = 0
    function atom() {
      var t = toks[i++]
      if (t === '(') { var v = level(0); if (toks[i++] !== ')') throw new Error('חסר ) ב-' + expr); return v }
      if (/^\d+$/.test(t)) return Number(t)
      if (t && Object.prototype.hasOwnProperty.call(vars, t)) return vars[t]
      throw new Error('לא מוכר: ' + t + ' בתוך ' + expr)
    }
    function level(n) {
      if (n === LEVELS.length) return atom()
      var v = level(n + 1)
      while (LEVELS[n].indexOf(toks[i]) >= 0) v = OPS[toks[i++]](v, level(n + 1))
      return v
    }
    var out = level(0)
    if (i < toks.length) throw new Error('לא מוכר: ' + toks[i] + ' בתוך ' + expr)
    return out
  }

  /* מספר במילים, 0 עד 10,000, בלשון ספירה (נקבה): ״שלושת אלפים ארבע מאות וחמש״ */
  var ONES = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע']
  var TEENS = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלוש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה']
  var TENS = ['', '', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים']
  var HUNDREDS = ['', 'מאה', 'מאתיים', 'שלוש מאות', 'ארבע מאות', 'חמש מאות', 'שש מאות', 'שבע מאות', 'שמונה מאות', 'תשע מאות']
  var THOUSANDS = ['', 'אלף', 'אלפיים', 'שלושת אלפים', 'ארבעת אלפים', 'חמשת אלפים', 'ששת אלפים', 'שבעת אלפים', 'שמונת אלפים', 'תשעת אלפים', 'עשרת אלפים']
  function words(n) {
    if (n === 0) return 'אפס'
    if (!(n > 0 && n <= 10000 && n % 1 === 0)) throw new Error('אין מילים למספר ' + n)
    var t = Math.floor(n / 10) % 10, u = n % 10
    var list = [THOUSANDS[Math.floor(n / 1000)], HUNDREDS[Math.floor(n / 100) % 10]].concat(t === 1 ? [TEENS[u]] : [TENS[t], ONES[u]]).filter(Boolean)
    if (list.length > 1) list[list.length - 1] = 'ו' + list[list.length - 1]
    return list.join(' ')
  }

  /* מספר באותיות, 1 עד 999: ל׳, כ״ג. 15 ו-16 הם ט״ו ו-ט״ז */
  function gematria(n) {
    if (!(n > 0 && n < 1000 && n % 1 === 0)) throw new Error('אין אותיות למספר ' + n)
    var u = n % 10, t = Math.floor(n / 10) % 10, h = Math.floor(n / 100), out = ''
    for (; h > 4; h -= 4) out += 'ת'
    out += ' קרשת'.charAt(h).trim() + (t === 1 && (u === 5 || u === 6) ? 'ט' + 'וז'.charAt(u - 5) : ' יכלמנסעפצ'.charAt(t).trim() + ' אבגדהוזחט'.charAt(u).trim())
    return out.length === 1 ? out + '׳' : out.slice(0, -1) + '״' + out.slice(-1)
  }

  /* {ביטוי} בתוך טקסט. {#ביטוי}: האות של שרטוט בשורה, 1 = א. {@ביטוי}: המספר במילים. {^ביטוי}: המספר באותיות. {<a:b}: הסימן שבין a ל-b */
  function sign(a, b) { return a < b ? '<' : a > b ? '>' : '=' }
  function fill(text, vars) {
    return text.replace(/\{([#@<^]?)([^}]*)\}/g, function (_m, as, e) { if (as === '<') { var s = e.split(':'); return sign(calc(s[0], vars), calc(s[1], vars)) } var n = calc(e, vars); return as === '#' ? 'אבגדהו'.charAt(n - 1) : as === '@' ? words(n) : as === '^' ? gematria(n) : String(n) })
  }
  /* תשובה: ביטוי שיוצא ממנו מספר, טקסט עם {}, או שרטוט */
  function value(v, vars) { return v && typeof v === 'object' ? figure(v, vars) : typeof v === 'string' && v.indexOf('{') >= 0 ? fill(v, vars) : calc(v, vars) }

  /* vars: [מ, עד] או { in: [ערכים] }. let: ערכים שמחושבים מהם. where: תנאים על המספרים */
  function options(r) {
    if (!Array.isArray(r)) return r.in
    var out = []
    for (var n = r[0]; n <= r[1]; n++) out.push(n)
    return out
  }
  function complete(q, base) {
    var v = Object.assign({}, base)
    for (var k in q.let || {}) v[k] = calc(q.let[k], v)
    return (q.where || []).every(function (w) { return calc(w, v) }) ? v : null
  }
  function combos(q) {
    var list = [{}]
    Object.keys(q.vars || {}).forEach(function (k) {
      var opts = options(q.vars[k]), next = []
      list.forEach(function (v) { opts.forEach(function (n) { var o = Object.assign({}, v); o[k] = n; next.push(o) }) })
      list = next
    })
    return list.map(function (v) { return complete(q, v) }).filter(Boolean)
  }

  /* שרטוט: כל ערך הוא ביטוי, חוץ משדות של שמות (NAMES) ומטקסט בעברית או ״?״. בטקסט ממלאים {} */
  var NAMES = ['type', 'kind', 'look', 'item', 'list', 'part', 'text', 'lines', 'cells', 'tile']
  function figure(f, vars) {
    function read(v, name) {
      if (Array.isArray(v)) return v.map(function (e) { return read(e, name) })
      if (v && typeof v === 'object') return figure(v, vars)
      return typeof v === 'string' && (name || /[א-ת?{]|^[#.]+$/.test(v)) ? fill(v, vars) : calc(v, vars)
    }
    var out = {}
    for (var k in f) out[k] = read(f[k], NAMES.indexOf(k) >= 0)
    return out
  }

  function build(q, vars) {
    var fixed = !!q.choices, choices = fixed && q.choices.map(function (c) { return typeof c === 'string' ? fill(c, vars) : c })
    var answer = q.pick ? choices[calc(q.pick, vars) - 1] : fixed ? q.answer : value(q.answer, vars)
    var out = {
      id: q.id, level: q.level, text: fill(q.text, vars), answer: answer, unit: q.unit || '', hint: q.hint,
      choices: fixed ? choices : [answer].concat(q.wrong.map(function (w) { return value(w, vars) })),
    }
    if (q.say) out.say = fill(q.say, vars)
    function drawing(f) { var o = figure(f, vars); if (q.unit && !o.unit) o.unit = q.unit; return o }
    if (q.figure) out.figure = drawing(q.figure)
    if (q.explain) out.explain = q.explain.map(function (s) { return s.figure ? { text: fill(s.text, vars), figure: drawing(s.figure) } : { text: fill(s.text, vars) } })
    return out
  }

  function draw(q, rnd) {
    var names = Object.keys(q.vars || {})
    for (var n = 0; n < 200; n++) {
      var v = {}
      names.forEach(function (k) { var o = options(q.vars[k]); v[k] = o[Math.floor(rnd() * o.length)] })
      v = complete(q, v)
      if (v) return v
    }
    return combos(q)[0]
  }
  function make(q, rnd) {
    rnd = rnd || Math.random
    var out = build(q, draw(q, rnd)), c = out.choices
    for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = c[i]; c[i] = c[j]; c[j] = t }
    return out
  }

  /*
   * קרב: ארבע שאלות מהרמה שבחרו, ואחת מהרמה שלידה (יש ארבע בכל רמה, ובקרב לא חוזרים על שאלה).
   * קודם שאלות שלא נשאלו, ואחריהן אלה שנשאלו הכי מזמן. שאלה שחוזרת מגיעה עם מספרים אחרים.
   */
  var PLANS = { 1: [1, 1, 1, 1, 2], 2: [1, 2, 2, 2, 2], 3: [2, 3, 3, 3, 3] }
  function key(m) { return m.id + '|' + m.text + '|' + JSON.stringify(m.figure || '') }
  function round(list, level, seen, rnd) {
    rnd = rnd || Math.random; seen = seen || []
    var used = {}
    function last(q) { return seen.reduce(function (at, k, i) { return k.indexOf(q.id + '|') === 0 ? i : at }, -1) }
    var levels = PLANS[level]
    var picked = levels.map(function (l) {
      var best = list.filter(function (q) { return q.level === l && !used[q.id] })
        .map(function (q) { return { q: q, at: last(q), r: rnd() } })
        .sort(function (a, b) { return a.at - b.at || a.r - b.r })[0].q
      used[best.id] = true
      return { q: best, l: l, r: rnd() }
    })
    return picked.sort(function (a, b) { return a.l - b.l || a.r - b.r }).map(function (p) {
      for (var n = 0, m; n < 30; n++) { m = make(p.q, rnd); m.key = key(m); if (seen.indexOf(m.key) < 0) break }
      return m
    })
  }

  /* תרגיל או סימן בתוך משפט בעברית, גם עם סוגריים ועם ≈: בלי זה 25 + 4 = 29 מוצג הפוך, ו-< נראה כמו > */
  function parts(text) {
    var out = [], at = 0
    String(text).replace(/\(?(?:\d+|\?|_+)(?:\s*[+−×:=<>≈]\s*\(?(?:\d+|\?|_+)\)?)+|[<>]/g, function (m, i) {
      if (i > at) out.push({ s: text.slice(at, i) })
      out.push({ s: m, ltr: true }); at = i + m.length
      return m
    })
    if (at < String(text).length) out.push({ s: String(text).slice(at) })
    return out
  }

  /* kidodoDevice: kidodo-practice.js לא פונה לשרת ההקלטות, ולכן `npm run voice` לא יקליט את המאגר */
  function speech(text) {
    var u = new SpeechSynthesisUtterance(text)
    u.lang = 'he-IL'
    u.kidodoDevice = true
    return u
  }

  return { calc: calc, words: words, combos: combos, draw: draw, build: build, make: make, round: round, parts: parts, speech: speech }
})
