// Records the games' sentences with ElevenLabs ahead of time and uploads them to Supabase (kidodo-media/tts/el/<voice>/<sha1>.mp3).
// /api/tts only redirects to these files; a sentence that was not recorded yet is noted by the server in tts/missing/<voice>/.
//
// Sentences come from two places:
//   1. the sentences written in the games (practices/*.html: say('…'), say('det','…'), {who,text}) — passed through each game's toSpeech
//   2. the sentences the server noted as missing (said in a game or on the course page and not recorded yet) — exactly as they were said
//
// Run:  npm run voice                 record what is missing (asks nothing, stops at --max credits)
//       npm run voice -- --dry        only count: how many sentences and credits
//       npm run voice -- --max 20000  credit cap for this run (default 15000)
// Needs in .env.local: ELEVENLABS_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY.
// Voices: jessica (the hero / the lady detective / the alien), george (the detective, pitch < .95 in the game).
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import vm from 'node:vm'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')))
const env = Object.fromEntries(readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)
  .map(l => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2].trim().replace(/^["']|["']$/g, '')]))
const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const MAX = Number(args[args.indexOf('--max') + 1]) || 15000
const BUCKET = 'kidodo-media'
const MODEL = 'eleven_v4'
const VOICE_NAMES = { jessica: 'Jessica', george: 'George' }
const CACHE = path.join(ROOT, '.voice-cache')   // a copy of every recording (not in git)

/** same as cleanText in app/api/tts/route.ts */
const cleanText = t => t.replace(/[‎‏⁦-⁩]/g, '').replace(/[״"׳]/g, '').replace(/\s+/g, ' ').replace(/\s+([!?.,:])/g, '$1').trim()
const sha1 = t => createHash('sha1').update(t).digest('hex')

/** numbers as words, as public/practices/kidodo-practice.js does before it sends a sentence (spokenNumbers there) */
const spokenNumbers = (() => {
  const src = readFileSync(path.join(ROOT, 'public/practices/kidodo-practice.js'), 'utf8')
  const m = src.match(/var spokenNumbers = (\(function \(\) \{[\s\S]*?\n  \}\)\(\))/)
  return m ? vm.runInNewContext(m[1]) : t => t
})()

/* ---------- 1. the sentences written in the games ---------- */
function gameSentences() {
  const out = []
  const dir = path.join(ROOT, 'practices')
  for (const f of readdirSync(dir).filter(f => f.endsWith('.html') && !/-v\d/.test(f))) {
    const src = readFileSync(path.join(dir, f), 'utf8')
    // the game's own text → speech (numbers as words, + as ״ועוד״…)
    const parts = []
    const grab = re => { const m = src.match(re); if (m) parts.push(m[0]) }
    grab(/^const SPOKEN=.*$/m)
    grab(/^const WORDS=.*$/m)
    grab(/^function numHe\(n\)\{[\s\S]*?^\}/m)
    grab(/^const toSpeech=.*$/m)
    let toSpeech = t => t
    // a page without its own toSpeech (warmup, penalty…) speaks its text as is
    if (/const toSpeech=/.test(src)) try { toSpeech = vm.runInNewContext(parts.join('\n') + '\ntoSpeech') } catch (e) { console.warn('  ', f, ': toSpeech not read —', e.message) }
    const add = (who, text) => {
      if (!/[א-ת]/.test(text) || /\$\{/.test(text)) return
      out.push({ v: who === 'det' ? 'george' : 'jessica', text: cleanText(spokenNumbers(toSpeech(text))), from: f })
    }
    const S = `(['"])((?:(?!\\1)[^\\\\\\n]|\\\\.)*)\\1`   // a '…' or "…" string
    for (const m of src.matchAll(new RegExp(`\\b(?:say|quiet)\\(\\s*'(\\w+)'\\s*,\\s*${S.replace(/\\1/g, '\\2')}`, 'g'))) add(m[1], m[3])
    for (const m of src.matchAll(new RegExp(`\\b(?:say|quiet)\\(\\s*${S}\\s*[,)]`, 'g'))) add('', m[2])
    for (const m of src.matchAll(new RegExp(`\\bwho:\\s*'(\\w+)'\\s*,\\s*text:\\s*${S.replace(/\\1/g, '\\2')}`, 'g'))) add(m[1], m[3])
    for (const m of src.matchAll(new RegExp(`[{,]\\s*text:\\s*${S}`, 'g'))) if (!/who:/.test(src.slice(Math.max(0, m.index - 40), m.index))) add('', m[2])
  }
  return out
}

/* ---------- 1b. sentences built in a game whose numbers are known ahead (no need to play to collect them) ----------
 * file: the game; fn: a one-line `const fn=…` in it that builds the text; args: every value it can get. */
const TEMPLATES = [
  // ״מטפסים לפני המים״: only the first 2 climbs are read — the first tower starts at floor 1 (CFG.ROUNDS), then up to 9; 1–3 floors (CFG.STEP_WEIGHTS)
  { file: 'climb.html', fn: 'instruction', args: () => range(1, 9).flatMap(N => range(1, 3).map(k => ({ N, k }))) },
]
function range(a, b) { return Array.from({ length: b - a + 1 }, (_, i) => a + i) }
function templateSentences() {
  const out = []
  for (const t of TEMPLATES) {
    const src = readFileSync(path.join(ROOT, 'practices', t.file), 'utf8')
    const line = n => src.match(new RegExp(`^const ${n}=.*$`, 'm'))?.[0] ?? ''
    const run = vm.runInNewContext([line('SPOKEN'), line('toSpeech'), line(t.fn), `[toSpeech, ${t.fn}]`].join('\n'))
    for (const a of t.args()) out.push({ v: 'jessica', text: cleanText(spokenNumbers(run[0](run[1](a)))), from: `${t.file} (${t.fn})` })
  }
  return out
}

/* ---------- 1b'. the games (stage 3): sentences whose numbers are random are never recorded whole — the game puts them
 * together from pieces (kidodo-practice.js, stitch). Here every such sentence is built with all its values and split
 * exactly as the game splits it (parts + carrier, read from kidodo-practice.js), so every piece is known ahead, without
 * playing. The sentences are copies of the ones in the game (keep them the same when a game's wording changes).
 * file: the game; fns: one-line consts in it that the sentences use; sentences(ctx): every sentence, with digits. */
const PIECE_SETS = [
  { file: 'climb.html', fns: ['instruction'], sentences: c => range(1, 18).flatMap(N => range(1, 3).map(k => c.instruction({ N, k }))) },
  { file: 'descend.html', fns: ['floorsTxt', 'instruction'], sentences: c => range(1, 19).flatMap(N => range(1, 3).map(k => c.instruction({ N, k }))) },
  { file: 'portals.html', fns: ['floorsTxt', 'instruction'], sentences: c => range(11, 18).flatMap(N => range(N - 9, 9).map(k => c.instruction({ N, k }))) },
  { file: 'bridge10.html', fns: [], sentences: () => {
    const names = ['בור עם מים', 'בור עם אש', 'בור עם קוצים', 'ביצה', 'בור עם מפלצת'], out = []
    for (const g of range(5, 10)) {
      for (const nm of names) out.push(`החבר שלנו רוצה להגיע למטבע, אבל יש ${nm} בדרך. הבור ברוחב ${g}. בואו נבנה לו גשר!`)
      out.push(`נסו את שני הקרשים שקופצים. ביחד הם יוצרים ${g}?`)
      for (const n of range(1, 12)) {
        const msg = n < g ? `${n} קצר מדי. הבור ברוחב ${g}, חסר עוד ${g - n}.` : n > g ? `${n} ארוך מדי. הבור ברוחב ${g}.` : null
        if (msg) out.push(msg + ' ננסה שוב!', msg + ' רמז: שני הקרשים שקופצים יוצרים ביחד ' + g + '.')
      }
    }
    return out
  } },
  { file: 'thiefbridge.html', fns: [], sentences: () => {   // ״הגשרים של הגנב״: the same sentences as the bridge, bridges 11–18, and the thief's steal
    const names = ['בור עם מים', 'בור עם אש', 'בור עם קוצים', 'ביצה', 'בור עם מפלצת'], out = []
    for (const g of range(11, 18)) {
      for (const nm of names) out.push(`החבר שלנו רוצה להגיע למטבע, אבל יש ${nm} בדרך. הבור ברוחב ${g}. בואו נבנה לו גשר!`)
      out.push(`נסו את שני הקרשים שקופצים. ביחד הם יוצרים ${g}?`)
      for (const n of range(2, 27)) {
        const msg = n < g ? `${n} קצר מדי. הבור ברוחב ${g}, חסר עוד ${g - n}.` : n > g ? `${n} ארוך מדי. הבור ברוחב ${g}.` : null
        if (msg) out.push(msg + ' ננסה שוב!', msg + ' רמז: שני הקרשים שקופצים יוצרים ביחד ' + g + '.')
      }
    }
    for (const a of range(2, 9)) for (const b of range(2, a)) if (a + b > 10) out.push(`${a} גונב ${10 - a} מה־${b}. 10+${a + b - 10} זה ${a + b}!`)
    return out
  } },
  { file: 'twins10.html', fns: [], sentences: () => range(1, 9).map(a => `בּוּם! ${a} ו־${10 - a} זה 10.`) },
  { file: 'pirates.html', fns: ['exTxt'], sentences: c => [...range(5, 8).flatMap(b => range(1, 3).filter(d => b + d <= 9).map(d => [b + d, b])), ...range(10, 18).flatMap(b => range(1, 3).filter(d => b + d <= 19).map(d => [b + d, b]))].map(([a, b]) => `מפוצצים ספינות בתשובה נכונה. כמה זה ${c.exTxt({ toks: [a, '−', b] })}?`) },
  { file: 'pirates.html', fns: ['exTxt'], sentences: c => range(3, 9).flatMap(s => range(1, Math.min(3, s - 2)).flatMap(k => [[s - k, k], [k, s - k]])).map(([a, b]) => `מפוצצים ספינות בתשובה נכונה. כמה זה ${c.exTxt({ toks: [a, '+', b] })}?`) },   // pirates-add.html
  // ״קופצים לפני המים״ (the jumps key): the instruction, from any two-digit island with a jump of 3–9
  { file: 'jumps.html', fns: ['instruction'], sentences: c => range(11, 89).filter(N => N % 10).flatMap(N => range(3, 9).map(k => c.instruction({ N, k }))) },
  { file: 'pop.html', fns: ['exTxt'], sentences: c => range(11, 19).flatMap(a => range(1, 8).filter(b => a % 10 + b <= 9).map(b => `מפוצצים מפלצות בתשובה נכונה. כמה זה ${c.exTxt({ toks: [a, '+', b] })}?`)) },
  // pop-elevators.html (the elevators key's main game): two digits + two digits
  { file: 'pop.html', fns: ['exTxt'], sentences: c => elevatorPairs().flatMap(([big, small]) => [[big, small], [small, big]]).map(([a, b]) => `מפוצצים מפלצות בתשובה נכונה. כמה זה ${c.exTxt({ toks: [a, '+', b] })}?`) },
  // ״הבלש והמעליות״ (lesson 12): every sentence of practices/elevators.html with numbers, for every case it can make — [who, text]
  { file: 'elevators.html', fns: [], sentences: elevatorsSentences },
]
/* the cases of elevators.html (makeCase): big 31–68, small 11–39, no zero units, the sum up to 99 and not round, and the first case 46 + 23 */
function elevatorPairs() {
  const out = []
  for (const big of range(31, 68)) for (const small of range(11, 39))
    if (big % 10 && small % 10 && small < big && big + small <= 99 && (big + small) % 10) out.push([big, small])
  return out
}
/* copies of the sentences in practices/elevators.html (keep them the same when its wording changes) */
function elevatorsSentences() {
  const NUM_F = ['', 'אחת', 'שתי', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע']
  const floorsW = k => k === 1 ? 'קומה אחת' : k < 10 ? `${NUM_F[k]} קומות` : `${k} קומות`
  const stopsW = k => k === 1 ? 'עצירה אחת' : `${NUM_F[k]} עצירות`
  const tensW = k => k === 1 ? 'עשרת אחת' : `${NUM_F[k]} עשרות`
  const FRIENDS = [['השועל', 'שועל מסתתר'], ['הארנב', 'ארנב מסתתר'], ['הדוב', 'דוב מסתתר'], ['הציפור', 'ציפור מסתתרת'], ['החייזר', 'חייזר מסתתר'], ['המפלצת', 'מפלצת מסתתרת'], ['הקיפוד', 'קיפוד מסתתר'], ['תיבת האוצר', 'תיבת אוצר מסתתרת']]
  const out = new Set(), det = t => out.add('det\t' + t), kid = t => out.add('kid\t' + t)
  // without numbers, but built in code
  for (const [, hides] of FRIENDS) for (const head of ['אוקי, חידה ראשונה.', 'חידה ראשונה.', 'חידה שנייה.', 'חידה שלישית.']) det(`${head} ${hides} בקומה כלשהי.`)
  ;['איזה מספר גדול יותר? לחצו עליו.', 'מתחילים מהמספר הגדול יותר.', 'זה המספר הקטן. נסו את השני.', 'נכון. בואו נראה את הדרך.'].forEach(det)
  for (const t of range(1, 3)) { det(`${stopsW(t)} של 10 קומות.`); det(`המעלית עוצרת ${stopsW(t)}, וכל עצירה היא 10 קומות.`); det(`${tensW(t)} במעלית. לאיזו קומה נגיע?`) }
  for (const [big, small] of elevatorPairs()) {
    const t = Math.floor(small / 10), u = small % 10, bu = big % 10, E = big + 10 * t, ans = big + small, cross = bu + u >= 10, round = E - bu + 10, need = 10 - bu
    for (const [a, b] of [[big, small], [small, big]]) {
      det(`הרמז הוא: ${a} + ${b}.`)
      for (const head of ['חידה חמישית.', 'חידה אחרונה.']) det(`${head} הרמז הוא ${a} + ${b}. לאיזו קומה נגיע?`)
      for (const [name, hides] of FRIENDS) { kid(`מצאנו את ${name}. ${a} ועוד ${b} הם ${ans}.`); det(`עכשיו אתם הבלשים. ${hides} בקומה כלשהי, והרמז הוא ${a} + ${b}. נסו לפתור לבד: לאיזו קומה נגיע?`) }
    }
    det(`${big}. מתחילים מהמספר הגדול, ועולים ישר לקומה ${big}.`); det(`${big}. עולים ישר לקומה ${big}.`)
    det(`ב־${small} יש ${tensW(t)}. כל עשרת היא עצירה של המעלית: 10 קומות. לאיזו קומה המעלית תגיע?`)
    det(`${big + t} זה רק ${floorsW(t)} למעלה. ה־${t} של ${small} הוא ${tensW(t)}, ${t * 10} קומות.`)
    for (const v of [ans - 10, ans - 1, ans + 1, ans + 10]) det(`${v}? לא בדיוק. נפתור יחד, שלב אחר שלב.`)
    const stairs = (from, k) => {   // floorStep
      det(`ננסה שוב: אנחנו בקומה ${from}, ועולים עוד ${floorsW(k)}. לאיזו קומה נגיע?`); det(`חוזרים לקומה ${from}.`)
      for (const v of range(from + 1, from + k + 2)) {
        kid(`עולים לקומה ${v}.`)
        const up = v - from
        if (up !== k) for (const nobody of ['אין פה אף אחד', 'התיבה לא פה']) det(`${nobody}. עלינו ${up < k ? 'רק ' : ''}${floorsW(up)}, וצריך לעלות ${up > k ? 'רק ' : ''}${floorsW(k)}.`)
      }
    }
    if (!cross) {
      det(`נשארו האחדות. ${bu} ועוד ${u} לא עוברים את העשר, אז עולים במדרגות עוד ${floorsW(u)}. לאיזו קומה נגיע?`)
      det(`${bu} ועוד ${u} לא עוברים את העשר. במדרגות: עוד ${floorsW(u)}. לאיזו קומה נגיע?`)
      stairs(E, u)
    } else {
      const rest = u - need
      det(`${bu} ועוד ${u} עוברים את העשר. כאן עובד הגנב.`); det(`כמה קומות חסרות מ־${E} עד ${round}?`)
      for (const v of range(1, 9)) if (v !== need) det(`${E} ועוד ${v} זה ${E + v}, לא ${round}.`)
      det(`הגנב לוקח ${need} מה־${u}, ועולים עד ${round}.`)
      det(`${rest === 1 ? 'נשארה קומה אחת' : `נשארו ${floorsW(rest)}`} מה־${u}. לאיזו קומה נגיע?`)
      stairs(round, rest)
    }
  }
  return [...out].map(s => s.split('\t'))
}
const splitter = (() => {
  const src = readFileSync(path.join(ROOT, 'public/practices/kidodo-practice.js'), 'utf8')
  const m = src.match(/(var NIK = [\s\S]*?)\n\s*function setting\(/)
  return vm.runInNewContext(m[1] + '\n;({ parts, carrier, hasNum })')
})()
function pieceSentences() {
  const out = []
  for (const t of PIECE_SETS) {
    const src = readFileSync(path.join(ROOT, 'practices', t.file), 'utf8')
    const grab = re => src.match(re)?.[0] ?? ''
    const names = ['SPOKEN', 'WORDS', 'UNITS', 'TEENS', 'TENS', 'HUND', ...t.fns, 'toSpeech']
    const code = [...names.map(n => grab(new RegExp(`^const ${n}=.*$`, 'm'))), grab(/^function numHe\(n\)\{[\s\S]*?^\}/m)].join('\n')
    const ctx = vm.runInNewContext(code + `\n({ ${[...t.fns, 'toSpeech'].join(', ')} })`)
    for (const s0 of t.sentences(ctx)) {
      // a sentence, or [who, sentence]: the detective ('det') speaks in george's voice, everyone else in jessica's
      const [who, s] = Array.isArray(s0) ? s0 : ['', s0], v = who === 'det' ? 'george' : 'jessica'
      const text = spokenNumbers(ctx.toSpeech(s)).replace(/[‎‏⁦-⁩]/g, '').trim()
      if (!splitter.hasNum(text)) { out.push({ v, text: cleanText(text), from: `${t.file} (whole)` }); continue }   // built in code, but no number: the whole sentence
      const ps = splitter.parts(text)
      ps.forEach((p, i) => out.push({ v, text: cleanText(splitter.carrier(ps, i)), from: `${t.file} (piece)` }))
    }
  }
  return out
}

/* ---------- 1b''. games whose sentences sit in a LINES table (kind → texts or (g, m) => text), picked at random:
 * every text with every value it can get. file: the game; voice(kind): who says that kind; g: the grammatical gender
 * (f, m) => one of them; ms: the values of m. */
const LINE_SETS = [
  // הקופה: the hero (the cashier) a woman, every customer a man (Yiftach, 19.12.2026); m = the money in the change lessons
  { file: 'shop.html', voice: k => (k === 'next' || k === 'give' ? 'jessica' : 'george'), g: (f, m) => m, ms: range(5, 10) },
  // קרב קסמים: the rival's boast (a man / a woman) and the child's answer
  { file: 'magicduel.html', voice: k => (k === 'man' ? 'george' : 'jessica'), g: (f, m) => m, ms: [] },
]
function lineSetSentences() {
  const out = []
  for (const t of LINE_SETS) {
    const src = readFileSync(path.join(ROOT, 'practices', t.file), 'utf8')
    const line = n => src.match(new RegExp(`^const ${n}=.*$`, 'm'))?.[0] ?? ''
    const ctx = [...['UNITS', 'TEENS', 'TENS', 'UNITS_M', 'WORDS', 'SPOKEN'].map(line), src.match(/^function numHe\(n\)\{[\s\S]*?^\}/m)?.[0] ?? '',
      line('toSpeech'), src.match(/^const LINES=\{[\s\S]*?^\};/m)[0], '[toSpeech, LINES]'].join('\n')
    const [toSpeech, LINES] = vm.runInNewContext(ctx)
    for (const [kind, list] of Object.entries(LINES)) for (const v of list) {
      const texts = typeof v !== 'function' ? [v] : v.length > 1 ? t.ms.map(m => v(t.g, m)) : [v(t.g)]
      for (const text of new Set(texts)) out.push({ v: t.voice(kind), text: cleanText(spokenNumbers(toSpeech(text))), from: `${t.file} (${kind})` })
    }
  }
  return out
}

/* ---------- 1c. the numbers: a sentence with numbers is put together in the game from pieces (kidodo-practice.js,
 * withNumbers) — the text between the numbers is noted when it is said, the numbers are known ahead (each game's SPOKEN).
 * A piece in [brackets] is cut out of the sentence around it (recordCut), so it keeps the tone of its place in a sentence. */
// the same carriers as in public/practices/kidodo-practice.js (carrier): a number at the end of a sentence / in the middle
const NUMBER_CARRIERS = [w => `אנחנו בקומה [${w}].`, w => `בקומה [${w}] ועוד קצת.`]
function numberWords() {
  const out = []
  for (const f of readdirSync(path.join(ROOT, 'practices')).filter(f => f.endsWith('.html') && !/-v\d/.test(f))) {
    const src = readFileSync(path.join(ROOT, 'practices', f), 'utf8')
    const line = src.match(/^const SPOKEN=.*$/m)?.[0]
    let words
    if (line) words = [...vm.runInNewContext(line.replace(/^const /, '') + ';SPOKEN'), 'שְׁתֵּי']
    else {
      // games that build numbers with numHe (״הבלשית והקטנה״): 0–30, round tens, 100–120
      const fn = src.match(/^function numHe\(n\)\{[\s\S]*?^\}/m)?.[0]
      if (!fn) continue
      const ctx = [...['WORDS', 'UNITS', 'TEENS', 'TENS', 'HUND'].map(n => src.match(new RegExp(`^const ${n}=.*$`, 'm'))?.[0] ?? ''), fn, 'numHe'].join('\n')
      const numHe = vm.runInNewContext(ctx)
      words = [...range(0, 30), 40, 50, 60, 70, 80, 90, ...range(100, 120)].map(numHe).concat('שתי')
    }
    const voices = /say\(\s*'det'|who:\s*'det'/.test(src) ? ['jessica', 'george'] : ['jessica']
    for (const v of voices) for (const w of words) for (const c of NUMBER_CARRIERS) out.push({ v, text: cleanText(c(w)), from: `${f} (number)` })
  }
  return out
}

/* ---------- 1d. the hero's bubble on the course page and the map (lib/course/guide.ts, ui.guide in content/courses/*.json).
 * The bubble is said sentence by sentence (speakParts in lib/course/speak.ts), each from its own recording, so every
 * sentence is recorded ahead with every value it can get: the lesson number with its key, the key alone, a stage label.
 * Sentences with {cur} together with {key} (jumping ahead / back — rare) are left to the missing notes, or they would
 * cost ~30k credits; {cur} alone is the lesson numbers. */
function guideSentences() {
  const out = []
  const dir = path.join(ROOT, 'content', 'courses')
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const course = JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
    const g = course.ui?.guide
    if (!g) continue
    const lessons = course.lessons.map((l, i) => ({ n: i + 1, key: l.key }))
    const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m))
    const add = t => {
      const ph = new Set((t.match(/\{\w+\}/g) ?? []).map(x => x.slice(1, -1)))
      let vals = [{}]
      if (ph.has('n') || ph.has('key')) vals = lessons.map(l => ({ n: l.n, key: l.key }))
      if (ph.has('cur')) { if (ph.has('key') || ph.has('n')) return; vals = lessons.map(l => ({ cur: l.n })) }
      if (ph.has('stage')) vals = vals.flatMap(v => course.ui.stages.map(stage => ({ ...v, stage })))
      for (const v of vals) {
        const text = fill(t, v)
        if (/\{\w+\}/.test(text)) continue   // a value this list does not know (name, pct) — noted when said
        out.push({ v: 'jessica', text: cleanText(spokenNumbers(text)), from: `${f} (ui.guide)` })
      }
    }
    const walk = v => { if (typeof v === 'string') add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
    for (const [k, v] of Object.entries(g)) if (k !== 'mute' && k !== 'unmute') walk(v)
  }
  return out
}

/* ---------- 1e. the frame story (practices/story.html): every line of its tables T, HERE and EPISODES, for every stone it can be
 * told about, and the line next to the shop on the map (SHOP_LINE, lib/course/story.ts). Aphror is george, everyone else jessica (PITCH there). */
function storySentences() {
  const src = readFileSync(path.join(ROOT, 'practices/story.html'), 'utf8').replace(/\r/g, '')
  const table = n => src.match(new RegExp(`^const ${n}=\\{[\\s\\S]*?^\\};`, 'm'))[0]
  const course = JSON.parse(readFileSync(path.join(ROOT, 'content/courses/kidodo-g1.json'), 'utf8')), ALL = course.lessons.length
  const read = (KEY, N) => vm.runInNewContext(`${table('T')}\n${table('HERE')}\n${table('EPISODES')}\n;({ T, HERE, EPISODES })`, { KEY, N, ALL })
  const toSpeech = vm.runInNewContext(src.match(/^const toSpeech=.*$/m)[0] + '\n;toSpeech')
  const who = {}   // T's lines by who says them: line('aphror',T.enter…
  for (const m of src.matchAll(/line\('(\w+)',\s*T\.(\w+)/g)) who[m[2]] = m[1]
  const out = [], add = (id, text) => out.push({ v: id === 'aphror' ? 'george' : 'jessica', text: cleanText(spokenNumbers(toSpeech(text))), from: 'story.html' })
  const first = read(course.lessons[0].key, 1)
  for (const [k, text] of Object.entries(first.T)) if (typeof text === 'string' && k !== 'more') add(who[k] ?? (['easy', 'end'].includes(k) ? 'aphror' : 'huntress'), text)
  for (const text of Object.values(first.HERE)) add('huntress', text)
  for (const e of Object.values(first.EPISODES)) for (const [id, , text] of e.steps) if (['hero', 'huntress', 'aphror', 'guest'].includes(id)) add(id, text)
  for (const l of course.lessons) add('huntress', read(l.key, 1).T.came)   // learned not in the course's order
  for (let N = 1; N < ALL; N++) {
    add('huntress', read('', N).T.left)
    const { T } = read(course.lessons[N - 1].key, N)
    add('huntress', N === 1 ? T.got : T.more)
  }
  add('hero', readFileSync(path.join(ROOT, 'lib/course/story.ts'), 'utf8').match(/SHOP_LINE = '([^']+)'/)[1])
  return out
}

/* ---------- storage ---------- */
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
async function list(folder) {
  const names = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(folder, { limit: 1000, offset })
    if (error) throw new Error(`list ${folder}: ${error.message}`)
    names.push(...data.map(x => x.name))
    if (data.length < 1000) return names
  }
}

/* ---------- ElevenLabs ---------- */
async function voiceIds() {
  const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': env.ELEVENLABS_API_KEY } })
  if (!r.ok) throw new Error(`voices: ${r.status} ${await r.text()}`)
  const all = (await r.json()).voices
  return Object.fromEntries(Object.entries(VOICE_NAMES).map(([k, n]) => [k, all.find(v => v.name.split(' ')[0] === n)?.voice_id]))
}
async function record(id, text) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL, language_code: 'he' }),
  })
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`)
  return Buffer.from(await r.arrayBuffer())
}

/*
 * a piece in [brackets]: the whole sentence is recorded (without the brackets) with the time of every letter
 * (ElevenLabs /with-timestamps), and only the bracketed piece is cut out of it with ffmpeg — halfway between the
 * letters around it. The game cuts the silence left at its edges.
 */
const FFMPEG = env.FFMPEG || process.env.FFMPEG ||
  path.join(ROOT, '..', 'kidodo-videos', 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe')
async function recordCut(id, marked, local) {
  const a = marked.indexOf('['), b = marked.indexOf(']')
  const text = marked.replace(/[[\]]/g, ''), from = a, to = b - 1     // the piece is text[from, to)
  // the letter times sometimes come back broken (letters squeezed into a few ms — ״שֵׁשׁ [הם] שֵׁשׁ.״ was cut as ״ש״).
  // It happened when the sentence opened with a number, so pieces after a number get a lead-in (״אנחנו בקומה שֵׁשׁ [הם]…״,
  // carrier in kidodo-practice.js). Broken times = recorded again (up to 3 times); still broken = not uploaded
  const { execFileSync } = await import('node:child_process')
  const full = local.replace(/\.mp3$/, '.full.mp3')
  let t0, t1
  for (let tries = 0; ; tries++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: MODEL, language_code: 'he' }),
    })
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`)
    const j = await r.json(), al = j.alignment, st = al.character_start_times_seconds, en = al.character_end_times_seconds
    writeFileSync(full, Buffer.from(j.audio_base64, 'base64'))
    writeFileSync(local.replace(/\.mp3$/, '.json'), JSON.stringify({ text, from, to, alignment: al }))
    const letter = i => /[א-ת]/.test(al.characters[i] || '')
    const idx = [...al.characters.keys()].filter(letter)
    const flat = idx.filter(i => en[i] - st[i] <= .001).length
    if (flat <= idx.length * .25) {
      let p = from - 1; while (p >= 0 && !letter(p)) p--             // the last letter before the piece
      let q = to; while (q < al.characters.length && !letter(q)) q++  // the first letter after it
      t0 = p < 0 ? 0 : (en[p] + st[from]) / 2
      t1 = q >= al.characters.length ? en[en.length - 1] + .3 : (en[to - 1] + st[q]) / 2
      break
    }
    if (tries >= 2) throw new Error('broken letter times, 3 tries')
    console.log(`    letter times broken, recording again: ${text}`)
  }
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', full, '-ss', t0.toFixed(3), '-to', t1.toFixed(3), '-c:a', 'libmp3lame', '-b:a', '128k', local])
  return text.length
}

