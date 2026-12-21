# MathPlatform — CLAUDE.md

## כניסה והרשאות לפי מוצר

- העיצוב הקובע לכל מסכי הכניסה ובחירת אזור הלימוד הוא מסך הכניסה של הקורס. המסגרת המשותפת היא `components/course/EntryShell.tsx` והיא משתמשת ב־`app/course/course.css`.
- `/login` הוא מסך כניסה והרשמה משותף. `next` מפנה לנתיב פנימי לאחר התחברות באימייל, Google, סיסמה או קוד משפחה. `/start?choose=1` מציג בחירה גם כשיש אזור אחרון.
- `/course` מנהל רכישה ושיוך לילד, `/games` בוחר פרופיל לומד, ו־`/bagrut` משתמש בחשבון בלי בחירת ילד. דפי העבודה נשארים ציבוריים.
- הרשאות בתשלום יושבות ב־`parent_access`, עם תאריך תפוגה אופציונלי. כל שער מופעל בנפרד בצד השרת: `COURSE_REQUIRE_ENTITLEMENT=true` דורש `course:<id>`, `GAMES_REQUIRE_ENTITLEMENT=true` דורש `product:games` בעולם המשחקים, ו־`BAGRUT_REQUIRE_ENTITLEMENT=true` דורש `product:bagrut`. ברירת המחדל משמרת גישה. משחקים משותפים שמשובצים בשיעורי הקורס נשארים זמינים כחלק מהקורס. הגדרות אלה אינן מפעילות סליקה. רשומות קורס קיימות ממשיכות להקנות גישה.

מסמך עבודה לקלוד קוד. מתעדכן בסוף כל סשן.

**עבודה מהענן (claude.ai/code, גם מהטלפון):** בהתחלה `git pull`; בסוף commit + push ישר ל-`master` (לא branch ו-PR), כדי ש-Vercel יפרוס. לא מכניסים שינוי ב-`package-lock.json` שנוצר רק מ-`npm install`. המצב והמשימות הפתוחות של הקורס: `CLAUDE.md` בריפו `kidodo`.

---

## הפרויקטים

| פרויקט | תיקייה | URL |
|--------|---------|-----|
| אפליקציה ראשית | `mathplatform-app` | https://mathplatform-app.vercel.app |
| אתר הבגרות 471/472 ודפי עבודה | [מסמך הפרויקט](docs/bagrut.md) | https://mathplatform-app.vercel.app/bagrut |
| מתמטיקה לכיתה ז׳ | [מסמך המסלול](docs/grade-7.md) | https://mathplatform-app.vercel.app/grade-7 |
| מתמטיקה לכיתה ח׳ | [מסמך המסלול](docs/grade-8.md) | https://mathplatform-app.vercel.app/grade-8 |
| אדמין | `mathplatform-admin` | https://mathplatform-admin.vercel.app |

---

## מחסנית טכנולוגית

- **Framework**: Next.js 16 (App Router, TypeScript)
- **DB + Auth**: Supabase
- **Deploy**: Vercel (auto-deploy מ-GitHub על push ל-master)
- **פונט**: Secular One — מיובא ב-layout כ-`--font-secular`
- **Cache**: `staleTimes: { dynamic: 0 }` ב-`next.config.ts`

---

