/*
 * kidodo — the link between a practice page (התנסות) and the course.
 *
 * The course opens a practice as a full page:
 *   /practices/<name>.html?childId=…&courseId=…&lessonId=…
 * The practice calls:
 *   KidodoPractice.exercise()        — EVERY practice (stage 2) calls it when a new exercise starts: a mistake in the last one
 *                                      brings the practice back after one game (lib/course/track.ts)
 *   KidodoPractice.answer(correct, id) — one answer (saved as a stage-2 answer, does not count for mastery)
 *                                     id = the question, only in the worlds' duel (fills the magic meter)
 *   KidodoPractice.complete(extra)   — marks stage 2 as done (returns a Promise, never throws)
 *                                      extra.coins = a game where the child collects coins: it is paid what it collected (up to 100)
 *   KidodoPractice.next()            — back to the course, on the next stage (3)
 *   KidodoPractice.exit()            — back to the course, on this stage (2)
 *   KidodoPractice.claimCorner()     — inside the course: the top-left slot is free for the course's enlarge/shrink button
 *   KidodoPractice.started()         — the worlds' duel only: the child chose a level (leaving before that changes nothing)
 *   KidodoPractice.look()            — what the child's hero wears (for LP.hero); {} = the default hero
 *   KidodoPractice.onLook(fn)        — fn(look) when it changes while the game is open
 *   KidodoPractice.reward()          — coins for finishing this stage (shown in the game)
 *   KidodoPractice.coinBadge(el)     — EVERY end screen shows it: fills the element with the coins really earned (call complete()
 *                                      first). In React: <div ref={KP.coinBadge}/>
 *   KidodoPractice.onResume(fn)      — fn() when the child is back after a pause and no sentence was cut (say the instruction again)
 * Opened alone (no params), nothing is saved, and next/exit go to /course.
 *
 * On MATHPLATFORM (מתיקה): /practices/<name>.html?childId=…&gameId=kidodo-<name> (from /games/kidodo-<name>).
 * Every course game is also a platform game (lib/course/platformGames.ts). complete() saves a GAME_OVER
 * (stars = extra.stars, or 3) through /api/sdk/event — progress + coins like any platform game —
 * and next/exit go back to the child's board (/child/<id>). Nothing to change in a game for this.
 *
 * Embedded: the course normally shows the practice inside its stage, in an
 * <iframe> (small, with an enlarge button). Then next/exit/complete do not
 * navigate – they tell the course page through postMessage({ kidodo: … }).
 *
 * A game in stage 3 (practice) or 4 (enrichment) is opened by the course as a
 * full page with &courseStage=3|4 — then answers, complete and next/exit use
 * that stage (stage-3 answers count for mastery).
 *
 * Pause: inside the course the game loads frozen and silent, and starts only
 * when the child taps Play (PracticeStage.tsx calls KidodoPause.play()). The
 * course pauses it when the shop opens or the tab is hidden, and the child taps
 * Play again. While paused the game's clock stands still: setTimeout,
 * setInterval, requestAnimationFrame, performance.now, CSS / Web animations,
 * Web Audio and speech. A sentence that was cut starts again from its beginning.
 * A game needs no code for this, as long as it measures time with
 * performance.now() (not Date.now()). The old SDK games get this same file from
 * the course, with data-run (= already running).
 */

