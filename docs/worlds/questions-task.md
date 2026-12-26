# משימה לדואט: שאלות לכיתה ב׳

**התוצר:** מאגר של 12 שאלות לכל אחת מ-121 התחנות שברשימה למטה (1,452 שאלות), שעובר את הבודק. תחנה = תת־נושא אחד = קובץ אחד.

**בלי `hint` ובלי `explain`** כרגע. במקום שמסמך אחר מבקש אותם, המסמך הזה גובר.

## מה כבר מוכן, ולא עושים שוב

ניתוח התוכן של כל תת־נושא כבר נעשה ונמצא בקבצים. לא צריך גישה לשיחות קודמות.

| מה | איפה |
|---|---|
| מה שואלים בכל תחנה, ומה אסור לשאול בכיתה ב׳ | `docs/worlds/curriculum.md` ← ״כיתה ב׳״. שמות, סדר ופיצול אושרו ולא משתנים |
| פורמט השאלה וכללי הכתיבה | `docs/worlds/README.md` ← ״מאגר השאלות״ בלבד |
| איזה שרטוט לכל תחנה, והשדות שלו | `docs/worlds/figures.md` ← ״הכללים״, ״הסוגים״, ״איזה שרטוט לכל תחנה״, ״מה חלקי״ |
| השפה | `docs/voice.md` |
| דוגמאות מוכנות | `public/practices/questions/`: `g2-compose.json` (תרגיל), `g2-money.json` (סיפור וכסף), `g2-line-fill.json` (שרטוט), `g2-per-given.json` (צורה). ה-`hint` שבהן ישן, לא מעתיקים אותו |

## לכל תחנה

1. קוראים את השורה שלה ב-`curriculum.md` ואת השורה שלה ב-`figures.md`.
2. כותבים `public/practices/questions/<מזהה>.json`: 12 שאלות, 4 בכל רמה (`level` 1, 2, 3), מזהים `<מזהה>-01` עד `-12`.
3. מוסיפים ב-`scripts/question-skills.mjs` כלל לתחנה (`SKILLS['<מזהה>']`): פתרון שני, שמחושב רק ממה שהילד רואה (טקסט, שרטוט, תשובות). לא קוראים בו את `answer` כדי לפתור, ולא מחלישים כלל כדי ששאלה תעבור. הכלל גם מוודא שזו המיומנות של התחנה, למשל שאין שבירת עשר בתחנה ״ללא שבירת עשר״.
4. מוסיפים ב-`scripts/check-questions.mjs`, ברשימה `CASES`, קלקול אחד לפחות שהכלל החדש צריך לתפוס.
5. מריצים `node scripts/check-questions.mjs <מזהה>`, וקוראים כל שאלה עם מספרים אמיתיים.
6. כשהתחנה עוברת: ב-`content/worlds/g2.json` משנים אצלה `"games":[]` ל-`"games":["wordduel"]`.

## מה עושה שאלה טובה

- **מיומנות אחת:** רק זו של התחנה. רמה 1 היא צעד אחד ומספרים קלים, 2 היא הרמה של הכיתה, 3 היא שני צעדים או נתון מיותר.
- **מספרים:** עד 100 בכל התחנות שברשימה, בכפל ובחילוק עובדים עם לוחות 2, 4, 5 ו-10 (3 קפיצות של 4 כן, 3 × 6 לא). בתחנות של 0 ו-1 לפי השורה שלהן.
- **תשובות שגויות:** שתי טעויות שילד באמת עושה (שכח להמיר, חיבר במקום לחסר), לא מספרים אקראיים.
- **טקסט:** עד 92 תווים, משפטים קצרים, פנייה ברבים, מרכאות ״ ׳. שמות, סיפורים ונוסחים מתחלפים בין השאלות.
- **שרטוט:** הטקסט והשרטוט מספרים אותו סיפור. לא מדברים על דבר שלא מצויר.
- **מקוריות:** לא מעתיקים מספרי לימוד, ממיצ״ב או ממסמכי משרד החינוך.

## התחנות, לפי הסדר

**חלק א׳: פעולות (70)**

