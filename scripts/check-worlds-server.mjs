#!/usr/bin/env node
// בודק את השמירה של העולמות מול מסד מקומי, אף פעם לא מול Supabase האמיתי (docs/worlds/README.md ← ״שמירה״).
// מריץ Postgres בזיכרון עם קבצי המיגרציה האמיתיים, שרת קטן שמדבר כמו Supabase, ואת האפליקציה עצמה מולו.
//   PGLITE=<תיקייה> node scripts/check-worlds-server.mjs           הבדיקות (פחות מדקה)
//   PGLITE=<תיקייה> node scripts/check-worlds-server.mjs --serve   נשאר פתוח לבדיקה בדפדפן כילד מחובר, בלי טבלאות.
//     http://localhost:54329/as/a    כניסה כהורה א׳ (גם b, ו-out ליציאה)
//     http://localhost:54329/migrate מריץ את המיגרציה האחרונה, כמו שיפתח יריץ. ‎/migrate/old את הראשונה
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
/** מסד כמו באתר לפני העולמות */
async function fresh() {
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
  return db
}
const db = await fresh()
/** old = המיגרציה של מ6, bosses = של סבב הערות 1. יפתח אולי הריץ את הראשונה ואולי לא */
const migrate = (which = 'bosses', to = db) => to.exec(sql({ old: '20261224_worlds.sql', bosses: '20261225_worlds_bosses.sql' }[which]))
const rows = async (q, p) => (await db.query(q, p)).rows
const one = async (q, p) => Object.values((await rows(q, p))[0])[0]

