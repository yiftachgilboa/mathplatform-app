// Each parameter set is constructed to give exact integer quantities and predictions.
const randomGrowthSets=[10,20,30].flatMap(percent=>
  [-1,1].flatMap(direction=>[2,3,4].flatMap(years=>
    [10000,20000,30000].map(initial=>({percent,direction,years,initial})))));
const randomRegressionSets=[10,12,14].flatMap(center=>
  [-3,-2,2,3].flatMap(slope=>[55,65,75].flatMap(mean=>
    [1,2].map(noise=>({center,slope,mean,noise})))));

function randomGrowth({percent,direction,years,initial}){
  const change=direction>0?'גדילה':'דעיכה';
  const numerator=100+direction*percent;
  const q=regNumber(numerator/100);
  const amount=t=>initial*numerator**t/100**t;
  const firstTime=years-1;
  const target=amount(years);
  return {
    title:'גדילה ודעיכה', intro:`בתחילת המדידה היו בתרבית ${initial} תאים. בכל שנה נמדדת ${change} של ${percent}% ביחס לכמות של השנה הקודמת.`,
    rows:[
      regItem('מהי מנת השינוי השנתית?',q,`q=${q}`,
        'מחלקים את האחוז במאה. בגדילה מוסיפים את התוצאה ל־1 ובדעיכה מחסרים אותה מ־1.',
        [regNumber(1-direction*percent/100),regNumber(percent/100)],'מנת השינוי היא הגורם שבו כופלים בכל שנה.',
        [[direction>0?'q=1+[[p|100]]':'q=1−[[p|100]]',`q=1${direction>0?'+':'−'}[[${percent}|100]]`]]),
      regItem(`כמה תאים יהיו אחרי ${firstTime} שנים?`,String(amount(firstTime)),`M(${firstTime})=${amount(firstTime)}`,
        'מציבים את הזמן במעריך. בכל שנה מכפילים את הכמות של השנה הקודמת במנת השינוי.',
        [String(amount(firstTime-1)),String(amount(firstTime+1))],'העלו את מנת השינוי בחזקה ששווה למספר השנים.',
        [['M(t)=M₀qᵗ',`M(${firstTime})=${initial}·${q}^(${firstTime})`]]),
      regItem(`כעבור כמה שנים הכמות תגיע ל־${target} תאים?`,String(years),`t=${years}`,
        'מחלקים בכמות ההתחלתית כדי לבודד את החזקה. מפעילים לוגריתם בשני האגפים ומחלקים בלוגריתם של מנת השינוי.',
        [String(years-1),String(years+1)],'כתבו משוואה שבה מספר השנים נמצא במעריך.',
        [['M(t)=M₀qᵗ',`${target}=${initial}·${q}^t`],
         ['t=[[ln(M(t)/M₀)|ln q]]',`t=[[ln(${target}/${initial})|ln ${q}]]`]])
    ]
  };
}

function randomRegression({center,slope,mean,noise}){
  const offsets=[-2,-1,0,1,2];
  const residuals=[1,-2,2,-2,1];
  // Zero residual sum and zero dot product with offsets preserve the target line.
  const xs=offsets.map(offset=>center+offset);
  const ys=offsets.map((offset,index)=>mean+slope*offset+noise*residuals[index]);
  const exercise=regressionExercises(xs,ys);
  const direction=slope>0;
  return {
    title:'מתאם ורגרסיה',
    intro:'נבדק הקשר בין שטח ירוק בשכונה (x, באחוזים) לבין מדד איכות האוויר (y).',
    tables:[[xs,ys]],
    rows:[
      regSign('איזה תיאור מתאים למקדם המתאם?',direction?'0<r<1':'−1<r<0',
        direction?['r=1','−1<r<0']:['r=−1','0<r<1'],
        'הנקודות מפוזרות סביב קו מגמה '+(direction?'עולה.':'יורד.'),
        'הסימן נקבע לפי כיוון המגמה. מאחר שהנקודות אינן כולן על ישר אחד, הערך המוחלט של המתאם קטן מ־1.'),
      exercise.mean(xs,'x'),exercise.mean(ys,'y'),exercise.lineItem,exercise.predict(center+1),
      {...exercise.rItem,prompt:'חשבו את מקדם המתאם r ועגלו לחמש ספרות אחרי הנקודה.'}
    ]
  };
}

const randomSequenceSets=[10,20,30,40].flatMap(first=>
  [2,3,4].flatMap(rate=>[4,5,6].map(weeks=>({first,rate,weeks}))));