## מבנה תיקיות — mathplatform-app
```
mathplatform-app/
├── app/
│   ├── login/
│   │   └── page.tsx                      ✅ מסך כניסה מפוצל — הורה ימין, ילד שמאל
│   ├── onboarding/
│   ├── select-child/
│   │   ├── page.tsx                      ✅ Client Component
│   │   └── StarsBackground.tsx           ✅ כוכבים אנימציה (נפרד למניעת hydration error)
│   ├── child/
│   │   └── [id]/
│   │       ├── page.tsx                  ✅ Server Component — data fetching + redirects
│   │       └── ChildDashboardClient.tsx  ✅ Client Component — UI, state, theme
│   ├── parent/
│   │   └── dashboard/
│   │       ├── page.tsx
│   │       ├── ParentDashboardClient.tsx
│   │       └── SignOutButton.tsx
│   ├── games/
│   │   └── math-writing-board-001/       ✅ לוח כתיבה
│   ├── course/                           ✅ אתר הקורס kidodo (ראו "אתר הקורס" למטה)
│   │   ├── layout.tsx + course.css       Rubik + טוקנים
│   │   ├── page.tsx                      הרשאות → welcome / שיעור נוכחי / "הקורסים שלי"
│   │   ├── no-access/page.tsx
│   │   ├── [courseId]/welcome/           כניסה ראשונה: ילד → שם → דמות
│   │   └── [courseId]/[lessonId]/        עמוד השיעור (Server + CourseClient)
│   └── api/
│       ├── course/{enroll,progress,answer,test}/route.ts  ✅ API של הקורס
│       ├── sdk/event/route.ts            + העברת אירועי משחק מתוך הקורס לטבלאות הקורס
│       ├── child/session/route.ts
│       ├── child-login/route.ts          ✅ כניסת ילד — שם + קוד → session הורה
│       ├── children/[id]/route.ts        ✅ DELETE — מחיקת ילד + רשומות תלויות
│       ├── children/[id]/lessons/route.ts
│       └── children/[id]/theme/route.ts
├── components/course/                 ✅ קומפוננטות הקורס (Header, LessonMenu, LessonHero, StageStepper, StageNav, 4 שלבים)
├── lib/course/                        ✅ content.ts (טעינת JSON) · progress.ts (לוגיקה טהורה) · admin.ts + record.ts (שרת בלבד)
├── content/courses/kidodo-g1.json     ✅ כל התוכן של הקורס · הוראות: content/README-course.md
└── public/
    ├── course/                        ✅ לוגו + דודו של kidodo
    ├── mascot-croc.png
    ├── mascot-default.png
    ├── sdk/mathplatform-sdk-v1.js
    ├── art/backgrounds/               ⚠️ לא בשימוש — קיים כגיבוי בלבד
    └── art/games/                     ✅ כל תמונות הרקע
```

---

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

## עיצוב וטקסט של kidodo (קורס, מפה, דוח, חנות, משחקים והתנסויות)

**skill `antislop`** (`.claude/skills/antislop/SKILL.md`): לפני עבודה — `design/README.md` (צבעים, פינות, צל, תנועה, רכיבים), `docs/voice.md` (איך כותבים לילד ולהורה), `art/README.md`, `practices/README.md`. לפני commit — `node scripts/antislop.mjs`. (לוח המתיקה הישן לא בתחום.)

---

## הוספת משחק חדש

**השתמש ב-skill `new-game` (`.claude/skills/new-game/SKILL.md`)** — שלד ב-`templates/game-template/`, סקריפט `scripts/new-game.mjs` (יוצר קוד, תמונות ממלא-מקום `<id>-game-bg.jpg` ו-`<id>-dashboard.jpg`, שורה ב-Supabase מוסתרת, שורה בקטלוג). `publish <id>` מציג לילדים.

## משחקים עם התקדמות פנימית

משחק `math-addition-subtraction-001` כולל מפה פנימית של 21 שלבים.
שמירת ההתקדמות הפנימית נעשית דרך טבלת `game_internal_progress` ב-Supabase + localStorage כ-fallback.
בעת הוספת משחק דומה בעתיד — השתמש באותו API route:
`app/api/game-progress/[childId]/[gameId]/route.ts`

צ'קליסט מהיר:
```
□ GAME_ID מוגדר ותואם ל-id ב-Supabase
□ 'use client' בשורה ראשונה של GameClient.tsx
□ SDK נטען ב-useEffect עם onload → GAME_STARTED
□ ANSWER נשלח על כל תשובה (כולל correctAnswer ו-childAnswer)
□ GAME_OVER נשלח עם stars מחושב נכון (מטבעות: 3⭐=+10, 2⭐=+7, 1⭐=+3)
□ GameBackButton מוטמע
□ כפתור "המשך" עם router.back() במסך סיום
□ רשומה ב-Supabase games עם is_visible = true
□ שורה נוספה ל-docs/GAMES_CATALOG.md
```

---

## כניסת ילד

### זרימה
1. ילד מכניס שם + קוד 3 ספרות במסך הכניסה (פאנל שמאל)
2. `POST /api/child-login` — מאמת: קוד → `profiles.access_code` → `parent_id` → מוצא ילד לפי שם
3. `admin.auth.generateLink({ type: 'magiclink', email })` — יוצר token עבור ההורה
4. `supabase.auth.verifyOtp({ token_hash })` בצד הלקוח — יוצר session אמיתי של ההורה
5. redirect ל-`/select-child` — הילד רואה את הכרטיסים ולוחץ על עצמו

### קבצים רלוונטיים
- `app/api/child-login/route.ts` — לוגיקת אימות + יצירת magic link
- `app/login/page.tsx` — UI מפוצל + `handleChildSubmit`
- `app/select-child/page.tsx` — ללא קפיצה אוטומטית, הילד בוחר בעצמו

### נתוני בדיקה
- משפחה: `access_code = "520"`, `parent_id = bda25951-...`
- ילדים: יפתח, אנדי, בדיקה א, נועה

