/* The exercises of every key (lesson), one place for all the games that need them: the penalty test (one page per lesson)
 * and the warm-up (a stone from every key already learned). Served as is (not built) — edit here.
 *   KidodoExercises.gen.<key>(i) → { text, ans, opts }  i = 0–2 easier, 3–4 harder (the test's five kicks)
 *   keys: stairs elevator decomp twins reduction descent inversion gluing thief slide jumps elevators
 *   KidodoExercises.hard.<key>() → the hardest exercise of the key (the knowledge check)
 *   KidodoExercises.keyOfTest(page) → the key of a lesson from its test page (penalty.html = stairs, penalty-<key>.html)
 */
(function () {
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const PLUS=(a,b)=>`${a} + ${b}`, MINUS=(a,b)=>`${a} − ${b}`;
// three answers in a row (step 1, 10 or 100), the right one in a random place, none below lo
const row=(ans,step=1,lo=0,hi=1e9)=>{let a=ans-rand(0,2)*step;while(a<lo)a+=step;while(a+2*step>hi&&a-step>=lo)a-=step;return [a,a+step,a+2*step]};   // hi: no ball above it
const pickW=w=>{let r=Math.random();for(const [k,v] of Object.entries(w)){if((r-=v)<0)return +k}return +Object.keys(w).pop()};
const GEN={
  // מדרגות: N + k, k = 1–3; answers up to 11 first, then 10–15, 13–20
  stairs(i){const [amin,amax]=[[3,11],[3,11],[3,11],[10,15],[13,20]][i],k=pickW({1:.15,2:.4,3:.45}),n=rand(Math.max(1,amin-k),amax-k),ans=n+k;
    const lo=Math.min(Math.max(1,ans-rand(0,2)),amax-2);return {text:PLUS(n,k),ans,opts:[lo,lo+1,lo+2]}},   // no ball above the level's top
  // מעלית: small + big (jump to the big one and count on): up to 10, then up to 20
  elevator(i){const k=rand(1,3),big=i<3?rand(Math.max(k+1,4),10-k):rand(8,17),ans=big+k;return {text:PLUS(k,big),ans,opts:row(ans,1,2)}},
  // פירוק: N = a + ?   (N 3–6, then 7–10)
  decomp(i){const N=i<3?rand(3,6):rand(7,10),a=rand(1,N-1),ans=N-a;return {text:`${N} = ${a} + ?`,ans,opts:row(ans,1,1).map(v=>Math.min(v,N))}},
  // השלמה: the twin of 10 — 10 = a + ?   (a 5–9 first, then 1–4)
  twins(i){const a=i<3?rand(5,9):rand(1,4),ans=10-a;return {text:`10 = ${a} + ?`,ans,opts:row(ans,1,1)}},
  // הקטנה: no carrying — 1x + k, 2x + k, then tens + tens, 10x + k (or hundreds + hundreds)
  reduction(i){
    if(i<2){const a=rand(11,17),k=rand(1,19-a);return {text:PLUS(a,k),ans:a+k,opts:row(a+k,1,1)}}
    if(i<3){const a=rand(21,27),k=rand(1,29-a);return {text:PLUS(a,k),ans:a+k,opts:row(a+k,1,1)}}
    if(i<4){const a=rand(1,7)*10,b=rand(1,9-a/10)*10;return {text:PLUS(a,b),ans:a+b,opts:row(a+b,10,10,90)}}
    if(Math.random()<.5){const a=rand(101,107),k=rand(1,109-a);return {text:PLUS(a,k),ans:a+k,opts:row(a+k,1,100)}}
    const a=rand(1,7)*100,b=rand(1,9-a/100)*100;return {text:PLUS(a,b),ans:a+b,opts:row(a+b,100,100,900)}},
  // ירידה: N − k, k = 1–3, no breaking the ten: up to 10, then 11–20
  descent(i){const k=rand(1,3),N=i<3?rand(k+1,10):rand(11+k,20),ans=N-k;return {text:MINUS(N,k),ans,opts:row(ans,1,0)}},
  // היפוך: close numbers (1–4 apart), the small one 5 or more, no crossing the ten: within 10, then 11–19
  inversion(i){const d=rand(1,4),lo=i<3?rand(5,10-d):rand(11,19-d);return {text:MINUS(lo+d,lo),ans:d,opts:row(d,1,1)}},
  // הדבקה: a round number + a single digit — the wrong balls are the real mistakes (side by side; adding the digits)
  gluing(i){
    let a,b;if(i<3){const n=rand(1,9);[a,b]=Math.random()<.5?[10,n]:[n,10]}else if(i<4){const t=rand(2,9)*10,n=rand(1,9);[a,b]=Math.random()<.5?[t,n]:[n,t]}else{const n=rand(1,9);[a,b]=Math.random()<.5?[100,n]:[n,100]}
    const ans=a+b,big=Math.max(a,b),n=Math.min(a,b),side=+(String(big)+n),sum=String(big).split('').reduce((x,c)=>x+ +c,0)+n;
    const opts=[...new Set([ans,side,sum])];while(opts.length<3)opts.push(ans+10*opts.length);
    return {text:PLUS(a,b),ans,opts:opts.sort((x,y)=>x-y)}},
  // גנב: two digits that cross the ten (the big one steals from the other): with 9 or 8 first, then any
  thief(i){let a,b;do{a=i<3?rand(8,9):rand(5,9);b=rand(2,9)}while(a+b<11||a+b>18);const [x,y]=Math.random()<.5?[a,b]:[b,a];return {text:PLUS(x,y),ans:a+b,opts:row(a+b,1,10)}},
  // מגלשה: 11–18 minus a digit that crosses the ten: small slides first, then any
  slide(i){let N,k;do{N=rand(11,18);k=rand(2,9)}while(k<=N-10||N-k<1||(i<3&&k-(N-10)>2));return {text:MINUS(N,k),ans:N-k,opts:row(N-k,1,1)}},
  // קפיצות: a two-digit number + a jump of 3–9 (reduction, then the thief or not, then gluing): no crossing the ten first, then crossing
  jumps(i){let N,k;do{N=rand(11,79);k=rand(3,9)}while(N%10===0||(i<2?N%10+k>=10:N%10+k<10));return {text:PLUS(N,k),ans:N+k,opts:row(N+k,1,1)}},
  // מעליות: two digits + two digits (the big one, the elevator by the tens, then the stairs or the thief): no crossing the ten first, then crossing.
  // A crossing exercise has the real mistake among the answers: the ten the thief made, forgotten (46 + 28 → 64)
  elevators(i){let a,b;do{a=rand(21,68);b=rand(11,39)}while(a%10===0||b%10===0||b>=a||a+b>99||(a+b)%10===0||(i<2?a%10+b%10>=10:a%10+b%10<10));
    const [x,y]=Math.random()<.5?[a,b]:[b,a],ans=a+b;return {text:PLUS(x,y),ans,opts:i<2?row(ans,1,1):tenOff(ans)}},
};
const tenOff=ans=>[ans-10,ans,ans+(Math.random()<.5?1:-1)].sort((x,y)=>x-y);
/* the knowledge check (lesson 0): the hardest exercise of every key (Yiftach 15.12.2026: 9 + 1 is much easier than 4 + 7 —
   the further from consecutive numbers and from 9/10, the bigger the challenge). Still the lesson's own trick, never beyond it */
const pick=a=>a[rand(0,a.length-1)];
const HARD={
  stairs(){const k=3,n=rand(11,17);return {text:PLUS(n,k),ans:n+k,opts:row(n+k,1,1)}},                  // 15 + 3
  elevator(){const k=3,big=rand(11,16);return {text:PLUS(k,big),ans:big+k,opts:row(big+k,1,2)}},         // 3 + 14
  twins(){const a=rand(3,6);return {text:`10 = ${a} + ?`,ans:10-a,opts:row(10-a,1,1)}},                   // 10 = 4 + ?
  reduction(){const r=rand(0,2);
    if(r===0){const a=rand(2,4),b=rand(3,9-a);return {text:PLUS(a*10,b*10),ans:(a+b)*10,opts:row((a+b)*10,10,10,90)}}          // 30 + 50
    if(r===1){const a=rand(2,4),b=rand(3,9-a);return {text:PLUS(a*100,b*100),ans:(a+b)*100,opts:row((a+b)*100,100,100,900)}}  // 300 + 500
    const u=rand(2,3),k=rand(5,9-u),a=rand(1,2)*10+u;return {text:PLUS(a,k),ans:a+k,opts:row(a+k,1,1)}},                     // 23 + 6
  descent(){const k=3,N=rand(14,19);return {text:MINUS(N,k),ans:N-k,opts:row(N-k,1,0)}},                 // 17 − 3
  inversion(){const d=rand(3,4),lo=rand(11,19-d);return {text:MINUS(lo+d,lo),ans:d,opts:row(d,1,1)}},     // 16 − 12
  gluing(){const n=rand(3,8),t=Math.random()<.3?100:rand(3,8)*10,ans=t+n,side=+(String(t)+n),sum=String(t).split('').reduce((x,c)=>x+ +c,0)+n;   // 7 + 40: the digit first
    const opts=[...new Set([ans,side,sum])];while(opts.length<3)opts.push(ans+10*opts.length);return {text:PLUS(n,t),ans,opts:opts.sort((x,y)=>x-y)}},
  thief(){let a,b;do{a=rand(4,8);b=rand(4,8)}while(a+b<11);return {text:PLUS(a,b),ans:a+b,opts:row(a+b,1,10)}},   // 4 + 7, 6 + 8: no 9
  slide(){let N,k;do{N=rand(11,14);k=rand(5,8)}while(k-(N-10)<4);return {text:MINUS(N,k),ans:N-k,opts:row(N-k,1,1)}},   // 12 − 7: a long slide
  jumps(){let N,k;do{N=rand(2,7)*10+rand(3,7);k=rand(6,8)}while(N%10+k<11);return {text:PLUS(N,k),ans:N+k,opts:row(N+k,1,1)}},   // 46 + 7
  elevators(){let a,b;do{a=rand(4,6)*10+rand(5,8);b=rand(2,3)*10+rand(5,8)}while(a+b>99||(a+b)%10===0);return {text:PLUS(b,a),ans:a+b,opts:tenOff(a+b)}},   // 27 + 46
};
/* the games in the rotation (lib/course/games.ts): a game opened with ?key=<key> takes its exercises from here — only the numbers change.
   KidodoExercises.key = that key (null = the game's own exercises). ask(i) → {toks, ans, opts}: toks = the exercise in parts,
   '?' = where the answer goes (no '?' = the answer comes after '='). The same exercise twice in a row is skipped */
// or the page's name: a game that is the main game of a lesson with its exercises is a page of its own, <game>-<key>.html (pop-elevators.html; made by the build)
const urlKey=(()=>{try{const k=new URLSearchParams(location.search).get('key')||(location.pathname.match(/\/(?!penalty-)[a-z0-9]+-([a-z]+)\.html$/)||[])[1];return k&&GEN[k]?k:null}catch(e){return null}})();
let lastText='';
function ask(i,key=urlKey){const g=GEN[key];let e,n=0;do{e=g(Math.max(0,Math.min(4,i)))}while(e.text===lastText&&++n<20);lastText=e.text;
  return {toks:e.text.split(' '),ans:e.ans,opts:e.opts}}
window.KidodoExercises={gen:GEN,hard:HARD,row,key:urlKey,ask,keyOfTest:p=>((String(p||'').match(/penalty-(\w+)\.html/)||[])[1])||(/penalty\.html/.test(p||'')?'stairs':null)};
})();