| אזור | תחנות | מזהים |
|---|---|---|
| 3. חיבור וחיסור בתחום ה-20 | 4 | `g2-add20`, `g2-add20-break`, `g2-sub20`, `g2-sub20-break` |
| 6. חיבור במאוזן | 7 | `g2-add-tens`, `g2-add-tens-num`, `g2-add-one`, `g2-add-one-break`, `g2-add-two`, `g2-add-two-break`, `g2-add-many` |
| 8. חיסור במאוזן | 7 | `g2-sub-tens`, `g2-sub-num-tens`, `g2-sub-tens-num`, `g2-sub-one`, `g2-sub-one-break`, `g2-sub-two`, `g2-sub-two-break` |
| 11. חיבור וחיסור במאונך | 4 | `g2-vadd`, `g2-vadd-break`, `g2-vsub`, `g2-vsub-break` |
| 13. סוגי שאלות מילוליות בחיבור ובחיסור | 7 | `g2-q-add`, `g2-q-join`, `g2-q-take`, `g2-q-part`, `g2-q-compare-add`, `g2-q-compare-sub`, `g2-q-shop` |
| 15. משוואות, אי־שוויונות ואומדן | 7 | `g2-equal-sign`, `g2-eq-add`, `g2-eq-sub`, `g2-ineq-add`, `g2-ineq-sub`, `g2-est-sum`, `g2-est-diff` |
| 17. תכונות של חיבור וחיסור | 7 | `g2-inverse-add`, `g2-zero-add`, `g2-zero-sub`, `g2-commut-add`, `g2-assoc-add`, `g2-change-sum`, `g2-change-diff` |
| 18. משמעויות הכפל | 5 | `g2-mult-repeat`, `g2-mult-groups`, `g2-mult-array`, `g2-mult-line`, `g2-mult-spot` |
| 19. עובדות הכפל | 4 | `g2-table2`, `g2-table10`, `g2-table5`, `g2-table4` |
| 21. חילוק | 8 | `g2-div-share`, `g2-div-fit`, `g2-div2`, `g2-div10`, `g2-div5`, `g2-div4`, `g2-half`, `g2-inverse-mult` |
| 23. תכונות הכפל והחילוק | 10 | `g2-zero-mult`, `g2-one-mult`, `g2-zero-div`, `g2-one-div`, `g2-commut-mult`, `g2-assoc-mult`, `g2-eq-mult`, `g2-eq-div`, `g2-ineq-mult`, `g2-est-mult` |

**חלק ב׳: צורות, מדידות ונתונים (51)**

| אזור | תחנות | מזהים |
|---|---|---|
| 7. מצולעים | 3 | `g2-polygon`, `g2-poly-split`, `g2-poly-join` |
| 12. מדידות אורך | 7 | `g2-len-cm`, `g2-len-draw`, `g2-len-about`, `g2-len-meter`, `g2-len-order`, `g2-broken-measure`, `g2-broken-total` |
| 14. משולשים | 6 | `g2-triangle`, `g2-tri-equal`, `g2-tri-iso`, `g2-tri-scalene`, `g2-tri-sort`, `g2-tri-sym` |
| 20. זווית ישרה | 3 | `g2-right`, `g2-right-poly`, `g2-right-life` |
| 22. היקף מצולעים | 4 | `g2-per-measure`, `g2-per-equal`, `g2-per-missing`, `g2-per-side` |
| 24. גופים | 9 | `g2-box`, `g2-prism`, `g2-pyramid`, `g2-round`, `g2-faces`, `g2-edges`, `g2-vertices`, `g2-bases`, `g2-solids-sort` |
| 25. השוואת נפחים ומבנים מקוביות | 4 | `g2-vol-direct`, `g2-vol-between`, `g2-cubes-build`, `g2-cubes-box` |
| 26. מדידות זמן | 8 | `g2-clock-hour`, `g2-clock-half`, `g2-digital-hour`, `g2-digital-half`, `g2-clock-24`, `g2-time-hours`, `g2-time-half`, `g2-time-noon` |
| 27. חקר נתונים | 7 | `g2-table-read`, `g2-table-build`, `g2-bar-read`, `g2-bar-build`, `g2-picto-read`, `g2-picto-build`, `g2-data-convert` |

**לא נוגעים:** בתחנות של ״ספירה״ (`g2-count-*`, `g2-skip*`, `g2-estimate`, `g2-ordinal`) ושל ״סדרות״ (`g2-ser-*`, `g2-num-table`). יש להן טיוטה אצל Claude. גם לא במאגרים שכבר קיימים.

## איך עובדים

- **ענף:** `worlds-questions`, מתוך `master`. זה חריג מהכלל ב-`CLAUDE.md`: לא דוחפים ל-`master`, כי הוא עולה ישר לאתר. Claude בודק וממזג.
- **קודם אזור אחד:** מסיימים את ״חיבור וחיסור בתחום ה-20״ (4 תחנות, 48 שאלות), דוחפים ועוצרים לאישור. אחר כך ממשיכים לפי הסדר, commit ו-push בסוף כל אזור.
- **קבצים שמותר לשנות:** המאגרים החדשים, `question-skills.mjs`, רשימת `CASES` ב-`check-questions.mjs`, השדה `games` ב-`g2.json`, ו-`docs/worlds/questions-notes.md`. לא משנים את המנוע, את השרטוטים או את המשחק.

**לפני כל push:**

```bash
node scripts/check-questions.mjs
node scripts/check-questions.mjs --self-test
node scripts/antislop.mjs
```

## כשנתקעים

- חסר שרטוט, תחנה לא ברורה או כלל שסותר כלל: כותבים ב-`docs/worlds/questions-notes.md` את המזהה, השאלה ומה הנחתם, וממשיכים לתחנה הבאה.
- פונים ל-Claude רק כשזה עוצר אזור שלם. מצרפים את המזהה ואת פלט הבודק.
- שינוי ברשימת התחנות או בשמות שלהן עובר דרך יפתח.

## סיום של אזור

כל התחנות שלו עוברות את הבודק, `--self-test` תופס את כל הקלקולים, וב-`questions-notes.md` כתוב מה נקרא שאלה־שאלה ומה לא.