function randomSequence({first,rate,weeks}){
  const last=first*rate**(weeks-1), edges=first+last;
  const total=first*(rate**weeks-1)/(rate-1);
  const ratio=rate**3;
  return {
    title:'סדרה הנדסית · איסוף בקבוקים',
    intro:`כיתה אספה בקבוקים במשך ${weeks} שבועות. בכל שבוע היא אספה פי q בקבוקים מהשבוע הקודם, כאשר q>0.`,
    rows:[
      regItem(`בשבוע הרביעי אספה הכיתה פי ${ratio} בקבוקים מבשבוע הראשון. מהי מנת הסדרה?`,
        String(rate),`q³=${ratio} ⇒ q=${rate}`,'בין השבוע הראשון לרביעי יש שלושה מעברים. מוציאים שורש שלישי כדי לבודד את המנה.',
        [String(rate+1),String(rate-1)],'ספרו כמה פעמים כופלים במנה בין השבוע הראשון לרביעי.',
        [['a₄=a₁q³',`${ratio}·a₁=a₁q³`]]),
      regItem(`בשבוע הראשון ובשבוע האחרון יחד נאספו ${edges} בקבוקים. כמה נאספו בשבוע הראשון?`,
        String(first),`a₁=[[${edges}|1+${rate}^(${weeks-1})]]=${first}`,'מבטאים את האיבר האחרון באמצעות האיבר הראשון. מוציאים את האיבר הראשון גורם משותף ומחלקים.',
        [String(first+last-first*rate**(weeks-2)),String(edges)],'הסכום הנתון כולל שני שבועות: הראשון והאחרון.',
        [['a₁+aₙ=a₁+a₁qⁿ⁻¹',`${edges}=a₁+a₁·${rate}^(${weeks-1})`]]),
      regItem('כמה בקבוקים נאספו בסך הכול?',String(total),`S=${total}`,
        'משתמשים בנוסחת סכום סדרה הנדסית. מספר האיברים הוא מספר השבועות שבהם התקיים האיסוף.',
        [String(edges),String(total-last)],'הציבו את האיבר הראשון, את המנה ואת מספר השבועות.',
        [['Sₙ=[[a₁(qⁿ−1)|q−1]]',`S=[[${first}(${rate}^(${weeks})−1)|${rate}−1]]`]])
    ]
  };
}

const randomProbabilitySets=[50,60,75,80].flatMap(passFirst=>
  [60,80,90].flatMap(passAfter=>[20,40,50].map(passWithout=>({passFirst,passAfter,passWithout}))));

