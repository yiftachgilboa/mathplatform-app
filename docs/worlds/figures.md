# שרטוטים לשאלות: כיתה ב׳

למי שכותב שאלות (ב2 עד ב4). מבנה של שאלה: [README](README.md#מאגר-השאלות). כאן: איזה שרטוט מתאים לכל תחנה, השדות של כל סוג, ואיך הבודק מוודא שהשרטוט והתשובה מתאימים.

- **לראות הכול:** `/worlds-test/figures`. דוגמה חיה לכל סוג, בגודל של שאלה ובגודל של תשובה.
- **להעתיק ממנה:** `public/practices/questions/_examples.json`, שאלה אחת לפחות לכל סוג.
- **לבדוק:** `node scripts/check-questions.mjs <תחנה>`. **לראות בקרב:** `/practices/wordduel.html?topicId=<תחנה>&ask=<5 מזהים עם פסיקים>`.
- **הקוד:** `public/practices/kidodo-figures.js`.

## הכללים

1. **שדה הוא מספר או ביטוי** מהמשתנים של השאלה: `"w": "a"`, `"to": "s+100"`. טקסט רגיל (שם, סוג של חפץ, תרגיל) נכתב כמו שהוא, ובתוכו `{ביטוי}`.
2. **השרטוט לא מגלה את התשובה.** מה ששואלים עליו מסומן ב-`?` (`ask`, `hide`).
3. **`then` חובה בכל סוג חוץ מ-`line`, `rect`, `poly` ו-`math` עם `?`.** זה הביטוי שמוציא את התשובה ממה שרואים בשרטוט, והבודק משווה אותו ל-`answer`. השמות שמותר להשתמש בהם כתובים בכל סוג תחת ״שמות״, וגם המשתנים של השאלה. דוגמאות: `"then": "total"`, `"then": "{hour}:{min}"`, ותנאי כשהתשובה במילים: `"then": "equal==2"`.
4. **לא לקרוא למשתנה בשם של עובדה** (`n`, `total`, `hour`…) כשהסוג נותן שם כזה. הבודק יגיד.
5. **יחידה:** `unit` בשאלה נכתב גם ליד האורכים בשרטוט. כשהתשובה היא לא אורך (״איזה משולש זה״), כותבים `unit` בתוך `figure`.
6. **כלל לתחנה:** לכל תחנה חדשה מוסיפים ב-`SKILLS` (`scripts/check-questions.mjs`) כלל שבודק את המיומנות, למשל שאין שבירת עשר. `then` בודק רק את ההתאמה לשרטוט.
7. **מידות מדויקות:** צורה מצוירת לפי האורכים שלה. צלעות כמעט שוות, זווית כמעט ישרה ונקודה כמעט על שנתה נפסלות, כי בעין אי אפשר להכריע.

### הסבר לפתרון (`explain`)

כל שאלה חדשה כותבת `explain` במקום `hint`: 2 או 3 צעדים קצרים, במספרים של השאלה. הילד רואה צעד אחד בכל פעם, עם השרטוט שלו. דוגמה מלאה, 12 שאלות: `public/practices/questions/g2-count-up.json`.

```json
{
  "text": "דנה קיבלה את מספר {s} בתור. אחריה הגיעו עוד {k} ילדים. מה המספר של הילד האחרון?",
  "vars": { "h": [1, 8], "u": [96, 98], "k": [4, 5] },
  "let": { "s": "100*h+u" },
  "answer": "s+k",
  "wrong": ["s+k-1", "s+k-100"],
  "explain": [
    { "text": "הילד הראשון אחרי דנה מקבל {s+1}.",
      "figure": { "type": "math", "text": "{s} + 1 = {s+1}" } },
    { "text": "סופרים ילד אחרי ילד. אחרי {100*h+99} באה מאה חדשה.",
      "figure": { "type": "line", "from": "s", "to": "100*h+99", "step": 1 } },
    { "text": "סופרים {k} ילדים, קפיצה לכל ילד.",
      "figure": { "type": "line", "from": "s", "to": "s+k", "step": 1,
                  "labels": ["s", "s+1"], "ask": ["s+k"], "jumps": ["s", 1, "k"] } }
  ]
}
```

- **צעד:** `text` (עד 62 תווים), ואפשר `figure`. משפט אחד או שניים, רעיון אחד.
- **מה כותבים:** צעד ראשון, ממה מתחילים. באמצע, המקום שבו טועים (כאן: המעבר למאה חדשה). בסוף, הפעולה שנותנת את התשובה.
- **התשובה לא כתובה באף צעד,** לא במשפט ולא בשרטוט. הצעד האחרון נגמר ב-`?` (`ask`, או `math` עם `?`), והילד משלים אותו.
- **`then` בצעד האחרון** (ורק בו) נחוץ כשהתשובה היא לא בדיוק המספר שב-`?`. למשל כשסופרים את הקפיצות: `"then": "jumps"`, או כשהתשובה היא שני מספרים: `"then": "{ask1} ו־{ask2}"`.
- **מספרים:** כל מספר במשפט כתוב בשאלה, או מופיע בחישוב או בשרטוט של הצעד הזה או של צעד קודם. שרטוט מתחיל ממספר של השאלה, או 1 לידו. מספר אחר נפסל, כי הילד לא יודע מאיפה הוא בא.
- **שטח של צעד:** 300×100, נמוך יותר משרטוט של שאלה. הבודק פוסל מה שלא נכנס. מתאימים: `line`, `math`, `digits`, `numbers` עד שתי שורות, `blocks`, `table` קטנה.
- **לראות:** `/worlds-test/questions` מציג את כל הצעדים מתחת לשאלה. ״מספרים אחרים״ מגריל שוב.

### תשובות מצוירות

`answer` ושני ה-`wrong` הם שרטוטים. או שכולן מצוירות או שאף אחת. `then` הוא תנאי שנכון **רק** בתשובה הנכונה; מה שרואים בשרטוט של השאלה נקרא אז `q_<שם>`.

```json
{
  "text": "איזה שעון מראה {h}:30?",
  "vars": { "h": [1, 12] },
  "where": ["h!=6"],
  "answer": { "type": "clock", "hour": "h", "min": 30 },
  "wrong": [{ "type": "clock", "hour": "h" }, { "type": "clock", "hour": "h%12+1", "min": 30 }],
  "then": "hour==h && min==30"
}
```

- שטח של תשובה: 100×84. הבודק פוסל מה שלא נכנס. מתאימים: `shape`, `angle`, `clock`, `blocks` (עד 100), `array`, `groups` קטנות, `solid`, `cubes` קטן, `math` קצר, `items` עד 20. לא מתאימים: `line`, `ruler`, `numbers`, ודיאגרמה עם יותר משתי עמודות.
- דיאגרמה או טבלה שלמה כתשובה: `row` בשרטוט של השאלה, עם האותיות א, ב, ג, והתשובות הן האותיות.

### תשובות שהן אותיות

`{#ביטוי}` הופך 1, 2, 3 ל-א, ב, ג. כדי שהתשובה הנכונה לא תהיה תמיד א, מוסיפים משתנה `p` (1 עד 3) שמסובב:

- `"answer": "{#p}"`, `"wrong": ["{#p%3+1}", "{#(p+1)%3+1}"]`.
- במקום i מציירים את האפשרות שמספרה `(i-p+3)%3` (0 = הנכונה). למשל שלוש נקודות על ישר: `"dots": ["n+20*((4-p)%3)", "n+20*((5-p)%3)", "n+20*((6-p)%3)"]`. הנקודה הנכונה היא `n`.
- דוגמאות שלמות: `_examples-02` (ישר) ו-`_examples-30` (תיבות).

## הסוגים

בכל סוג: דוגמה, שדות, ושמות ל-`then`. שדה שאפשר להשמיט מסומן ב-(רשות). כשיש כמה דברים מאותו סוג, השמות ממוספרים מ-1: `ask1`, `ask2`.

### `line` ישר מספרים

```json
{ "type": "line", "from": 0, "to": 20, "step": 4, "labels": [0, 4], "jumps": [0, 4, 3] }
```

- `from`, `to`, `step`: קצוות ושנתות. ההפרש מתחלק ב-`step`.
- `ask` (רשות): מספרים על שנתות שבמקומם `?`. `labels` (רשות): אילו מספרים כתובים; בלעדיו, כולם. בישר עם יותר מ-8 שנתות, או עם מספרים תלת־ספרתיים או שעות, חייבים `labels`, אחרת הבודק יגיד ״צפופים״.
- `dots` (רשות): נקודות עם אותיות א, ב, ג לפי הסדר ברשימה. מותר גם בין שנתות (מיקום מקורב), ולא על מספר כתוב.
- `jumps` (רשות): `[התחלה, גודל, כמה]`. גודל שלילי קופץ אחורה. לא ביחד עם `dots`.
- `time` (רשות): `24` או `12`. המספרים הם שעות, ו-8.5 נכתב 8:30.
- שמות: `from`, `to`, `step`, `ask1`, `dot1`, `start`, `jump`, `jumps`, `land` (איפה נוחתים).

### `rect` מלבן, גם עם פינה חתוכה

```json
{ "type": "rect", "w": 8, "h": 5, "hide": [2] }
```

- `w`, `h`. `cut` (רשות): `[רוחב, גובה]` של הפינה החסרה.
- `hide` (רשות): מספרי צלעות שלידן `?`. הסדר: 1 למעלה, 2 ימין, 3 למטה, 4 שמאל.
- `bare` (רשות): בלי אורכים. `grid` (רשות): על משבצות, כל משבצת יחידה אחת. `ruler` (רשות): סרגל לאורך שתי צלעות.
- שמות: `p` (היקף), `sides`, `corners`, `equal` (כמה צלעות באותו אורך), `right` (זוויות ישרות), `folds` (קווי קיפול), `side1`, `ask1`.

### `poly` מצולע לפי אורכי הצלעות

```json
{ "type": "poly", "sides": [5, 5, 8], "unit": "ס״מ" }
```

- `sides`: 3 צלעות ומעלה, לפי הסדר מסביב. `hide`, `bare` (רשות) כמו ב-`rect`, ו-`turn` (רשות) במעלות.
- לא כל שלושה אורכים סוגרים משולש: צלע אחת קצרה מסכום האחרות (להוסיף `where`).
- שמות: כמו `rect`. `equal`: 0 שונה־צלעות, 2 שווה־שוקיים, 3 שווה־צלעות.

### `shape` צורה בלי אורכים

```json
{ "type": "shape", "kind": "rect", "cut": [1, 3], "turn": 20 }
```

- `kind`: `square`, `rect`, `tri-equal`, `tri-iso`, `tri-scalene`, `tri-right`, `tri-right-iso`, `parallelogram`, `rhombus`, `trapezoid`, `kite`, `quad`, `arrow`, `pentagon`, `hexagon`, `octagon`. ולא מצולעים: `circle`, `oval`, `half-circle`, `curvy` (צלע אחת עקומה), `open` (לא סגורה).
- במקום `kind` אפשר `points`: `[x, y, x, y…]` לצורה משלכם.
- `turn` (רשות): סיבוב במעלות. להשתמש, כדי שילד לא יכיר משולש רק כשהוא עומד.
- `cut` (רשות): קו חיתוך כתום בין שני קודקודים, ו-`fold` (רשות): קו קיפול מקווקו. הקודקודים ממוספרים מ-1, ו-1.5 הוא אמצע הצלע הראשונה.
- `part` (רשות): `side` או `corner`, מסמן צלע או קודקוד.
- שמות: `polygon` (1 או 0), `sides`, `corners`, `equal`, `right`, `folds`; עם `cut`: `piece1`, `piece2` (צלעות בכל חלק), `right1`, `right2`; עם `fold`: `mirror` (1 כשהקו באמת קו סימטרייה).

### `angle` זווית

```json
{ "type": "angle", "deg": 90, "turn": 30, "note": 1 }
```

- `deg`: 25 עד 155. זווית ליד 90 נראית ישרה, לכן שגויה היא עד 65 או מ-115. `turn` (רשות). `note` (רשות): פינה של פתקית מונחת על הזווית.
- שמות: `deg`, `right`.

### `path` קו שבור

```json
{ "type": "path", "sides": [4, 3, 6], "hide": [2] }
```

- `sides`: אורכי הקטעים. `hide`, `bare` (רשות) כמו ב-`rect`. `grid` (רשות): על משבצות, בלי מספרים. `dirs` (רשות): כיוון לכל קטע במעלות; על משבצות 0, 90, 180, 270.
- שמות: `parts` (כמה קטעים), `total`, `side1`, `ask1`.

### `ruler` סרגל

```json
{ "type": "ruler", "from": 0, "to": 12, "segs": [3, 8] }
```

- `segs`: זוגות של התחלה וסוף, עד 4 קטעים (מקבלים א, ב, ג, ד). מותר חצי: `6.5`.
- `bare` (רשות): קטעים בלי סרגל, להשוואה בעין. הפרש קטן מדי נפסל.
- שמות: `start1`, `end1`, `len1`.

### `blocks` בדידי עשר

```json
{ "type": "blocks", "hundreds": 2, "tens": 4, "ones": 13 }
```

- עד 10 מאות, 20 עשרות ו-20 יחידות. יותר מ-9 מותר, בשביל ״4 עשרות ו־16 יחידות״.
- שמות: `hundreds`, `tens`, `ones`, `n` (המספר כולו).

### `digits` ספרות בטבלה

```json
{ "type": "digits", "n": 347, "mark": [10] }
```

- `n` עד 1,000. `mark` ו-`hide` (רשות): 1 ליחידות, 10 לעשרות, 100 למאות. `mark` צובע ו-`hide` שם `?`.
- שמות: `n`, `hundreds`, `tens`, `ones`, `ask1`.

### `items` חפצים בשורות, תור וסדרה

```json
{ "type": "items", "count": 10, "item": "child", "first": 1, "mark": [7] }
```

- `count` עד 100, או `list` עד 12: `["circle", "square", "?"]`.
- `item`: `circle`, `square`, `triangle`, `star`, `apple`, `cookie`, `flower`, `fish`, `cup`, `sock`, `child`, `cube`. צורה אפשר לצבוע: `square:green` (גם `blue`, `yellow`, `purple`).
- `per` (רשות): כמה בשורה. `pairs` (רשות): בזוגות. `mess` (רשות, מספר כלשהו): מפוזרים, לאומדן. `mark` (רשות): מסמן לפי המקום. `first` (רשות): כותב ״ראשון״ מעל הימני.
- שמות: `count`, `mark1`. ב-`list`: `kind1`, ו-`next` (מה בא ב-`?` לפי החלק שחוזר).

### `groups` קבוצות

```json
{ "type": "groups", "groups": 4, "each": 5, "item": "apple" }
```

- `groups` ו-`each`, או `counts` לקבוצות לא שוות: `[4, 4, 2]`. עד 12 קבוצות, 20 בכל אחת, 100 ביחד.
- שמות: `groups`, `each`, `total`, `same` (1 כשכל הקבוצות שוות), `group1`.

### `array` שורות וטורים

```json
{ "type": "array", "rows": 4, "cols": 6, "item": "flower" }
```

- עד 10 על 10. שמות: `rows`, `cols`, `total`. ״4 × 6״ הוא 4 שורות של 6.

### `money` שטרות ומטבעות

```json
{ "type": "money", "pieces": [50, 20, 10, 5, 2] }
```

- `pieces`: 1, 2, 5, 10, 20, 50, 100, 200. לכתוב מהגדול לקטן. שמות: `sum`, `pieces`, `notes`, `coins`.

### `clock` שעון

```json
{ "type": "clock", "hour": 7, "min": 30 }
```

- `hour` 1 עד 12 בשעון מחוגים, 0 עד 23 בדיגיטלי. `min` (רשות). `digital` (רשות): `1`.
- מחוג השעות זז בין השעות. ב-6:30 שני המחוגים קרובים, ועדיף `where: ["h!=6"]`.
- שמות: `hour`, `min`.

### `table` טבלת נתונים

```json
{ "type": "table", "heads": ["חיה", "ילדים"], "rows": [["כלב", 12], ["חתול", "?"], ["דג", 5]] }
```

- `heads` (רשות). כל שורה באורך של הכותרת. שמות: `r1c2` (שורה 1, טור 2, הכותרת לא נספרת), `sum2` (סכום של טור 2).

### `bars` דיאגרמת עמודות

```json
{ "type": "bars", "names": ["כלב", "חתול", "דג"], "values": [6, 10, 4], "step": 2 }
```

- `step`: הדילוג בין הקווים. כל עמודה נגמרת על קו או בדיוק באמצע. `max` (רשות): הקו העליון; לקבוע אותו כשהוא יכול לגלות את התשובה. `ask` (רשות): מספרי עמודות שבמקומן `?`.
- שמות: `v1`, `sum`, `most`, `least`.

### `picto` פיקטוגרם

```json
{ "type": "picto", "names": ["נועה", "יואב"], "values": [15, 25], "each": 5, "item": "star" }
```

- `each`: כמה שווה כל ציור, ונכתב מתחת. הכמות מתחלקת בו, או נגמרת בחצי ציור. שמות: כמו `bars`, וגם `each`, `icons1`.

### `numbers` לוח מספרים

```json
{ "type": "numbers", "from": 1, "rows": 4, "cols": 6, "ask": [15], "blank": [14, 16] }
```

- עד 10 על 10. `step` (רשות): הקפיצה בין משבצות. `ask`: המספר שבמקומו `?`. `blank` (רשות): משבצות ריקות, כדי שהתשובה לא תהיה רק ״אחד אחרי השכן״.
- שמות: `ask1`, `from`, `step`, `cols`, `last`.

### `column` במאונך

```json
{ "type": "column", "top": 72, "bottom": 35, "minus": 1, "result": 1, "hide": [3, 10] }
```

- `minus` (רשות): חיסור. `result` (רשות): התוצאה כתובה. `hide` (רשות): `[שורה, מקום]` של ספרה אחת. שורה 3 היא התוצאה, ומקום הוא 1, 10 או 100.
- שמות: `top`, `bottom`, `result`, `digit` (הספרה החסרה).

### `math` תרגיל בשורה

```json
{ "type": "math", "text": "98 − 35 > ? − 35" }
```

- `text`, או `lines` עד 4 תרגילים זה מתחת לזה. הסימנים: `+ − × : = < >`. בלי מילים.
- עם `?` לא צריך `then`: הבודק מציב כל אחת משלוש התשובות, ורק אחת פותרת. שימו לב באי־שוויון: שתי השגויות חייבות לא להתאים.

### `solid` גוף

```json
{ "type": "solid", "kind": "prism3", "part": "face" }
```

- `kind`: `cube`, `box`, `prism3`, `prism5`, `prism6`, `pyramid3`, `pyramid4`, `pyramid5`, `pyramid6`, `pyramid-lean` (לא ישרה), `cylinder`, `cone`, `ball`.
- `w`, `h`, `d` (רשות): מידות לתיבה, שלושתן ביחד. `part` (רשות): `face`, `edge`, `corner`, `base` מסומן. `lie` (רשות): מנסרה או תיבה ששוכבת.
- שמות: `smooth` (1 לגליל, חרוט וכדור), `w`, `h`, `d`. ולגופים עם פאות ישרות: `faces`, `edges`, `corners`, `base` (צלעות הבסיס), `prism`. לגוף עגול אין `faces` ו-`edges`, כי ספרים חלוקים בזה, ולא שואלים עליו כמה פאות או מקצועות.

### `cubes` מבנה מקוביות

```json
{ "type": "cubes", "map": [[3, 2, 1], [2, 1, 1]] }
```

- `map`: גובה כל מגדל. השורה הראשונה מאחור. או תיבה: `w`, `d`, `h`, ועם `layer` (רשות) השכבה העליונה צבועה.
- מגדל שמוסתר לגמרי נפסל, כי אי אפשר לספור אותו. שמות: `total`, `layers`, `layer1`.

### `row` כמה שרטוטים זה ליד זה

```json
{ "type": "row", "letters": 1, "of": [{ "type": "clock", "hour": 8 }, { "type": "clock", "hour": 10, "min": 30 }] }
```

- `of`: 2 עד 4 שרטוטים מכל סוג, מימין לשמאל. `letters` (רשות): א, ב, ג מתחת. או `names`: `["התחלה", "סוף"]`.
- אורכים, תיבות, קוביות ובדידים מצוירים כולם באותו קנה מידה, ולכן אפשר להשוות.
- שמות: של כל שרטוט, עם `a_`, `b_`, `c_`, `d_` לפניהם: `b_hour-a_hour`.

## איזה שרטוט לכל תחנה

״—״ פירושו שאין צורך בשרטוט. כשכתוב ״או״, לגוון בין השאלות. לא כל 12 השאלות בתחנה צריכות שרטוט, חוץ מתחנות שהמיומנות שלהן היא לקרוא אותו (מסומנות ב-✱).

### מספרים

| תחנה | שרטוט | איך |
|---|---|---|
| `g2-read-words` | — | המספר כתוב בטקסט, והתשובות במילים |
| `g2-read-digits` | — |  |
| `g2-zero-digit` | `digits`, `blocks` | 0 במקום שאין בו כלום: `blocks` בלי עשרות |
| `g2-digit-number` | `digits` | `mark` על הספרה ששואלים עליה |
| `g2-digits-count` | — |  |
| `g2-place-names` ✱ | `digits` | `mark` או `hide` |
| `g2-place-tens` ✱ | `blocks` | גם כתשובות מצוירות |
| `g2-place-hundreds` ✱ | `blocks`, `digits` |  |
| `g2-decompose` | `blocks`, `math` | `math`: `347 = 300 + ? + 7` |
| `g2-compose` | `blocks`, `math` |  |
| `g2-two-forms` ✱ | `blocks` | יותר מ-9 יחידות או עשרות; `row` לשני ייצוגים |
| `g2-digit-change` | `digits` | `mark` על הספרה שמשתנה |
| `g2-digit-move` | `digits`, `blocks` | `row` של 37 מול 73 |
| `g2-money` ✱ | `money` | `row` עם אותיות לשני סכומים |
| `g2-sequence` | `line`, `numbers` | `ask` על השכן |
| `g2-compare2` | `blocks` | `row` של שני מספרים, או בלי שרטוט |
| `g2-compare3` | `blocks` | `row`, או בלי שרטוט |
| `g2-signs` | `math` | `{a} ? {b}`, והתשובות הן הסימנים. גם מספר חסר ליד סימן, ושתי שורות |
| `g2-order-up` | — |  |
| `g2-order-down` | — |  |
| `g2-between` | `line` | `dots` בין שני מספרים כתובים |
| `g2-line-fill` ✱ | `line` | קיים |
| `g2-line-exact` ✱ | `line` | `dots` על שנתות, ותשובות באותיות |
| `g2-line-approx` ✱ | `line` | `dots` בין שנתות |
| `g2-line-tens` ✱ | `line` | `from` ו-`to` עשרות סמוכות, `labels` רק בקצוות |
| `g2-line-hundreds` ✱ | `line` | כנ״ל עם מאות, `step` 10 |
| `g2-line-compare` ✱ | `line` | `dots` עם אותיות: מי גדול יותר |
| `g2-count-up` | `line`, `numbers` | `ask` אחרי המעבר (200) |
| `g2-count-down` | `line` | `jumps` עם גודל 1- |
| `g2-count-ones` ✱ | `items` | `mess` או שורות |
| `g2-count-pairs` ✱ | `items` | `pairs`, עם `sock` |
| `g2-count-tens` ✱ | `groups` | `each` 10 |
| `g2-skip10` | `line`, `numbers` | `jumps`, או לוח 100 |
| `g2-skip20` | `line` | `jumps` |
| `g2-skip50` | `line` | `jumps` |
| `g2-skip100` | `line` | `jumps` |
| `g2-estimate` ✱ | `items` | `mess`, ותשובות רחוקות זו מזו (20, 50, 90) |
| `g2-ordinal` ✱ | `items` | `first` ו-`mark`, עם `child` |
| `g2-even` | `items` | `pairs` |
| `g2-odd` | `items` | `pairs`: אחד נשאר לבד |
| `g2-parity-digit` | `digits` | `mark` על היחידות, או בלי שרטוט |
| `g2-skip2` | `line` | `jumps` 2 |
| `g2-ser-shapes` ✱ | `items` | `list` עם `?`, ותשובות מצוירות |
| `g2-ser-up` | `line` | או בלי שרטוט: הסדרה בטקסט |
| `g2-ser-down` | `line` | `jumps` שלילי, או בלי שרטוט |
| `g2-ser-tens` | `line` | או בלי שרטוט |
| `g2-ser-hundreds` | `line` | או בלי שרטוט |
| `g2-ser-mult` | `line`, `numbers` | או בלי שרטוט |
| `g2-ser-error` | — | הסדרה בטקסט. ב-`line` וב-`numbers` אין מספר שגוי בכוונה |
| `g2-num-table` ✱ | `numbers` | `cols` שונה מ-10, ו-`blank` ליד ה-`?` |

### פעולות

| תחנה | שרטוט | איך |
|---|---|---|
| `g2-add20` | `items`, `line` | או בלי שרטוט |
| `g2-add20-break` | `line`, `blocks` | קפיצה עד 10 ואז הלאה: שתי שאלות, כי `jumps` שווים |
| `g2-sub20` | `items`, `line` | או בלי שרטוט |
| `g2-sub20-break` | `line` | או בלי שרטוט |
| `g2-add-tens` | `blocks` | `row` של שני מספרים |
| `g2-add-tens-num` | `blocks` | `row` |
| `g2-add-one` | `blocks` | `row` |
| `g2-add-one-break` | `blocks` | `row`: היחידות מתחברות לעשרת |
| `g2-add-two` | `blocks` | `row`, או בלי שרטוט |
| `g2-add-two-break` | `blocks` | `row`, או בלי שרטוט |
| `g2-add-many` | `math` | או בלי שרטוט |
| `g2-sub-tens` | `blocks` | או `line` עם קפיצות אחורה |
| `g2-sub-num-tens` | `line` | קפיצות אחורה של 10 |
| `g2-sub-tens-num` | `blocks` | או בלי שרטוט |
| `g2-sub-one` | `line` | קפיצות אחורה של 1 |
| `g2-sub-one-break` | `line` | קפיצות אחורה של 1 |
| `g2-sub-two` | `blocks` | או בלי שרטוט |
| `g2-sub-two-break` | `blocks` | או בלי שרטוט |
| `g2-vadd` ✱ | `column` |  |
| `g2-vadd-break` ✱ | `column` | `hide` על ספרה בתוצאה |
| `g2-vsub` ✱ | `column` | `minus` |
| `g2-vsub-break` ✱ | `column` | `minus` |
| `g2-q-add` | — | השאלה בסיפור |
| `g2-q-join` | `items` | או בלי שרטוט |
| `g2-q-take` | — |  |
| `g2-q-part` | — |  |
| `g2-q-compare-add` | — |  |
| `g2-q-compare-sub` | `items` | `row` של שתי כמויות, או בלי שרטוט |
| `g2-q-shop` | `money` | מה יש בארנק |
| `g2-equal-sign` | `math` | `8 + 4 = ? + 5` |
| `g2-eq-add` ✱ | `math` |  |
| `g2-eq-sub` ✱ | `math` |  |
| `g2-ineq-add` ✱ | `math` | רק תשובה אחת מתאימה |
| `g2-ineq-sub` ✱ | `math` | רק תשובה אחת מתאימה |
| `g2-est-sum` | — |  |
| `g2-est-diff` | — |  |
| `g2-inverse-add` | `math` | `lines`: חיבור ומתחתיו חיסור |
| `g2-zero-add` | `math` |  |
| `g2-zero-sub` | `math` |  |
| `g2-commut-add` | `math` |  |
| `g2-assoc-add` | `math` |  |
| `g2-change-sum` | `math` | `lines` של שני תרגילים בלי `?`, ו-`then` מהמשתנים |
| `g2-change-diff` | `math` | כנ״ל |
| `g2-mult-repeat` | `groups`, `math` |  |
| `g2-mult-groups` ✱ | `groups` |  |
| `g2-mult-array` ✱ | `array` | גם כתשובות מצוירות |
| `g2-mult-line` ✱ | `line` | `jumps` |
| `g2-mult-spot` ✱ | `groups` | `counts` לא שוות מול שוות, ו-`same` |
| `g2-table2` | `array`, `groups` | או בלי שרטוט |
| `g2-table10` | `array`, `groups` | או בלי שרטוט |
| `g2-table5` | `array`, `groups` | או בלי שרטוט |
| `g2-table4` | `array`, `groups` | או בלי שרטוט |
| `g2-div-share` ✱ | `items`, `groups` | `items` לפני החלוקה, `groups` אחריה |
| `g2-div-fit` ✱ | `items`, `groups` | כנ״ל |
| `g2-div2` | `groups` | או בלי שרטוט |
| `g2-div10` | `groups` | או בלי שרטוט |
| `g2-div5` | `groups` | או בלי שרטוט |
| `g2-div4` | `groups` | או בלי שרטוט |
| `g2-half` | `groups` | 2 קבוצות, או `items` עם `pairs` |
| `g2-inverse-mult` | `math`, `array` |  |
| `g2-zero-mult` | `math`, `groups` | `each` 0: צלחות ריקות |
| `g2-one-mult` | `math`, `groups` |  |
| `g2-zero-div` | `math` |  |
| `g2-one-div` | `math` |  |
| `g2-commut-mult` | `array` | `row` של 4 × 5 מול 5 × 4 |
| `g2-assoc-mult` | `math` |  |
| `g2-eq-mult` ✱ | `math` |  |
| `g2-eq-div` ✱ | `math` |  |
| `g2-ineq-mult` ✱ | `math` | רק תשובה אחת מתאימה |
| `g2-est-mult` | — |  |

### צורות, מדידות ונתונים

| תחנה | שרטוט | איך |
|---|---|---|
| `g2-polygon` ✱ | `shape` | `circle`, `curvy` ו-`open` הם מה שלא מצולע |
| `g2-poly-split` ✱ | `shape` | `cut` |
| `g2-poly-join` ✱ | `row` | שני חלקים ב-`row`, והצורה השלמה בתשובות עם `cut` |
| `g2-len-cm` ✱ | `ruler` | גם כשההתחלה לא 0 |
| `g2-len-draw` ✱ | `ruler` | כמה קטעים: איזה מהם באורך הנתון |
| `g2-len-about` ✱ | `ruler` | קצה בחצי, למשל 6.5 |
| `g2-len-meter` | — | מה מודדים במטרים, במילים |
| `g2-len-order` ✱ | `ruler` | `bare` עם 3 קטעים, או עם סרגל |
| `g2-broken-measure` ✱ | `path` | `grid`: סופרים משבצות |
| `g2-broken-total` ✱ | `path` | אורכים כתובים |
| `g2-triangle` ✱ | `shape` | `turn` שונים, ושגויים: `quad`, `curvy`, `open` |
| `g2-tri-equal` ✱ | `poly`, `shape` | `poly` עם אורכים; `equal==3` |
| `g2-tri-iso` ✱ | `poly`, `shape` | `equal==2` |
| `g2-tri-scalene` ✱ | `poly`, `shape` | `equal==0` |
| `g2-tri-sort` ✱ | `poly` |  |
| `g2-tri-sym` ✱ | `shape` | `fold` ו-`mirror`, או כמה קווי קיפול: `folds` |
| `g2-right` ✱ | `angle` | `note` ברמה 1 |
| `g2-right-poly` ✱ | `shape` | `right` |
| `g2-right-life` | `angle` | העצם במילים, והזווית לבד בציור |
| `g2-per-measure` ✱ | `rect` | `ruler` או `grid` |
| `g2-per-given` ✱ | `rect`, `poly` | קיים |
| `g2-per-equal` ✱ | `poly` | צלעות שוות |
| `g2-per-missing` ✱ | `rect`, `poly` | `hide` על צלע שאפשר להשלים |
| `g2-per-side` ✱ | `rect`, `poly` | `hide`, וההיקף בטקסט |
| `g2-box` ✱ | `solid` | `cube` ו-`box` |
| `g2-prism` ✱ | `solid` | גם `lie` |
| `g2-pyramid` ✱ | `solid` | גם `pyramid-lean` |
| `g2-round` ✱ | `solid` |  |
| `g2-faces` ✱ | `solid` | `part` `face`; לא לשאול כמה פאות לגוף עגול |
| `g2-edges` ✱ | `solid` | `part` `edge`; כנ״ל |
| `g2-vertices` ✱ | `solid` | `part` `corner` |
| `g2-bases` ✱ | `solid` | `part` `base` |
| `g2-solids-sort` ✱ | `solid` | תשובות מצוירות |
| `g2-vol-direct` ✱ | `solid` | `row` של תיבות עם `w`, `h`, `d`. אחת גדולה מהשנייה בכל המידות |
| `g2-vol-between` ✱ | `picto` | כמה כוסות (`cup`) נכנסות בכל כלי |
| `g2-cubes-build` ✱ | `cubes` | `map` |
| `g2-cubes-box` ✱ | `cubes` | `w`, `d`, `h`, `layer` |
| `g2-clock-hour` ✱ | `clock` |  |
| `g2-clock-half` ✱ | `clock` |  |
| `g2-digital-hour` ✱ | `clock` | `digital`, מול שעון מחוגים בתשובות |
| `g2-digital-half` ✱ | `clock` | כנ״ל |
| `g2-clock-24` ✱ | `clock` | `row`: מחוגים ליד דיגיטלי |
| `g2-time-hours` | `line`, `row` | `line` עם `time`, או `row` של שני שעונים |
| `g2-time-half` | `line`, `row` | כנ״ל, `step` 0.5 |
| `g2-time-noon` | `line` | `time`: 12, או 24 |
| `g2-table-read` ✱ | `table` |  |
| `g2-table-build` ✱ | `items`, `table` | `items` עם `list`, ובטבלה `?` |
| `g2-bar-read` ✱ | `bars` |  |
| `g2-bar-build` ✱ | `row` | טבלה, ואחריה `row` של דיאגרמות: ראו ״מה חלקי״ |
| `g2-picto-read` ✱ | `picto` |  |
| `g2-picto-build` ✱ | `picto` | `each` גדול מ-1: כמה ציורים צריך (`icons1`) |
| `g2-data-convert` ✱ | `row` | טבלה ליד דיאגרמה או פיקטוגרם, ומה לא מתאים |

## מה חלקי

- **`g2-per-measure`, `g2-len-cm`:** הילד קורא סרגל מצויר, ולא מזיז סרגל בעצמו. מודדים מלבן, כי סרגל נכנס לאורך צלעות ישרות; למצולע אחר יש `grid`.
- **תחנות של בנייה וסרטוט** (`g2-len-draw`, `g2-cubes-build`, `g2-table-build`, `g2-bar-build`, `g2-picto-build`): בוחרים את השרטוט המתאים או משלימים חלק חסר, ולא בונים.
- **`g2-bar-build`:** שלוש דיאגרמות ב-`row` נכנסות עם 3 עמודות ושמות של אות אחת, והנתונים נכתבים בטקסט. דרך קלה יותר: דיאגרמה אחת עם `ask`, והנתון החסר בטקסט.
- **`g2-right-life`:** אין ציורים של חלון או ספר. העצם במילים, או תחנה בלי שרטוט.
- **`g2-vol-direct`:** רק תיבות. אין בקבוקים וכדים.
- **`g2-ser-error`:** אין ישר או לוח עם טעות בכוונה. הסדרה בטקסט.
- **`g2-add20-break`:** כל הקפיצות על ישר באותו גודל, ולכן אין ״קודם עד 10, ואז עוד 5״ בציור אחד.