// ---- Supabase מדומה: רק מה שהאפליקציה שולחת בעמודים שנבדקים ----
const OPS = { eq: '=', like: 'LIKE' }
function where(params) {
  const cond = [], vals = []
  for (const [col, raw] of params) {
    if (['select', 'order', 'limit', 'columns', 'on_conflict'].includes(col)) continue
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
    if (u.pathname === '/migrate/old') { await migrate('old'); return reply(200, 'migrated') }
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
    if (req.method === 'POST') {
      // upsert עם ignoreDuplicates
      if (!/resolution=ignore-duplicates/.test(req.headers.prefer ?? '')) throw new Error('only ignore-duplicates is faked')
      const row = [body].flat()[0], k = Object.keys(row)
      await run(`INSERT INTO ${table} (${k.map(n => `"${n}"`)}) VALUES (${k.map((_, i) => `$${i + 1}`)}) ON CONFLICT (${u.searchParams.get('on_conflict')}) DO NOTHING`, Object.values(row))
      return reply(201)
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
/** קרב ברמה: כמה מתוך 5 נכונות בניסיון הראשון */
const duel = (level, right, more = {}) => ({ childId: KID.a, topicId: T, roundId: crypto.randomUUID(), level, answers: [1, 2, 3, 4, 5].map((n, i) => ({ id: `${more.topicId ?? T}-0${n}`, tries: i < right ? 1 : 2 })), ...more })
/** קרב שהתחיל והילד יצא ממנו */
const skip = (topicId, childId = KID.a) => ({ childId, topicId, roundId: crypto.randomUUID(), level: 1, answers: [], skip: true })
const coinsOf = kid => one('SELECT coins FROM children WHERE id = $1', [kid])
const count = (t, kid = KID.a) => one(`SELECT count(*)::int FROM ${t} WHERE child_id = $1`, [kid])

try {
  console.log('\nלפני המיגרציה')
  const early = await page('a', '/worlds/2')
  ok('העמוד נפתח', [early.status, early.html.includes('ילד a')], [200, true])
  const lost = duel(1, 5)
  for (let i = 0; i < 3; i++) ok(`קרב לא נשמר (${i + 1})`, await play('a', lost), { status: 200, saved: false })
  ok('ולא שולמו מטבעות', [await coinsOf(KID.a), await count('coin_ledger')], [0, 0])
  ok('דילוג לא נשמר, ונשאר במכשיר', await play('a', skip(T)), { status: 200, saved: false })
  ok('הלוג אומר למה', [/\[worlds\] load 42P01/.test(log), /\[worlds\] save 42883/.test(log)], [true, true])

  console.log('\nמטמונים בדרך: עובדים בלי הטבלאות של העולמות')
  const find = (who, body) => post(who, '/api/worlds/find', body), secret = kid => JSON.parse(execSync(`npx tsx scripts/check-treasure.ts --list ${kid}`, { cwd: ROOT, encoding: 'utf8' }))
  const { today, old, far, finds } = secret(KID.a), of = (prize, n = 0) => ({ childId: KID.a, find: finds.filter(f => f.prize === prize)[n].id, day: today })
  const coin = of('coin'), gem = of('gem')
  ok('מטבע', await find('a', coin), { status: 200, paid: 1, coins: 1 })
  ok('יהלום', await find('a', gem), { status: 200, paid: 10, coins: 11 })
  ok('שוב, גם עם סכום מומצא: לא משולם', [await find('a', coin), await find('a', { ...gem, amount: 999, prize: 'gem', paid: 999 })], Array(2).fill({ status: 200, paid: 0, coins: 11 }))
  const thrice = await Promise.all([1, 2, 3].map(() => find('a', of('coin', 1))))
  ok('שלוש פעמים יחד: תשלום אחד', [thrice.map(x => x.paid).sort(), await coinsOf(KID.a)], [[0, 0, 1], 12])
  ok('עצם ריק, מזהה מומצא, ועצם שלא קיים באזור', (await Promise.all([of(null), { ...coin, find: 'g2-nope:0' }, { ...coin, find: coin.find.replace(/\d$/, '7') }, { ...coin, find: { id: coin.find } }].map(b => find('a', b)))).map(x => x.status), [400, 400, 400, 400])
  ok('יום רחוק מדי, בעבר ובעתיד', (await Promise.all([old, far, '', undefined].map(day => find('a', { ...coin, day })))).map(x => x.status), [400, 400, 400, 400])
  ok('ילד של הורה אחר, לא מחובר, בלי גישה', [(await find('b', coin)).status, (await find(null, coin)).status, (await find('none', { ...coin, childId: KID.none })).status], [403, 401, 403])
  ok('ההפניה בפנקס, וסכום הפנקס הוא מה שיש לילד', [(await rows('SELECT ref FROM coin_ledger WHERE amount = 10'))[0].ref, await one('SELECT sum(amount)::int FROM coin_ledger')], [`find:${finds.find(f => f.id === gem.find).area}:${gem.find}:${today}`, 12])
  const seen = (await page('a', '/worlds/2')).html.match(/\\"found\\":\[([^\]]*)\]/)?.[1] ?? ''
  ok('העמוד יודע מה כבר נמצא היום', [seen.split(',').length, seen.includes(coin.find), seen.includes(gem.find)], [3, true, true])
  await db.exec('ALTER TABLE coin_ledger RENAME TO hidden')
  ok('תקלה בתשלום: הדפדפן יודע לשלוח שוב', (await find('a', of('coin', 2))).status, 503)
  await db.exec('ALTER TABLE hidden RENAME TO coin_ledger')
  ok('והשליחה הבאה משולמת', await find('a', of('coin', 2)), { status: 200, paid: 1, coins: 13 })

  console.log('\nקסמים מהמקדש: נשמרים בלי הטבלאות של העולמות, ובלי מטבעות')
  const spell = (who, learned, kid = KID.a) => post(who, '/api/worlds/spell', { childId: kid, learned })
  ok('שלושה קסמים', await spell('a', ['storm', 'comet', 'gold:storm']), { status: 200, saved: 3 })
  ok('שוב, ועם מזהים מומצאים באמצע', await spell('a', ['storm', 'nope', { id: 'arc' }, 'gold:', 'blocks']), { status: 200, saved: 2 })
  ok('אין שום קסם אמיתי', [await spell('a', ['nope']), await spell('a', 'storm'), await spell('a', undefined)].map(x => x.status), [400, 400, 400])
  ok('ילד של הורה אחר, לא מחובר', [(await spell('b', ['storm'])).status, (await spell(null, ['storm'])).status], [403, 401])
  ok('שורה אחת לכל קסם, והמטבעות לא זזו', [await one(`SELECT count(*)::int FROM coin_ledger WHERE ref LIKE 'spell:%' AND amount = 0 AND boxes = 0`), await coinsOf(KID.a)], [4, 13])
  ok('העמוד יודע מה נלמד, לפי הסדר', (await page('a', '/worlds/2')).html.match(/\\"learned\\":\[([^\]]*)\]/)?.[1].replace(/\\"/g, ''), 'storm,comet,gold:storm,blocks')
  await db.exec('ALTER TABLE coin_ledger RENAME TO hidden')
  ok('תקלה בשמירה: הדפדפן יודע לשלוח שוב', (await spell('a', ['arc'])).status, 503)
  await db.exec('ALTER TABLE hidden RENAME TO coin_ledger')
  await db.query('DELETE FROM coin_ledger'); await db.query('UPDATE children SET coins = 0')

  await migrate('old')
  console.log('\nרק המיגרציה הראשונה רצה, ויש בה התקדמות לפי הכלל הישן')
  const OLD = 'g2-line-exact', answers = JSON.stringify(duel(1, 4, { topicId: OLD }).answers)
  for (const stars of [0, 1]) await db.query('SELECT record_topic($1, $2, gen_random_uuid(), $3, $4, true, $5)', [KID.a, OLD, 'wordduel', stars, answers])
  const shown = async () => (await page('a', '/worlds/2')).html.includes(`\\"${OLD}\\":[2,2,0]`)
  ok('ההתקדמות הישנה מוצגת', await shown())
  ok('קרב חדש מחכה בתור', await play('a', lost), { status: 200, saved: false })
  ok('ולא שולמו מטבעות', await coinsOf(KID.a), 0)

  await migrate(); await migrate(); await migrate('old'); await migrate()
  console.log('\nהמיגרציה השנייה רצה, פעמיים, ועוד פעם אחרי הראשונה')
  ok('השורה הישנה נשארה, וכל רמה שעברו היא שני כוכבים', await rows('SELECT stars, played, best_1, best_2, best_3 FROM topic_progress WHERE topic_id = $1', [OLD]), [{ stars: 2, played: true, best_1: 2, best_2: 2, best_3: 0 }])
  ok('גם התשובות הישנות', await one('SELECT count(*)::int FROM topic_answers WHERE topic_id = $1 AND level IS NULL', [OLD]), 10)
  ok('והיא מוצגת אותו דבר', await shown())
  await db.query('DELETE FROM topic_progress WHERE topic_id = $1', [OLD]); await db.query('DELETE FROM topic_answers WHERE topic_id = $1', [OLD])

  console.log('\nבלי המיגרציה הראשונה, ובסדר הפוך')
  const shape = async d => [(await d.query(`SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name LIKE 'topic_%' ORDER BY 1, 2`)).rows,
    (await d.query(`SELECT conrelid::regclass::text AS t, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid::regclass::text LIKE 'topic_%' ORDER BY 1, 2`)).rows,
    (await d.query(`SELECT tablename, policyname, cmd, qual FROM pg_policies WHERE tablename LIKE 'topic_%' ORDER BY 1`)).rows]
  const full = await shape(db)
  ok('יש מה להשוות', full.map(x => x.length > 0), [true, true, true])
  for (const order of [['bosses'], ['bosses', 'bosses'], ['bosses', 'old'], ['old', 'bosses']]) {
    const d = await fresh()
    for (const m of order) await migrate(m, d)
    const got = []
    for (const [level, stars] of [[1, 2], [1, 1], [3, 3]]) got.push(Object.values((await d.query('SELECT record_duel($1, $2, gen_random_uuid(), $3, $4, $5, $6)', [KID.a, T, 'wordduel', level, stars, JSON.stringify(duel(1, 5).answers)])).rows[0])[0].best)
    ok(`${order.join(' ← ')}: אותן טבלאות, והשמירה עובדת`, [JSON.stringify(await shape(d)) === JSON.stringify(full), got], [true, [[2, 0, 0], [2, 0, 0], [2, 0, 3]]])
    await d.close()
  }

  console.log('\nמי נכנס')
  ok('לא מחובר: קרב', (await play(null, duel(1, 5))).status, 401)
  ok('לא מחובר: חנות', (await post(null, '/api/shop', { childId: KID.a, world: true, action: 'start' })).status, 403)
  const out = await page(null, `/worlds/2?child=${KID.a}`)
  ok('לא מחובר: העמוד מפנה לכניסה וחוזר', [out.status, out.to], [307, `/login?next=${encodeURIComponent(`/worlds/2?child=${KID.a}`)}`])
  ok('ילד של הורה אחר: קרב', (await play('b', duel(1, 5))).status, 403)
  ok('ילד של הורה אחר: חנות', (await post('b', '/api/shop', { childId: KID.a, world: true, action: 'bonus' })).status, 403)
  ok('ילד של הורה אחר: העמוד', (await page('b', `/worlds/2?child=${KID.a}`)).to, '/select-child')
  ok('בלי גישה למתיקה', [(await play('none', duel(1, 5, { childId: KID.none }))).status, (await page('none', '/worlds/2')).to], [403, '/access/games'])
  ok('גישה שפגה', (await play('late', duel(1, 5, { childId: KID.late }))).status, 403)
  ok('כיתה שלא נבנתה', (await page('a', '/worlds/3')).status, 404)
  ok('שום דבר לא נכתב', [await one('SELECT count(*)::int FROM topic_progress'), await one('SELECT count(*)::int FROM coin_ledger')], [0, 0])

  console.log('\nמה שלא תקין')
  const wrong = {
    'תחנה לא מוכרת': duel(1, 5, { topicId: 'g2-nope' }), 'מזהה עם תווים זרים': duel(1, 5, { topicId: "x' OR 1=1" }), 'שאלות של תחנה אחרת': { ...duel(1, 5), topicId: T2 },
    'ארבע שאלות': { ...duel(1, 5), answers: duel(1, 5).answers.slice(1) }, 'אותה שאלה פעמיים': { ...duel(1, 5), answers: Array(5).fill({ id: `${T}-01`, tries: 1 }) },
    'ניסיון 0': { ...duel(1, 5), answers: duel(1, 5).answers.map(a => ({ ...a, tries: 0 })) }, 'תשובות ריקות': { ...duel(1, 5), answers: Array(5).fill(null) },
    'קרב בלי תשובות': { ...duel(1, 5), answers: [] }, 'קרב בלי מזהה': { ...duel(1, 5), roundId: 'x' }, 'רמה רביעית': duel(4, 5), 'רמה 0': duel(0, 5), 'רמה כטקסט': duel('1', 5), 'בלי רמה': duel(undefined, 5),
  }
  for (const [name, b] of Object.entries(wrong)) ok(name, (await play('a', b)).status, 400)
  ok('גוף שאינו JSON', [(await play('a', 'x')).status, (await play('a', 'null')).status], [403, 403])
  ok('שום דבר לא נכתב', [await count('topic_progress'), await count('topic_answers'), await count('coin_ledger')], [0, 0, 0])

  console.log('\nכוכבים ומטבעות')
  let r = await play('a', lost)
  ok('הקרב שחיכה נשמר עכשיו: מושלם, רמה 1', [r.saved, r.best, r.coins, r.shop.coins], [true, [3, 0, 0], 40, 40])
  r = await play('a', lost)
  ok('אותו קרב שוב: בלי מטבעות ובלי תשובות כפולות', [r.saved, r.best, r.coins, await coinsOf(KID.a), await count('topic_answers')], [true, [3, 0, 0], 0, 40, 5])
  const same = duel(3, 3), three = await Promise.all([same, same, same].map(b => play('a', b)))
  ok('רמה 3 ראשונה, 3 מתוך 5, שלוש פעמים יחד: שני כוכבים ותשלום אחד פי 3', [three.map(x => x.best), three.map(x => x.coins).sort()], [Array(3).fill([3, 0, 2]), [0, 0, 120]])
  r = await play('a', duel(2, 0))
  ok('רמה 2, כולו טעויות: כוכב אחד ומטבעות פי 2', [r.best, r.coins], [[3, 1, 2], 80])
  ok('שיא לא יורד', (await play('a', duel(1, 0))).best, [3, 1, 2])
  const fourth = await coinsOf(KID.a), fifth = duel(3, 4)
  r = await play('a', fifth)
  ok('הקרב החמישי באותו יום ובאותה תחנה: שני כוכבים, וכל המטבעות', [r.saved, r.best, r.coins, await coinsOf(KID.a)], [true, [3, 1, 2], 120, fourth + 120])
  const more = []
  for (const level of [1, 2, 3, 1, 2]) more.push((await play('a', duel(level, 0))).coins)
  ok('ועוד חמישה: כולם משולמים לפי הרמה', [more, await coinsOf(KID.a)], [[40, 80, 120, 40, 80], fourth + 120 + 360])
  ok('שולם פעם אחת לכל קרב', await one(`SELECT count(*)::int FROM coin_ledger WHERE ref LIKE 'duel:%'`), 10)
  const shout = { ...fifth, roundId: fifth.roundId.toUpperCase() }
  ok('קרב ישן שנשלח שוב, גם ברמה אחרת, גם לתחנה אחרת וגם באותיות גדולות: בלי מטבעות', [(await play('a', fifth)).coins, (await play('a', { ...fifth, level: 1 })).coins, (await play('a', { ...duel(3, 4, { topicId: T2 }), roundId: fifth.roundId })).coins, (await play('a', shout)).coins, await coinsOf(KID.a)], [0, 0, 0, 0, fourth + 480])
  await db.query('DELETE FROM topic_progress WHERE topic_id = $1', [T2])
  await db.query(`UPDATE children SET coins = coins - 120 WHERE id = $1`, [KID.a]); await db.query(`DELETE FROM coin_ledger WHERE ref = $1`, [`duel:${fifth.roundId}`])
  ok('נרשם ולא שולם (תקלה באמצע): השליחה הבאה משלמת', [(await play('a', fifth)).coins, await coinsOf(KID.a)], [120, fourth + 480])
  ok('2 מתוך 5 הם כוכב, 5 מתוך 5 הם שלושה', [(await play('a', duel(2, 2))).best, (await play('a', duel(3, 5))).best], [[3, 1, 2], [3, 1, 3]])
  ok('קרב מהמכשיר לפני סבב ההערות (stars במקום level)', (await play('a', duel(undefined, 3, { stars: 1 }))).best, [3, 2, 3])
  r = await play('a', duel(1, 0, { topicId: T2 }))
  ok('תחנה אחרת, כולה טעויות: המעבר נפתח, כוכב אחד, ומטבעות משלה', [r.best, r.coins], [[1, 0, 0], 40])
  ok('tries, correct והרמה נשמרו', await rows(`SELECT correct, tries, game, level FROM topic_answers WHERE topic_id = '${T2}' LIMIT 1`), [{ correct: false, tries: 2, game: 'wordduel', level: 1 }])
  const empty = JSON.parse(readFileSync(join(ROOT, 'content/worlds/g2.json'), 'utf8')).stations.find(s => !s.games.includes('wordduel')).id
  const before = await coinsOf(KID.a)
  r = await play('a', { childId: KID.a, topicId: empty, roundId: crypto.randomUUID(), level: 1, answers: [] })
  ok('תחנה בלי שאלות: רק המעבר', [r.saved, r.best, r.coins, await coinsOf(KID.a)], [true, [0, 0, 0], 0, before])
  console.log('\nדילוג')
  const T3 = 'g2-line-exact', row = t => rows('SELECT played, best_1, best_2, best_3 FROM topic_progress WHERE child_id = $1 AND topic_id = $2', [KID.a, t])
  const c0 = await coinsOf(KID.a), a0 = await count('topic_answers')
  ok('נשמר פעמיים בלי שגיאה', [await play('a', skip(T3)), await play('a', skip(T3))], Array(2).fill({ status: 200, saved: true }))
  ok('שורה אחת, בלי כוכבים, תשובות ומטבעות', [await row(T3), await coinsOf(KID.a), await count('topic_answers')], [[{ played: false, best_1: 0, best_2: 0, best_3: 0 }], c0, a0])
  ok('העמוד מראה אותו כדילוג', (await page('a', '/worlds/2')).html.includes(`\\"skipped\\":[\\"${T3}\\"]`))
  ok('דילוג על תחנה ששיחקו בה לא משנה כלום', [(await play('a', skip(T2))).saved, await row(T2)], [true, [{ played: true, best_1: 1, best_2: 0, best_3: 0 }]])
  ok('תחנה לא מוכרת, ילד של אחר, לא מחובר', [(await play('a', skip('g2-nope'))).status, (await play('b', skip(T3))).status, (await play(null, skip(T3))).status], [400, 403, 401])
  await play('a', duel(1, 5, { topicId: T3 }))
  ok('קרב שלם אחרי דילוג: שוחקה', [await row(T3), (await page('a', '/worlds/2')).html.includes('\\"skipped\\":[]')], [[{ played: true, best_1: 3, best_2: 0, best_3: 0 }], true])
  await db.query('DELETE FROM topic_progress WHERE topic_id = $1', [T3])
  await db.query('UPDATE children SET coins = $2 WHERE id = $1', [KID.a, c0])

  const again = await page('a', '/worlds/2')
  ok('רענון מציג את מה שנשמר', [again.html.includes(`\\"${T}\\":[3,2,3]`), again.html.includes(`\\"${empty}\\"`)], [true, true])
  ok('הילד השני לא הושפע', [await count('topic_progress', KID.b), await coinsOf(KID.b)], [0, 0])

  console.log('\nהחנות')
  r = await post('a', '/api/shop', { childId: KID.a, world: true, action: 'buy', box: 'teal' })
  ok('קנייה מהעולם, לילד שלא רשום לקורס', [r.result, r.shop?.coins], ['ok', before - 60])
  r = await post('a', '/api/shop', { childId: KID.a, world: true, action: 'decide', take: true })
  ok('הפריט נלבש', [r.result, Object.keys(r.look).length], ['ok', 1])
  // הבתים: כל חנות מגרילה רק מהמקום שלה. קופסה שחיכתה מתחלפת בלי תשלום, גם כשהיא מחנות אחרת
  const { houses } = JSON.parse(readFileSync(join(ROOT, 'content/shop/shop.json'), 'utf8')), slots = houses.map(h => h.slot)
  const buy = slot => post('a', '/api/shop', { childId: KID.a, world: true, action: 'buy', box: 'teal', ...(slot === undefined ? {} : { slot }) })
  await db.query('UPDATE children SET coins = 60 WHERE id = $1', [KID.a])
  const got = []
  for (const slot of slots) { const seen = new Set(); for (let i = 0; i < 8; i++) seen.add((await buy(slot)).shop?.pending?.slot); got.push([...seen]) }
  ok('כל בית מוכר רק מהמקום שלו', got, slots.map(s => [s]))
  ok('72 פתיחות בלי החלטה: תשלום אחד', await coinsOf(KID.a), 0)
  const swap = await buy('shoes')
  ok('קופסה משולמת מחנות אחרת: פריט מהחנות הזאת, בלי תשלום', [swap.result, swap.shop?.pending?.slot, swap.shop?.coins], ['ok', 'shoes', 0])
  r = await post('a', '/api/shop', { childId: KID.a, world: true, action: 'decide', take: false })
  ok('ויתור: אין קופסה שמחכה', await one('SELECT pending FROM child_shop WHERE child_id = $1', [KID.a]), null)
  r = await buy('hat')
  ok('אין מספיק מטבעות: שום דבר לא נלקח', [r.result, r.shop?.pending, r.shop?.coins], ['poor', null, 0])
  await db.query('UPDATE children SET coins = 60 WHERE id = $1', [KID.a])
  for (const bad of ['constructor', 'HAT', '', 7, null, ['hat'], { slot: 'hat' }, undefined]) {
    const x = await buy(bad)
    ok(`מקום לא מוכר (${JSON.stringify(bad)}): החנות הרגילה`, [x.result, slots.includes(x.shop?.pending?.slot), x.shop?.coins], ['ok', true, 0])
  }
  const mixed = new Set(); for (let i = 0; i < 30; i++) mixed.add((await buy()).shop?.pending?.slot)
  ok('והחנות הרגילה מוכרת מכל המקומות', mixed.size > 3)
  await post('a', '/api/shop', { childId: KID.a, world: true, action: 'decide', take: false })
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
  ok('הורה לא מוסיף לעצמו כוכבים', [await as('authenticated', PARENT.a, `INSERT INTO topic_progress (child_id, topic_id, best_3) VALUES ('${KID.a}', 'x', 3)`), await as('authenticated', PARENT.a, `SELECT record_duel('${KID.a}', 'x', gen_random_uuid(), 'x', 3, 3, '[]')`)], [DENIED, DENIED])
  await db.query('DELETE FROM children WHERE id = $1', [KID.a])
  ok('מחיקת ילד מוחקת את השורות שלו', [await count('topic_progress'), await count('topic_answers')], [0, 0])
} catch (e) { bad++; console.error(e) }
console.log(bad ? `\n${bad} נכשלו\n\n${log.slice(-3000)}` : '\nהכול עבר')
stop(bad ? 1 : 0)
