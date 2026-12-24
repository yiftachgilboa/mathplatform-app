#!/usr/bin/env node
// בודק את השמירה של העולמות מול מסד מקומי, אף פעם לא מול Supabase האמיתי (docs/worlds/README.md ← ״שמירה״).
// מריץ Postgres בזיכרון עם קבצי המיגרציה האמיתיים, שרת קטן שמדבר כמו Supabase, ואת האפליקציה עצמה מולו.
//   PGLITE=<תיקייה> node scripts/check-worlds-server.mjs           הבדיקות (פחות מדקה)
//   PGLITE=<תיקייה> node scripts/check-worlds-server.mjs --serve   נשאר פתוח לבדיקה בדפדפן כילד מחובר, בלי טבלאות.
//     http://localhost:54329/as/a    כניסה כהורה א׳ (גם b, ו-out ליציאה)
//     http://localhost:54329/migrate מריץ את המיגרציה, כמו שיפתח יריץ
// PGLITE = תיקייה מחוץ לריפו שהריצו בה: npm i @electric-sql/pglite
import { spawn, execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..'), DB_PORT = 54329, PORT = 3129
const APP = `http://localhost:${PORT}`, SERVE = process.argv.includes('--serve')
const { PGlite } = await import(pathToFileURL(createRequire(join(resolve(process.env.PGLITE ?? ROOT), 'x.js')).resolve('@electric-sql/pglite')).href)
const sql = name => readFileSync(join(ROOT, 'supabase/migrations', name), 'utf8')

// ---- המסד ----
const id = (kind, n) => `${kind}0000000-0000-4000-8000-00000000000${n}`
const PARENT = { a: id('a', 1), b: id('a', 2), none: id('a', 3), late: id('a', 4) }
const KID = { a: id('c', 1), b: id('c', 2), none: id('c', 3), late: id('c', 4) }
const db = new PGlite()
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth; CREATE TABLE auth.users (id uuid PRIMARY KEY);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
  CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_user::text $$;
  CREATE TABLE children (id uuid PRIMARY KEY, name text, grade int, parent_id uuid REFERENCES auth.users(id), coins int DEFAULT 0);
  ALTER TABLE children ENABLE ROW LEVEL SECURITY;
  CREATE POLICY parent_select_children ON children FOR SELECT USING (parent_id = auth.uid());
  CREATE TABLE parent_access (parent_id uuid, access_key text, expires_at timestamptz);
`)
await db.exec(sql('20261113_course.sql')); await db.exec(sql('20261207_course_map.sql')); await db.exec(sql('20261123_shop.sql'))
await db.exec(`
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
  GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role; GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
  INSERT INTO auth.users VALUES ${Object.values(PARENT).map(p => `('${p}')`)};
  INSERT INTO children (id, name, grade, parent_id) VALUES ${Object.keys(KID).map(k => `('${KID[k]}', 'ילד ${k}', 2, '${PARENT[k]}')`)};
  INSERT INTO parent_access VALUES ('${PARENT.a}', 'product:games', NULL), ('${PARENT.b}', 'product:games', now() + interval '1 day'), ('${PARENT.late}', 'product:games', now() - interval '1 day');
  INSERT INTO course_enrollments (parent_id, child_id, course_id) VALUES ('${PARENT.b}', '${KID.b}', 'kidodo-g1');
`)
const migrate = () => db.exec(sql('20261224_worlds.sql'))
const rows = async (q, p) => (await db.query(q, p)).rows
const one = async (q, p) => Object.values((await rows(q, p))[0])[0]

// ---- Supabase מדומה: רק מה שהאפליקציה שולחת בעמודים שנבדקים ----
const OPS = { eq: '=', like: 'LIKE' }
function where(params) {
  const cond = [], vals = []
  for (const [col, raw] of params) {
    if (['select', 'order', 'limit', 'columns'].includes(col)) continue
    const [, op, v] = raw.match(/^(eq|like|in|not\.is)\.(.*)$/s) ?? []
    if (op === 'not.is') cond.push(`"${col}" IS NOT NULL`)
    else if (op === 'in') { vals.push(v.slice(1, -1).split(',').map(x => x.replace(/^"|"$/g, ''))); cond.push(`"${col}"::text = ANY($${vals.length})`) }
    else if (op) { vals.push(v); cond.push(`"${col}"::text ${OPS[op]} $${vals.length}`) }
    else throw new Error(`filter ${col}=${raw}`)
  }
  return { text: cond.length ? ' WHERE ' + cond.join(' AND ') : '', vals }
}
const cookieOf = who => {
  const user = { id: PARENT[who], aud: 'authenticated', role: 'authenticated', email: `${who}@example.test`, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
  const s = { access_token: `test.${who}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 1e6, expires_at: Math.floor(Date.now() / 1000) + 1e6, user }
  return `sb-localhost-auth-token=base64-${Buffer.from(JSON.stringify(s)).toString('base64url')}`
}
const fake = createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${DB_PORT}`), chunks = []
  for await (const c of req) chunks.push(c)
  const reply = (code, body, head = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...head }); res.end(body === undefined ? '' : JSON.stringify(body)) }
  try {
    const go = u.pathname.match(/^\/as\/(\w+)$/)?.[1]
    if (go) return reply(302, undefined, { 'Set-Cookie': go === 'out' ? 'sb-localhost-auth-token=; Path=/; Max-Age=0' : cookieOf(go) + '; Path=/', Location: `${APP}/worlds/2` })
    if (u.pathname === '/migrate') { await migrate(); return reply(200, 'migrated') }
    if (u.pathname === '/auth/v1/user') {
      const who = req.headers.authorization?.match(/^Bearer test\.(\w+)\.x$/)?.[1]
      return who ? reply(200, { id: PARENT[who], aud: 'authenticated', role: 'authenticated', email: `${who}@example.test` }) : reply(401, { msg: 'no user' })
    }
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : null
    const run = (q, vals) => db.transaction(async tx => { await tx.exec('SET LOCAL ROLE service_role'); return (await tx.query(q, vals)).rows })
    const fn = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1]
    if (fn) {
      const k = Object.keys(body)
      return reply(200, (await run(`SELECT ${fn}(${k.map((n, i) => `${n} => $${i + 1}`)}) AS r`, Object.values(body)))[0].r)
    }
    const table = u.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1]
    if (!table) return reply(404, { message: `not faked: ${u.pathname}` })
    const w = where(u.searchParams)
    if (req.method === 'PATCH') {
      const k = Object.keys(body)
      await run(`UPDATE ${table} SET ${k.map((n, i) => `"${n}" = $${w.vals.length + i + 1}`)}${w.text}`, [...w.vals, ...Object.values(body)])
      return reply(204)
    }
    const order = u.searchParams.get('order')?.replace('.', ' ')
    return reply(200, await run(`SELECT ${u.searchParams.get('select') ?? '*'} FROM ${table}${w.text}${order ? ' ORDER BY ' + order : ''}`, w.vals))
  } catch (e) { reply(e.code === '42P01' || e.code === '42883' ? 404 : 400, { code: e.code ?? 'fake', message: e.message, details: null, hint: null }) }
})
await new Promise(ok => fake.listen(DB_PORT, ok))

// ---- האפליקציה, עם כתובות ומפתחות של המסד המדומה (מה שמוגדר כאן גובר על .env.local) ----
const app = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${DB_PORT}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test', SUPABASE_SECRET_KEY: 'test',
    ELEVENLABS_API_KEY: '', TTS_MOCK: '1', GAMES_REQUIRE_ENTITLEMENT: 'true', NEXT_TELEMETRY_DISABLED: '1' },
})
let log = ''
for (const s of [app.stdout, app.stderr]) s.on('data', d => { log += d; if (SERVE) process.stdout.write(d) })
const stop = code => {
  try { if (process.platform === 'win32') execSync(`taskkill /pid ${app.pid} /T /F`, { stdio: 'ignore' }); else app.kill() } catch { /* כבר נסגר */ }
  process.exit(code)
}
process.on('SIGINT', () => stop(0))
app.on('exit', c => { console.error(log, '\nהשרת נסגר', c); process.exit(1) })
while (!log.includes('Ready')) await new Promise(r => setTimeout(r, 100))
if (SERVE) { console.log(`\nכניסה: http://localhost:${DB_PORT}/as/a`); await new Promise(() => {}) }

