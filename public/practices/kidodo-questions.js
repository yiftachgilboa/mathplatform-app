/*
 * מנוע השאלות של העולמות (docs/worlds/README.md ← ״מאגר השאלות״). קובץ המקור, נערך ביד.
 *   KidodoQuestions.make(q, rnd)       שאלה מהמאגר ← { id, level, text, choices, answer, unit, hint, figure }
 *   KidodoQuestions.build(q, values)   אותו דבר במספרים נתונים, לפי סדר המאגר (answer, wrong…)
 *   KidodoQuestions.combos(q)          כל צירופי המספרים שמותרים בשאלה
 *   KidodoQuestions.draw(q, rnd)       צירוף אחד מהם, בהגרלה
 *   KidodoQuestions.round(list, stars, seen)  חמש שאלות לקרב, מהקל לקשה. seen: מה נשאל בקרבות האחרונים (key), מהישן לחדש
 *   KidodoQuestions.speech(text)       משפט להקראה בקול הדפדפן בלבד: לא נרשם כהקלטה חסרה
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

  /* {ביטוי} בתוך טקסט */
  function fill(text, vars) { return text.replace(/\{([^}]*)\}/g, function (_m, e) { return String(calc(e, vars)) }) }
  /* תשובה: ביטוי שיוצא ממנו מספר, או טקסט עם {} */
  function value(v, vars) { return typeof v === 'string' && v.indexOf('{') >= 0 ? fill(v, vars) : calc(v, vars) }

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

  /* שרטוט: type נשאר, וכל השאר ביטויים */
  function figure(f, vars) {
    var out = { type: f.type }
    for (var k in f) if (k !== 'type') out[k] = Array.isArray(f[k]) ? f[k].map(function (e) { return calc(e, vars) }) : calc(f[k], vars)
    return out
  }

  function build(q, vars) {
    var fixed = !!q.choices, answer = fixed ? q.answer : value(q.answer, vars)
    var out = {
      id: q.id, level: q.level, text: fill(q.text, vars), answer: answer, unit: q.unit || '', hint: q.hint,
      choices: fixed ? q.choices.slice() : [answer].concat(q.wrong.map(function (w) { return value(w, vars) })),
    }
    if (q.figure) { out.figure = figure(q.figure, vars); if (q.unit) out.figure.unit = q.unit }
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
   * קרב: ארבע שאלות מהרמה שמנסים לעבור (כוכב לכל רמה שעברו), ואחת מהרמה שלידה. אחרי שלושה כוכבים: מכל הרמות.
   * קודם שאלות שלא נשאלו, ואחריהן אלה שנשאלו הכי מזמן. שאלה שחוזרת מגיעה עם מספרים אחרים.
   */
  var PLANS = [[1, 1, 1, 1, 2], [1, 2, 2, 2, 2], [2, 3, 3, 3, 3], [1, 2, 2, 3, 3]]
  function key(m) { return m.id + '|' + m.text + '|' + JSON.stringify(m.figure || '') }
  function round(list, stars, seen, rnd) {
    rnd = rnd || Math.random; seen = seen || []
    var used = {}
    function last(q) { return seen.reduce(function (at, k, i) { return k.indexOf(q.id + '|') === 0 ? i : at }, -1) }
    var levels = PLANS[Math.min(stars, 3)]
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

  /* kidodoDevice: kidodo-practice.js לא פונה לשרת ההקלטות, ולכן `npm run voice` לא יקליט את המאגר */
  function speech(text) {
    var u = new SpeechSynthesisUtterance(text)
    u.lang = 'he-IL'
    u.kidodoDevice = true
    return u
  }

  return { calc: calc, combos: combos, draw: draw, build: build, make: make, round: round, speech: speech }
})