/* ---------- the pausable clock, sound and speech ---------- */
(function () {
  if (window.KidodoPause) return
  var me = document.currentScript
  var embedded = false
  try { embedded = window.parent !== window && window.parent.location.origin === location.origin } catch (e) {}
  var paused = embedded && !(me && me.hasAttribute('data-run'))
  var played = !paused          // the child already tapped Play once
  var hooks = []

  /* the clock */
  var N = {
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
    raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window),
    now: performance.now.bind(performance),
  }
  var lost = 0, stoppedAt = paused ? N.now() : 0      // lost = time spent paused
  function now() { return (paused ? stoppedAt : N.now()) - lost }
  // inside a frame the clock stands on the time of the frame; given = the latest time the game was told (time never goes back)
  var frameNow = null, given = 0
  try { performance.now = function () { return frameNow != null ? frameNow : (given = now()) } } catch (e) {}

  var ids = 1e6, timers = new Map(), frames = new Map()     // our own ids, far above the browser's
  function arm(t) {
    t.from = N.now()
    t.native = N.setTimeout(function () {
      t.native = null
      if (t.every != null) { t.left = t.every; arm(t) } else timers.delete(t.id)
      t.fn.apply(window, t.args)
    }, t.left)
  }
  function timer(fn, ms, args, repeat) {
    ms = Math.max(0, Number(ms) || 0)
    var t = { id: ++ids, fn: typeof fn === 'function' ? fn : function () {}, args: args, left: ms, every: repeat ? Math.max(4, ms) : null, native: null }
    timers.set(t.id, t)
    if (!paused) arm(t)
    return t.id
  }
  function clear(id) {
    var t = timers.get(id)
    if (!t) { N.clearTimeout(id); return }
    if (t.native != null) N.clearTimeout(t.native)
    timers.delete(id)
  }
  window.setTimeout = function (fn, ms) { return timer(fn, ms, [].slice.call(arguments, 2), false) }
  window.setInterval = function (fn, ms) { return timer(fn, ms, [].slice.call(arguments, 2), true) }
  window.clearTimeout = window.clearInterval = clear

  // a frozen game still draws for a moment after loading and after its size changes (its picture must be right)
  var drawUntil = N.now() + 4000
  // the time a frame gets is the time of the picture (as the browser gives it), not of the moment its code happens to run:
  // after heavy drawing that is later, and what flies by it trembles
  function frame(f) {
    f.native = N.raf(function (ts) {
      f.native = null; frames.delete(f.id)
      var n = now(), late = N.now() - ts
      given = paused || !(late > 0 && late < 250) ? n : Math.max(Math.min(given, n), n - late)
      frameNow = given
      try { f.fn(given) } finally { frameNow = null }
    })
  }
  window.requestAnimationFrame = function (fn) {
    var f = { id: ++ids, fn: fn, native: null }
    frames.set(f.id, f)
    if (!paused || N.now() < drawUntil) frame(f)
    return f.id
  }
  window.cancelAnimationFrame = function (id) {
    var f = frames.get(id)
    if (!f) { N.caf(id); return }
    if (f.native != null) N.caf(f.native)
    frames.delete(id)
  }
  function wakeFrames() { Array.from(frames.values()).forEach(function (f) { if (f.native == null) frame(f) }) }
  window.addEventListener('resize', function () { if (paused) { drawUntil = Math.max(drawUntil, N.now() + 600); wakeFrames() } })

  /* CSS and Web animations: before the first Play they run freely (they are silent), later they stop in the middle */
  var stopped = []
  var css = document.createElement('style')
  css.textContent = '.kidodo-paused *,.kidodo-paused *::before,.kidodo-paused *::after{animation-play-state:paused!important}'
  ;(document.head || document.documentElement).appendChild(css)
  function stopAnimations() {
    document.documentElement.classList.add('kidodo-paused')     // CSS animations
    try {
      stopped = document.getAnimations().filter(function (a) { return a.playState === 'running' && !a.animationName })   // Web animations and transitions
      stopped.forEach(function (a) { a.pause() })
    } catch (e) { stopped = [] }
  }
  function goAnimations() {
    document.documentElement.classList.remove('kidodo-paused')
    stopped.forEach(function (a) { try { if (a.playState === 'paused') a.play() } catch (e) {} })
    stopped = []
  }

  /* sound: every Web Audio context of the game sleeps while it is paused, and so does <audio> / <video> */
  var contexts = [], media = []
  ;['AudioContext', 'webkitAudioContext'].forEach(function (name) {
    var Real = window[name]
    if (!Real || Real.kidodo) return
    var resume = Real.prototype.resume
    function Ctx(opts) {
      var c = opts ? new Real(opts) : new Real()
      c.resume = function () { return paused ? Promise.resolve() : resume.call(c) }
      contexts.push(c)
      if (paused) c.suspend().catch(function () {})
      return c
    }
    Ctx.prototype = Real.prototype
    Ctx.kidodo = true
    window[name] = Ctx
  })
  function stopAudio() {
    contexts = contexts.filter(function (c) { return c.state !== 'closed' })
    contexts.forEach(function (c) { c.suspend().catch(function () {}) })
    media = Array.from(document.querySelectorAll('audio,video')).filter(function (m) { return !m.paused })
    media.forEach(function (m) { m.pause() })
  }
  function goAudio() {
    contexts.forEach(function (c) { if (c.state !== 'closed') c.resume().catch(function () {}) })
    media.forEach(function (m) { m.play().catch(function () {}) })
    media = []
  }

  /*
   * recorded voice (/api/tts → ElevenLabs recordings made ahead with `npm run voice`): a Hebrew utterance the game
   * speaks is played as a saved recording instead of the device's voice — the same voice on every device.
   * pitch < .95 = the man's voice (George, the detective), otherwise Jessica. A sentence not recorded yet (404)
   * is said by the device's voice, and the server notes it for the next recording run. A sentence with numbers is
   * put together from recorded pieces (withNumbers below) and only the pieces are noted. The game gets the same 'start' /
   * 'end' / 'error' events as from speechSynthesis. Without the server (or when it fails) the device's
   * voice speaks, as before; with no Hebrew voice either, 'end' comes after the time it takes to read.
   * window.KidodoVoice exists while the cloud voice may be on: games speak even without a Hebrew voice.
   */
  var cloud = (function () {
    var on = null, el = null, cur = null, queue = [], unlocked = false
    window.KidodoVoice = { on: null }
    // KidodoDraft: a page whose words are not final (story.html) — the device's voice, and nothing is noted for recording
    var ready = (window.KidodoDraft ? Promise.resolve({ ok: false }) : fetch('/api/tts')).then(function (r) { return r.ok ? r.json() : { on: false } })
      .then(function (j) { on = !!(j && j.on) }, function () { on = false })
      .then(function () { window.KidodoVoice.on = on; if (!on) window.KidodoVoice = null })
    var HE = /[א-ת]/
    function url(u) {
      var man = (u.pitch == null ? 1 : u.pitch) < .95
      return '/api/tts?v=' + (man ? 'george' : 'jessica') + '&t=' + encodeURIComponent(u.text.trim())
    }
    function fire(u, type) {
      var e
      try { e = new SpeechSynthesisEvent(type, { utterance: u }) } catch (x) { e = new Event(type) }
      try { u.dispatchEvent(e) } catch (x) {}
    }
    function player() {
      if (!el) { el = new Audio(); el.preload = 'auto' }
      return el
    }
    // on phones a sound may start only from a tap: one silent sound in the first tap opens this player for good
    function unlock() {
      if (unlocked || cur) return   // never cut a sentence that is playing
      unlocked = true
      try { var a = player(); a.src = SILENT; a.play().catch(function () { unlocked = false }) } catch (e) { unlocked = false }
    }
    function hebrewVoice() {
      try { return synth.getVoices().some(function (v) { return /^(he|iw)/i.test(v.lang) }) } catch (e) { return false }
    }
    function finish(u) { if (cur === u) { cur = null; fire(u, 'end'); next() } }
    // the cloud voice did not work for this sentence: the device's voice, or just the time it takes to read
    function fallback(u) {
      if (cur !== u) return
      cur = null
      if (u.voice || hebrewVoice()) {
        // a woman's line (Jessica) and the device has only a man's Hebrew voice (Windows: Asaf): higher, so the voice
        // does not jump between a woman and a man until the sentence is recorded (Yiftach, 5.12.2026)
        if ((u.pitch == null ? 1 : u.pitch) >= .95 && !(u.voice && /hila|female|carmit/i.test(u.voice.name))) u.pitch = Math.max(u.pitch || 1, 1.5)
        u.addEventListener('end', next); u.addEventListener('error', next)
        try { real.speak(u); return } catch (e) {}
      }
      var me = u
      cur = me
      setTimeout(function () { finish(me) }, 900 + u.text.length * 60)
    }
    function playSrc(u, src, speed) {
      if (cur !== u) return
      var a = player()
      a.onended = function () { finish(u) }
      a.onerror = function () { fallback(u) }
      if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null }
      if (/^blob:/.test(src)) blobUrl = src
      a.src = src
      a.defaultPlaybackRate = a.playbackRate = speed || 1   // the pitch stays (preservesPitch is on by default)
      try { a.preservesPitch = a.webkitPreservesPitch = true } catch (e) {}
      var go = a.play()
      if (u.kidodoRetryOnTap && go && go.then) {
        // An autoplay rejection is not a spoken sentence. Let the game retry in a gesture.
        go.then(function () { if (cur === u) fire(u, 'start') }, function (err) {
          if (cur !== u) return
          if (err && err.name === 'NotAllowedError') {
            cur = null; fire(u, 'error'); next()
          } else fallback(u)
        })
      } else {
        fire(u, 'start')
        if (go && go.catch) go.catch(function () { fallback(u) })
      }
    }
    var blobUrl = null

    /*
     * sentences with numbers (the numbers change from game to game, so they are not recorded whole):
     * first ask for the whole sentence without noting it (&probe=1 — a fixed sentence may be recorded),
     * and if it is not there, put it together from recorded pieces: the text between the numbers + each number
     * (״הגענו לקומה״ + ״שֶׁבַע״). The silence at the edges of every piece is cut, and a short pause is put between them
     * (longer after a comma or a full stop). The pieces are a short, fixed list, so they are noted and recorded once.
     * One piece missing = the device's voice for the whole sentence (and the missing pieces are noted).
     * window.KidodoVoice.forceParts = true skips the whole sentence (for listening tests).
     * A sentence with numbers is never noted whole (the numbers change every game — recording one game's sentences
     * is a waste); only its pieces are. Approved by ear (Yiftach, 3.12.2026). ?parts=0 in the address = the device's
     * voice instead of the pieces (to compare).
     */
    var PARTS = !/[?&]parts=0/.test(location.search)
    var NIK = /[֑-ׇ]/g
    var NUMW = {}
    ;('אפס אחת אחד שתיים שתים שתי שניים שנים שלוש שלושה ארבע ארבעה חמש חמישה שש שישה שבע שבעה שמונה תשע תשעה ' +
      'עשר עשרה עשרים שלושים ארבעים חמישים שישים שבעים שמונים תשעים מאה מאתיים מאות').split(' ').forEach(function (w) { NUMW[w] = 1 })
    function isNum(word) {
      var w = word.replace(NIK, '').replace(/[^א-ת]/g, '')
      return !!(NUMW[w] || (w.length > 2 && w.charAt(0) === 'ו' && NUMW[w.slice(1)]))
    }
    function hasNum(text) { return text.split(/\s+/).some(isNum) }
    function parts(text) {
      var words = text.replace(/[‎‏⁦-⁩]/g, '').split(/\s+/).filter(Boolean), out = [], group = [], num = false
      function push() {
        if (!group.length) return
        var last = group[group.length - 1], t = group.join(' ')
        t = num ? t.replace(/^[^א-ת֑-ׇ]+|[^א-ת֑-ׇ]+$/g, '') : t.replace(/^[\s,.:;!?\-–]+/, '')
        var end = /[.!?:]$/.test(last) ? 'stop' : /[,;]$/.test(last) ? 'comma' : ''
        if (/[א-ת]/.test(t)) out.push({ t: t, end: end, num: num })
        else if (out.length && end) out[out.length - 1].end = end
        group = []
      }
      words.forEach(function (w) {
        var n = isNum(w), cut = num && n && group.length && /[.,!?:;]$/.test(group[group.length - 1])
        if (n !== num || cut) { push(); num = n }
        group.push(w)
      })
      push()
      return out
    }
    /* how the pieces are put together (seconds). gap: the pause after a piece — by how the text there ends
     * (a full stop / a comma / nothing); below 0 = the pieces overlap with a short cross-fade. pad: air kept at
     * the edges of a piece; th: what counts as silence; speed: the whole sentence faster (pitch unchanged).
     * window.KidodoVoice.partsSet overrides any of them (the listening test page). */
    var SET = { gap: { stop: .2, comma: .05, '': 0 }, pad: .015, th: .012, speed: 1, cut: true }
    /*
     * cut: every piece is asked for as it sounds in its place in a sentence — the recording script records a sentence
     * around it and cuts the [bracketed] piece out (scripts/voice.mjs, recordCut). A number at the end of a sentence
     * sounds ending, in the middle — going on; the text before a number leads into it. The sentences around are fixed
     * (the same in NUMBER_CARRIERS there), so every number has only two recordings.
     */
    function carrier(ps, i) {
      var p = ps[i], last = i === ps.length - 1
      if (p.num) return p.end === 'stop' || last ? 'אנחנו בקומה [' + p.t + '].' : 'בקומה [' + p.t + '] ועוד קצת.'
      var before = i > 0 && ps[i - 1].num && ps[i - 1].end !== 'stop'
      var after = !last && ps[i + 1].num && p.end !== 'stop'
      if (!before && !after) return p.t
      // a lead-in before the number: a sentence that opens with a number came back with broken letter times
      return (before ? 'אנחנו בקומה שֵׁשׁ' + (ps[i - 1].end === 'comma' ? ', ' : ' ') : '') + '[' + p.t + ']' + (after ? ' שֵׁשׁ.' : '')
    }
    function setting(k) { var o = window.KidodoVoice && window.KidodoVoice.partsSet; return o && o[k] != null ? o[k] : SET[k] }
    var decoder = null
    function decode(buf) {
      if (!decoder) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext; decoder = new O(1, 44100, 44100) }
      return new Promise(function (ok, bad) { decoder.decodeAudioData(buf, ok, bad) })
    }
    // the samples of a piece without the silence at its edges (a little air left on each side)
    function trimmed(ab) {
      var d = ab.getChannelData(0), n = d.length, th = setting('th'), a = 0, b = n - 1
      while (a < n && Math.abs(d[a]) < th) a++
      while (b > a && Math.abs(d[b]) < th) b--
      var pad = Math.round(ab.sampleRate * setting('pad'))
      return d.subarray(Math.max(0, a - pad), Math.min(n, b + pad))
    }
    // the pieces one after another: a pause between them, or an overlap with a cross-fade
    function join(pieces, gaps, rate) {
      var at = [], pos = 0
      pieces.forEach(function (c, i) {
        at.push(pos)
        pos += c.length + (i < gaps.length ? Math.round(rate * gaps[i]) : 0)
        if (i < gaps.length) pos = Math.max(at[i] + 1, pos)
      })
      var len = Math.max.apply(null, pieces.map(function (c, i) { return at[i] + c.length })), out = new Float32Array(len)
      pieces.forEach(function (c, i) {
        var fin = i > 0 && gaps[i - 1] < 0 ? Math.min(c.length, Math.round(-gaps[i - 1] * rate)) : 0
        var fout = i < gaps.length && gaps[i] < 0 ? Math.min(c.length, Math.round(-gaps[i] * rate)) : 0
        for (var j = 0; j < c.length; j++) {
          var g = 1
          if (j < fin) g = j / fin
          if (j >= c.length - fout) g = Math.min(g, (c.length - j) / fout)
          out[at[i] + j] += c[j] * g
        }
      })
      return [out]
    }
    function wav(chunks, rate) {
      var len = chunks.reduce(function (s, c) { return s + c.length }, 0), b = new ArrayBuffer(44 + len * 2), v = new DataView(b), o = 44
      function s(p, t) { for (var i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)) }
      s(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true)
      v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true)
      v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, len * 2, true)
      chunks.forEach(function (c) { for (var i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true) })
      return new Blob([b], { type: 'audio/wav' })
    }
    function base(u) { return '/api/tts?v=' + ((u.pitch == null ? 1 : u.pitch) < .95 ? 'george' : 'jessica') + '&t=' }
    function stitch(u) {
      var ps = parts(u.text.trim())
      if (!ps.length) return fallback(u)
      var cut = setting('cut')
      Promise.all(ps.map(function (p, i) {
        return fetch(base(u) + encodeURIComponent(cut ? carrier(ps, i) : p.t)).then(function (r) {
          if (!r.ok) throw new Error('missing')
          return r.arrayBuffer()
        })
      })).then(function (bufs) {
        if (cur !== u) return
        return Promise.all(bufs.map(decode)).then(function (abs) {
          if (cur !== u) return
          var rate = abs[0].sampleRate, gap = setting('gap')
          var gaps = ps.slice(0, -1).map(function (p) { return gap[p.end] != null ? gap[p.end] : SET.gap[p.end] })
          playSrc(u, URL.createObjectURL(wav(join(abs.map(trimmed), gaps, rate), rate)), setting('speed'))
        })
      }).catch(function () { fallback(u) })
    }
    function withNumbers(u) {
      if (window.KidodoVoice && window.KidodoVoice.forceParts) return stitch(u)
      fetch(url(u) + '&probe=1').then(function (r) {
        if (cur !== u) return
        if (!r.ok) return PARTS ? stitch(u) : fallback(u)
        return r.blob().then(function (b) { playSrc(u, URL.createObjectURL(b)) })
      }).catch(function () { fallback(u) })
    }

    function next() {
      if (cur || !queue.length) return
      var u = queue.shift()
      cur = u
      ready.then(function () {
        if (cur !== u) return
        if (!on) return fallback(u)
        if (hasNum(u.text)) return withNumbers(u)
        playSrc(u, url(u))
      })
    }
    return {
      take: function (u) {
        if (on === false || !u || u.kidodoDevice || !u.text || !HE.test(u.text) || u.volume === 0) return false
        queue.push(u); next()
        return true
      },
      cancel: function () {
        var was = cur
        queue = []; cur = null
        if (el) { el.onended = el.onerror = null; try { el.pause() } catch (e) {} }
        if (was) fire(was, 'error')
      },
      unlock: unlock,
    }
  })()
  // a short silent WAV (unlocks the player on phones)
  var SILENT = (function () {
    var n = 800, b = new Uint8Array(44 + n), d = new DataView(b.buffer)
    function s(o, t) { for (var i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i) }
    s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true)
    d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true)
    d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44)
    var str = ''; for (var i = 0; i < b.length; i++) str += String.fromCharCode(b[i])
    return 'data:audio/wav;base64,' + btoa(str)
  })()
  // opened alone (no Play button): the first tap anywhere opens the player
  ;['pointerdown', 'touchend', 'keydown'].forEach(function (type) {
    window.addEventListener(type, function () { if (!paused) cloud.unlock() }, { capture: true, once: true })
  })

  /* numbers as Hebrew words: the device's Hebrew voice skips digits. Same as lib/course/hebrewNumbers.ts — change both */
  var spokenNumbers = (function () {
    var UM = ['', 'אחד', 'שניים', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה']
    var UF = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע']
    var TM = ['עשרה', 'אחד עשר', 'שנים עשר', 'שלושה עשר', 'ארבעה עשר', 'חמישה עשר', 'שישה עשר', 'שבעה עשר', 'שמונה עשר', 'תשעה עשר']
    var TF = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלוש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה']
    var TENS = ['', '', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים']
    function b100(n, m) { var u = m ? UM : UF; if (n < 10) return u[n]; if (n < 20) return (m ? TM : TF)[n - 10]; var r = n % 10; return TENS[Math.floor(n / 10)] + (r ? ' ו' + u[r] : '') }
    function num(n, m) {
      if (n === 0) return 'אפס'
      var h = Math.floor(n / 100), rest = n % 100
      var head = h === 0 ? '' : h === 1 ? 'מאה' : h === 2 ? 'מאתיים' : UF[h] + ' מאות'
      if (!rest) return head
      var tail = b100(rest, m)
      return !head ? tail : tail.indexOf(' ') >= 0 ? head + ' ' + tail : head + ' ו' + tail
    }
    return function (text) {
      return String(text).replace(/(\d+)\s*%/g, '$1 אחוז')
        .replace(/(^|[^\dא-ת])([בלמהוכש]?)[־-]?(\d{1,3})(?!\d)(\s*(?:אחוז))?/g, function (_m, pre, letter, n, pct) { return pre + letter + num(Number(n), !!pct) + (pct || '') })
    }
  })()


  /*
   * background music for every game (KidodoMusic): one calm, rhythmic loop made in code, picked at random from the
   * tracks of all the games (never the same one twice in a row), so the music is not the same in every game.
   *   KidodoMusic.play()      — start (call it from the game's audio(), inside a tap); again = nothing
   *   KidodoMusic.sound(on)   — the game's sound button (off = no music either)
   *   KidodoMusic.set(on)     — a music button, where a game has one
   *   KidodoMusic.duck(on)    — softer while someone speaks (done here by itself for every spoken sentence)
   * It has its own audio context, so the course's pause stops it like the game's sounds. ?music=<name> picks a track.
   */
  var M = (function () {
    var VOL = .42, DUCK = .35
    var ctx = null, out = null, nb = null, timer = null, next = 0, step = 0, track = null
    var soundOn = true, musicOn = true, ducked = false
    function tone(f, d, type, vol, at, glide) {
      try {
        var t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
        o.type = type; o.frequency.setValueAtTime(f, t)
        if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d)
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d)
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02)
      } catch (e) {}
    }
    function noise(d, f, q, vol, at, type) {
      try {
        if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var ch = nb.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1 }
        var t = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
        s.buffer = nb; fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d)
        s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + d + .02)
      } catch (e) {}
    }
    var kick = function (at) { tone(120, .18, 'sine', .2, at, 45) }
    var hat = function (at, v) { noise(.05, 7000, .8, v || .035, at, 'highpass') }
    var clap = function (at) { noise(.13, 1600, .9, .09, at) }
    var semi = function (f, n) { return f * Math.pow(2, n / 12) }
    // a track: bpm, steps per beat (2 = eighths), and what each step plays
    var TRACKS = {
      // the monsters game: C – Am – F – G, kick, clap, hats, bass, a plucked melody
      groove: { bpm: 104, div: 2, play: function (st, at, e) {
        var s = st % 16, bar = (st >> 4) % 4, R = [130.8, 110, 87.3, 98][bar], CH = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]][bar]
        if (s % 4 === 0) kick(at); if (s % 8 === 4) clap(at); if (s % 2 === 1) hat(at)
        if ([0, 3, 6, 10, 12].indexOf(s) >= 0) tone(R * (s === 6 || s === 12 ? 2 : 1), e * 1.6, 'triangle', .1, at)
        var m = [0, null, 2, 1, null, 2, 0, null, 1, null, 2, null, 1, 0, null, 2][s]
        if (m != null) { var f = semi(R * 2, CH[m] + 12); tone(f, e * .9, 'sine', .04, at); tone(f * 2, e * .4, 'triangle', .012, at) } } },
      // the pirates: a sea shanty, Am – G – F – E
      shanty: { bpm: 100, div: 2, play: function (st, at, e) {
        var s = st % 16, bar = (st >> 4) % 4, R = [110, 98, 87.3, 82.4][bar], CH = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]][bar]
        if (s % 4 === 0) kick(at); if (s % 8 === 4) clap(at); if (s % 2 === 1) hat(at)
        if ([0, 3, 6, 10, 12].indexOf(s) >= 0) tone(R * (s === 6 || s === 12 ? 2 : 1), e * 1.6, 'triangle', .1, at)
        var m = [0, null, 2, 1, null, 2, 0, null, 1, null, 2, null, 1, 0, null, 2][s]
        if (m != null) { var f = semi(R * 2, CH[m] + 12); tone(f, e * .9, 'sine', .04, at); tone(f * 2, e * .4, 'triangle', .012, at) } } },
      // the twins of 10: a light walk in the meadow, pentatonic notes over a slow bass
      meadow: { bpm: 100, div: 2, play: function (st, at, e) {
        var MEL = [523, 659, 784, 659, 587, 784, 880, 784, 523, 587, 659, 523, 440, 523, 587, 392], B = [131, 131, 165, 165, 110, 110, 147, 147]
        if (st % 2 === 0 || Math.random() < .3) tone(MEL[st % 16], e * 1.6, 'sine', .05, at)
        if (st % 4 === 0) tone(B[(st >> 2) % 8], e * 3.6, 'triangle', .15, at)
        if (st % 4 === 2) hat(at, .02) } },
      // the detective and the elevator: a walking bass with brushes
      noir: { bpm: 96, div: 1, play: function (st, at, e) {
        var B = [110, 130.8, 146.8, 164.8, 196, 164.8, 146.8, 123.5]
        tone(B[st % 8] / 2, e * .85, 'triangle', .2, at); tone(B[st % 8], e * .5, 'sine', .045, at)
        hat(at + e * .64, st % 2 ? .045 : .022); if (st % 2) noise(.12, 4200, .5, .028, at) } },
      // the detective in the desert: an eastern melody over a slow bass
      desert: { bpm: 96, div: 2, play: function (st, at, e) {
        var MEL = [587, 622, 740, 784, 880, 784, 740, 622, 587, 523, 466, 523, 587, 740, 622, 587], B = [147, 147, 147, 110, 147, 147, 131, 110]
        if (st % 2 === 0 || Math.random() < .25) tone(MEL[st % 16] / 2, e * 1.5, 'sine', .05, at)
        if (st % 4 === 0) tone(B[(st >> 2) % 8], e * 3.8, 'triangle', .14, at)
        if (st % 8 === 4) noise(.09, 900, 1.2, .05, at) } },
      // new: stars — a soft arpeggio, Fmaj7 – Em7 – Dm7 – Cmaj7, a quiet kick and a shaker
      stars: { bpm: 88, div: 2, play: function (st, at, e) {
        var bar = (st >> 3) % 4, R = [174.6, 164.8, 146.8, 130.8][bar], CH = [[0, 4, 7, 11], [0, 3, 7, 10], [0, 3, 7, 10], [0, 4, 7, 11]][bar], s = st % 8
        tone(semi(R * 2, CH[[0, 1, 2, 3, 2, 1, 2, 3][s]]), e * 2.2, 'sine', .045, at)
        if (s === 0) { kick(at); tone(R / 2, e * 7, 'triangle', .12, at) }
        if (s === 4) tone(R / 2 * 1.5, e * 3, 'triangle', .07, at)
        hat(at, s % 2 ? .025 : .012) } },
      // new: a soft, slow beat — Dm7 – G7 – Cmaj7 – Am7, warm chords, kick and a light snare
      lofi: { bpm: 84, div: 2, play: function (st, at, e) {
        var bar = (st >> 3) % 4, R = [146.8, 98, 130.8, 110][bar], CH = [[0, 3, 7, 10], [0, 4, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10]][bar], s = st % 8
        if (s === 0) CH.forEach(function (c) { tone(semi(R * 2, c), e * 7, 'triangle', .022, at + .01 * c) })
        if (s === 0 || s === 5) kick(at)
        if (s === 4) noise(.14, 1800, .7, .06, at)
        if (s % 2 === 1) hat(at, .02)
        if (s === 0 || s === 3 || s === 6) tone(R / 2, e * 1.8, 'sine', .14, at)
        if (s === 2 || s === 7) tone(semi(R * 4, CH[(st >> 1) % 4]), e * 1.2, 'sine', .028, at) } }
    }
    var names = Object.keys(TRACKS)
    function pick() {
      var m = /[?&]music=(\w+)/.exec(location.search), last = null
      if (m && TRACKS[m[1]]) return m[1]
      try { last = localStorage.getItem('kidodo-music-last') } catch (e) {}
      var c = names.filter(function (n) { return n !== last }), n = c[Math.floor(Math.random() * c.length)]
      try { localStorage.setItem('kidodo-music-last', n) } catch (e) {}
      return n
    }
    function level() {
      if (!out) return
      var v = soundOn && musicOn ? VOL * (ducked ? DUCK : 1) : 0
      try { out.gain.setTargetAtTime(v, ctx.currentTime, .15) } catch (e) {}
    }
    function tick() {
      if (!ctx || ctx.state !== 'running') return
      var T = TRACKS[track], e = 60 / T.bpm / T.div
      if (next < ctx.currentTime - .3) next = ctx.currentTime + .05          // after a pause: go on from now, no burst
      while (next < ctx.currentTime + .3) { var at = next - ctx.currentTime; if (at >= 0 && soundOn && musicOn) T.play(step, at, e); next += e; step++ }
    }
    return {
      play: function () {
        try {
          if (!ctx) {
            var A = window.AudioContext || window.webkitAudioContext; if (!A) return
            ctx = new A(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination)
            track = pick(); next = ctx.currentTime + .2; step = 0; level()
            timer = setInterval(tick, 100)
          }
          if (ctx.state === 'suspended' && !paused) ctx.resume()
        } catch (e) {}
      },
      sound: function (on) { soundOn = !!on; level() },
      set: function (on) { musicOn = !!on; level() },
      duck: function (on) { ducked = !!on; level() },
      get track() { return track },
      tracks: names
    }
  })()
  window.KidodoMusic = M

  /* speech: while paused nothing is said; what was cut, or asked for meanwhile, is said on Play */
  var synth = window.speechSynthesis, S = null, live = [], held = []
  if (synth) {
    var real = { speak: synth.speak.bind(synth), cancel: synth.cancel.bind(synth) }
    S = { speak: function (u) { if (!cloud.take(u)) real.speak(u) }, cancel: function () { cloud.cancel(); real.cancel() } }
    var speak = function (u) {
      try { if (u && /\d/.test(u.text) && !u.kidodoNum) { u.text = spokenNumbers(u.text); u.kidodoNum = true } } catch (e) {}
      if (paused) { held.push(u); return }
      var off = function () { live = live.filter(function (x) { return x !== u }); if (!live.length) M.duck(false) }
      live.push(u); M.duck(true)
      u.addEventListener('end', off)
      u.addEventListener('error', off)
      S.speak(u)
    }
    var cancel = function () { held = []; live = []; S.cancel(); M.duck(false) }
    try { var proto = Object.getPrototypeOf(synth); proto.speak = speak; proto.cancel = cancel } catch (e) {}
    if (synth.speak !== speak) try { synth.speak = speak; synth.cancel = cancel } catch (e) {}
  }
  function copy(u) {
    var c = new SpeechSynthesisUtterance(u.text)
    ;['voice', 'lang', 'rate', 'pitch', 'volume', 'onstart', 'onend', 'onerror', 'onboundary'].forEach(function (k) {
      try { if (u[k] != null) c[k] = u[k] } catch (e) {}
    })
    return c
  }
  function stopSpeech() {
    if (!S) return
    held = live.map(copy)
    live.forEach(function (u) { u.onend = u.onerror = u.onboundary = null })   // the game must not think the sentence is over
    live = []
    S.cancel()
  }
  function goSpeech(first) {
    if (!S) return false
    var list = held; held = []
    // inside the tap itself: opens the voice on phones that allow speech only from a tap
    if (first) cloud.unlock()
    if (first && !list.length) try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; real.speak(u) } catch (e) {}
    list.forEach(function (x) { synth.speak(x) })
    return list.length > 0
  }
  function silence() { held = []; live = []; if (S) S.cancel() }
  window.addEventListener('pagehide', silence)      // a removed iframe / a closed page: a sentence must not go on by itself

  function pause() {
    if (paused) return
    stoppedAt = N.now()
    paused = true
    drawUntil = 0
    timers.forEach(function (t) {
      if (t.native == null) return
      N.clearTimeout(t.native); t.native = null
      t.left = Math.max(0, t.left - (stoppedAt - t.from))
    })
    frames.forEach(function (f) { if (f.native != null) { N.caf(f.native); f.native = null } })
    stopSpeech(); stopAudio(); stopAnimations()
  }
  function play() {
    if (!paused) return
    var first = !played
    lost += N.now() - stoppedAt
    paused = false; played = true
    goAnimations(); goAudio()
    var saying = goSpeech(first)
    timers.forEach(function (t) { if (t.native == null) arm(t) })
    wakeFrames()
    if (!first && !saying) hooks.forEach(function (fn) { try { fn() } catch (e) {} })
  }

  // a paused game does not listen (the Play button of the course covers it, but not the keyboard)
  ;['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (type) {
    window.addEventListener(type, function (e) { if (paused) e.stopImmediatePropagation() }, true)
  })

  // opened alone: stops by itself while the page is hidden. Inside the course, the course decides.
  if (!embedded) document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else play() })

  window.KidodoPause = { pause: pause, play: play, silence: silence, isPaused: function () { return paused }, onResume: function (fn) { hooks.push(fn) } }
})();