function randomProbability({passFirst,passAfter,passWithout}){
  const both=passFirst*passAfter, firstOnly=passFirst*(100-passAfter);
  const secondOnly=(100-passFirst)*passWithout, neither=(100-passFirst)*(100-passWithout);
  const one=firstOnly+secondOnly, any=10000-neither;
  const [p,q,r]=[passFirst,passAfter,passWithout].map(n=>n/100);
  const decimal=n=>String(n/10000);
  const fraction=(numerator,denominator)=>{
    let a=numerator,b=denominator;
    while(b)[a,b]=[b,a%b];
    return `[[${numerator/a}|${denominator/a}]]`;
  };
  const group=both/10, other=1000-group;
  return {
    title:'הסתברות · שתי בדיקות איכות',
    intro:`${passFirst}% מהמכשירים עוברים את הבדיקה הראשונה. מביניהם, ${passAfter}% עוברים גם את השנייה. מבין המכשירים שנכשלים בראשונה, ${passWithout}% עוברים את השנייה.`,
    rows:[
      regItem('מה ההסתברות שמכשיר עבר בדיוק בדיקה אחת?',decimal(one),
        `${decimal(firstOnly)}+${decimal(secondOnly)}=${decimal(one)}`,
        'מחברים את שני המסלולים: עבר רק את הראשונה, או עבר רק את השנייה.',
        [decimal(firstOnly),decimal(any)],'בכל מסלול יש הצלחה אחת וכישלון אחד.',
        [[probProduct,`${p}·(1−${q})+(1−${p})·${r}`]]),
      regItem('מה ההסתברות שמכשיר עבר לפחות בדיקה אחת?',decimal(any),`1−${decimal(neither)}=${decimal(any)}`,
        'מחסרים מ־1 את ההסתברות להיכשל בשתי הבדיקות.',
        [decimal(one),decimal(neither===one?firstOnly:neither)],'מה המקרה היחיד שלא נכלל ב״לפחות אחת״?',
        [[probComplement,`1−(1−${p})·(1−${r})`]]),
      regItem('ידוע שמכשיר עבר לפחות בדיקה אחת. מה ההסתברות שהוא עבר את שתיהן?',fraction(both,any),
        `[[${decimal(both)}|${decimal(any)}]]=${fraction(both,any)}`,
        'מי שעבר את שתי הבדיקות שייך לקבוצה שעברה לפחות אחת. מחלקים את הסתברות החיתוך בהסתברות של קבוצת הייחוס.',
        [decimal(both),fraction(firstOnly,any)],'המכנה הוא ההסתברות לאירוע שמופיע אחרי ״ידוע״.',
        [[probConditional,`[[${p}·${q}|${decimal(any)}]]`]]),
      regItem('בקבוצה של 1000 מכשירים שיעור העוברים את שתיהן זהה לשיעור שחושב. כמה מכשירים עברו את שתיהן?',
        String(group),`n=${group}`,'כופלים את גודל הקבוצה בשיעור העוברים שתי בדיקות.',
        [String(passFirst*10),String(firstOnly/10)],'השתמשו בשיעור העוברים את שתיהן מתוך כלל המכשירים.',
        [['n=N·p',`n=1000·${decimal(both)}`]]),
      regItem('בוחרים שני מכשירים מהקבוצה ללא החזרה. מה ההסתברות שבדיוק אחד מהם עבר את שתי הבדיקות?',
        fraction(2*group*other,1000*999),`[[${2*group*other}|999000]]=${fraction(2*group*other,1000*999)}`,
        'מחברים את שני סדרי הבחירה. אחרי הבחירה הראשונה נשארים 999 מכשירים.',
        [fraction(group*other,1000*999),fraction(2*group*other,1000**2)],'חשבו פעם אחת הצלחה ואז כישלון, ופעם אחת כישלון ואז הצלחה.',
        [[probProduct,`[[${group}|1000]]·[[${other}|999]]+[[${other}|1000]]·[[${group}|999]]`]])
    ]
  };
}

const randomNormalSets=[480,500,520,560].flatMap(mean=>
  [20,30,40,50].flatMap(sd=>[2,3,4].map(blocks=>({mean,sd,blocks}))));

function randomNormal({mean,sd,blocks}){
  const reference=mean+2*sd, cutoff=mean+sd;
  const inside=341*blocks, above=159*blocks;
  return {
    title:'התפלגות נורמלית · ציונים וספי קבלה',
    intro:`ציוני הבחינה מתפלגים נורמלית עם ממוצע ${mean}. ציון ${reference} מתאים לציון תקן 2. סף הקבלה למסלול א׳ הוא ${mean}, ולמסלול ב׳ הוא ${cutoff}. השתמשו בטבלת ההתפלגות המעוגלת לשלוש ספרות אחרי הנקודה.`,
    rows:[
      regItem('מהי סטיית התקן?',String(sd),`σ=[[${reference-mean}|2]]=${sd}`,
        'המרחק בין הציון הנתון לממוצע הוא שתי סטיות תקן.',[String(2*sd),String(sd/2)],
        'הציבו את הציון ואת ציון התקן בנוסחת התקנון.',[[normalZ,`2=[[${reference}−${mean}|σ]]`]]),
      regItem('איזה אחוז מהנבחנים הגיעו לסף של מסלול ב׳?', '15.9%','1−0.841=0.159',
        'ציון התקן של הסף הוא 1. הטבלה נותנת את השטח משמאל, ולכן מחסרים אותו מ־1.',
        ['84.1%','34.1%'],'חפשו בטבלה את הערך עבור z=1 והשלימו ל־1.',
        [[normalZ,`z=[[${cutoff}−${mean}|${sd}]]`],[normalRight,'P(X>x)=1−Φ(1)']]),
      regItem('איזה אחוז מהנבחנים הגיעו לסף של מסלול א׳ אך לא לסף של מסלול ב׳?', '34.1%','0.841−0.500=0.341',
        'ציון התקן של הממוצע הוא 0. מחסרים את השטחים המצטברים בשני הספים.',
        ['50%','15.9%'],'חפשו את השטח שבין ציוני התקן 0 ו־1.',
        [[normalBetween,'p=Φ(1)−Φ(0)']]),
      regItem(`לפי הטבלה, כ־${inside} נבחנים נמצאים בין הספים. כמה נבחנים בקירוב הגיעו לסף של מסלול ב׳?`,
        String(above),`N=${1000*blocks} ; n=${above}`,
        'מחלקים את הכמות שבין הספים בשיעור שלה כדי לשחזר את מספר הנבחנים, ואז מחשבים את הכמות מעל הסף הגבוה.',
        [String(inside),String(1000*blocks)],'שני השיעורים מחושבים מתוך כלל הנבחנים.',
        [[normalCount,`${inside}=N·0.341`],[normalCount,`n=${1000*blocks}·0.159`]])
    ]
  };
}

