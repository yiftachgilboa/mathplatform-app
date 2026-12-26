# MathPlatform — מסמך עזר

טבלאות, הרשאות, SDK, כניסת ילד ולוח הילד. נטען רק כשצריך; כללי הקוד ב-[`code.md`](code.md).

## כניסה והרשאות לפי מוצר

- העיצוב הקובע לכל מסכי הכניסה ובחירת אזור הלימוד הוא מסך הכניסה של הקורס. המסגרת המשותפת היא `components/course/EntryShell.tsx` והיא משתמשת ב־`app/course/course.css`.
- `/login` הוא מסך כניסה והרשמה משותף. `next` מפנה לנתיב פנימי לאחר התחברות באימייל, Google, סיסמה או קוד משפחה. `/start?choose=1` מציג בחירה גם כשיש אזור אחרון.
- `/course` מנהל רכישה ושיוך לילד, `/games` בוחר פרופיל לומד, ו־`/bagrut` משתמש בחשבון בלי בחירת ילד. דפי העבודה נשארים ציבוריים.
- הרשאות בתשלום יושבות ב־`parent_access`, עם תאריך תפוגה אופציונלי. כל שער מופעל בנפרד בצד השרת: `COURSE_REQUIRE_ENTITLEMENT=true` דורש `course:<id>`, `GAMES_REQUIRE_ENTITLEMENT=true` דורש `product:games` בעולם המשחקים, ו־`BAGRUT_REQUIRE_ENTITLEMENT=true` דורש `product:bagrut`. ברירת המחדל משמרת גישה. משחקים משותפים שמשובצים בשיעורי הקורס נשארים זמינים כחלק מהקורס. הגדרות אלה אינן מפעילות סליקה. רשומות קורס קיימות ממשיכות להקנות גישה.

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

### טבלאות העולמות (מיגרציה `supabase/migrations/20261224_worlds.sql`, עוד לא הורצה ב-24.12.2026)
`topic_progress` (כוכבים ומעבר פתוח לכל תת־נושא), `topic_answers` (כל שאלה בקרב). נכתבות רק דרך `record_topic`. תיעוד: `docs/worlds/README.md` ← ״שמירה״.

### wrong_answers — קיימת, ריקה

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
| topic_* (2 טבלאות) | ✅ SELECT להורה לילדיו בלבד (אחרי המיגרציה) |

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

## SDK — סיכום אירועים
```js
MathPlatformSDK.emit('GAME_STARTED', { gameId })
MathPlatformSDK.emit('ANSWER', { correct, questionId, questionType, correctAnswer, childAnswer, attemptNumber })
MathPlatformSDK.emit('GAME_OVER', { score, maxScore, stars, correctAnswers, totalQuestions })
```
מטבעות: 3⭐=+10, 2⭐=+7, 1⭐=+3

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

## המרת קבצי JavaScript ל-TypeScript (Next.js)

כשמעתיקים קוד JS לקובץ TSX, חובה להוסיף טיפוסים לכל פרמטר:

### דוגמאות נפוצות
- `const fn = (v) =>` → `const fn = (v: number) =>`
- `const fn = (a, b) =>` → `const fn = (a: number, b: number) =>`
- `const fn = (hex) =>` → `const fn = (hex: string) =>`
- `useRef(() => {})` → `useRef<() => void>(() => {})`
- `useRef(null)` → `useRef<HTMLDivElement | null>(null)`

הרץ `npm run build` לפני כל push — שגיאות TypeScript לא מופיעות ב-dev אבל שוברות את Vercel.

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
