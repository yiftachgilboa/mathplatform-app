// Sound effects from ElevenLabs (Sound Effects API) for the practices.
//   node scripts/sfx.mjs            → makes every sound in SOUNDS that has no file yet
//   node scripts/sfx.mjs kick cheer → makes these again (overwrites)
// The API key in .env.local (ELEVENLABS_API_KEY) needs the "Sound Effects" permission (ElevenLabs → Developers → API keys).
// Files go to public/practices/sfx/<game>/<name>.mp3, and the game's RECORDED list is updated so it plays them
// instead of its code sounds.
import fs from 'node:fs'
import path from 'node:path'

const GAME = 'penalty'
const SOUNDS = {
  kick:    { text: 'loud powerful soccer ball kick, strong punchy leather boot impact, close microphone, dry, no crowd', dur: 0.8 },
  post:    { text: 'a soccer ball hits a metal goal post, loud metallic clang ringing out, outdoors', dur: 1.5 },
  net:     { text: 'a soccer ball hits the goal net, soft swish of the net', dur: 1 },
  save:    { text: 'loud goalkeeper save, ball slaps hard into padded gloves, punchy thud, close microphone, no crowd', dur: 0.7 },
  bounce:  { text: 'a soccer ball bounces once on grass, soft thud', dur: 0.5 },
  whistle: { text: 'referee whistle, one short blast', dur: 0.8 },
  cheer:   { text: 'stadium crowd erupts cheering after a goal, excited, children friendly', dur: 3.5 },
  groan:   { text: 'stadium crowd groans in disappointment, oooh aww, after a missed shot', dur: 2.5 },
  win:     { text: 'stadium crowd cheering and clapping, celebration, applause', dur: 4.5 },
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..')
const env = Object.fromEntries(fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)
  .filter(l => /^\w+=/.test(l)).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const key = env.ELEVENLABS_API_KEY
if (!key) { console.error('ELEVENLABS_API_KEY is missing in .env.local'); process.exit(1) }

const dir = path.join(root, 'public', 'practices', 'sfx', GAME)
fs.mkdirSync(dir, { recursive: true })
const want = process.argv.slice(2)
const names = want.length ? want : Object.keys(SOUNDS).filter(n => !fs.existsSync(path.join(dir, n + '.mp3')))

for (const n of names) {
  const s = SOUNDS[n]; if (!s) { console.log('unknown sound', n); continue }
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: s.text, duration_seconds: s.dur, prompt_influence: 0.6 }),
  })
  if (!r.ok) { console.error(n, r.status, await r.text()); process.exit(1) }
  const b = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(path.join(dir, n + '.mp3'), b)
  console.log(n, Math.round(b.length / 1024) + 'KB')
}

// tell the game which recordings exist (source; run npm run build-practices after)
const have = Object.keys(SOUNDS).filter(n => fs.existsSync(path.join(dir, n + '.mp3')))
const src = path.join(root, 'practices', GAME + '.html')
const html = fs.readFileSync(src, 'utf8').replace(/const RECORDED=\[[^\]]*\];/, `const RECORDED=${JSON.stringify(have).replace(/"/g, "'")};`)
fs.writeFileSync(src, html)
console.log('RECORDED:', have.join(', '), '— now: npm run build-practices')