/*
 * Hover hop — a rule for the whole app: what is near the viewer (answers, buttons, characters, chests,
 * things on the ground — not the far landscape) hops a little, softly, when the mouse (or a finger) comes onto it.
 * A game only marks the element:  data-hop="self" → the element itself hops (buttons);
 *                                 (the hop is added on top of its own transform / CSS animation)
 *                                 data-hop        → its first child hops (so the hop does not fight a transform
 *                                                   or a CSS animation the element already has — characters, chests).
 * Not on things being dragged (planks, rocks): data-hop is left off them, or KidodoHop.off = true while dragging.
 * KidodoHop(el) makes any element hop by code.
 */
(function () {
  function hop(el) {
    if (!el || !el.animate || (el._hop && el._hop.playState === 'running')) return
    var h = el.getBoundingClientRect().height || 40, up = Math.max(3, Math.min(10, h * 0.07))
    el._hop = el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + -up + 'px) scale(1.02,.985)', offset: 0.38 },
      { transform: 'translateY(1px) scale(1.01,.99)', offset: 0.75 }, { transform: 'translateY(0)' }], { duration: 560, easing: 'cubic-bezier(.3,.6,.4,1)', composite: 'add' })  // add: on top of the element's own transform / animation
  }
  var still = matchMedia('(prefers-reduced-motion: reduce)')
  window.KidodoHop = hop
  document.addEventListener('pointerover', function (e) {
    if (hop.off || still.matches || (window.KidodoPause && window.KidodoPause.isPaused())) return
    var host = e.target && e.target.closest && e.target.closest('[data-hop]')
    if (!host || (e.relatedTarget && host.contains(e.relatedTarget)) || host.disabled) return  // only when coming onto it
    if (e.buttons && e.pointerType === 'mouse') return  // not while dragging something over it
    hop(host.dataset.hop === 'self' ? host : (host.firstElementChild || host))
  }, true)
})();