const randomLogSets=[1,2,3].flatMap(shift=>
  [2,3,4,5].flatMap(coefficient=>[2,3,4].map(gap=>({shift,coefficient,gap}))));

function randomLog({shift,coefficient,gap}){
  const exp=n=>n===0?'1':n===1?'e':`e^(${n})`;
  const intercept=exp(shift), peak=exp(shift-1);
  const at=exp(shift+gap-1), slope=-coefficient*gap;
  const height=`${coefficient}${peak==='1'?'':('·'+peak)}`;
  return {
    title:'פונקציות לוגריתמיות · חקירת מכפלה',
    intro:`נתונה הפונקציה f(x)=ax(${shift}−ln x), כאשר a≠0.`,
    rows:[
      regItem('מה תחום ההגדרה?','x>0','ln x ⇒ x>0',
        'הביטוי שבתוך הלוגריתם חייב להיות חיובי. הכפל ב־x אינו משנה את התחום.',
        ['x≥0','x<0'],'בדקו אילו ערכי x אפשר להציב בתוך הלוגריתם.'),
      regItem('מהי נקודת החיתוך עם ציר x?',`(${intercept},0)`,`ln x=${shift} ⇒ x=${intercept}`,
        'הגורמים a ו־x אינם מתאפסים בתחום. לכן מאפסים את הגורם שמכיל את הלוגריתם.',
        [`(${peak},0)`,'(0,0)'],'בודדו את הלוגריתם והעלו את e בחזקה מתאימה.',
        [['f(x)=0',`ax(${shift}−ln x)=0`]]),
      regItem(`שיפוע המשיק ב־x=${at} הוא ${regNumber(slope)}. מהו a?`,String(coefficient),
        `f′(${at})=${regNumber(-gap)}a=${regNumber(slope)} ⇒ a=${coefficient}`,
        'גוזרים לפי כלל המכפלה. גזירת הלוגריתם נותנת איבר השווה למינוס a. מציבים בנגזרת את נקודת ההשקה ומשווים לשיפוע הנתון.',
        [regNumber(-coefficient),String(-slope)],'שיפוע המשיק הוא ערך הנגזרת בנקודת ההשקה.',
        [['(uv)′=u′v+uv′',`f′(x)=a(${shift}−ln x)+ax·(−[[1|x]])`],
         [`f′(x)=a(${shift}−1−ln x)`,`${regNumber(slope)}=a(${shift}−1−ln(${at}))`]]),
      regItem('מהי נקודת הקיצון ומה סוגה?',`מקסימום (${peak},${height})`,
        `ln x=${shift-1} ⇒ x=${peak} ; f(${peak})=${height}`,
        'הנגזרת חיובית לפני נקודת הקיצון ושלילית אחריה. להצבת הגובה משתמשים בפונקציה המקורית.',
        [`מינימום (${peak},${height})`,`מקסימום (${intercept},0)`],'אפסו את הנגזרת ובדקו את הסימן משני צדי הנקודה.',
        [['f′(x)=0',`${coefficient}(${shift}−1−ln x)=0`],
         [`f(x)=${coefficient}x(${shift}−ln x)`,`f(${peak})=${coefficient}·${peak}·(${shift}−${shift-1})`]])
    ]
  };
}

const randomRationalSets=[2,3,4,5].flatMap(root=>
  [2,3,4,5,6].map(offset=>({root,offset})));