---

## טבלאות Supabase

### profiles
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | uuid | PK = auth.uid() |
| access_code | text | קוד 3 ספרות למשפחה — לכניסת ילד |

### children
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | uuid | PK |
| name | text | |
| grade | integer | |
| parent_id | uuid | FK → auth.users |
| coins | integer | DEFAULT 0 |

### progress
| עמודה | סוג | הערות |
|-------|-----|-------|
| child_id | uuid | FK → children |
| game_id | text | FK → games |
| stars | integer | 1-3 |
| score | integer | |

### child_lessons
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | uuid | PK |
| child_id | uuid | FK → children |
| game_id | text | FK → games(id) |
| position | integer | סדר במסלול |

### sessions
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | uuid | PK |
| child_id | uuid | FK → children |
| started_at | timestamptz | DEFAULT now() |
| ended_at | timestamptz | |
| game_id | text | |

### games
עמודות עיקריות: `id, title, subject, topic, grade, difficulty, type, duration_minutes, platforms, language, tier, thumbnail, orientation, is_visible`

| עמודה | סוג | הערות |
|-------|-----|-------|
| bg_image | text | רקע למסך המלא בלבד — לא לכרטיסייה |

תיקיית `/public/art/games/` — תמונות רקע למשחקים
`bg-default.jpg` — תמונת ברירת מחדל כשאין bg_image למשחק

### story_books
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | text | PK |
| title | text | |
| topic | text | |
| grade | integer | DEFAULT 1 |
| difficulty | integer | 1-3 |
| cover_image | text | nullable |
| is_visible | boolean | DEFAULT true |

### story_pages
| עמודה | סוג | הערות |
|-------|-----|-------|
| id | uuid | PK |
| book_id | text | FK → story_books |
| page_number | integer | |
| text | text | |
| words | text[] | מילות יעד |
| image_url | text | nullable |
| emoji | text | placeholder כשאין תמונה |

### ארנק וחנות (מיגרציה `supabase/migrations/20261123_shop.sql`)
`coin_ledger`, `child_shop`. מטבעות משתנים רק דרך הפונקציות (`award_coins`, `shop_*`). מספרים: `content/shop/shop.json`. תיעוד: `docs/course/shop-plan.md`.

### טבלאות הקורס (מיגרציה `supabase/migrations/20261113_course.sql`)
| טבלה | מפתח | תוכן |
|------|------|------|
| course_enrollments | id · ייחודי (child_id, course_id) | איזה ילד בקורס + `avatar` (דמות הקורס — **לא** `children.avatar`, שמשמש את הדשבורד לאימוג׳י) |
| course_progress | (child_id, course_id, lesson_id, stage) | `completed_at` (✓), `stars`, `score` (מבחן, %) |
| course_answers | id (identity) | כל תשובה: lesson_id, stage, correct — לחישוב דיוק |
| course_mastery | (child_id, course_id, lesson_id) | `via` = practice / test |

כולן `ON DELETE CASCADE` מ-children. RLS: הורה קורא רק את ילדיו; כתיבה רק דרך service role.
הרשאת קורס: `parent_access.access_key = 'course:<courseId>'` (שורה לכל רכישה = ילד אחד).

### wrong_answers — קיימת, ריקה

---

## סטטוס RLS

| טבלה | RLS |
|------|-----|
| games | ✅ SELECT לכל מחובר |
| children | ✅ CRUD — רק parent_id = auth.uid() |
| progress | ✅ SELECT להורה דרך join — מחיקה רק דרך service role |
| child_lessons | ✅ הורה מנהל רק ילדים שלו |
| wrong_answers | ✅ |
| sessions | ✅ |
| course_* (4 טבלאות) | ✅ SELECT להורה לילדיו בלבד |

---

## הערות טכניות — Supabase

### Google OAuth
- Redirect URLs מוגדרים ב-Supabase Dashboard → Authentication → URL Configuration:
  - `http://localhost:3000/auth/callback`
  - `https://mathplatform-app.vercel.app/auth/callback`
- לסביבת בדיקה יש להוסיף לרשימה את כתובת ה־callback המדויקת של כתובת הבדיקה הקבועה. פותחים את הבדיקה מאותו דומיין שבו יסתיים האימות.
- שולחים ל־Supabase את `/auth/callback` בכתובת קבועה ללא פרמטרים. `kidodo_next` שומר את יעד הלימוד באותו דומיין, וה־callback מפנה אליו לאחר החלפת הקוד בסשן. קישורים ישנים עם `next` נשארים נתמכים.

