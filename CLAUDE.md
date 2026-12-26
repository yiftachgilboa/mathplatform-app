# mathplatform-app — תוכן עניינים

הקובץ נטען בכל שיחה. יש בו רק הגדרות ומפה: קוראים מהטבלה רק את השורה של המשימה.

**לא מוסיפים לכאן** סטטוס, החלטות או פירוט, וגם לא כלל ששייך לתחום אחד: הם נכנסים למסמך של התחום. תקרה: 5,000 תווים.

**מה זה:** הקורס kidodo, מתיקה (MATHPLATFORM) ואתר הבגרות. Next.js 16, TypeScript, Supabase, Vercel.

## איפה מה

| עובדים על | קוראים |
|---|---|
| **MATHPLATFORM (מתיקה): עולמות לפי כיתה, תתי־נושאים, מאגר השאלות** | `docs/worlds/README.md` (אפיון, סדר משימות, איזה מודל) · תחנות לכל כיתה: `docs/worlds/curriculum.md` |
| הקורס, המפה, משחקים בתוך הקורס | `docs/course/README.md` · תוכן: `content/README-course.md` |
| משחק או התנסות ב-`practices/` | `practices/README.md` · תיאור משחק מסוים: `practices/GAMES.md` |
| ארט | `art/README.md` |
| משימות פתוחות והחלטות של הקורס | הטבלה ב-`CLAUDE.md` של הריפו `kidodo` (הקבצים ב-`status/` שם) |
| עיצוב וטקסט | `design/README.md` · `docs/voice.md` |
| החנות | `docs/course/shop-plan.md` |
| סיפור המסגרת של הקורס | `docs/course/story-plan.md` |
| עמוד, API, רכיב, תמונה או תיקייה חדשה | `docs/code.md` |
| כניסה, הרשאות לפי מוצר, טבלאות, RLS, OAuth, SDK, כניסת ילד, לוח הילד, ספרון | `docs/platform.md` |
| משחק SDK חדש | skill `new-game` · רשימה: `docs/GAMES_CATALOG.md` |
| עמוד ישן במתיקה (לוח, הורה), עד שיוחלף | `THEME_RULES.md` |
| קלט קולי | `docs/SPEECH_RECOGNITION_LESSONS.md` |
| בגרות 471/472, דפי עבודה, כיתות ז׳ ו-ח׳ | `docs/bagrut.md` · `docs/grade-7.md` · `docs/grade-8.md` |

כתובות: https://mathplatform-app.vercel.app (`/course`, `/games`, `/bagrut`, `/grade-7`, `/grade-8`) · אדמין (`mathplatform-admin`): https://mathplatform-admin.vercel.app

## נוהל עבודה

- בהתחלה `git pull`; בסוף commit + push ישר ל-`master` (לא branch ו-PR), גם מהענן, ו-Vercel פורס.
- לא מכניסים שינוי ב-`package-lock.json` שנוצר רק מ-`npm install`.

## כללים לכל משימה

- **עיצוב, ארט, משחק או טקסט של kidodo:** skill `antislop` לפני העבודה, ו-`node scripts/antislop.mjs` לפני commit. (לוח המתיקה הישן לא בתחום.)
- **`public/practices/` ו-`public/art/lowpoly.js` לא נערכים ביד:** הם נוצרים מ-`practices/` ומ-`art/lowpoly.js` ב-`npm run build-practices`. יוצאים מהכלל `kidodo-practice.js` ו-`kidodo-exercises.js`, שהם המקור.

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