function randomRational({root,offset}){
  const pole=2*root, square=pole**2, factor=3*offset;
  const expression=`[[${factor}x²|x²−${square}]]+a`;
  return {
    title:'פונקציית מנה · פרמטר ואסימפטוטות',
    intro:`נתונה הפונקציה f(x)=${expression}. הגרף חוצה את ציר x ב־x=${root}.`,
    rows:[
      regItem('מהו תחום ההגדרה?',`x≠±${pole}`,`x²−${square}≠0`,
        'מוציאים מתחום ההגדרה את שני הערכים שמאפסים את המכנה.',
        [`x≠±${root}`,`x>${pole}`],'אפסו את המכנה.',
        [['v(x)≠0',`x²−${square}≠0`]]),
      regItem('מהו ערכו של a?',String(offset),`0=−${offset}+a ⇒ a=${offset}`,
        'בחיתוך עם ציר x ערך הפונקציה הוא אפס. מציבים את שיעור ה־x הנתון ומבודדים את הפרמטר.',
        [String(-offset).replace('-','−'),String(factor)],'הציבו את נקודת החיתוך בפונקציה.',
        [[`f(x)=${expression}`,`0=[[${factor}·${root}²|${root}²−${square}]]+a`]]),
      regItem('מהי נקודת החיתוך עם ציר y?',`(0,${offset})`,`f(0)=${offset}`,
        'בהצבת אפס המונה מתאפס והמכנה שונה מאפס, ולכן נשאר הקבוע.',
        ['(0,0)',`(0,${factor})`],'הציבו x=0.',
        [[`f(x)=[[${factor}x²|x²−${square}]]+${offset}`,`f(0)=[[${factor}·0²|0²−${square}]]+${offset}`]]),
      regItem('מהן האסימפטוטות המקבילות לצירים?',`x=±${pole}, y=${factor+offset}`,
        `y=${factor}+${offset}=${factor+offset}`,
        'המונה אינו מתאפס באפסי המכנה, ולכן יש שתי אסימפטוטות אנכיות. באינסוף המנה שואפת ליחס המקדמים המובילים, ומוסיפים את הקבוע.',
        [`x=±${pole}, y=${offset}`,`x=±${root}, y=${factor+offset}`],
        'הפרידו בין אפסי המכנה לבין הגבול של הפונקציה.',
        [['f(x)→L ⇒ y=L',`f(x)=[[${factor}|1−${square}/x²]]+${offset} → ${factor}+${offset}`]])
    ]
  };
}

const randomExponentialSets=[2,4,6,8].flatMap(rate=>
  [1,2,3,4,5].map(peak=>({rate,peak})));

function randomExponential({rate,peak}){
  const height=rate/2, parameter=rate*peak+height, slope=2*rate*peak;
  const expression=`(a−${rate}x)e^(2x)`;
  return {
    title:'פונקציה מעריכית · שיפוע משיק וקיצון',
    intro:`נתונה הפונקציה f(x)=${expression}. שיפוע המשיק לגרף בנקודה שבה x=0 הוא ${slope}.`,
    rows:[
      regItem('מהו ערכו של a?',String(parameter),`2a−${rate}=${slope} ⇒ a=${parameter}`,
        'גוזרים לפי כלל המכפלה וכלל השרשרת. ערך הנגזרת באפס שווה לשיפוע הנתון.',
        [String(rate*peak),String(parameter+rate)],'הציבו x=0 בנגזרת, לא בפונקציה.',
        [['(uv)′=u′v+uv′',`f′(x)=−${rate}e^(2x)+(a−${rate}x)·2e^(2x)`],
         ['m=f′(x₀)',`${slope}=−${rate}e⁰+(a−${rate}·0)·2e⁰`]]),
      regItem('מהו שיעור ה־x של החיתוך עם ציר x?',String(peak+0.5),
        `x=[[${parameter}|${rate}]]=${peak+0.5}`,
        'הגורם המעריכי חיובי לכל x. מחלקים בו ומאפסים את הגורם הליניארי.',
        [String(peak),String(peak+1)],'בדקו איזה משני הגורמים יכול להתאפס.',
        [[`f(x)=${expression}`,`0=(${parameter}−${rate}x)e^(2x)`]]),
      regItem('מהי נקודת הקיצון ומה סוגה?',`מקסימום (${peak},${height}·e^(${2*peak}))`,
        `f′(x)=${2*rate}(${peak}−x)e^(2x) ⇒ x=${peak}`,
        'הנגזרת חיובית לפני הנקודה ושלילית אחריה, ולכן זהו מקסימום. מציבים בפונקציה המקורית כדי למצוא את הגובה.',
        [`מינימום (${peak},${height}·e^(${2*peak}))`,`מקסימום (${peak+0.5},0)`],
        'אפסו את הנגזרת ובדקו את השינוי בסימן.',
        [['f′(x)=0',`0=(2·${parameter}−${rate}−${2*rate}x)e^(2x)`],
         [`f(x)=(${parameter}−${rate}x)e^(2x)`,`f(${peak})=(${parameter}−${rate}·${peak})e^(2·${peak})`]])
    ]
  };
}