// ---- הבדיקות ----
let bad = 0
const ok = (name, got, want = true) => {
  const pass = JSON.stringify(got) === JSON.stringify(want)
  if (!pass) bad++
  console.log(`${pass ? '✓' : '✗'} ${name}${pass ? '' : `\n    יצא ${JSON.stringify(got)}, צריך ${JSON.stringify(want)}`}`)
}
const head = who => ({ 'Content-Type': 'application/json', ...(who && { cookie: cookieOf(who) }) })
const page = async (who, path) => { const r = await fetch(APP + path, { headers: head(who), redirect: 'manual' }); return { status: r.status, to: r.headers.get('location'), html: await r.text() } }
const post = async (who, path, body) => { const r = await fetch(APP + path, { method: 'POST', headers: head(who), body: typeof body === 'string' ? body : JSON.stringify(body) }); return { status: r.status, ...await r.json().catch(() => ({})) } }
const play = (who, body) => post(who, '/api/worlds/play', body)
const T = 'g2-line-fill', T2 = 'g2-per-given'
/** קרב: כמה מתוך 5 נכונות בניסיון הראשון */
const duel = (stars, right, more = {}) => ({ childId: KID.a, topicId: T, roundId: crypto.randomUUID(), stars, answers: [1, 2, 3, 4, 5].map((n, i) => ({ id: `${more.topicId ?? T}-0${n}`, tries: i < right ? 1 : 2 })), ...more })
const coinsOf = kid => one('SELECT coins FROM children WHERE id = $1', [kid])
const count = (t, kid = KID.a) => one(`SELECT count(*)::int FROM ${t} WHERE child_id = $1`, [kid])
const pay = r => r.coins >= 34 && r.coins <= 45