/* ---------- run ---------- */
const want = new Map()   // key v/hash → { v, text, from, missing? }
for (const s of [...gameSentences(), ...templateSentences(), ...lineSetSentences(), ...pieceSentences(), ...numberWords(), ...guideSentences(), ...storySentences()]) want.set(`${s.v}/${sha1(s.text)}`, s)
const notes = {}
// noted by the server but not worth a recording: a sum of coins said once, a line that is no longer in a game, and pieces of
// ״אף אחד…״ (that sentence is recorded whole)
const STALE = /מטבעות (אצלכם|!)|^צברתם .* מטבעות|^יש לכם .* מטבעות|^עונים, ואז מטילים|^\[אף\]|\[מעולם לא ניצח/
for (const v of Object.keys(VOICE_NAMES)) {
  notes[v] = (await list(`tts/missing/${v}`)).filter(n => n.endsWith('.txt'))
  for (const n of notes[v]) {
    const { data, error } = await db.storage.from(BUCKET).download(`tts/missing/${v}/${n}`)
    if (error) { console.warn('  missing note', n, error.message); continue }
    const text = cleanText(await data.text())
    const k = `${v}/${sha1(text)}`
    if (!want.has(k) && STALE.test(text)) continue
    want.set(k, { ...(want.get(k) || { v, text, from: 'said in a game' }), note: n })
  }
}
const have = new Set()
for (const v of Object.keys(VOICE_NAMES)) for (const n of await list(`tts/el/${v}`)) have.add(`${v}/${n.replace(/\.mp3$/, '')}`)

// the numbers first: every sentence with numbers is put together from them, so they are worth the most when the month's credits run short
// then whole sentences, and the cut pieces of the games last
const rank = s => / \(number\)$/.test(s.from) ? 0 : /^(magicduel|story\.html$)/.test(s.from) ? 1 : !s.text.includes('[') ? 2 : s.note ? 3 : 4
const todo = [...want.entries()].filter(([k]) => !have.has(k)).sort(([, a], [, b]) => rank(a) - rank(b))
const chars = todo.reduce((a, [, s]) => a + s.text.length, 0)
console.log(`sentences: ${want.size} (recorded ${want.size - todo.length}, to record ${todo.length}, ~${chars} credits)`)
if (DRY) {
  for (const [, s] of todo) console.log(`  [${s.v}] ${s.from}: ${s.text}`)
  process.exit(0)
}

// notes of sentences that are already recorded (recorded by an earlier run) are cleared
for (const v of Object.keys(VOICE_NAMES)) {
  const done = notes[v].filter(n => have.has(`${v}/${n.replace(/\.txt$/, '')}`)).map(n => `tts/missing/${v}/${n}`)
  if (done.length) await db.storage.from(BUCKET).remove(done)
}

const ids = await voiceIds()
// never past the plan's own credits: what is left this month (with a margin) caps the run, so nothing is drawn from a
// paid top-up balance (ElevenLabs Pay As You Go) — the run stops and waits for next month instead
const sub = await (await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': env.ELEVENLABS_API_KEY } })).json()
const LEFT = (sub.character_limit ?? 0) - (sub.character_count ?? Infinity) - 1000
console.log(`plan: ${sub.tier}, used ${sub.character_count} of ${sub.character_limit} this month`)
const CAP = Math.min(MAX, LEFT)
if (CAP <= 0) { console.log('no plan credits left this month (keeping 1000 aside) — nothing recorded'); process.exit(0) }
let used = 0, made = 0, skipped = 0
let stop = false
const queue = [...todo]
const work = async () => { while (queue.length && !stop) {
  const [k, s] = queue.shift()
  try {
    // every recording is kept on this computer first: a failed upload never pays for the same sentence twice
    const local = path.join(CACHE, `${k}.mp3`)
    if (!existsSync(local)) {
      if (used + s.text.length > CAP) { skipped++; continue }   // over the cap: shorter ones after it may still fit
      used += s.text.length   // counted before the request, so parallel ones never pass the cap together
      mkdirSync(path.dirname(local), { recursive: true })
      if (s.text.includes('[')) await recordCut(ids[s.v], s.text, local)
      else writeFileSync(local, await record(ids[s.v], s.text))
    }
    const audio = readFileSync(local)
    const { error } = await db.storage.from(BUCKET).upload(`tts/el/${k}.mp3`, audio, { contentType: 'audio/mpeg', cacheControl: '31536000', upsert: false })
    if (error && !/exist|duplicate/i.test(error.message)) throw new Error('upload: ' + error.message)
    if (s.note) await db.storage.from(BUCKET).remove([`tts/missing/${s.v}/${s.note}`])
    made++
    console.log(`  ✓ [${s.v}] ${s.text.slice(0, 70)}`)
  } catch (e) {
    console.error(`  ✗ [${s.v}] ${s.text.slice(0, 50)} — ${e.message}`)
    if (/quota|401|403/.test(e.message)) stop = true
  }
} }
await Promise.all([work(), work(), work()])   // three at a time
console.log(`recorded ${made}, ~${used} credits`)
if (skipped) console.log(`${skipped} not recorded: over the credit cap (${CAP}${CAP < MAX ? ', what the plan has left' : ''}); run again next month to go on`)
