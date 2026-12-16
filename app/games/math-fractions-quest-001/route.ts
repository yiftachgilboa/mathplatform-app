const adventure = `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>אי המגדלור · כפל שבר בשלם</title>
<style>
*{box-sizing:border-box}body{margin:0;font:18px Arial,sans-serif;background:#104965;color:#123852;text-align:center}main{max-width:620px;margin:auto;padding-bottom:18px}header{display:flex;align-items:center;justify-content:space-between;padding:12px 5%;color:white}a,button{color:inherit;text-decoration:none;font:bold 19px Arial;border:none;border-radius:16px;cursor:pointer;padding:13px 18px;background:#d8f1f6;box-shadow:0 4px #add3dc;touch-action:manipulation}a{padding:5px 12px;background:#ffffff20;box-shadow:none}svg{display:block;width:100%;max-height:35svh}section{margin:-10px 4% 0;background:#fffaf0;border-radius:26px;padding:18px 5% 24px;position:relative;box-shadow:0 7px #082e48}h2{font-size:23px;margin:0;color:#116d75}p{line-height:1.45;margin:12px 0 18px}nav{display:flex;gap:9px}nav button{flex:1;padding:15px 0;font-size:23px}button:disabled{background:#e7e4de;color:#858585;box-shadow:none}button.good{background:#89e3b3;color:#104536}#help{background:none;box-shadow:none;color:#13677a;font-size:17px;padding-bottom:0}#next{background:#ffca5d;box-shadow:0 4px #de9245;margin-top:14px}aside{margin-top:12px;line-height:1.45;font-size:17px}bdi{font-weight:bold;display:block;font-size:21px}#boat{transition:transform 1s}#sail{animation:float 3s infinite ease-in-out}#beam{opacity:0}body.win #beam{animation:shine 2s infinite alternate} @keyframes shine{from{opacity:.45}to{opacity:1}}@keyframes float{50%{transform:translateY(-5px) rotate(3deg)}}@media(max-height:650px){svg{max-height:26svh}section{padding-top:10px}p{margin:8px 0}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}body.win #beam{opacity:1}}
.frac{display:inline-grid;text-align:center;vertical-align:middle;line-height:1.05;font-size:.9em;min-width:1em}.frac span:first-child{border-bottom:2px solid}.num{white-space:nowrap;display:inline-block;direction:ltr;unicode-bidi:isolate;font-weight:bold}header strong{font-size:16px;max-width:55%}bdi{margin-top:12px;direction:ltr;line-height:2.2}
</style>
<main><header><a href="/games" aria-label="יציאה">→</a><strong>אי המגדלור · כפל שבר בשלם</strong><span id="count"></span></header>
<svg viewBox="0 0 400 215" role="img" aria-label="סירת מפרש בדרך למגדלור">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7569ae"/><stop offset="1" stop-color="#ffb398"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#57cfce"/><stop offset="1" stop-color="#104965"/></linearGradient>
<g id="tree"><path fill="#154967" d="M0 0l-11 2 9-19h-6l9-22 9 22H5l8 17Z"/><path fill="#248081" d="M0 0l-11 2 9-19h-6l9-22Z"/></g></defs>
<rect width="400" height="128" rx="20" fill="url(#sky)"/><circle cx="104" cy="79" r="36" fill="#ffe39c"/>
<path fill="#ffd5bd" d="M0 65l90-6 81 6M190 36l75-6 34 6"/>
<path fill="#806594" d="M0 80l43-26 54 58 55-36 30 12 54-38 77 72H0"/><path fill="#b982a0" d="M43 54l-9 49 63 9M236 50l-13 60 90 12"/>
<path fill="#305879" d="M0 87l55 19 38-12 60 22 62-19 27 8 46-33 112 36v27H0"/>
<path fill="url(#sea)" d="M0 116h400v99H0z"/><path fill="#ffdda0" d="M61 120h85l-55 5 42 3-57 4 37 4-21 3z"/>
<path fill="#174260" d="M244 137l44-38 60-13 52 17v34Z"/><path fill="#32837f" d="M244 137l44-38 60-13-48 28Z"/><path fill="#92bf82" d="M288 99l60-13 52 17-100 11Z"/>
<use href="#tree" x="378" y="99"/><use href="#tree" x="290" y="101"/><use href="#tree" x="392" y="104"/>
<path fill="#fff4dc" d="M312 97l9-64h18l9 64Z"/><path fill="#f25d49" d="M319 49h22l2 17h-27ZM314 80h32l2 17h-36Z"/><path fill="#663e6555" d="M330 33h9l9 64h-18Z"/>
<path fill="#173953" d="M316 39V20l14-12 14 12v19ZM325 97V85a5 5 0 0110 0v12Z"/><path fill="#e95f49" d="M311 21l19-15 19 15Z"/><rect x="320" y="23" width="20" height="12" fill="#ffbd72"/><path id="beam" fill="#fff8ab" d="M340 23L0 0v116l340-81Z"/>
<path stroke="#fff" opacity=".55" stroke-width="2" d="M16 145h37m100-14h47m18 59h58m47-37h62M70 198h41M11 176h16"/>
<path d="M39 180Q165 185 324 145" stroke="#afefea" stroke-width="3" stroke-dasharray="3 8" fill="none"/>
<g id="boat"><g id="sail"><path fill="#532e49" d="M-26-14h54L15 0h-29Z"/><path fill="#ff8451" d="M-26-14h54l-6 6h-43Z"/><path stroke="#522f49" stroke-width="3" d="M0-14v-51"/><path fill="#fff6d6" d="M3-58v41h23Z"/><path fill="#ffbc4a" d="M-3-50v33h-20Z"/><path fill="#ff5746" d="M0-65v12l-18-7Z"/></g></g></svg>
<section><h2 id="title"></h2><p id="story"></p><nav dir="ltr"></nav><button id="help">רמז</button><aside aria-live="polite"></aside><button id="next" hidden>ממשיכים בהפלגה ←</button></section></main>
<script src="/sdk/mathplatform-sdk-v1.js"></script><script>
const quests=[
['יוצאים לים',4,'המגדלור כבה! נפליג לתקן אותו. נעמיס # בקבוקי מים, ובכל בקבוק @ ליטר. כמה ליטרים ניקח למסע?','ליטרים'],
['מפרש קרוע',3,'הרוח קרעה את המפרש. לתיקון נצטרך # רצועות בד באורך @ מטר כל אחת. כמה מטרים של בד נצטרך?','מטרים'],
['מפרץ הדולפינים',6,'דולפין מוביל אותנו בין הסלעים. בכל דקה הוא שוחה @ ק״מ. כמה ק״מ יעבור בתוך # דקות?','ק״מ'],
['מכתב בבקבוק',5,'במכתב כתוב שהמפתח למגדל נמצא בנמל. עד הנמל יש # קטעי שיט שווים. כל קטע באורך @ ק״מ. מה המרחק הכולל בק״מ?','ק״מ'],
['סוחר המפתחות',4,'הסוחר מבקש בתמורה למפתח # שקיות מלח. בכל שקית @ ק״ג. כמה ק״ג מלח ניתן לו?','ק״ג'],
['גשר החבלים',8,'קיבלנו את המפתח! כדי לחצות את הגשר צריך להחליף # חבלים. אורך כל חבל @ מטר. כמה מטרים של חבל דרושים?','מטרים'],
['במעלה המגדל',9,'נותרו # מדרגות עד לחדר האור. גובה כל מדרגה @ מטר. בכמה מטרים נעלה?','מטרים'],
['מדליקים את האור',6,'למנורה יש # מכלים ריקים. כל מכל מכיל @ ליטר שמן כשהוא מלא. כמה ליטרים ימלאו את כל המכלים?','ליטרים']]
const ratios=[[[1,2],[1,4],[1,8]],[[1,3],[2,3],[1,6]],[[1,4],[1,5],[2,5]],[[2,3],[3,4],[3,5]],[[3,8],[5,6],[7,8]],[[2,3],[5,8],[3,5]],[[1,6],[1,5],[1,8]],[[5,8],[7,9],[5,12]]]
function fraction(p,q){return '<span class="frac"><span>'+p+'</span><span>'+q+'</span></span>'}
function number(p,q){
 let w=Math.floor(p/q),r=p%q
 let a=r,b=q
 while(b){let t=a%b;a=b;b=t}
 return '<span class="num">'+(w||'')+(w&&r?' ':'')+(r?fraction(r/a,q/a):'')+'</span>'
}
const $=s=>document.querySelector(s),emit=(e,d)=>window.MathPlatformSDK?.emit(e,d)
const gameId='math-fractions-quest-001'
let i=0,score=0,attempt,solved
function move(k){$('#boat').style.transform='translate('+(39+35*k)+'px,'+(180-.55*k*k)+'px)';$('#count').textContent='⚓ '+k+' / 8'}
function show(){
move(i);attempt=1;solved=false
const [name,n,txt,unit]=quests[i],[a,d]=ratios[i][Math.floor(Math.random()*3)],x=number(a,d),y=a*n
$('#title').textContent=name;$('#story').innerHTML=txt.replace('#',n).replace('@',x)
$('nav').replaceChildren();$('aside').replaceChildren();$('#help').hidden=false;$('#next').hidden=true
const hint=()=>{$('aside').innerHTML='יש '+n+' כמויות שוות. נכפיל את המונה ב־'+n+' ונשאיר את המכנה כמו שהוא.<bdi>'+x+' × '+n+' = '+fraction(a+' × '+n,d)+'</bdi>'}
$('#help').onclick=()=>$('aside').textContent?$('aside').replaceChildren():hint()
const opts=[y,y+a,y-a]
for(let j=2;j;j--){let k=Math.floor(Math.random()*(j+1));[opts[j],opts[k]]=[opts[k],opts[j]]}
for(const z of opts){
const b=document.createElement('button');b.innerHTML=number(z,d);$('nav').append(b)
b.onclick=()=>{
if(solved||b.disabled)return
const correct=z===y
emit('ANSWER',{correct,questionId:[i,a,d,n].join('-'),questionType:'fraction-times-whole',correctAnswer:y+'/'+d,childAnswer:z+'/'+d,attemptNumber:attempt})
if(!correct){attempt++;b.disabled=true;hint();$('aside').prepend('ננסה שוב. ');return}
solved=true;if(attempt===1)score++
b.className='good';document.querySelectorAll('nav button').forEach(t=>t.disabled=true)
move(i+1);$('#help').hidden=true
const remain=y%d,whole=Math.floor(y/d)
const explain=whole?'בכל שלם יש '+d+' חלקים. '+(remain?'נשארו עוד '+remain+' מתוך '+d+' אחרי הוצאת השלמים.':'כל החלקים יוצרים שלמים בדיוק.'):'המכנה נשאר '+d+' כי גודל החלק לא השתנה.'
$('aside').innerHTML='נכון! '+explain+(remain&&number(y,d)!==('<span class="num">'+(whole||'')+(whole?' ':'')+fraction(remain,d)+'</span>')?' נצמצם את השבר על ידי חלוקת המונה והמכנה באותו מספר.':'')+'<bdi>'+x+' × '+n+' = '+fraction(y,d)+(number(y,d).includes(fraction(y,d))?'':' = '+number(y,d))+'</bdi>'+'סה״כ '+number(y,d)+' '+unit
$('#next').hidden=false
if(i===7){document.body.className='win';$('#next').textContent='אל תיבת האוצר'}
}}
}
$('#next').onclick=()=>{
if(!solved)return
solved=false
if(++i<8)return show()
const stars=score===8?3:score>=5?2:1
emit('GAME_OVER',{score:Math.round(score*100/8),maxScore:100,stars,correctAnswers:score,totalQuestions:8})
$('section').innerHTML='<h2>המגדלור שוב מאיר!</h2><p>הספינות מצאו את הדרך הביתה. בתיבה חיכו לכם כוכבי הים!</p><div style="color:#df8522;font-size:44px">'+'★'.repeat(stars)+'</div><p>פתרתם '+score+' מתוך 8 בניסיון הראשון.</p><button onclick="location.reload()">מסע חדש</button> <a style="font-size:16px" href="/games">המשך</a>'
}
emit('GAME_STARTED',{gameId});show()
</script></html>
`

export function GET() {
  return new Response(adventure, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