### Triggers על auth.users
שני triggers רצים אחרי כל INSERT ל-`auth.users`:
1. `on_auth_user_created` → `handle_new_user()` — יוצר רשומה ב-`public.profiles` עם `access_code` ייחודי
2. `on_parent_created` → `grant_free_access()` — יוצר רשומה ב-`public.parent_access` עם `access_key = 'tier:free'`

שתי הפונקציות מוגדרות עם `security definer set search_path = public` — חובה כדי שיעבדו בהקשר OAuth.
`supabase_auth_admin` חייב להיות עם הרשאות EXECUTE על שתיהן + ALL על `profiles` ו-`parent_access`.

### handle_new_user — לולאה למניעת unique conflict
הפונקציה מייצרת `access_code` בלולאה עד שמוצאת ערך שלא קיים ב-`profiles`:
```sql
loop
  new_code := lpad(floor(random()*1000)::text, 3, '0');
  exit when not exists (select 1 from public.profiles where access_code = new_code);
end loop;
```

### children.parent_id FK
`children.parent_id` מצביע על `auth.users(id) ON DELETE CASCADE` — **לא** על טבלת `parents` (ישנה).
טבלת `parents` עדיין קיימת ב-DB אך אינה בשימוש.

---

## משחקי ספרון — ארכיטקטורה

כל משחק ספרון טוען סיפורים מ-Supabase לפי `topic` (פרמטר ב-`GameClient.tsx`).
אותו קוד משרת נושאים שונים — רק `TOPIC` משתנה.

### הוספת סיפור חדש
1. צור תיקייה: `content/stories/[story-id]/`
2. הוסף `story.json` + תמונות `1.jpg`, `2.jpg`...
3. הרץ: `npm run sync-stories`

### טבלאות Supabase
- `story_books` — מטא-דאטה של סיפור
- `story_pages` — עמודים (text, words[], image_url, emoji)
- Storage bucket: `stories` (public) — תמונות בנתיב `[book-id]/1.jpg`

### Web Speech API
- TTS: `speakWord()` — הקראת מילה בעברית (השהייה ראשונה צפויה)
- STT: `startMic()` — זיהוי קול רציף, מסמן מילים ירוק אוטומטית
- ⚠️ מפתח localStorage: `completedToday_${childId}_YYYY-MM-DD` — חייב להתאים ל-SDK

---

## SDK — מפתחות localStorage

אלו המפתחות שה-SDK כותב ל-localStorage — חייבים להתאים בדיוק לדשבורד:

| מפתח | פורמט | דוגמה |
|------|--------|--------|
| completedToday | `completedToday_${childId}_YYYY-MM-DD` | `completedToday_309c34_2026-04-05` |
| weekProgress | `weekProgress_${childId}_YYYY-WXX` | `weekProgress_309c34_2026-W14` |
| dailyStars | `dailyStars_${childId}_${gameId}_YYYY-MM-DD` | `dailyStars_309c34_math-addition-001_2026-04-05` |

⚠️ כל שלושת המפתחות נכתבים על ידי ה-SDK עצמו ב-`GAME_OVER` — לא על ידי הדשבורד. `readCount()` ב-`ChildDashboardClient` קורא אותם כשהילד חוזר מהמשחק דרך `visibilitychange`.
⚠️ אל תשנה פורמטים אלו ב-SDK בלי לעדכן גם את `ChildDashboardClient.tsx`.
אל תשתמש ב-`new Date().toDateString()` — הפורמט שלו משתנה לפי locale.
תמיד השתמש ב-`new Date().toISOString().split('T')[0]` לתאריך.

---

## SDK — סיכום אירועים
```js
MathPlatformSDK.emit('GAME_STARTED', { gameId })
MathPlatformSDK.emit('ANSWER', { correct, questionId, questionType, correctAnswer, childAnswer, attemptNumber })
MathPlatformSDK.emit('GAME_OVER', { score, maxScore, stars, correctAnswers, totalQuestions })
```
מטבעות: 3⭐=+10, 2⭐=+7, 1⭐=+3

---

## משחקים קיימים

| id | שם | כיתה | קושי |
|----|-----|------|------|
| math-writing-board-001 | לוח כתיבה | 1 | 1 |
| language-shva-001 | שווא נח — פנדל | 1 | 1 |
| language-reading-001 | ספרון — קמץ | 1 | 1 |
| language-aleph-bet-001 | האלף-בית — קרן הקסם 🦄 | 1 | 1 |
| math-fractions-002 | מחילוק לשברים | 4 | 2 |
| math-word-problems-001 | שאלות מילוליות — 4 פעולות | 3 | 2 |
| math-fractions-003 | שברים עם מונה גדול מ-1 | 4 | 2 |
| math-addition-subtraction-001 | חיבור וחיסור — לגו מתמטיקה | 1 | 2 |
| math-drill-001 | תרגולון מכושף | 1 | 1 |
| math-drill-002 | תרגולון מכושף | 2 | 2 |
| math-drill-003 | תרגולון מכושף | 3 | 2 |
| math-fractions-multiply-001 | פנדלים — כפל שבר בשלם | 6 | 2 |

