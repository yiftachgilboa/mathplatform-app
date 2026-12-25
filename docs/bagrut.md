# אתר הבגרות 371, 471 ו־472

אתר התרגול לבגרות ודפי העבודה הסרוקים הם חלק מ־MathPlatform.

- [בחירת מסלול](https://mathplatform-app.vercel.app/bagrut) — שאלונים 371, 471 ו־472 ודפי עבודה. התרגול לשאלונים משתמש בכניסת Supabase הקיימת של MathPlatform.
- [דפי עבודה](https://mathplatform-app.vercel.app/bagrut/worksheets) — כניסה ישירה ללא חשבון MathPlatform. חץ החזרה מוביל לבחירת המסלול. ההתקדמות נשמרת בדפדפן.

- [כניסה והרשמה לבגרות](https://mathplatform-app.vercel.app/bagrut/login) משתמשת בחשבון המשותף, בלי בחירת ילד. אפשר לפתוח ישירות שאלון עם `/bagrut?form=471` או `/bagrut?form=472`; היעד נשמר אחרי ההתחברות.

## איפה עורכים

| נושא | קבצים |
| --- | --- |
| שאלונים, מסכים, איורים ועיצוב | `content/bagrut/` |
| כניסה וטעינת קובצי התרגול | `app/bagrut/[[...asset]]/route.ts` |
| ממשק ופתרונות לדפי עבודה | `app/bagrut/worksheets/` |
| תוכן דפי עבודה | `app/bagrut/worksheets/content/`. מוסיפים JSON ומייבאים אותו ב־`worksheets.jsx`. מעדכנים את `answers.js` ו־`highlights.js` לפי הצורך. |

## עיצוב ופרסום

- מקור העיצוב הוא הקורס של קידודו ב־`app/course/course.css`. משתמשים ב־Rubik, בפלטת הקורס ובסגנונות הכפתורים שלו. `content/bagrut/course-theme.css` מחיל את הפלטה על מסכי השאלונים. שומרים את איורי הבגרות הקיימים.
- אחרי שינוי בודקים בטלפון ובמחשב את מסך הבחירה, הנתיב ששונה והחזרה למסך הבחירה. בשינוי שקשור לכניסה בודקים גם ללא משתמש וגם עם חשבון קיים.
- קוד הייצור נמצא ב־`master` בריפו `yiftachgilboa/mathplatform-app`. מעדכנים את GitHub אחרי כל שינוי ומוודאים שפריסת הייצור ב־Vercel הגיעה ל־Ready ושהקישורים החיים עולים.