(function () {
  var p = new URLSearchParams(location.search)
  var STAGE = Number(p.get('courseStage')) || 2
  var ctx = { childId: p.get('childId'), courseId: p.get('courseId'), lessonId: p.get('lessonId') }
  var inCourse = !!(ctx.childId && ctx.courseId && ctx.lessonId)
  var platformGame = !inCourse && ctx.childId && p.get('gameId')   // opened from MATHPLATFORM
  var topic = !inCourse && p.get('topicId')   // a duel of the worlds (docs/worlds/README.md): the page around it keeps the result
  var embedded = false
  try { embedded = window.parent !== window && window.parent.location.origin === location.origin } catch (e) {}
  if (!embedded) document.documentElement.classList.add('kp-standalone')

  function tell(action, more) {
    try { window.parent.postMessage(Object.assign({ kidodo: action }, more || {}), location.origin) } catch (e) {}
  }

  function post(path, body) {
    if (!inCourse) return Promise.resolve(null)
    var payload = JSON.stringify(Object.assign({}, ctx, { stage: STAGE }, body || {}))
    var req = fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true })
      .then(function (r) { return r.ok ? r.json().catch(function () { return true }) : false }).catch(function () { return false })
    // never leave the child waiting on a slow network
    var safe = Promise.race([req, new Promise(function (res) { setTimeout(function () { res(false) }, 2500) })])
    safe.full = req
    return safe
  }

  /* MATHPLATFORM: the result goes to the platform's progress (and coins), like an SDK game */
  function platformOver(extra) {
    var x = extra || {}
    var stars = Number(x.stars) || 3
    var body = JSON.stringify({
      event: 'GAME_OVER', childId: ctx.childId, gameId: platformGame, timestamp: new Date().toISOString(),
      data: { stars: stars, score: Number(x.correct != null ? x.correct : x.firstTry) || 0,
        correctAnswers: Number(x.correct != null ? x.correct : x.firstTry) || 0, totalQuestions: Number(x.answers != null ? x.answers : x.rounds) || 0,
      coins: x.coins != null ? Number(x.coins) : undefined },
    })
    var req = fetch('/api/sdk/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true })
      .then(function (r) { return r.ok ? r.json().catch(function () { return true }) : false }).catch(function () { return false })
    var safe = Promise.race([req, new Promise(function (res) { setTimeout(function () { res(false) }, 2500) })])
    safe.full = req
    return safe
  }

  function courseUrl(stage) {
    if (platformGame) return '/child/' + encodeURIComponent(ctx.childId)
    if (!inCourse) return '/course'
    return '/course/' + encodeURIComponent(ctx.courseId) + '/' + encodeURIComponent(ctx.lessonId) +
      '?child=' + encodeURIComponent(ctx.childId) + '&stage=' + stage
  }

  // the course page keeps { look, reward } in localStorage (lib/shop/client.ts) – ready before the first drawing
  var shopKey = 'kidodo-shop:' + ctx.childId
  function shop() {
    try { return (ctx.childId && JSON.parse(localStorage.getItem(shopKey))) || {} } catch (e) { return {} }
  }

  function reward() {
    var s = shop(), r = Number((s.rewards && s.rewards[STAGE]) || s.reward)
    return r > 0 ? r : 40   // opened alone: nothing is paid, only shown
  }

  /* the coins earned, on every end screen: a coin and +N, counting up. 0 = today's coins were already taken */
  var earned = null, collected = null   // collected: a game where the child gathers coins (complete({coins})) is paid what it gathered
  var prize = 0   // a duel of the worlds: what is written on the chest of the level (complete({prize}))
  function fallback() { return topic ? prize : reward() }
  var COIN = '<svg width="38" height="38" viewBox="0 0 24 24" style="display:block"><polygon points="12,1 17.5,2.5 21.5,6.5 23,12 21.5,17.5 17.5,21.5 12,23 6.5,21.5 2.5,17.5 1,12 2.5,6.5 6.5,2.5" fill="#cf981b"/><polygon points="12,3.6 18,6 20.4,12 18,18 12,20.4 6,18 3.6,12 6,6" fill="#f1c43e"/><polygon points="12,3.6 18,6 20.4,12 12,12" fill="#fff0a0"/><polygon points="3.6,12 12,12 12,20.4 6,18" fill="#e0ae2c"/></svg>'
  // the art library's coin (as in the games) when the page has the library; otherwise a flat coin
  function coinArt() {
    var L = window.LP
    if (!L || !L.make || !L.make.coin) return COIN
    try {
      var o = L.make.coin({ size: 40, rot: .45 }), cam = L.camera({ a: .3 }), b = L.bounds(L.facets(o, cam)), p = Math.max(b.w, b.h) * .03
      return '<svg width="44" height="44" viewBox="' + [b.x - p, b.y - p, b.w + 2 * p, b.h + 2 * p].map(function (v) { return v.toFixed(1) }).join(' ') + '" style="display:block;overflow:visible">' + L.draw(o, cam) + L.face(o, cam) + '</svg>'
    } catch (e) { return COIN }
  }
  function coinBadge(el) {
    if (!el || el.kidodoCoins) return
    el.kidodoCoins = true
    el.dir = 'ltr'
    el.setAttribute('role', 'status')
    el.style.cssText += ';display:inline-flex;flex-direction:column;align-items:center;gap:6px;visibility:hidden'
    var wait = new Promise(function (res) { setTimeout(res, 3000) }).then(fallback)
    Promise.race([earned || Promise.resolve(fallback()), wait]).then(function (n) {
      el.style.visibility = ''
      // no words: just the coin and +N (+0 when today's coins were already taken)
      el.innerHTML = '<span style="display:flex;align-items:center;gap:10px;font-weight:500;font-size:36px;line-height:1;color:#9B6A00;background:rgba(255,255,255,.94);border-radius:28px;padding:6px 22px 6px 10px;box-shadow:0 4px 0 rgba(0,0,0,.16)">' + coinArt() + '<b style="font-weight:500;min-width:1.6em;text-align:left">+0</b></span>'
      el.setAttribute('aria-label', n + ' מטבעות')
      var b = el.querySelector('b'), t0 = null
      if (n > 0) requestAnimationFrame(function f(now) {
        if (t0 == null) t0 = now
        var k = Math.min(1, (now - t0) / 700)
        b.textContent = '+' + Math.round(n * k)
        if (k < 1) requestAnimationFrame(f)
      })
      setTimeout(function () { b.textContent = '+' + n }, 900)
    })
  }

  var lastOk = null   // the exercise the child is in was solved without a mistake so far (null = the page does not say when an exercise starts)
  window.KidodoPractice = {
    inCourse: inCourse,
    platform: !!platformGame,
    topic: topic || null,
    embedded: embedded,
    ctx: ctx,
    exercise: function () { lastOk = true },
    answer: function (correct, id) {
      if (!correct && lastOk) lastOk = false
      post('/api/course/answer', { correct: !!correct })
      if (embedded) try { window.parent.postMessage({ kidodo: 'answer', correct: !!correct, id: id }, location.origin) } catch (e) {}
    },
    complete: function (extra) {
      if (extra && extra.coins != null && isFinite(extra.coins)) collected = Math.max(0, Math.min(100, Math.round(extra.coins)))
      prize = extra && extra.prize || 0
      // stage 5 = a test that is a game: its score goes to the test route (pass / mastery), like the question test
      var x = extra || {}, isTest = STAGE === 5 && !platformGame
      var r = platformGame ? platformOver(extra) : isTest ? post('/api/course/test', { correct: Number(x.correct) || 0, total: (Number(x.correct) || 0) + (Number(x.wrong) || 0) }) : post('/api/course/progress', extra)
      if (topic && embedded) earned = new Promise(function (res) {   // the world's page keeps the result, and tells how many coins it brought
        window.addEventListener('message', function (e) { if (e.source === window.parent && e.origin === location.origin && e.data && e.data.kidodo === 'earned') res(Number(e.data.coins) || 0) })
      })
      else earned = (r.full || r).then(function (j) { return j && typeof j.coins === 'number' ? j.coins : fallback() })
      if (embedded) r.then(function (j) { tell('complete', isTest || topic ? { passed: j && typeof j.passed === 'boolean' ? j.passed : !!x.passed, correct: Number(x.correct) || 0, wrong: Number(x.wrong) || 0, asked: x.asked, level: x.level } : lastOk == null ? null : { lastOk: lastOk }) })
      return r
    },
    next: function () { if (embedded) tell('next'); else location.replace(courseUrl(STAGE + 1)) },
    exit: function () { if (embedded) tell('exit'); else location.replace(courseUrl(STAGE)) },
    // the game leaves its top-left button slot free: the course puts its enlarge / shrink button there (instead of a ✕)
    look: function () { return shop().look || {} },
    onLook: function (fn) { window.addEventListener('storage', function (e) { if (e.key === shopKey) fn(shop().look || {}) }) },
    reward: reward,
    coinBadge: coinBadge,
    onResume: function (fn) { window.KidodoPause.onResume(fn) },
    // the worlds' duel: the child chose a level, and from now on leaving counts as skipping the topic
    started: function () { if (topic && embedded) tell('started') },
    claimCorner: function () { this.corner = true; if (embedded) { tell('corner'); this.watchCorner() } },
    // the end screen's restart button (.endagain) sits in that same top-left slot: while it shows, the course's button steps aside
    watchCorner: function () {
      if (!embedded || window.__kidodoCornerWatch) return
      window.__kidodoCornerWatch = true
      var busy = false, t = 0
      function check() {
        t = 0
        var el = document.querySelector('.endagain'), on = !!(el && el.getClientRects().length)
        if (on !== busy) { busy = on; tell('cornerBusy', { on: on }) }
      }
      new MutationObserver(function () { if (!t) t = setTimeout(check, 60) }).observe(document.body, { subtree: true, childList: true, attributes: true })
    },
    // the tutorial is taught once per child, in every game: learned('pop') → the child already went through it (no reading, no hands)
    learned: function (game) { try { return localStorage.getItem('kidodo-learned-' + game + '-' + ((ctx && ctx.childId) || 'anon')) === '1' } catch (e) { return false } },
    learn: function (game) { try { localStorage.setItem('kidodo-learned-' + game + '-' + ((ctx && ctx.childId) || 'anon'), '1') } catch (e) {} },
    // several steps of one game's tutorial (join, drag, chest…): learnedMap('bridge').drag → learned('bridge:drag'); setting it to true learns it.
    // legacy: the key a game used before (an object of steps, or '1' = step 'done'); it is moved over once and removed
    learnedMap: function (game, legacy) {
      var api = this
      if (legacy) try { var old = localStorage.getItem(legacy); if (old != null) { var o = old === '1' ? { done: 1 } : JSON.parse(old) || {}; Object.keys(o).forEach(function (k) { if (o[k]) api.learn(game + ':' + k) }); localStorage.removeItem(legacy) } } catch (e) {}
      var mem = {}
      return new Proxy(mem, {
        get: function (_, k) { return typeof k === 'string' && (mem[k] || api.learned(game + ':' + k)) },
        set: function (_, k, v) { mem[k] = !!v; if (v) api.learn(game + ':' + k); return true }
      })
    },
  }
})()