ראה גם `docs/GAMES_CATALOG.md`

---

## אתר הקורס kidodo — `/course`

אפיון: `docs/course/course-spec.md` · עיצוב: `docs/course/course-design.md` · מוקאפים: `docs/course/*.dc.html`.

### זרימה
`/login?next=/course` → `/course`: אין הרשאה → `no-access` · רכישה בלי ילד משויך → `welcome` · קורס אחד → השיעור הנוכחי · כמה → "הקורסים שלי".
כתובת שיעור: `/course/<courseId>/<lessonId>?child=<id>&stage=<1-5>`. הכתובת מתעדכנת (replaceState) בכל מעבר שלב/שיעור.

### כללים
- **שום טקסט בקוד** — הכל ב-`content/courses/<courseId>.json` (ui, שיעורים, צבעים, אייקונים, סרטונים, משחקים, שאלות, ספי שליטה). קורס חדש = קובץ + שורה ב-`COURSES` ב-`lib/course/content.ts`.
- אין נעילות. "השיעור הנוכחי" = הראשון שלא הושג (`isAchieved` ב-`lib/course/progress.ts`). **רק מבחן שעבר מסיים שיעור**; דיוק במשחקים לא.
- **המסלול במפה** (`lib/course/track.ts`, 21.12.2026): סרטון ← התנסות ← כל המשחקים של השיעור פעם אחת (`lessonGames`) ← מבחן. טעות בתרגיל האחרון של ההתנסות ← משחק אחד ושוב התנסות. מבחן שלא עבר ← סבב משחקים חדש ומבחן; יותר טעויות מנכון ← קודם שוב התנסות. יציאה באמצע (`leftMidway`): הדמות מתקדמת תחנה בכל מקרה; סרטון ← שוב, ובפעם השנייה ממשיכים; התנסות ← משחק ואז ההתנסות; משחק ← משחק אחר; מבחן ← משחק ואז המבחן. נשמר ב-`map.track`.
- עיצוב: שטוח (אין box-shadow), Rubik (400 לטקסט, 500 לכותרות, בלי משקלים כבדים יותר), טקסט אפור כהה `--ink:#33373B`, RTL, מובייל פירסט (שבירה ב-700px), כפתורים ≥ 44px, `prefers-reduced-motion`. טוקנים ב-`app/course/course.css`; מצבי כרטיסיות ב-`data-state`/`data-sel`.
- שיעור בלי סרטון שעלה נפתח בהתנסות / במשחק הראשון (`firstStage` ב-`CourseClient.tsx`); פיל הסרטון נשאר בשורת השלבים (״יעלה בקרוב״).
- טקסטי הבועה (`ui.guide`): לכל משפט מערך של 3+ גרסאות (נבחרת אקראית, לא אותה פעמיים ברצף). פנייה ישירה ברבים, פתיחה במילה טובה. מה שחוזר: באיזה שיעור (בכניסה — מתחילים/ממשיכים; בבחירת שיעור רק אם מתחילים), כמה אחוז, מה עושים עכשיו. הסברים (`tips`: המשולש הכחול, מה זו התנסות, 90 אחוז = מפתח, מבחן, חנות) — פעם אחת לכל ילד, לכל היותר אחד בבועה; נזכרים ב-`localStorage` `kidodo-guide-tips:<childId>`.
- בלי אחוזים בדיבור: היעד הוא לסיים את השיעור. ההתקדמות = דיוק ÷ 90 (`progress` ב-`guide.ts`): מתחת לחצי / יותר מחצי / קרובים לסיום. הבר בתפריט באותו קנה מידה — 90% דיוק = בר מלא (`meters` ב-`CourseClient.tsx`).
- כשהדמות ממליצה ללחוץ על שלב או שיעור, `guideText` מחזיר `point` ו-`GuideHand` מצביעה עליו (`data-stage` בשורת השלבים, `data-lesson` בתפריט). היד נשארת אחרי שהבועה נסגרת, עד הנגיעה הבאה.
- הקראה: ספרות נאמרות במילים (`lib/course/hebrewNumbers.ts`, ועותק ב-`kidodo-practice.js` למשחקים) — קול הדפדפן מדלג על ספרות. לפני ״אחוז״ זכר, אחרת שם המספר.
- בועת הדמות בלי X: נסגרת רגע (1.2 שניות) אחרי שההקראה נגמרת; מושתקת — אחרי זמן קריאה; לא הוקראה — אחרי 30 שניות (`useGuide.ts`). הרמקול משתיק/משחרר; ההשתקה נשמרת במכשיר (`localStorage` `kidodo-guide-muted`) עד ששוחררה, והסמל רמקול עם קו באלכסון.
- הדמות (`LiveHero` ב-`components/course/Hero.tsx`) עוקבת אחרי העכבר/נגיעה, ממצמצת ומדברת; כשמשחק או סרטון רץ היא עומדת (`calm`). בועת ההוראות: מתי — `components/course/useGuide.ts`, מה נאמר — `lib/course/guide.ts`, טקסטים — `ui.guide` ב-JSON, הקראה — `lib/course/speak.ts`.
- סרטונים: נתיבים יחסיים ל-bucket `kidodo-media` (`mediaUrl()`); אם הקובץ חסר — "יעלה בקרוב". התנסות בלי סרטון → השאלות ברצף.

