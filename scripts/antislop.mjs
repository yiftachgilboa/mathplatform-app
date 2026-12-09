#!/usr/bin/env node
// בדיקת AI slop על מה שהשתנה (ראו .claude/skills/antislop/SKILL.md).
// הרצה מתוך ריפו (גם kidodo): node <path>/scripts/antislop.mjs [ref] [--strict]
//   בלי ref — כל מה שהשתנה מול HEAD + קבצים חדשים. --strict = יציאה 1 כשיש ממצאים.
// הצבעים המותרים נקראים מ-design/README.md (בין ״## צבעים״ ל-״## טיפוגרפיה״) — מקור אחד.
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const ref = args.find((a) => !a.startsWith('--')) || 'HEAD';
const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 64 << 20 });

// ---- הצבעים המותרים, מהמסמך
const here = dirname(fileURLToPath(import.meta.url));
const doc = readFileSync(join(here, '..', 'design', 'README.md'), 'utf8');
const colorPart = doc.slice(doc.indexOf('## צבעים'), doc.indexOf('## טיפוגרפיה'));
const allowed = new Set(['#fff', '#ffffff', '#000', '#000000']);
for (const m of colorPart.matchAll(/#[0-9a-fA-F]{6}\b/g)) allowed.add(m[0].toLowerCase());

// ---- מה נבדק
const SKIP = [/^public\//, /^art\//, /lowpoly\.js$/, /package-lock\.json$/, /\.md$/, /^\.claude\//, /^scripts\/antislop\.mjs$/, /^supabase\//, /\.(png|jpe?g|webp|mp3|mp4|svg)$/];
const UI = (f) => /\.(css|tsx|jsx)$/.test(f);
const GAME = (f) => /^practices\/.*\.html$/.test(f);
const TEXT = (f) => /\.(json|tsx|html)$/.test(f);

// ---- השורות שנוספו
const added = []; // {file, line, text}
let file = null, ln = 0;
for (const row of sh(`git diff -U0 --no-color ${ref} --`).split('\n')) {
  if (row.startsWith('+++ ')) { file = row.slice(4).replace(/^b\//, ''); continue; }
  const h = row.match(/^@@ -\S+ \+(\d+)/);
  if (h) { ln = +h[1]; continue; }
  if (row.startsWith('+') && file) { added.push({ file, line: ln, text: row.slice(1) }); ln++; }
}
for (const f of sh('git ls-files --others --exclude-standard').split('\n').filter(Boolean)) {
  if (!existsSync(f) || /\.(png|jpe?g|webp|mp3|mp4)$/.test(f)) continue;
  readFileSync(f, 'utf8').split('\n').forEach((text, i) => added.push({ file: f, line: i + 1, text }));
}

// ---- הכללים
const BAD_WORDS = ['מסע', 'הרפתקה מופלאה', 'עולם קסום', 'בואו נצלול', 'חוויה', 'מהפכני', 'ללא ספק', 'זה בסדר לטעות', 'עבודה טובה', 'מדהים', 'אלוף'];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2B50}\u{2728}]/u;
const RADIUS_OK = /^(0|999px|50%|[89]px|14px|2[2-6]px|inherit|calc\(.*var\(--u\).*\))(\s*!important)?$/;
const findings = [];
const gameHex = {}; // במשחקים: שורה אחת לכל קובץ
const add = (r, msg) => findings.push(`${r.file}:${r.line}  ${msg}\n      ${r.text.trim().slice(0, 140)}`);

for (const r of added) {
  if (SKIP.some((re) => re.test(r.file))) continue;
  const t = r.text;
  if (UI(r.file) || GAME(r.file)) {
    for (const m of t.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)) {
      const hex = m[0].toLowerCase();
      if (allowed.has(hex)) continue;
      if (GAME(r.file)) { (gameHex[r.file] ||= new Set()).add(hex); continue; }
      add(r, `צבע ${m[0]} לא ברשימה של design/README.md`);
    }
    if (UI(r.file) && /(linear|radial)-gradient/.test(t)) add(r, 'גרדיאנט — מותר רק כשמיים/רקע אזור, בהיר ואנכי');
    if (/backdrop-filter/.test(t) && !/\.endscreen/.test(t)) add(r, 'זכוכית מטושטשת — אסור (חוץ ממסך הסיום במשחקים)');
    if (/box-shadow:[^;]*rgba\(0,\s*0,\s*0/.test(t)) add(r, 'צל שחור — צל בגוון כחול־כהה (design/README.md)');
    if (/text-shadow:[^;]*0 0 \d/.test(t) || /drop-shadow\(0 0 /.test(t)) add(r, 'זוהר — אסור (חוץ מאפקט במשחק שאושר)');
    if (/font-weight:\s*([6-9]00|bold)/.test(t)) add(r, 'משקל גופן כבד — רק 400/500');
    for (const m of t.matchAll(/border-radius:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      if (!v.split(/\s+/).every((p) => RADIUS_OK.test(p)) && !RADIUS_OK.test(v)) add(r, `פינה ${v} — מותר 999px / 50% / 22–26px / 14px / 8–9px לבר`);
    }
  }
  if (TEXT(r.file) && /[֐-׿]/.test(t)) {
    if (EMOJI.test(t)) add(r, 'אימוג׳י בטקסט/בממשק');
    for (const w of BAD_WORDS) if (t.includes(w)) add(r, `״${w}״ — ראו ״אסור״ ב-docs/voice.md`);
    if (/!!|！/.test(t)) add(r, 'סימני קריאה כפולים');
    if (/[֐-׿]\\?"[֐-׿]/.test(t)) add(r, 'מרכאות אנגליות בתוך עברית — ״ ׳');
    if (/\d+%/.test(t) && /content\/courses|practices\//.test(r.file)) add(r, 'אחוזים בטקסט לילד?');
  }
}

for (const [f, set] of Object.entries(gameHex))
  findings.push(`${f}  ${set.size} צבעים חדשים שלא ברשימה — בארט: חומר של LP; במסגרת המשחק (בר, כפתורים, תשובות): צבע מ-design/README.md
      ${[...set].slice(0, 12).join(' ')}${set.size > 12 ? ' …' : ''}`);
if (!findings.length) { console.log(`antislop: נקי (${added.length} שורות נבדקו מול ${ref})`); process.exit(0); }
console.log(`antislop: ${findings.length} ממצאים (${added.length} שורות מול ${ref}). כל ממצא — לתקן, או להסביר למה הוא נכון:\n`);
console.log(findings.join('\n'));
process.exit(strict ? 1 : 0);
