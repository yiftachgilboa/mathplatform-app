# אתר הקורס — איך זה עובד

קוראים לפני שינוי בקורס, במפה או בחיבור של משחקים. הסטטוס והמשימות: `status/map.md` ו-`status/games.md` בריפו `kidodo`.

## אתר הקורס kidodo — `/course`

אפיון: `docs/course/course-spec.md` · עיצוב: `docs/course/course-design.md` · מוקאפים: `docs/course/*.dc.html`.

### זרימה
**המסך המרכזי הוא המפה** (`/course/<id>/map`): אליה מגיעים מהכניסה, מ-`/course`, מההרשמה ומלוח הילד במתיקה. עמוד השיעור הישן (`/course/<id>/<lesson>`) נשאר בכתובת שלו. הכניסה: `/course/login`.
`/login?next=/course` → `/course`: אין הרשאה → `no-access` · רכישה בלי ילד משויך → `welcome` · קורס אחד → השיעור הנוכחי · כמה → "הקורסים שלי".
הוספת ילד ממסך ההורה: ״+ ילד חדש״ → `welcome?new=1`. רכישה אחת פותחת את הקורס לכל ילדי ההורה.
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
