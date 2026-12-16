const regressionGuidance=[
  ['תרשים פיזור','כל נקודה מתארת זוג מדידות. הסימן של r נקבע לפי כיוון המגמה, וערך מוחלט 1 מתקבל כשהנקודות יושבות בדיוק על ישר.', ['מגמה עולה: 0<r≤1','מגמה יורדת: −1≤r<0','על ישר יורד אחד: r=−1']],
  ['ישר הרגרסיה','מחשבים שיפוע ומציבים את נקודת הממוצעים למציאת החיתוך.', ['a=r·[[Sᵧ|Sₓ]]','b=ȳ−a·x̄','ŷ=ax+b']],
  ['שינויים בנתונים','הזזה של כל ערכי y מזיזה את הישר. כפל חיובי משנה את השיפוע ואת סטיית התקן של y.', ['y′=y+4 ⇒ b′=b+4','y′=2y ⇒ a′=2a','בשני המקרים r נשאר קבוע']]
];
const regressionFormulas=[
  ['ממוצע וסטיית תקן',['x̄=[[∑xᵢ|n]]','Sₓ=√([[∑(xᵢ−x̄)²|n]])']],
  ['מתאם וישר רגרסיה',['r=[[∑(xᵢ−x̄)(yᵢ−ȳ)|n·Sₓ·Sᵧ]]','a=r·[[Sᵧ|Sₓ]]','b=ȳ−a·x̄','ŷ=ax+b']]
];
const regMeanFormula=regressionFormulas[0][1][0];
const regSdFormula=regressionFormulas[0][1][1];
const [regRFormula,regSlopeFormula,regInterceptFormula,regPredictionFormula]=regressionFormulas[1][1];
const regNumber=value=>String(Number(value.toFixed(5))).replace('-', '−');
const regSum=values=>values.reduce((sum,value)=>sum+value,0);
const regMean=values=>regSum(values)/values.length;
const regSd=values=>Math.sqrt(regMean(values.map(value=>(value-regMean(values))**2)));
function regSigned(value){
  return (value<0?' − ':' + ')+regNumber(Math.abs(value));
}
function regItem(prompt,answer,working,explanation,wrong,hint,pairs=[]){
  return {prompt,answer,working,explanation,wrong,hint,pairs};
}
function regNumeric(prompt,value,working,explanation,hint,pairs){
  const difference=Math.abs(value)*.15+.1;
  return regItem(prompt,regNumber(value),working,explanation,
    [regNumber(value+difference),regNumber(value-difference)],hint,pairs);
}
function regressionExercises(xs,ys,givenR){
  const x=regMean(xs), y=regMean(ys), sx=regSd(xs), sy=regSd(ys);
  const covariance=regMean(xs.map((value,i)=>(value-x)*(ys[i]-y)));
  const r=givenR??covariance/(sx*sy), a=r*sy/sx, b=y-a*x;
  const n=regNumber, line=(slope,intercept)=>'ŷ='+n(slope)+'x'+regSigned(intercept);
  function mean(values,symbol){
    const result=regMean(values);
    return regNumeric('חשבו את הממוצע של '+symbol+'.',result,symbol+'̄='+n(regSum(values))+'/'+values.length+'='+n(result),
      'מחברים את הערכים ומחלקים במספר התצפיות. כל תצפית נספרת פעם אחת, גם כשהערך שלה חוזר.',
      'מחברים את הנתונים בעמודה המתאימה ומחלקים במספר השורות.',
      [[regMeanFormula.replaceAll('x',symbol),symbol+'̄=('+values.map(n).join('+')+')/'+values.length]]);
  }
  function sd(values,symbol){
    const average=regMean(values), result=regSd(values);
    const deviations=values.map(value=>'('+n(value)+'−'+n(average)+')²');
    return regNumeric('חשבו את סטיית התקן של '+symbol+'.',result,'S=√('+n(result**2)+')≈'+n(result),
      'מחסרים את הממוצע מכל ערך, מעלים בריבוע ומחשבים את הממוצע של הריבועים. לבסוף מוציאים שורש.',
      'חשבו קודם את הסטיות מהממוצע. בנוסחה מחלקים במספר התצפיות.',
      [[regSdFormula.replaceAll('x',symbol).replace('ₓ',symbol==='x'?'ₓ':'ᵧ'),'S=√(('+deviations.join('+')+')/'+values.length+')']]);
  }
  const rItem=regNumeric('חשבו את מקדם המתאם r.',r,'r='+n(covariance)+'/('+n(sx)+'·'+n(sy)+')≈'+n(r),
    'מכפילים בכל שורה את הסטייה של x ואת הסטייה של y מהממוצעים. מחברים את המכפלות ומחלקים במספר התצפיות ובמכפלת סטיות התקן.',
    'כל מכפלה במונה משתמשת בשני הערכים מאותה שורה.',
    [[regRFormula,'r=('+xs.map((v,i)=>'('+n(v)+'−'+n(x)+')·('+n(ys[i])+'−'+n(y)+')').join('+')+')/('+xs.length+'·'+n(sx)+'·'+n(sy)+')']]);
  const lineItem=regItem('מצאו את ישר הרגרסיה לניבוי y לפי x.',line(a,b),'a≈'+n(a)+' ; b≈'+n(b)+' ; '+line(a,b),
    'מקדם המתאם ויחס סטיות התקן קובעים את השיפוע. הישר עובר בנקודת הממוצעים, וממנה מקבלים את החיתוך עם ציר y.',
    [line(-a,b),line(a,y)],'הציבו את נקודת הממוצעים לאחר מציאת השיפוע.',
    [[regSlopeFormula,'a='+n(r)+'·('+n(sy)+'/'+n(sx)+')'],[regInterceptFormula,'b='+n(y)+'−('+n(a)+')·'+n(x)]]);
  function predict(input){
    return regNumeric('מהו הערך המנובא עבור x='+n(input)+'?',a*input+b,'ŷ≈'+n(a*input+b),
      'מציבים את הערך הנתון במקום x בישר הרגרסיה. התוצאה היא תחזית ביחידות של y.',
      'השתמשו בשיפוע ובחיתוך שמצאתם.',
      [[regPredictionFormula,'ŷ='+n(a)+'·'+n(input)+regSigned(b)]]);
  }
  function transform(k,c){
    return regItem('לאחר השינוי y′='+n(k)+'y'+regSigned(c)+', מהו ישר הרגרסיה החדש?',line(k*a,k*b+c),line(k*a,k*b+c),
      'מפעילים את אותה פעולה על הערך המנובא כולו. כפל חיובי משאיר את המתאם קבוע, והוספת קבוע אינה משנה את השיפוע.',
      [line(a,k*b+c===b?b+1:b),line(k*a,k*b+c+Math.abs(c)+1)],'הציבו את משוואת הישר במקום y בביטוי של השינוי.',
      [['ŷ′=k(ax+b)+c','ŷ′='+n(k)+'('+n(a)+'x'+regSigned(b)+')'+regSigned(c)]]);
  }
  return {x,y,sx,sy,r,a,b,mean,sd,rItem,lineItem,predict,transform};
}
function regSign(prompt,r,wrong,working,explanation){
  return regItem(prompt,r,working,explanation,wrong,'בדקו את כיוון המגמה ואם כל הנקודות נמצאות על ישר אחד.');
}
function regData(slug,title,intro,xs,ys,rows,givenR){
  const numbers=regressionExercises(xs,ys,givenR);
  return {slug,title,intro,tables:[[xs,ys]],rows:rows(numbers)};
}
const regressionPractice=[
  regData('2026-summer-b','שטח ירוק וזיהום אוויר','בשש ערים נבדק הקשר בין שיעור השטח הירוק (x) לבין מדד זיהום האוויר (y).',
    [5,10,15,15,20,25],[50,40,30,20,30,10],g=>[
      regSign('איזה תיאור מתאים למקדם המתאם?','−1<r<0',['r=−1','0<r<1'],'בשתי ערים x=15, אך ערכי y שונים.','המגמה יורדת, ויש פיזור סביב הישר.'),
      g.mean([5,10,15,15,20,25],'x'),g.mean([50,40,30,20,30,10],'y'),g.lineItem,g.predict(18),
      g.sd([5,10,15,15,20,25],'x'),g.rItem,g.transform(1,4)]),
  regData('2026-summer-a','פרסום והכנסות','הטבלה מציגה הוצאות פרסום (x) והכנסות (y) של חמש חברות, באלפי שקלים.',
    [10,15,20,25,30],[16,17,20,34,68],g=>[
      g.mean([10,15,20,25,30],'x'),g.sd([10,15,20,25,30],'x'),g.rItem,g.lineItem,g.predict(24),g.transform(1.15,0)]),
  regData('2026-winter','טמפרטורה וצריכת מים','בשישה ימים נמדדו הטמפרטורה המרבית (x, במעלות צלזיוס) וצריכת המים של יוסי (y, בליטרים).',
    [20,22,24,26,28,30],[1.6,1.7,2.4,2.7,2.9,3.1],g=>[
      g.mean([20,22,24,26,28,30],'x'),g.sd([20,22,24,26,28,30],'x'),g.rItem,g.lineItem,g.transform(3,0)]),
  regData('2025-summer-b','מרחק ומהירות ריצה','הטבלה מתארת שישה מסלולים. x הוא המרחק בק״מ, ו־y המהירות בקמ״ש. המהירות במסלול של 7 ק״מ שווה למהירות הממוצעת.',
    [2,4.5,6,7,8,8.5],[13,12,12.5,11,9.5,8],g=>[
      g.mean([2,4.5,6,7,8,8.5],'x'),g.sd([2,4.5,6,7,8,8.5],'x'),
      regNumeric('מצאו את המהירות החסרה.',11,'55=5y ⇒ y=11','הממוצע של חמש התצפיות הידועות שווה לערך החסר, כי הוספת ערך ששווה לממוצע משאירה אותו קבוע.','סמנו את המהירות החסרה ב־y והשוו לממוצע.',[['ȳ=[[∑yᵢ|n]]','y=(13+12+12.5+y+9.5+8)/6']]),
      regSign('איזה ערך מתאים למקדם המתאם?','−0.86',['−1','0.95'],'−1<r<0','ככל שהמרחק גדל, המהירות בדרך כלל יורדת. הנקודות אינן על ישר אחד.'),g.lineItem,g.predict(4)],-.86),
  regData('2025-summer-a','שטח ומחיר דירה','בטבלה שטחי חמש דירות (x, במ״ר) ומחיריהן (y, במיליוני שקלים).',
    [82,90,98,112,118],[1,1.8,2.7,3.4,4.6],g=>[
      g.mean([82,90,98,112,118],'x'),g.sd([82,90,98,112,118],'x'),g.rItem,g.lineItem,g.predict(95),
      regItem('מוסיפים סכום קבוע למחיר של כל דירה. מה קורה ל־r ולשיפוע?','שניהם נשארים קבועים.','r′=r ; a′=a','הזזה אנכית משאירה את סטיות התקן, המתאם והשיפוע קבועים. רק החיתוך משתנה.',['שניהם גדלים.','רק השיפוע גדל.'],'מה קורה להפרשים בין מחירי הדירות?')]),
  regData('2025-winter','ימי גשם והכנסות בית מרקחת','במשך חמישה חודשים נמדדו מספר ימי הגשם (x) והכנסות בית מרקחת באלפי שקלים (y).',
    [6,10,20,14,10],[60,72,85,73,65],g=>[
      g.mean([6,10,20,14,10],'x'),g.sd([6,10,20,14,10],'x'),
      regSign('איזה ערך מתאים ל־r?','0.959',['−0.959','1'],'0<r<1','המגמה עולה, אבל לא כל הנקודות יושבות על ישר משותף.'),g.lineItem,g.predict(15),g.transform(1,-10)],.959),
  regData('2024-summer-b','אימוני ספורטאים ושלוש טבלאות','שלוש טבלאות של זוגות נתונים. הטבלה השנייה מתארת תדירות אימון שבועית (x) ושעות אימון שבועיות (y).',
    [4,5,6,7,8],[9,11,19,22,17],g=>[
      regSign('מהם ערכי המתאם האפשריים בטבלאות 1, 2, 3 לפי הסדר?','1 ; 0<r<1 ; −1',['−1 ; 0<r<1 ; 1','1 ; −1 ; 0<r<1'],'בטבלה 1 מתקיים y=2x. בטבלה 3 מתקיים y=51−x.','בטבלה השנייה יש מגמה עולה כללית, עם ירידה בתצפית האחרונה.'),
      g.mean([4,5,6,7,8],'x'),g.mean([9,11,19,22,17],'y'),
      regNumeric('נתון שיפוע 2.7 לישר הרגרסיה של טבלה 2. מצאו את החיתוך b.',-.6,'b=−0.6','מציבים את נקודת הממוצעים ומשאירים את b כנעלם.','הישר עובר בנקודת הממוצעים.',[[regInterceptFormula,'b=15.6−2.7·6']]),
      regNumeric('נתון Sᵧ/Sₓ=3.45 ושיפוע 2.7. חשבו את r.',2.7/3.45,'r=2.7/3.45≈0.78261','מבודדים את מקדם המתאם בנוסחת השיפוע.','השוו בין השיפוע לבין r כפול יחס סטיות התקן.',[[regSlopeFormula,'2.7=r·3.45']])]),
  regData('2024-summer-a','מספר ילדים והוצאות דלק','בארבע משפחות נבדקו מספר הילדים (x) וההוצאה החודשית על דלק בשקלים (y).',
    [0,1,3,4],[1500,1800,2900,3800],g=>[
      regSign('איזו מגמה צפויה בתרשים הפיזור?','מגמה עולה',['מגמה יורדת','כל הנקודות באותו גובה'],'y עולה לאורך הטבלה.','כל משפחה מיוצגת בנקודה אחת, עם מספר הילדים בציר האופקי.'),
      g.mean([0,1,3,4],'x'),g.mean([1500,1800,2900,3800],'y'),g.rItem,g.lineItem,
      regItem('כל ההוצאות עלו ב־6%. מה קרה לסטיית התקן של y ול־r?','סטיית התקן גדלה, המתאם נשאר קבוע.','Sᵧ′=1.06Sᵧ ; r′=r','המרחקים מהממוצע החדש גדלו פי אותו גורם. כפל בקבוע חיובי שומר על המתאם.',['שניהם גדלו.','שניהם נשארו קבועים.'],'כתבו את העלייה כגורם כפל.',[['Sᵧ′=kSᵧ','Sᵧ′=1.06·√835000']])]),
  {slug:'2024-winter',title:'גידול אוכלוסייה ואחוז ילדים',intro:'ב־12 מדינות נמדדו שיעור הגידול השנתי (x) ושיעור הילדים (y), באחוזים. נתון x̄=0.465, Sₓ=0.683, r=0.871 וישר הרגרסיה ŷ=11.3x+16.3.',tables:[],rows:[
    regNumeric('מצאו את ממוצע שיעור הילדים.',21.5545,'ȳ=21.5545','ישר הרגרסיה עובר בנקודת הממוצעים.','הציבו את ממוצע x בישר.',[['ȳ=a·x̄+b','ȳ=11.3·0.465+16.3']]),
    regNumeric('מצאו את סטיית התקן של שיעור הילדים.',11.3*.683/.871,'Sᵧ=(11.3·0.683)/0.871≈8.86096','מכפילים בסטיית התקן של x ומחלקים במקדם המתאם.','כתבו את השיפוע לפי יחס סטיות התקן.',[[regSlopeFormula,'11.3=0.871·(Sᵧ/0.683)']]),
    regNumeric('מה שיעור הילדים המנובא כשאין גידול באוכלוסייה?',16.3,'ŷ=16.3','אפס גידול פירושו x=0, ולכן נותר החיתוך.', 'הציבו אפס בישר.',[[regPredictionFormula,'ŷ=11.3·0+16.3']]),
    regItem('האם במדינה עם x=2 שיעור הילדים בהכרח 38.9%?','לא. זהו ניבוי.','ŷ=38.9','ישר רגרסיה מספק תחזית. ערך בפועל של מדינה מסוימת יכול להיות שונה מהערך שעל הישר.',['כן, בכל מדינה כזאת.','לא, כי התחזית היא 16.3%.'],'הבחינו בין תוצאה מחושבת למדידה בפועל.',[[regPredictionFormula,'ŷ=11.3·2+16.3']])]},
  regData('2023-summer-b','גודל מסך וזמן החלטה','בחנות טאבלטים נבדקו גודל המסך באינצ׳ים (x) והזמן בדקות עד להחלטה על קנייה (y).',
    [9,9,9,9,11,11,11,11],[2,10,10,10,10,10,10,18],g=>[
      g.mean([9,9,9,9,11,11,11,11],'x'),g.mean([2,10,10,10,10,10,10,18],'y'),
      g.sd([9,9,9,9,11,11,11,11],'x'),g.sd([2,10,10,10,10,10,10,18],'y'),
      g.rItem,g.lineItem,g.predict(10),g.transform(.8,0)]),
  regData('2023-summer-a','מנת מזון ומשקל עכברים','הטבלה מציגה משקל מנה יומית (x) ומשקל עכבר (y), בגרמים, בעשר תצפיות.',
    [5,5,4,4,4,3,3,3,2,1],[30,28,24,22,20,16,15,14,13,12],g=>[
      g.sd([5,5,4,4,4,3,3,3,2,1],'x'),
      regSign('איזה ערך מתאים למקדם המתאם?','0.923',['−0.123','1'],'0<r<1','המגמה עולה, אבל למנות זהות נמדדו משקלים שונים.'),g.lineItem,g.transform(1,-2),
      regNumeric('אחרי הפחתת 2 גרמים, מה המשקל המנובא למנה של 3.5 גרם?',g.a*3.5+g.b-2,'ŷ′≈'+regNumber(g.a*3.5+g.b-2),'מציבים את משקל המנה בישר המתוקן, שמוזז מטה בשתי יחידות.','השתמשו בחיתוך החדש.',[[regPredictionFormula,'ŷ′='+regNumber(g.a)+'·3.5'+regSigned(g.b-2)]])],.923),
  {slug:'2023-special',title:'ציוני בגרות והגשה',intro:'בטבלה ציוני בחינה (x) והגשה (y). השיפוע של ישר הרגרסיה הוא 0.5 וב־x=60 הישר מנבא 80.',tables:[[[59,60,60,60,61],[78,81,81,81,'?']]],rows:[
    regressionExercises([59,60,60,60,61],[78,81,81,81,79]).mean([59,60,60,60,61],'x'),
    regItem('מצאו את משוואת ישר הרגרסיה.','ŷ=0.5x+50','b=50','מציבים את הנקודה הנתונה בישר ומבודדים את החיתוך.',['ŷ=0.5x+80','ŷ=0.5x+20'],'הנקודה (60,80) יושבת על הישר.',[[regPredictionFormula,'80=0.5·60+b']]),
    regNumeric('מה היה ציון ההגשה החסר?',79,'400−(78+81+81+81)=79','ממוצע ציוני הבחינה הוא 60, ולכן ממוצע ציוני ההגשה הוא 80 לפי הישר. מכאן מוצאים את הסכום ומשחזרים את הערך החסר.','הישר עובר בנקודת הממוצעים.',[['ȳ=[[∑yᵢ|n]]','80=(78+81+81+81+y)/5']]),
    regItem('במדגם אחר, כל ציוני ההגשה נמצאים בדיוק על ישר רגרסיה בעל שיפוע חיובי. מהו r?','1','r=1','כל הנקודות נמצאות על אותו ישר עולה, ולכן המתאם חיובי מושלם.',['−1','0.5'],'מה אומר הערך 1 על מיקום הנקודות?')]}
];
regressionPractice.find(exam=>exam.slug==='2025-summer-b').tables[0][1][3]='?';
regressionPractice.find(exam=>exam.slug==='2024-summer-b').tables=[
  [[1,2,3,4,5],[2,4,6,8,10]],[[4,5,6,7,8],[9,11,19,22,17]],[[16,17,18,19,20],[35,34,33,32,31]]
];
const regressionExams=regressionPractice.map(exam=>{
  const {slug,title,intro,tables,rows}=exam;
  const year=Number(slug.slice(0,4));
  const name={winter:'חורף','summer-a':'מועד א׳','summer-b':'מועד ב׳',special:'מועד מיוחד'}[slug.slice(5)];
  const alternatives={}, hints=[];
  const sections=rows.map(({prompt,answer,working,explanation,wrong,hint,pairs},i)=>{
    const letter='אבגדהוזחט'[i];
    solutionSteps.set('5:'+slug+':'+letter,pairs);
    alternatives[letter]=wrong;
    hints.push(hint);
    return [letter,prompt,answer,working,explanation];
  });
  return {slug,title,intro,tables,sections,alternatives,hints,year,name,note:'שאלון 471 · שאלה 2 · עיבוד לתרגול'};
});
function regressionTables(tables){
  if(!tables.length)return '';
  return tables.map(([xs,ys],i)=>'<div class="regression-table"><table><caption>'+
    (tables.length>1?'טבלה '+(i+1):'נתוני המדגם')+
    '</caption><tbody>'+[xs,ys].map((row,index)=>'<tr><th scope="row">'+(index?'y':'x')+'</th>'+
    row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>').join('');
}

function regressionScatter(exam){
  if(!exam.random&&!['2026-summer-b','2025-winter','2024-summer-a'].includes(exam.slug))return '';
  const [[xs,ys]]=exam.tables;
  const minX=Math.min(...xs), maxX=Math.max(...xs);
  const minY=Math.min(...ys), maxY=Math.max(...ys);
  const x=value=>44+216*(value-minX)/(maxX-minX);
  const y=value=>128-105*(value-minY)/(maxY-minY);
  const vertical=[...new Set(xs)].map(value=>'<text x="'+x(value)+'" y="150" text-anchor="middle">'+value+'</text>').join('');
  const horizontal=[minY,(minY+maxY)/2,maxY].map(value=>'<text x="30" y="'+(y(value)+3)+'" text-anchor="end">'+value+'</text>').join('');
  return '<figure class="regression-scatter"><svg viewBox="0 0 285 160" role="img" aria-label="תרשים פיזור של הנתונים בטבלה">'+
    '<path d="M36 15V136H271" stroke="#4b6883" fill="none"/>'+vertical+horizontal+
    '<text x="274" y="132">x</text><text x="38" y="13">y</text>'+
    xs.map((value,i)=>'<circle cx="'+x(value)+'" cy="'+y(ys[i])+'" r="3.7" fill="#235b8b"/>').join('')+
    '</svg></figure>';
}
