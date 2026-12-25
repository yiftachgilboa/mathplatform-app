/*
 * המקדש: קירות אבן, עמוד, לפידים, פסל, דגלים, והפתח אל האחו. קובץ המקור, נערך ביד.
 * משותף לחזרה הקצרה (practices/warmup.html) ולמקדש של העולמות (components/worlds/Temple.tsx).
 *   KidodoTemple(LP, seed)  הפסל והטחב נקבעים לפי seed
 *     .temple(L)   { wall, torches } כ-SVG. אחרי שהם בדף: light(), ובכל פריים torches(now)
 *     .doorway(L)  { back, frame }: האחו שבפתח, והמסגרת שסביבו
 *     .daylight(L, k)  הנקודות של האור על הרצפה. k = כמה הפתח פתוח, 0 עד 1
 * L = המידות: { W, H, narrow, short, fy, gy, cl, cw, statue, door, shelf, slab, ft, lt, ts, tx, podW, towerY }
 *   (fy = סוף הקיר, gy = איפה עומדים. tx, podW, towerY = מה שעומד מימין, ושם לא צומח טחב)
 */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.KidodoTemple=make()})(typeof self!=='undefined'?self:this,function(){
'use strict';
return function(LP,SEED){
const $=id=>document.getElementById(id);
const polyM=(P,fill)=>`<polygon points="${P.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"/>`;
const ptsStr=P=>P.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
const hx2=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const rgb2=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=hx2(a),B=hx2(b);return rgb2(A.map((v,i)=>v+(B[i]-v)*t))};
const shade=(c,k)=>k>0?mix(c,'#FFFFFF',k):mix(c,'#000000',-k);
const WALL=['#433F5A','#3D3A52','#3A4058','#47435E','#38364C','#3F4459'];   // purple / grey / blue-grey stone
const MORTAR='#24222F', FLOOR=['#36344A','#3B3850','#33324A'], COL='#4D4A63';
const MOSS=['#4A6B45','#57794A','#3E5B3F','#6A8A52'];
const INK='#F7F3EC';
const GOLD={top:'#FFD95A',a:'#FFC531',b:'#F2B21B',c:'#E9A913',d:'#E08A1E'};   // the podium
/* the statue: an animal of the library turned away from us (no face — the eyes made it look like a sticker), in grey stone with
   strong light and shade so it reads as a carved body */
const STATUE_MAKE=[o=>LP.make.critter({kind:'fox',size:100,...o}),o=>LP.make.critter({kind:'bear',size:100,...o}),o=>LP.make.critter({kind:'rabbit',size:100,...o}),
  o=>LP.make.critter({kind:'monster',size:100,...o}),o=>LP.make.bird({big:true,size:100,...o}),o=>LP.make.hedgehog({size:100,...o})];
const STATUE=(()=>{const R=rng(SEED+7),i=Math.floor(R()*STATUE_MAKE.length),rot=Math.PI+(R()<.5?-1:1)*(.45+R()*.25);
  const cam=LP.camera({a:.3,contrast:1.75}),o=STATUE_MAKE[i]({rot}),l=LP.facets(o,cam),b=LP.bounds(l);
  const lo=shade(MORTAR,.04),hi=mix(MORTAR,INK,.62);
  const grey=h=>{const c=hx2(h),v=(.3*c[0]+.59*c[1]+.11*c[2])/255;return mix(lo,hi,Math.min(1,Math.max(0,Math.pow(v,.8)*1.15-.04)))};
  const svg=l.map(f=>{const g=grey(f.fill);return polyM(f.pts,g)}).join('');return {svg,b}})();
const TORCH=[];   // the flames, moved every frame
function temple(L){
  const {W,H,fy}=L,R=rng(SEED),ch=Math.max(46,Math.min(104,H*.125)),cw=L.cw;
  let s=`<defs><linearGradient id="tdark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${MORTAR}" stop-opacity=".85"/><stop offset=".55" stop-color="${MORTAR}" stop-opacity="0"/></linearGradient>
    <radialGradient id="tglow"><stop offset="0" stop-color="#FF9E42" stop-opacity=".34"/><stop offset=".45" stop-color="#FF9E42" stop-opacity=".1"/><stop offset="1" stop-color="#FF9E42" stop-opacity="0"/></radialGradient></defs>`;
  s+=`<rect width="${W}" height="${H}" fill="${MORTAR}"/>`;
  const edges=[];   // block tops and bottoms: where moss can grow
  for(let y=fy-ch;y>-ch;y-=ch){let x=-R()*ch*1.2;while(x<W){const w=ch*(1.25+R()*1.1);s+=pillow(x,y,w,ch,WALL[Math.floor(R()*WALL.length)],R);
    edges.push({x:x+w*(.2+R()*.6),y:y+ch-3,down:false},{x:x+w*(.2+R()*.6),y:y+3,down:true});x+=w}}
  /* the doorway: a joint as wide as the one between two blocks, in the same mortar and under the same shade */
  {const D=L.door,F=L.shelf,j=6;s+=`<rect x="${(F.x0-j).toFixed(1)}" y="${(F.y0-j).toFixed(1)}" width="${(F.x1-F.x0+2*j).toFixed(1)}" height="${(F.y1-F.y0+2*j).toFixed(1)}" fill="${MORTAR}"/>`;s+=`<rect x="${(D.x0-j).toFixed(1)}" y="${(D.y0-j).toFixed(1)}" width="${(D.x1-D.x0+2*j).toFixed(1)}" height="${(fy-D.y0+j).toFixed(1)}" fill="${MORTAR}"/>`}
  s+=`<rect width="${W}" height="${fy.toFixed(1)}" fill="url(#tdark)"/>`;
  /* the floor: slabs that widen toward us */
  const vx=W/2,vy=fy-H*.9,rows=[.22,.33,.45];let y=fy;
  rows.forEach((f,ri)=>{const h=(H-fy)*f+1,y1=y+h,n=Math.ceil(W/(ch*1.6))+2;
    for(let i=-1;i<=n;i++){const X=t=>vx+((i+t)*ch*1.6-W*.05+ri*ch*.5-vx)*((y-vy)/(fy-vy)),X1=t=>vx+((i+t)*ch*1.6-W*.05+ri*ch*.5-vx)*((y1-vy)/(fy-vy));
      const c=FLOOR[(i+ri+9)%FLOOR.length],a=X(0)+1.5,b=X(1)-1.5,c1=X1(1)-1.5,d=X1(0)+1.5,P=(u,v)=>u.toFixed(1)+','+v.toFixed(1);
      s+=`<polygon points="${P(a,y+1.5)} ${P(b,y+1.5)} ${P(c1,y1-1.5)}" fill="${shade(c,.04)}"/><polygon points="${P(a,y+1.5)} ${P(c1,y1-1.5)} ${P(d,y1-1.5)}" fill="${shade(c,-.05)}"/>`}
    y=y1});
  s+=`<rect x="0" y="${(fy-4).toFixed(1)}" width="${W}" height="6" fill="${shade(WALL[1],-.25)}"/>`;
  /* the column at the left: drums of stone, each with a lit face, a middle and a shadow */
  const P=(a,b)=>a.toFixed(1)+','+b.toFixed(1),cx=L.cl,hw=cw/2,bw=cw*.66,by=fy+cw*.2;
  for(let yy=by,k=0;yy>-cw;k++){const h=cw*(1+((k*37+SEED)%5)*.06),y0=yy-h;
    s+=`<polygon points="${P(cx-hw,y0+2)} ${P(cx-hw*.35,y0+2)} ${P(cx-hw*.35,yy-2)} ${P(cx-hw,yy-2)}" fill="${shade(COL,.1)}"/>`+
      `<polygon points="${P(cx-hw*.35,y0+2)} ${P(cx+hw*.4,y0+2)} ${P(cx+hw*.4,yy-2)} ${P(cx-hw*.35,yy-2)}" fill="${COL}"/>`+
      `<polygon points="${P(cx+hw*.4,y0+2)} ${P(cx+hw,y0+2)} ${P(cx+hw,yy-2)} ${P(cx+hw*.4,yy-2)}" fill="${shade(COL,-.2)}"/>`;yy=y0}
  s+=`<polygon points="${P(cx-bw,by)} ${P(cx+bw,by)} ${P(cx+bw,by+cw*.42)} ${P(cx-bw,by+cw*.42)}" fill="${shade(COL,-.12)}"/><polygon points="${P(cx-bw,by)} ${P(cx+bw,by)} ${P(cx+bw*.92,by-cw*.08)} ${P(cx-bw*.92,by-cw*.08)}" fill="${shade(COL,.16)}"/>`;
  const keep=[[cx-bw-6,-1e9,cx+bw+6,1e9]];   // where moss may not grow: the column, the statue, the door, the tower, the torches
  /* the statue: on wide screens, between the column and the door */
  if(L.statue){const x=L.statue.x,sh=L.statue.h,ph=sh*.34,st=STATUE,sc=sh/st.b.h,pw=Math.max(st.b.w*sc*1.05,sh*.62),py=L.gy-1;   // on the floor in front, as the podium
    s+=`<ellipse cx="${x.toFixed(1)}" cy="${(L.gy+1).toFixed(1)}" rx="${(pw*.9).toFixed(1)}" ry="${(ph*.16).toFixed(1)}" fill="${MORTAR}" opacity=".5"/>`;
    s+=pillow(x-pw/2,py-ph,pw,ph,'#55526A',R,0)+`<polygon points="${P(x-pw/2-3,py-ph)} ${P(x+pw/2+3,py-ph)} ${P(x+pw/2,py-ph-5)} ${P(x-pw/2,py-ph-5)}" fill="#6B687F"/>`;
    s+=`<g transform="translate(${x.toFixed(1)} ${(py-ph-2+sh*.06).toFixed(1)}) scale(${sc.toFixed(4)}) translate(${(-st.b.x-st.b.w/2).toFixed(1)} ${(-st.b.y-st.b.h).toFixed(1)})">${st.svg}</g>`;
    keep.push([x-pw/2-10,py-ph-sh-10,x+pw/2+10,1e9])}
  const D=L.door,F=L.shelf;keep.push([D.x0-14,D.y0-18,D.x1+14,1e9],[F.x0-8,F.y0-18,F.x1+8,F.y1+14],[L.tx-L.podW/2-12,L.towerY,L.tx+L.podW/2+12,1e9]);
  /* the torches: fixed to the two ends of the stone shelf above the door, by an iron ring. Each part has a lit left and a shaded right */
  const ts=L.ts,ty=F.y0-ts*.12,IR=shade(MORTAR,.24),IRD=shade(MORTAR,.06);
  TORCH.length=0;let tg='';
  [F.x0+ts*.5,F.x1-ts*.5].forEach((x,k)=>{
    const two=(q,c,d)=>{const m=q.length/2;return `<polygon points="${ptsStr([...q.slice(0,m),[0,q[m-1][1]],[0,q[0][1]]].map(([a,b])=>[x+a*ts,ty+b*ts]))}" fill="${c}"/><polygon points="${ptsStr([[0,q[0][1]],...q.slice(m).reverse(),[0,q[m-1][1]]].map(([a,b])=>[x+a*ts,ty+b*ts]))}" fill="${d}"/>`};
    const hb=(F.y1-ty)/ts+.2,rg=(F.y0+L.lt*.55-ty)/ts;   // the handle passes in front of the shelf
    tg+=`<circle id="tglow${k}" cx="${x.toFixed(1)}" cy="${(ty-ts*.6).toFixed(1)}" r="${(ts*4.2).toFixed(1)}" fill="url(#tglow)"/>`+
      two([[-.14,.1],[-.09,hb],[.09,hb],[.14,.1]],WOOD[1],WOOD[0])+
      two([[-.24,rg-.11],[-.24,rg+.11],[.24,rg+.11],[.24,rg-.11]],IR,IRD)+
      two([[-.38,-.08],[-.2,.22],[.2,.22],[.38,-.08]],IR,IRD)+
      `<g id="tflame${k}"><polygon points="${P(-.42,0)} ${P(-.3,-.9)} ${P(0,-1.75)} ${P(.32,-.85)} ${P(.42,0)}" fill="#FF9E42"/><polygon points="${P(-.26,0)} ${P(-.16,-.7)} ${P(.04,-1.25)} ${P(.2,-.6)} ${P(.26,0)}" fill="#FFC531"/><polygon points="${P(-.12,0)} ${P(0,-.6)} ${P(.12,0)}" fill="#FFF0B8"/></g>`+
      `<g id="tsparks${k}">${[0,1,2].map(()=>`<polygon points="0,-1 .7,0 0,1 -.7,0" fill="#FFD95A"/>`).join('')}</g>`;
    TORCH.push({x,y:ty-ts*.07,s:ts,k});keep.push([x-ts*.8,ty-ts*2.2,x+ts*.8,F.y1+ts*.4]);
    s+=`<ellipse cx="${x.toFixed(1)}" cy="${(fy+(L.gy-fy)*.6).toFixed(1)}" rx="${(ts*3.4).toFixed(1)}" ry="${(ts*.8).toFixed(1)}" fill="url(#tglow)"/>`});   // warm light on the floor
  /* banners (new art, awaiting approval): cloth in the brand's blue with an orange band and a golden tower of three stones,
     hanging from a wooden rod high on the wall, where there is room at the sides */
  const bnW=Math.max(34,Math.min(ch*.82,W*.07)),bnH=Math.min(H*.34,bnW*2.6),btop=Math.max(100,ch*.35);
  const sides=[[L.cl+L.cw*.66+10,F.x0-10],[F.x1+10,L.tx-L.podW/2-10]];
  if(!L.narrow&&!L.short)sides.forEach(([a,b])=>{if(b-a<bnW+24)return;const x=(a+b)/2;s+=banner(x,btop,bnW,bnH);keep.push([x-bnW*.7,btop-12,x+bnW*.7,btop+bnH+12])});
  /* moss: a few patches on the edges of the wall's blocks, never on what the child looks at — in other places on every entry */
  const MR=rng(SEED+3),m0=ch*.12,free=e=>!keep.some(r=>e.x>r[0]-m0*2.5&&e.x<r[2]+m0*2.5&&e.y>r[1]-m0*2&&e.y<r[3]+m0*2);
  const pick=edges.filter(e=>e.y>H*.12&&e.y<fy-8&&e.x>4&&e.x<W-4&&free(e)).sort(()=>MR()-.5).slice(0,5+Math.floor(MR()*3));
  pick.forEach(e=>{const m=m0,n=6+Math.floor(MR()*5);
    for(let i=0;i<n;i++){const x=e.x+(MR()-.5)*m*4,y=e.y+(MR()-.5)*m*.7,r=m*(.5+MR()*.6),c=MOSS[Math.floor(MR()*MOSS.length)],a=MR()*6;
      s+=`<polygon points="${[0,1,2].map(q=>{const t=a+q*2.1+MR()*.4;return (x+Math.cos(t)*r).toFixed(1)+','+(y+Math.sin(t)*r*.6).toFixed(1)}).join(' ')}" fill="${c}"/>`}
    if(e.down)for(let i=0;i<2+Math.floor(MR()*3);i++){const x=e.x+(MR()-.5)*m*3,l=m*(1.2+MR()*2.2),w=m*.28;
      s+=`<polygon points="${(x-w).toFixed(1)},${e.y.toFixed(1)} ${(x+w).toFixed(1)},${e.y.toFixed(1)} ${(x+(MR()-.5)*w).toFixed(1)},${(e.y+l).toFixed(1)}" fill="${MOSS[i%2?0:2]}"/>`}});
  return {wall:s,torches:tg};
}
/* after both were put in the page */
function light(){TORCH.forEach(t=>{t.fl=$('tflame'+t.k);t.gl=$('tglow'+t.k);t.sp=[...$('tsparks'+t.k).children]})}
function banner(x,y,w,h){const P=(a,b)=>a.toFixed(1)+','+b.toFixed(1),hw=w/2,v=h*.16,c='#176FBE';
  let g=`<polygon points="${P(x-hw,y)} ${P(x,y)} ${P(x,y+h-v*.4)} ${P(x-hw,y+h)}" fill="${mix(c,'#FFFFFF',.08)}"/><polygon points="${P(x,y)} ${P(x+hw,y)} ${P(x+hw,y+h)} ${P(x,y+h-v*.4)}" fill="${shade(c,-.18)}"/>`;
  const by=y+h*.7,bb=h*.07;   // the orange band
  g+=`<polygon points="${P(x-hw,by)} ${P(x,by)} ${P(x,by+bb)} ${P(x-hw,by+bb)}" fill="#FF9E42"/><polygon points="${P(x,by)} ${P(x+hw,by)} ${P(x+hw,by+bb)} ${P(x,by+bb)}" fill="${shade('#FF9E42',-.15)}"/>`;
  const s=w*.2,cy=y+h*.38;[[0,1],[-1,0],[1,0]].forEach(([dx,dy])=>{const bx=x+dx*s*.55,yy=cy-dy*s*.95;   // the golden tower: two stones and one on top
    g+=`<polygon points="${P(bx-s*.5,yy-s*.42)} ${P(bx+s*.5,yy-s*.42)} ${P(bx+s*.5,yy+s*.42)} ${P(bx-s*.5,yy+s*.42)}" fill="${GOLD.a}"/><polygon points="${P(bx-s*.5,yy-s*.42)} ${P(bx+s*.5,yy-s*.42)} ${P(bx+s*.38,yy-s*.25)} ${P(bx-s*.38,yy-s*.25)}" fill="${GOLD.top}"/>`});
  g+=`<rect x="${(x-hw-w*.14).toFixed(1)}" y="${(y-w*.07).toFixed(1)}" width="${(w*1.28).toFixed(1)}" height="${(w*.12).toFixed(1)}" fill="${WOOD[1]}"/>`+
    `<circle cx="${(x-hw-w*.14).toFixed(1)}" cy="${(y-w*.01).toFixed(1)}" r="${(w*.09).toFixed(1)}" fill="${GOLD.b}"/><circle cx="${(x+hw+w*.14).toFixed(1)}" cy="${(y-w*.01).toFixed(1)}" r="${(w*.09).toFixed(1)}" fill="${GOLD.b}"/>`;
  return `<ellipse cx="${(x+4).toFixed(1)}" cy="${(y+h*.55).toFixed(1)}" rx="${(hw*1.15).toFixed(1)}" ry="${(h*.5).toFixed(1)}" fill="${MORTAR}" opacity=".35"/>`+g}
/* a block of stone: a pillow of four faces round a point inside it, lit from the top-left */
function pillow(x,y,w,h,c,R,g=3,mid){const x0=x+g,y0=y+g,x1=x+w-g,y1=y+h-g,px=x0+(x1-x0)*(mid?mid[0]:.35+R()*.3),py=y0+(y1-y0)*(mid?mid[1]:.35+R()*.3),P=(a,b)=>a.toFixed(1)+','+b.toFixed(1);
  return `<polygon points="${P(x0,y0)} ${P(x1,y0)} ${P(px,py)}" fill="${shade(c,.07)}"/><polygon points="${P(x1,y0)} ${P(x1,y1)} ${P(px,py)}" fill="${shade(c,-.06)}"/>`+
    `<polygon points="${P(x1,y1)} ${P(x0,y1)} ${P(px,py)}" fill="${shade(c,-.14)}"/><polygon points="${P(x0,y1)} ${P(x0,y0)} ${P(px,py)}" fill="${shade(c,.02)}"/>`}
function torches(now){
  const T=now/1000;
  TORCH.forEach((t,i)=>{const f=1+.09*Math.sin(T*8.7+i*2)+.06*Math.sin(T*14.3+i*5)+.03*Math.sin(T*23+i),k=Math.sin(T*4.9+i*3)*.12;
    t.fl.setAttribute('transform',`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) scale(${(t.s*.62/Math.sqrt(f)).toFixed(2)} ${(t.s*.62*f).toFixed(2)}) skewX(${(k*30).toFixed(1)})`);
    t.gl.setAttribute('opacity',(.82+.18*Math.sin(T*6.1+i)*Math.sin(T*2.3+i*2)).toFixed(2));
    t.sp.forEach((e,j)=>{const q=(T*.55+j/3+i*.37)%1,x=t.x+Math.sin(q*7+j*2+i)*t.s*.25,y=t.y-t.s*.9-q*t.s*2.2;
      e.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(t.s*.07*(1-q*.6)).toFixed(2)})`);e.setAttribute('opacity',(q<.1?q*10:1-q).toFixed(2))})});
}
const SLAB=shade(mix(WALL[0],WALL[3],.5),.2);
/* the doorway: two wooden posts on stone feet, and over them a stone shelf wider than the door, with the torches on its ends */
const WOOD=['#5a3a1f','#86582f','#ad7a45','#d3a26a'];   // the library's wood
const SHELF=shade(COL,.16);
/* outside the dark temple: the library's happy meadow (the platform games' background) in daylight, and a path that calls to go out.
   Drawn once; the view is the part of the scene with the sun, the trees and the snowy ridge */
const OUT=(()=>{const PA=mix(INK,GOLD.top,.18),c=(k,o,x,y)=>LP.draw(LP.make[k](o),LP.camera({a:.3,ox:x,oy:y}));
  const pl=(q,f)=>`<polygon points="${q}" fill="${f}"/>`;
  return {svg:LP.scenes.meadow({id:'out'})+
    pl('262,622 280,622 250,662 214,662',mix(PA,GOLD.top,.12))+pl('214,662 250,662 330,720 172,720',PA)+pl('280,622 286,622 262,662 250,662',shade(PA,-.14))+pl('250,662 262,662 366,720 330,720',shade(PA,-.1))+
    c('bush',{size:46,seed:3},96,700)+c('bush',{size:38,seed:8},424,694)+c('flower',{size:34,seed:2},142,704)+c('flower',{size:30,seed:5},392,706)+c('flower',{size:26,seed:9},70,676)}})();
/* the part of the scene seen through the opening: as high as the opening, so the sun is never cut, the path in the middle */
function outView(L){const S=L.slab,w=640*(S.x1-S.x0)/(S.y1-S.y0);return [Math.max(0,240-w/2),70,w,640]}
const sillY=L=>L.slab.y1-L.ft*.275;   // the far edge of the sill: the temple's steps go down behind it
function doorway(L){
  const D=L.door,F=L.shelf,ft=L.ft,S=L.slab,V=outView(L),sw=S.x1-S.x0,sh=S.y1-S.y0,pg=(q,c,o='')=>`<polygon points="${ptsStr(q)}" fill="${c}"${o}/>`;
  const rv=ft*.55;   // the thickness of the wall, lit by the day outside
  const back=`<svg x="${S.x0}" y="${S.y0}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" viewBox="${V.join(' ')}" preserveAspectRatio="xMidYMax slice">${OUT.svg}</svg>`+
    /* both sides of the opening, the stone above it and the sill: the day outside lights them, the top is in shade */
    pg([[S.x0,S.y0],[S.x0+rv,S.y0+rv],[S.x0+rv,S.y1-rv*.5],[S.x0,S.y1]],mix(SLAB,'#FFF0B8',.22))+pg([[S.x1,S.y0],[S.x1-rv,S.y0+rv],[S.x1-rv,S.y1-rv*.5],[S.x1,S.y1]],mix(SLAB,'#FFF0B8',.42))+
    pg([[S.x0,S.y0],[S.x1,S.y0],[S.x1-rv,S.y0+rv],[S.x0+rv,S.y0+rv]],shade(SLAB,-.2))+pg([[S.x0+rv,S.y1-rv*.5],[S.x1-rv,S.y1-rv*.5],[S.x1,S.y1],[S.x0,S.y1]],mix(SLAB,'#FFF0B8',.6));
  /* a post: a lit left plane and a shaded right one, the seam leans a little */
  const post=(x,c,d)=>pg([[x,S.y0],[x+ft*.62,S.y0],[x+ft*.42,S.y1],[x,S.y1]],c)+pg([[x+ft*.62,S.y0],[x+ft,S.y0],[x+ft,S.y1],[x+ft*.42,S.y1]],d);
  const fh=ft*1.15,foot=(x,c)=>pg([[x-3,S.y1-fh],[x+ft*.6,S.y1-fh],[x+ft*.5,S.y1],[x-3,S.y1]],c)+pg([[x+ft*.6,S.y1-fh],[x+ft+1,S.y1-fh],[x+ft+1,S.y1],[x+ft*.5,S.y1]],shade(c,-.2))+pg([[x-3,S.y1-fh],[x+ft+1,S.y1-fh],[x+ft-2,S.y1-fh-3],[x,S.y1-fh-3]],mix(c,'#FFFFFF',.25));
  let f=post(D.x0,WOOD[2],WOOD[1])+post(D.x1-ft,WOOD[1],WOOD[0])+foot(D.x0,SHELF)+foot(D.x1-ft,shade(SHELF,-.08));
  /* the shelf: its top catches the light, the front in planes that darken to the right, its shadow on the door */
  const w=F.x1-F.x0,tp=L.lt*.3,c=L.lt*.22,y=F.y0+tp,X=k=>F.x0+w*k;
  f+=pg([[D.x0,F.y1],[D.x1,F.y1],[D.x1,F.y1+L.lt*.3],[D.x0,F.y1+L.lt*.18]],MORTAR,' opacity=".38"');
  f+=pg([[F.x0+c,F.y0],[F.x1-c,F.y0],[F.x1,y],[F.x0,y]],mix(SHELF,'#FFFFFF',.34))+
    pg([[F.x0,y],[X(.36),y],[X(.31),F.y1],[F.x0+c,F.y1]],mix(SHELF,'#FFFFFF',.1))+pg([[X(.36),y],[X(.7),y],[X(.74),F.y1],[X(.31),F.y1]],SHELF)+
    pg([[X(.7),y],[F.x1,y],[F.x1-c,F.y1],[X(.74),F.y1]],shade(SHELF,-.2));
  return {back,frame:f};
}
const daylight=(L,k)=>{const S=L.slab,x=k*(S.x1-S.x0+4),a=S.x0,b=Math.min(S.x1,S.x0+x),h=L.H-S.y1,sp=h*.9;return ptsStr([[a,S.y1],[b,S.y1],[b+sp*k,L.H],[a-sp,L.H]])};
return {temple,light,torches,doorway,daylight,outView,sillY,mix,shade,WALL,MORTAR,COL,INK,GOLD,WOOD,SLAB};
}});