const randomVectorSets=[3,6,9,12].flatMap(length=>
  [2,5,7].map(height=>({length,height})));

function randomVector({length,height}){
  const diagonal=5*length/3;
  // Use matching multiples of a 3–4–5 triangle in the horizontal base.
  const width=4*length/3;
  const volume=length*width*height;
  return {
    title:'וקטורים בתיבה',
    intro:`בתיבה ABCDA′B′C′D′ נתון A(0,0,0), B(${length},0,0), D(0,${width},0), A′(0,0,${height}).`,
    shape:'box',points:{},arrows:[['A>C','A>C'],['A>C B>C','A>C B>C'],['A>B A>D A>A′','A>B A>D A>A′']],
    rows:[
      regItem('מהם רכיבי הווקטור מ־A ל־C?',`(${length},${width},0)`,`AC=(${length},0,0)+(0,${width},0)`,
        'בתחתית התיבה הצלעות BC ו־AD שוות ומקבילות באותו כיוון. מחברים את הווקטורים לאורך המסלול מ־A דרך B אל C.',
        [`(${width},${length},0)`,`(${length},${width},${height})`],'חברו את הווקטור מ־A ל־B עם הווקטור מ־B ל־C.',
        [['AC=AB+BC',`AC=(${length},0,0)+(0,${width},0)`]]),
      regItem('מהו אורך האלכסון AC?',String(diagonal),`|AC|=${diagonal}`,
        'אורך וקטור הוא שורש סכום ריבועי הרכיבים שלו.',
        [String(length+width),String(width)],'השתמשו ברכיבים שמצאתם בסעיף הקודם.',
        [['|u|=√(u₁²+u₂²+u₃²)',`|AC|=√(${length}²+${width}²+0²)`]]),
      regItem('מהו נפח התיבה?',String(volume),`V=${volume}`,
        'כופלים את שטח הבסיס בגובה התיבה.',
        [String(volume/2),String(volume*2)],'בסיס התיבה הוא מלבן.',
        [['V=Bh',`V=(${length}·${width})·${height}`]])
    ]
  };
}

const randomRootSets=[1,2,3,4,5].flatMap(start=>
  [2,3,4,5].map(k=>({start,k})));

function randomRoot({start,k}){
  const first=start+(k-1)**2, second=start+(k+1)**2, min=start+k*k;
  const expression=`x−${start}−${2*k}√(x−${start})+${k*k-1}`;
  return {
    title:'חקירת פונקציית שורש',
    intro:`נתונה הפונקציה f(x)=${expression}.`,
    rows:[
      regItem('מהו תחום ההגדרה?',`x≥${start}`,`x−${start}≥0 ⇒ x≥${start}`,
        'הביטוי שבתוך השורש יכול להיות אפס או חיובי.',
        [`x>${start}`,`x≤${start}`],'הציבו את הביטוי שבתוך השורש בתנאי ההגדרה.',
        [['u≥0',`x−${start}≥0`]]),
      regItem('מהן נקודות החיתוך עם ציר x?',`(${first},0), (${second},0)`,
        `u=${k-1} או u=${k+1} ⇒ x=${first} או x=${second}`,
        'מסמנים את השורש ב־u. המשוואה הריבועית הופכת לריבוע מושלם פחות 1. שני הפתרונות אי־שליליים ולכן מתאימים לשורש.',
        [`(${start},0), (${second},0)`,`(${min},0) בלבד`],'סמנו u כשורש ובטאו את x באמצעות u.',
        [['f(x)=0',`0=u²−${2*k}u+${k*k-1}=(u−${k})²−1`],[`x=${start}+u²`,`x=${start}+(${k-1})² או x=${start}+(${k+1})²`]]),
      regItem('מהי נקודת המינימום של הפונקציה?',`(${min},−1)`,
        `√(x−${start})=${k} ⇒ x=${min}`,
        'הנגזרת שלילית לפני הנקודה וחיובית אחריה. הצבה בפונקציה נותנת גובה מינוס 1.',
        [`(${first},0)`,`(${min},1)`],'גזרו בתחום הפתוח ואפסו את הנגזרת.',
        [[rootDerivative,`f′(x)=1−[[${2*k}|2√(x−${start})]]`],
         [`f(x)=${expression}`,`f(${min})=${min}−${start}−${2*k}·${k}+${k*k-1}`]])
    ]
  };
}