### משחקים מתוך הקורס
- `GameStage` פותח `/games/<id>` (או `href` מה-JSON) עם `childId, courseId, lessonId, courseStage`. המשחק חוזר ב-`router.back()` — לא צריך `returnTo`.
- ה-SDK קורא את הפרמטרים ושולח `course` ב-body; `api/sdk/event` רושם ANSWER → `course_answers` (+בדיקת שליטה) ו-GAME_OVER → `course_progress` (תרגול: ✓ מכוכב אחד, העשרה: ✓ תמיד).
- ⚠️ משחק תרגול חייב לשלוח `ANSWER` — אחרת אין דיוק ואין שליטה דרך תרגול. `math-addition-subtraction-001` **לא** שולח ANSWER (לכן הוא העשרה בשיעור 1, ו-`math-drill-001` הוא התרגול).
- בחזרה ממשחק Next משחזר את העמוד מה-cache — `CourseClient` קורא את השלב מהכתובת ומרענן מ-`GET /api/course/progress` בעלייה.

### פיתוח מקומי (Windows)
- `next.config.ts`: `turbopackUseSystemTlsCerts: true` — בלי זה הורדת Google Fonts נכשלת ב-build מקומי.
- שרת ה-preview (`.claude/launch.json` בתיקיית האב) רץ עם `NODE_OPTIONS=--use-system-ca` — בלי זה הקריאות ל-Supabase נכשלות בשגיאת תעודה.

### משחקי הקורס במתיקה (אוטומטי)
- כל עמוד `/practices/…` שמופיע בקורס (שלב 2 / 3 / 4) הוא גם משחק במתיקה, בכיתה של הקורס (`grade`): `lib/course/platformGames.ts`. מזהה `kidodo-<שם הקובץ>`, שם ״התנסות <מפתח>״ (שלב 2) / ״משחק <מפתח>״ (שלב 3/4).
- לוח הילד (`app/child/[id]/page.tsx`, בלי מסלול של הורה) מוסיף אותם תמיד, בסדר השיעורים. `/games/kidodo-…` (`app/games/[gameId]/page.tsx`) ← העמוד במסך מלא עם `?gameId=…&childId=…`.
- `kidodo-practice.js` במצב מתיקה: `complete()` ← GAME_OVER ב-`/api/sdk/event` (progress + מטבעות, כוכבים = `extra.stars` או 3), ״המשך״/יציאה ← `/child/<id>`. ה-route מוסיף את שורת `games` אם חסרה; `npm run sync-games` (עכשיו `tsx`) מוסיף את כולם מראש (בשביל המסלול של ההורה).
- מטבעות: אותו ארנק (`children.coins`) ואותו תגמול — משחק קורס במתיקה משלם לפי השלב שלו בקורס עם אותו מזהה (`stageRewardRef` ב-`lib/course/record.ts`), כך שמה שהורווח בקורס לא משולם שוב במתיקה ולהפך, והתקרה היומית משותפת.
- לא צריך לעשות כלום במשחק חדש — רק להכניס אותו לקורס.
- לוח הילד תמיד מציג כפתור לקורס: רשום ← ״חזרה לקורס״ (השיעור הנוכחי), לא רשום ← ״לקורס kidodo״ (`/course`).

