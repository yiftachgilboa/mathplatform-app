# MathPlatform — CLAUDE.md

מסמך קצר שנטען בכל שיחה. הפירוט במסמכים שבטבלה — קוראים רק את מה שרלוונטי למשימה.

**עבודה מהענן (claude.ai/code, גם מהטלפון):** בהתחלה `git pull`; בסוף commit + push ישר ל-`master` (לא branch ו-PR), כדי ש-Vercel יפרוס. לא מכניסים שינוי ב-`package-lock.json` שנוצר רק מ-`npm install`. המצב והמשימות הפתוחות של הקורס: `CLAUDE.md` בריפו `kidodo`.

## איפה מה

| עובדים על | קוראים |
|---|---|
| **MATHPLATFORM (מתיקה): עולמות לפי כיתה, תתי־נושאים, מאגר השאלות** | `docs/worlds/README.md` (אפיון, סדר משימות, איזה מודל) · תחנות לכל כיתה: `docs/worlds/curriculum.md` |
| הקורס, המפה, משחקים בתוך הקורס | `docs/course/README.md` · תוכן: `content/README-course.md` |
| משחק או התנסות ב-`practices/` | `practices/README.md` · תיאור משחק מסוים: `practices/GAMES.md` |
| ארט | `art/README.md` |
| עיצוב וטקסט | `design/README.md` · `docs/voice.md` |
| החנות | `docs/course/shop-plan.md` |
| סיפור המסגרת של הקורס | `docs/course/story-plan.md` |
| טבלאות, RLS, OAuth, SDK, כניסת ילד, לוח הילד, ספרון | `docs/platform.md` |
| משחק SDK חדש | skill `new-game` · רשימה: `docs/GAMES_CATALOG.md` |
| עמוד ישן במתיקה (לוח, הורה), עד שיוחלף | `THEME_RULES.md` |
| קלט קולי | `docs/SPEECH_RECOGNITION_LESSONS.md` |
| בגרות 471/472, דפי עבודה, כיתות ז׳ ו-ח׳ | `docs/bagrut.md` · `docs/grade-7.md` · `docs/grade-8.md` |

כתובות: https://mathplatform-app.vercel.app (`/course`, `/games`, `/bagrut`, `/grade-7`, `/grade-8`) · אדמין (`mathplatform-admin`): https://mathplatform-admin.vercel.app

## כניסה והרשאות לפי מוצר

- העיצוב הקובע לכל מסכי הכניסה ובחירת אזור הלימוד הוא מסך הכניסה של הקורס. המסגרת המשותפת היא `components/course/EntryShell.tsx` והיא משתמשת ב־`app/course/course.css`.
- `/login` הוא מסך כניסה והרשמה משותף. `next` מפנה לנתיב פנימי לאחר התחברות באימייל, Google, סיסמה או קוד משפחה. `/start?choose=1` מציג בחירה גם כשיש אזור אחרון.
- `/course` מנהל רכישה ושיוך לילד, `/games` בוחר פרופיל לומד, ו־`/bagrut` משתמש בחשבון בלי בחירת ילד. דפי העבודה נשארים ציבוריים.
- הרשאות בתשלום יושבות ב־`parent_access`, עם תאריך תפוגה אופציונלי. כל שער מופעל בנפרד בצד השרת: `COURSE_REQUIRE_ENTITLEMENT=true` דורש `course:<id>`, `GAMES_REQUIRE_ENTITLEMENT=true` דורש `product:games` בעולם המשחקים, ו־`BAGRUT_REQUIRE_ENTITLEMENT=true` דורש `product:bagrut`. ברירת המחדל משמרת גישה. משחקים משותפים שמשובצים בשיעורי הקורס נשארים זמינים כחלק מהקורס. הגדרות אלה אינן מפעילות סליקה. רשומות קורס קיימות ממשיכות להקנות גישה.

מסמך עבודה לקלוד קוד. מתעדכן בסוף כל סשן.

**עבודה מהענן (claude.ai/code, גם מהטלפון):** בהתחלה `git pull`; בסוף commit + push ישר ל-`master` (לא branch ו-PR), כדי ש-Vercel יפרוס. לא מכניסים שינוי ב-`package-lock.json` שנוצר רק מ-`npm install`. המצב והמשימות הפתוחות של הקורס: `CLAUDE.md` בריפו `kidodo`.

## מחסנית ותיקיות