const randomGeometrySets=[2,3,4,5,6].flatMap(scale=>
  [1,2,3,4].map(shift=>({scale,shift})));

function randomGeometry({scale,shift}){
  const w=3*scale,h=4*scale,end=shift+w,area=w*h/2;
  return {
    title:'משולש ישר זווית במערכת צירים',
    intro:`נתונות הנקודות A(${shift},0), B(${end},0), C(${end},${h}).`,
    points:{A:[shift,0],B:[end,0],C:[end,h]},paths:['ABCA'],
    rows:[
      regItem('מהו אורך AC?',String(5*scale),`AC=${5*scale}`,
        'הצלעות AB ו־BC מאונכות. משתמשים בהפרשים האופקי והאנכי בנוסחת המרחק.',
        [String(w+h),String(h)],'חשבו את ההפרשים בקואורדינטות של A ושל C.',
        [[geometryKeys.D,`AC=√((${end}−${shift})²+(${h}−0)²)`]]),
      regItem('מהו שיפוע AC?','[[4|3]]',`m=[[${h}|${w}]]=[[4|3]]`,
        'מחלקים שינוי אנכי בשינוי אופקי באותו סדר של נקודות.',
        ['[[3|4]]','[[−4|3]]'],'כתבו את הפרש הגבהים במונה.',
        [[geometryKeys.M,`m=[[${h}−0|${end}−${shift}]]`]]),
      regItem('מהו שטח המשולש ABC?',String(area),`S=${area}`,
        'הבסיס AB אופקי והגובה BC אנכי, ולכן הם הבסיס והגובה המתאימים.',
        [String(area*2),String(area/2)],'אל תשכחו לחלק את מכפלת הניצבים בשתיים.',
        [[geometryKeys.A,`S=[[${w}·${h}|2]]`]])
    ]
  };
}

const randomCircleSets=[2,3,4,5,6].flatMap(radius=>
  [1,2,3,4].map(center=>({radius,center})));

function randomCircle({radius,center}){
  const right=center+radius, left=center-radius, height=radius+1;
  return {
    title:'מעגל · קוטר ומשיק',
    intro:`הקטע AB הוא קוטר במעגל. נתון A(${regNumber(left)},${height}), B(${right},${height}).`,
    points:{M:[center,height],A:[left,height],B:[right,height]},
    radius,paths:['AB'],
    rows:[
      regItem('מהם שיעורי מרכז המעגל M?',`(${center},${height})`,`M=(${center},${height})`,
        'מרכז המעגל הוא אמצע הקוטר. ממוצעים את שיעורי הקצוות.',
        [`(${right},${height})`,`(0,${height})`],'השתמשו בנוסחת אמצע קטע.',
        [[geometryKeys.C,`M=([[${regNumber(left)}+${right}|2]],[[${height}+${height}|2]])`]]),
      regItem('מהי משוואת המעגל?',`(x−${center})²+(y−${height})²=${radius**2}`,
        `r=[[${right}−(${regNumber(left)})|2]]=${radius}`,
        'הרדיוס שווה למחצית הקוטר. מציבים את המרכז ואת ריבוע הרדיוס.',
        [`(x+${center})²+(y+${height})²=${radius**2}`,`(x−${center})²+(y−${height})²=${radius}`],
        'חשבו את אורך הקוטר ואז חלקו בשתיים.',
        [[circleEquation,`(x−${center})²+(y−${height})²=(${radius})²`]]),
      regItem('מהי משוואת המשיק בנקודה B?',`x=${right}`,`m_MB=0`,
        'הרדיוס MB אופקי. המשיק מאונך לרדיוס ולכן אנכי, ושיעור ה־x שלו קבוע ושווה לזה של B.',
        [`y=${height}`,`x=${center}`],'המשיק מאונך לרדיוס בנקודת ההשקה.',
        [['x=x_B',`x=${right}`]])
    ]
  };
}

const randomOptimizationSets=[20,24,28,32,36,40,44,48].map(perimeter=>({perimeter}));