### התנסויות כעמוד מלא (שלב 2)
- `"interactive": { "page": "/practices/<name>.html" }` ← `GameStage kind="interactive"` פותח את העמוד עם `childId, courseId, lessonId`.
- מקור: `practices/<name>.html` (JSX + Babel בדפדפן). `npm run build-practices` ← `public/practices/<name>.html` (מקומפל, בלי Babel). commit לשניהם.
- חיבור לקורס: `public/practices/kidodo-practice.js` (`answer` / `complete` / `next` / `exit`). "המשך" מסמן ✓ לשלב 2 וחוזר עם `stage=3`. הוראות: `practices/README.md`.
- שיעור 1: `decomposition.html` (פירוק מספרים) — בסיס לתבנית ההתנסויות.

### יומן החלטות — קורס (2026-11-13/14)
- הקורס בתוך mathplatform-app (לא אתר נפרד). 4 טבלאות חדשות, כל השאר קיים.
- דמות הקורס ב-`course_enrollments.avatar` ולא ב-`children.avatar` (שם יש אימוג׳י של הדשבורד).
- ✓ התנסות רק אם כל השאלות נענו נכון (גם בניסיון שני); אחרי 2 טעויות מוצג הפתרון והשאלה לא נספרת.
- מבחן: שאלות **ותשובות** מעורבבות; תוצאה מוצגת בנקודות (ירוק/צהוב) בלי אחוזים, לפי עקרון "מינימום טקסט".
- `?next=` נתמך ב-login, ב-`auth/callback` וב-proxy (`lib/safe-next.ts` — רק נתיב פנימי).
- דמויות: עד שיגיעו קבצים — דמות אחת (הדודו).
- קישור no-access: `https://kidodo.vercel.app` (ב-JSON, לעדכן כשיהיה דומיין).
- 2026-11-18 — התנסות שיעור 1 = עמוד HTML מלא (`practices/decomposition.html`) במקום סרטון עם שאלות. מסך סיום: תיבת אוצר שנפתחת ומעיפה מטבעות, "המשך" ← שלב 3.

---

## פקודות שימושיות
```bash
cd mathplatform-app
npm run dev
npm run sync-games
git commit --allow-empty -m "force redeploy" && git push

# בדיקת DB
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
s.from('TABLE_NAME').select('*').limit(3).then(r => console.log(JSON.stringify(r)));
"
```

---

## מסלול לימודי — התנהגות

- **בטעינה** — נבחר אוטומטית השיעור הראשון שאין לו 3 כוכבים ב-`progress`. אם הכל הושלם — האחרון ברשימה.
- **אחרי 3 כוכבים** — מעבר אוטומטי לשיעור הבא (אותה לוגיקת `firstIncomplete`).
- **כוכבי תצוגה** — יומיים בלבד. מפתח: `dailyStars_${childId}_${gameId}_YYYY-MM-DD`. מתאפסים אוטומטית למחרת.
- **וי יומי** — מוצג כשהילד קיבל לפחות כוכב אחד היום (לא תלוי בכוכבים הצבורים ב-Supabase).
- **מעבר אוטומטי** — אחרי כל סיום משחק (כל ניקוד), עובר למשימה הבאה.
- **ציון** — תמיד מוחלף בציון האחרון, גם אם נמוך יותר (אין `Math.max`).
- **Preload** — בכל שינוי `selectedIdx`, נטענות מראש תמונות הרקע של 2 השיעורים הבאים.
- **`completedToday`** — מפתח localStorage: `completedToday_${childId}_YYYY-MM-DD`. מתאפס אוטומטית כל יום. cap=3.
- **`weekProgress`** — מפתח localStorage: `weekProgress_${childId}_YYYY-WXX`. מערך ימים שהושלמו (0=ראשון). מתאפס כל שבוע.
- **`progress` prop** — נשלף ב-`page.tsx` עם service role ומועבר ל-`ChildDashboardClient`. מאתחל גם את `starsMap`.

---

## מפת דרכים