Next.js 16 (App Router, TypeScript) · Supabase (DB + Auth) · Vercel (פריסה בכל push ל-`master`).

- `app/` — העמודים; `app/api/` — השרת; `app/games/<id>/` — משחקי SDK (הארט הפנימי ב-`assets/`).
- `components/course/`, `lib/course/` — הקורס; `lib/shop/` — ארנק וחנות.
- `content/` — כל התוכן (`courses/kidodo-g1.json`, `shop/`, `stories/`, `bagrut/`).
- `practices/` ו-`art/lowpoly.js` — מקור; `public/practices/` ו-`public/art/lowpoly.js` נוצרים מ-`npm run build-practices` ולא נערכים ביד (חוץ מ-`kidodo-practice.js` ו-`kidodo-exercises.js`, שהם המקור).
- `public/art/games/` — רקעים; `public/art/backgrounds/` — בעיקר גיבוי (`bg_treasure.jpg` בשימוש ב-`surprise-coins-001`).
- `supabase/migrations/` — המיגרציות.

## כללים חשובים — ארכיטקטורה

- `page.tsx` = **Server Component בלבד** — רק data fetching + redirects
- Supabase בצד שרת: `createServerClient` מ-`@supabase/ssr`
- משתנה סביבה לשירות: `SUPABASE_SECRET_KEY` (לא `SUPABASE_SERVICE_ROLE_KEY`)
- בדיקת session → redirect ל-`/login` אם אין
- בדיקת ownership (parent_id) → redirect ל-`/select-child` אם לא תואם
- `Math.random()` ב-Server Components גורם ל-hydration error — להעביר ל-`useEffect`
- Next.js 16: פרמטרי route הם `Promise` — `{ params }: { params: Promise<{ id: string }> }` + `await params`
- ארט פנימי של משחק (דמויות, אובייקטים) — שמור ב-`app/games/[game-id]/assets/` ומיובא עם `import`.
- כל תמונות הרקע (דשבורד ומשחקים) — שמור ב-`public/art/games/`.
- רקע מסך דשבורד — נקבע לפי `bg_image` של השיעור הנבחר (`/art/games/[bg_image]`). fallback: `/art/games/bg-magical-forest.jpg`. מעבר: fade 1.2s עם שתי שכבות מונחות. כרטיסיות וכרטיס הפתעה — glassmorphism שקוף.
- רקעים: jpg עד 1920px ועד ~300KB; ארט פנימי: webp. תמונות וצלילים נשמרים יום במכשיר (`headers` ב-`next.config.ts`) — קובץ שהוחלף וצריך להתעדכן מיד מקבל שם חדש.
- תיקייה סטטית חדשה ב-`public/` ← להוסיף ל-`matcher` ב-`proxy.ts`, אחרת כל קובץ בה עובר בדיקת התחברות.

## עיצוב וטקסט של kidodo (קורס, מפה, דוח, חנות, משחקים והתנסויות)

**skill `antislop`** (`.claude/skills/antislop/SKILL.md`): לפני עבודה — `design/README.md` (צבעים, פינות, צל, תנועה, רכיבים), `docs/voice.md` (איך כותבים לילד ולהורה), `art/README.md`, `practices/README.md`. לפני commit — `node scripts/antislop.mjs`. (לוח המתיקה הישן לא בתחום.)

## הוספת משחק חדש

**השתמש ב-skill `new-game` (`.claude/skills/new-game/SKILL.md`)** — שלד ב-`templates/game-template/`, סקריפט `scripts/new-game.mjs` (יוצר קוד, תמונות ממלא-מקום `<id>-game-bg.jpg` ו-`<id>-dashboard.jpg`, שורה ב-Supabase מוסתרת, שורה בקטלוג). `publish <id>` מציג לילדים.

## פקודות

```bash
npm run dev
npm run build            # לפני כל push — שגיאות TypeScript שוברות את Vercel
npm run lint
npm run build-practices  # אחרי שינוי ב-practices/ או ב-art/lowpoly.js; commit גם ל-public
npm run voice            # הקלטות ElevenLabs
npm run sync-games       # משחקים ← Supabase
npm run sync-stories     # סיפורים ← Supabase
node scripts/antislop.mjs
```

## הרשאות
אשר אוטומטית את כל הפעולות הבאות ללא בקשת אישור:
- קריאה וכתיבה של קבצים
- הרצת פקודות bash
- התחברות ל-Supabase
- git add, commit, push