try {
  console.log('\nלפני המיגרציה')
  const early = await page('a', '/worlds/2')
  ok('העמוד נפתח', [early.status, early.html.includes('ילד a')], [200, true])
  const lost = duel(0, 5)
  for (let i = 0; i < 3; i++) ok(`קרב לא נשמר (${i + 1})`, await play('a', lost), { status: 200, saved: false })
  ok('ולא שולמו מטבעות', [await coinsOf(KID.a), await count('coin_ledger')], [0, 0])
  ok('הלוג אומר למה', [/\[worlds\] load 42P01/.test(log), /\[worlds\] save 42883/.test(log)], [true, true])

  await migrate(); await migrate()
  console.log('\nהמיגרציה רצה (פעמיים)')

  console.log('\nמי נכנס')
  ok('לא מחובר: קרב', (await play(null, duel(0, 5))).status, 401)
  ok('לא מחובר: חנות', (await post(null, '/api/shop', { childId: KID.a, world: true, action: 'start' })).status, 403)
  const out = await page(null, `/worlds/2?child=${KID.a}`)
  ok('לא מחובר: העמוד מפנה לכניסה וחוזר', [out.status, out.to], [307, `/login?next=${encodeURIComponent(`/worlds/2?child=${KID.a}`)}`])
  ok('ילד של הורה אחר: קרב', (await play('b', duel(0, 5))).status, 403)
  ok('ילד של הורה אחר: חנות', (await post('b', '/api/shop', { childId: KID.a, world: true, action: 'bonus' })).status, 403)
  ok('ילד של הורה אחר: העמוד', (await page('b', `/worlds/2?child=${KID.a}`)).to, '/select-child')
  ok('בלי גישה למתיקה', [(await play('none', duel(0, 5, { childId: KID.none }))).status, (await page('none', '/worlds/2')).to], [403, '/access/games'])
  ok('גישה שפגה', (await play('late', duel(0, 5, { childId: KID.late }))).status, 403)
  ok('כיתה שלא נבנתה', (await page('a', '/worlds/3')).status, 404)
  ok('שום דבר לא נכתב', [await one('SELECT count(*)::int FROM topic_progress'), await one('SELECT count(*)::int FROM coin_ledger')], [0, 0])

  console.log('\nמה שלא תקין')
  const wrong = {
    'תחנה לא מוכרת': duel(0, 5, { topicId: 'g2-nope' }), 'מזהה עם תווים זרים': duel(0, 5, { topicId: "x' OR 1=1" }), 'שאלות של תחנה אחרת': { ...duel(0, 5), topicId: T2 },
    'ארבע שאלות': { ...duel(0, 5), answers: duel(0, 5).answers.slice(1) }, 'אותה שאלה פעמיים': { ...duel(0, 5), answers: Array(5).fill({ id: `${T}-01`, tries: 1 }) },
    'ניסיון 0': { ...duel(0, 5), answers: duel(0, 5).answers.map(a => ({ ...a, tries: 0 })) }, 'תשובות ריקות': { ...duel(0, 5), answers: Array(5).fill(null) },
    'קרב בלי תשובות': { ...duel(0, 5), answers: [] }, 'קרב בלי מזהה': { ...duel(0, 5), roundId: 'x' }, 'ארבעה כוכבים': duel(4, 5), 'כוכבים כטקסט': duel('0', 5),
  }
  for (const [name, b] of Object.entries(wrong)) ok(name, (await play('a', b)).status, 400)
  ok('גוף שאינו JSON', [(await play('a', 'x')).status, (await play('a', 'null')).status], [403, 403])
  ok('שום דבר לא נכתב', [await count('topic_progress'), await count('topic_answers'), await count('coin_ledger')], [0, 0, 0])

  console.log('\nכוכבים ומטבעות')
  let r = await play('a', lost)
  ok('הקרב שחיכה נשמר עכשיו', [r.saved, r.stars, pay(r), r.shop.coins === r.coins], [true, 1, true, true])
  const had = await coinsOf(KID.a)
  r = await play('a', lost)
  ok('אותו קרב שוב: בלי כוכב, בלי מטבעות, בלי תשובות כפולות', [r.saved, r.stars, r.coins, await coinsOf(KID.a), await count('topic_answers')], [true, 1, 0, had, 5])
  ok('רמה לא מדולגת', (await play('a', duel(2, 5))).stars, 1)
  ok('קרב ישן ממכשיר אחר', (await play('a', duel(0, 5))).stars, 1)
  const same = duel(1, 4), three = await Promise.all([same, same, same].map(b => play('a', b)))
  ok('אותו קרב שלוש פעמים יחד: כוכב אחד ותשלום אחד', [three.map(x => x.stars), three.filter(x => x.coins > 0).length], [[2, 2, 2], 1])
  ok('נרשמו ארבעה תשלומים לתחנה (פעם ראשונה ועוד 3 ביום)', await one(`SELECT count(*)::int FROM coin_ledger WHERE ref LIKE 'topic:${T}%'`), 4)
  const capped = await coinsOf(KID.a)
  r = await play('a', duel(2, 3))
  ok('3 מתוך 5: הכוכבים לא יורדים, ומעל התקרה אין מטבעות', [r.saved, r.stars, r.coins, await coinsOf(KID.a)], [true, 2, 0, capped])
  ok('כוכב שלישי', (await play('a', duel(2, 5))).stars, 3)
  ok('אין רביעי', (await play('a', duel(3, 5))).stars, 3)
  r = await play('a', duel(0, 0, { topicId: T2 }))
  ok('תחנה אחרת, כולה טעויות: המעבר נפתח, בלי כוכב, עם מטבעות משלה', [r.stars, pay(r)], [0, true])
  ok('tries ו-correct נשמרו', await rows(`SELECT correct, tries, game FROM topic_answers WHERE topic_id = '${T2}' LIMIT 1`), [{ correct: false, tries: 2, game: 'wordduel' }])
  const empty = JSON.parse(readFileSync(join(ROOT, 'content/worlds/g2.json'), 'utf8')).stations.find(s => !s.games.includes('wordduel')).id
  const before = await coinsOf(KID.a)
  r = await play('a', { childId: KID.a, topicId: empty, roundId: crypto.randomUUID(), stars: 0, answers: [] })
  ok('תחנה בלי שאלות: רק המעבר', [r.saved, r.stars, r.coins, await coinsOf(KID.a)], [true, 0, 0, before])
  const again = await page('a', '/worlds/2')
  ok('רענון מציג את מה שנשמר', [again.html.includes(`\\"${T}\\":3`), again.html.includes(`\\"${empty}\\"`)], [true, true])
  ok('הילד השני לא הושפע', [await count('topic_progress', KID.b), await coinsOf(KID.b)], [0, 0])

  console.log('\nהחנות')
  r = await post('a', '/api/shop', { childId: KID.a, world: true, action: 'buy', box: 'teal' })
  ok('קנייה מהעולם, לילד שלא רשום לקורס', [r.result, r.shop?.coins], ['ok', before - 60])
  r = await post('a', '/api/shop', { childId: KID.a, world: true, action: 'decide', take: true })
  ok('הפריט נלבש', [r.result, Object.keys(r.look).length], ['ok', 1])
  ok('הקורס כמו קודם: ילד רשום', (await post('b', '/api/shop', { childId: KID.b, courseId: 'kidodo-g1', action: 'start' })).shop?.coins, 100)
  ok('הקורס כמו קודם: לא רשום, או של הורה אחר', [(await post('a', '/api/shop', { childId: KID.a, courseId: 'kidodo-g1', action: 'start' })).status, (await post('a', '/api/shop', { childId: KID.b, courseId: 'kidodo-g1', action: 'bonus' })).status], [403, 403])

  console.log('\nRLS: ישר מול המסד, בלי השרת')
  const as = (role, uid, q) => db.transaction(async tx => { await tx.exec(`SET LOCAL ROLE ${role}; SET LOCAL test.uid = '${uid}'`); return (await tx.query(q)).rows.length }).catch(e => e.code)
  const DENIED = '42501'
  for (const t of ['topic_progress', 'topic_answers']) {
    ok(`${t}: הורה קורא את הילד שלו, ואחר לא`, [await as('authenticated', PARENT.a, `SELECT * FROM ${t}`) > 0, await as('authenticated', PARENT.b, `SELECT * FROM ${t}`), await as('anon', '', `SELECT * FROM ${t}`)], [true, 0, DENIED])
    ok(`${t}: הורה לא משנה ולא מוחק`, [await as('authenticated', PARENT.a, `UPDATE ${t} SET topic_id = 'x'`), await as('authenticated', PARENT.a, `DELETE FROM ${t}`)], [DENIED, DENIED])
    const rule = async n => (await rows('SELECT cmd, roles::text, permissive, with_check, qual FROM pg_policies WHERE tablename = $1', [n])).map(p => ({ ...p, qual: p.qual.replaceAll(n, 'T') }))
    ok(`${t}: אותו כלל כמו course_progress`, await rule(t), await rule('course_progress'))
  }
  ok('הורה לא מוסיף לעצמו כוכבים', [await as('authenticated', PARENT.a, `INSERT INTO topic_progress (child_id, topic_id, stars) VALUES ('${KID.a}', 'x', 3)`), await as('authenticated', PARENT.a, `SELECT record_topic('${KID.a}', 'x', gen_random_uuid(), 'x', 0, true, '[]')`)], [DENIED, DENIED])
  await db.query('DELETE FROM children WHERE id = $1', [KID.a])
  ok('מחיקת ילד מוחקת את השורות שלו', [await count('topic_progress'), await count('topic_answers')], [0, 0])
} catch (e) { bad++; console.error(e) }
console.log(bad ? `\n${bad} נכשלו\n\n${log.slice(-3000)}` : '\nהכול עבר')
stop(bad ? 1 : 0)