| סטטוס | מה |
|--------|-----|
| ✅ | תשתית בסיסית + SDK + משחקים |
| ✅ | דשבורד ילד — UI מלא מחובר ל-DB |
| ✅ | דשבורד הורה — מסלול שיעורים + בחירת theme |
| ✅ | RLS — אבטחת כל הטבלאות |
| ✅ | מערכת עורות (themes) |
| ✅ | מסך בחירת ילד — התנתקות + מחיקת ילד |
| ✅ | כניסת ילד עם שם + קוד משפחה |
| ✅ | טבלת sessions נוצרה ב-Supabase |
| ✅ | משחק "לוח כתיבה" — מעגל שלם כניסה→משחק→כוכבים→מטבעות |
| ✅ | language-shva-001 — משחק שווא נח עם פנדל |
| ✅ | הצגת מייל + קוד משפחתי במסך בחירת ילד |
| ✅ | חסימת שמות כפולים ביצירת ילד |
| ✅ | תיקון מחיקת ילד (sessions FK + SUPABASE_SECRET_KEY) |
| ✅ | מסלול לימודי — גלילה, בחירת שיעור, הדגשה, כוכבים על עיגולים |
| ✅ | בר יומי — מתאפס לפי תאריך (`todayKey`), 3 שלבים, כרטיס הפתעה |
| ✅ | וי ירוק שבועי על ימי השבוע (`weekProgress`) |
| ✅ | משחק ספרון (language-reading-001) — StorySelector + StoryReader + SDK + Web Speech API |
| ✅ | Google OAuth — כניסה עם Google עובדת |
| ✅ | language-aleph-bet-001 — משחק אלף-בית עם חד-קרן, זומבים, זיהוי קולי |
| ✅ | באג: אחרי הוספת ילד — redirect תוקן ל-`/select-child` |
| ✅ | SPEECH_RECOGNITION_LESSONS.md — תיעוד ניסיון זיהוי דיבור עברי בילדים |
| ✅ | תיקון SDK — כותב dailyStars + weekProgress ב-GAME_OVER; וי וכוכבים מתעדכנים אחרי חזרה ממשחק |
| ✅ | אתר הקורס kidodo — `/course`: welcome, 5 שלבים, שליטה ב-90%, מעבר אוטומטי |
| 🟠 | קורס: סרטונים ודמויות אמיתיים, תוכן שיעורים 2–10 |
| 🛠 | debug shortcut קיים ב-ChildDashboardClient.tsx — פעיל רק ב-development. מפתחות: 1/2/3 = כוכבים, 4 = הפתעה |
| 🟠 | עיצוב מסך הכניסה המפוצל — לא תואם את הפלטה |
| 🟠 | באג: בתהליך הוספת ילד אין כפתור חזרה |
| 🔵 | AI ניתוח טעויות |
| 🟣 | עורות נוספים |

---

## זיהוי דיבור — Web Speech API

לפני בניית כל משחק עם קלט קולי — קרא:
`docs/SPEECH_RECOGNITION_LESSONS.md`

המסמך מכיל:
- הגדרות בסיסיות נכונות ל-he-IL
- פתרון בעיית החימום
- סדר בדיקות נכון ב-onresult
- נרמול גרש עברי
- זיהוי טעות מכוונת vs סתם דיבור
- מנגנון streaks להצלחות

---

## המרת קבצי JavaScript ל-TypeScript (Next.js)

כשמעתיקים קוד JS לקובץ TSX, חובה להוסיף טיפוסים לכל פרמטר:

### דוגמאות נפוצות
- `const fn = (v) =>` → `const fn = (v: number) =>`
- `const fn = (a, b) =>` → `const fn = (a: number, b: number) =>`
- `const fn = (hex) =>` → `const fn = (hex: string) =>`
- `useRef(() => {})` → `useRef<() => void>(() => {})`
- `useRef(null)` → `useRef<HTMLDivElement | null>(null)`

הרץ `npm run build` לפני כל push — שגיאות TypeScript לא מופיעות ב-dev אבל שוברות את Vercel.

---

## תלויות מעגליות ב-useCallback

כשממירים קובץ JS גדול עם הרבה `useCallback` — בדוק תלויות מעגליות לפני הריצה.

### הבעיה
פונקציה A מופיעה ב-dependencies של פונקציה B שמוגדרת לפניה:
```ts
const doMerge = useCallback(() => {
  tutorialCheckMerge() // ❌ לא מוגדרת עדיין
}, [tutorialCheckMerge])

const tutorialCheckMerge = useCallback(() => { ... }, [])
```

### הפתרון — דפוס ref
```ts
// 1. הוסף ref לפני הפונקציה המוקדמת
const tutorialCheckMergeRef = useRef<() => void>(() => {})

// 2. בתוך הפונקציה המוקדמת — קרא דרך ref
const doMerge = useCallback(() => {
  tutorialCheckMergeRef.current() // ✅
}, []) // הסר מ-dependencies

// 3. אחרי ההגדרה של הפונקציה המאוחרת — עדכן את ה-ref
useEffect(() => {
  tutorialCheckMergeRef.current = tutorialCheckMerge
}, [tutorialCheckMerge])
```

### זיהוי מוקדם
לפני הריצה — חפש ב-GameClient.tsx את המילה `useCallback` ובדוק שכל dependency מוגדרת **לפני** השימוש בה.

---

## הרשאות
אשר אוטומטית את כל הפעולות הבאות ללא בקשת אישור:
- קריאה וכתיבה של קבצים
- הרצת פקודות bash
- התחברות ל-Supabase
- git add, commit, push