function randomOptimization({perimeter}){
  const half=perimeter/2, side=half/2;
  return {
    title:'שטח מקסימלי של מלבן',
    intro:`מקיפים חלקת גינה מלבנית בגדר שאורכה ${perimeter} מטרים. אורך אחת הצלעות הוא x מטרים.`,
    rows:[
      regItem('מה אורך הצלע הסמוכה?',`${half}−x`,`x+y=${half}`,
        'מחלקים את ההיקף בשתיים ומחסרים את הצלע הנתונה.',
        [`${perimeter}−x`,`${half}+x`],'ההיקף כולל פעמיים כל אחת משתי הצלעות.',
        [[optimizationRules.P,`${perimeter}=2(x+y)`]]),
      regItem('מהו שטח המלבן כפונקציה של x?',`x(${half}−x)`,`S(x)=${half}x−x²`,
        'כופלים שתי צלעות סמוכות. נדרש ששני האורכים יהיו חיוביים.',
        [`2x(${half}−x)`,`x(${perimeter}−x)`],'הציבו בביטוי לשטח את הצלע שמצאתם.',
        [[optimizationRules.R,`S(x)=x·(${half}−x), 0<x<${half}`]]),
      regItem('עבור איזה ערך של x מתקבל השטח הגדול ביותר?',String(side),`S′(x)=${half}−2x ⇒ x=${side}`,
        'לפני הערך הזה הנגזרת חיובית ואחריו היא שלילית. לכן זהו מקסימום בתחום.',
        [String(half),String(side/2)],'גזרו את פונקציית השטח ובדקו שינוי סימן.',
        [['S′(x)=0',`${half}−2x=0`]]),
      regItem('מהו השטח הגדול ביותר במטרים רבועים?',String(side**2),`S(${side})=${side**2}`,
        'מציבים את אורך הצלע בפונקציית השטח. במקרה הזה שתי הצלעות שוות.',
        [String(side**2*2),String(side**2/2)],'בדקו מה אורך הצלע השנייה בנקודת הקיצון.',
        [[`S(x)=x(${half}−x)`,`S(${side})=${side}(${half}−${side})`]])
    ]
  };
}

const randomPracticeSets={
  0:{form:'472',source:'קיץ 2026 מועד ב׳ · שאלה 1',sets:randomSequenceSets,generate:randomSequence},
  1:{form:'472',sets:randomVectorSets,generate:randomVector},
  2:{form:'472',source:'חורף 2026 · שאלה 3',sets:randomGrowthSets,generate:randomGrowth},
  3:{form:'472',source:'קיץ 2026 מועד א׳ · שאלה 4',sets:randomExponentialSets,generate:randomExponential},
  4:{form:'472',source:'חורף 2026 · שאלה 5',sets:randomLogSets,generate:randomLog},
  5:{form:'471',source:'קיץ 2026 מועד ב׳ · שאלה 2',sets:randomRegressionSets,generate:randomRegression},
  6:{form:'471',source:'חורף 2026 · שאלה 1',sets:randomNormalSets,generate:randomNormal},
  7:{form:'471',source:'קיץ 2026 מועד ב׳ · שאלה 3',sets:randomProbabilitySets,generate:randomProbability},
  8:{form:'471',source:'קיץ 2026 מועד ב׳ · שאלה 6',sets:randomRationalSets,generate:randomRational},
  9:{form:'471',source:'קיץ 2026 מועד ב׳ · שאלה 7',sets:randomRootSets,generate:randomRoot},
  10:{form:'471',sets:randomGeometrySets,generate:randomGeometry},
  11:{form:'471',sets:randomCircleSets,generate:randomCircle},
  12:{form:'471',sets:randomOptimizationSets,generate:randomOptimization}
};
const lastRandomIndex={};
function randomPractice(topic){
  const {form,source,sets,generate}=randomPracticeSets[topic];
  const previous=lastRandomIndex[topic];
  let index=Math.floor(Math.random()*(sets.length-(previous===undefined?0:1)));
  if(index>=previous)index++;
  lastRandomIndex[topic]=index;
  const {rows,...exam}=generate(sets[index]);
  const alternatives={},hints=[],steps={};
  const sections=rows.map(({prompt,answer,working,explanation,wrong,hint,pairs},i)=>{
    const letter='אבגדהוזחט'[i];
    alternatives[letter]=wrong;
    hints.push(hint);
    steps[letter]=pairs;
    return [letter,prompt,answer,working,explanation];
  });
  return {...exam,slug:'random-'+topic,random:true,sections,alternatives,hints,steps,
    note:'שאלון '+form+(source?' · תרגול עם נתונים חדשים על בסיס '+source:' · תרגיל לתרגול')};
}
