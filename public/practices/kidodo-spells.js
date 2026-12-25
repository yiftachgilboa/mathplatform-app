/*
 * הקסמים: החפצים שעפים, המנועים שמזיזים אותם, המגנים, והקסמים של הילד. קובץ המקור, נערך ביד.
 * משותף לקרב הקסמים של הקורס ולקרב המילים (practices/magicduel.html) ולמקדש של העולמות (components/worlds/Temple.tsx).
 *   KidodoSpells(LP, play)       play(שם, …) משמיע צליל
 *     .hero(look, {known, gold}) הקסמים של הילד בצבעי הבגדים שלו. בלי known: השישה של הקורס. gold = אלה שהפכו לזהב
 *     .cast(o, k)                מטיל קסם. k = מאיפה ולאן (ההסבר ליד ENG). הציור על הקנבסים שניתנו ל-FX.mount
 *     .icon(g, id, o, x, y, size) הסמל של קסם של הילד, בתוך ריבוע
 */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.KidodoSpells=make()})(typeof self!=='undefined'?self:this,function(){
'use strict';
return function(LP,play){
const sfx=new Proxy({},{get:(_,name)=>(...a)=>play(name,...a)});
const GOLD='#f2c431';
/* ---------- casting poses (added to the library's) ---------- */
LP.poses.push=t=>({armLen:1.8,armL:1.05,armR:1.05,sideL:.45,sideR:.45,elbowL:.15,elbowR:.15,legL:.3,legR:-.2,kneeL:.35,kneeR:.3,bob:-.015+.006*Math.sin(t*20)});
LP.poses.raise=t=>({armLen:1.8,sideL:2.35+.08*Math.sin(t*12),sideR:2.35-.08*Math.sin(t*12),armL:.1,armR:.1,elbowL:0,elbowR:0,elbowSideL:.15,elbowSideR:.15,bob:.02});
LP.poses.windup=t=>({armL:-.7,armR:-.7,sideL:.5,sideR:.5,elbowL:1.3,elbowR:1.3,kneeL:.5,kneeR:.5,legL:.2,legR:.2,bob:-.035});
// an archer: the bow in the stretched arm in front of the body, the other hand on the string; seen more from the side (POSE_TURN)
LP.poses.bow=t=>({armLen:2,armL:1.5,sideL:-.35,elbowL:.05,elbowSideL:0,armR:1.15,sideR:.3,elbowR:1.2,legL:.3,legR:-.25,kneeL:.2,kneeR:.2,bob:-.01+.004*Math.sin(t*9)});

/* ---------- the child's own spells, in the colours of what the hero wears now ----------
   The first six belong to the course too. The names and the order they are taught in: content/worlds/magic.json */
const COURSE=['magic','blocks','colors','eyes','arc','bubble'], GOLDS=['#ffc531','#ffe08a','#d98e1f'];
/* a spell that was learned again in the temple: the same one, all in gold */
function golden(o){const seen={};let n=0;const c=v=>seen[v]||(seen[v]=GOLDS[n++%3]),it=v=>v&&[v[0],c(v[1])];
  const out={...o};['item','orbit','trail','drop','tip'].forEach(k=>{if(o[k])out[k]=it(o[k])});['color','cloud','bolt'].forEach(k=>{if(o[k])out[k]=c(o[k])});
  if(o.items)out.items=o.items.map(it);if(o.colors)out.colors=o.colors.map(c);return out}
/* known = the ids in the order they are cast (the first one opens the fight). What is not a spell is dropped, and an empty list is the basic spell */
function hero(look,{known=COURSE,gold=[]}={}){
  const c=LP.heroColors(look),shirt=c[0],pants=c[3],top=look.hat&&look.hat.kind&&look.hat.color||GOLD;
  const all={
    magic:{eng:'orb',item:['orb',shirt],orbit:['star',GOLD],trail:['chip',pants]},
    blocks:{eng:'rain',land:'bounce',size:.22,items:[['cube',shirt],['cube',pants],['cube',top]]},
    colors:{eng:'tornado',colors:[shirt,pants],items:[['cube',top],['star',GOLD]]},
    eyes:{eng:'beam',from:'face',color:pants,items:[['chip',shirt],['chip',GOLD]]},
    arc:{eng:'rainbow',colors:[shirt,GOLD,pants,top],tip:['cube',shirt]},
    bubble:{eng:'bubble',color:pants,items:[['cube',shirt]]},
    storm:{eng:'storm',cloud:pants,bolt:GOLD,drop:['star',shirt],dropSize:.12},
    comet:{eng:'orb',item:['star',shirt],size:.62,arc:.75,trail:['flame',shirt],sound:'fire'},
    crystals:{eng:'quake',items:[['spike',shirt],['spike',pants],['spike',top]]},
    flowers:{eng:'volley',size:.21,count:14,items:[['flower',shirt],['flower',pants],['flower',top]],sound:'hearts'},
    paint:{eng:'goo',items:[['drop',shirt],['drop',pants],['drop',top]]},
    cube:{eng:'orb',item:['cube',shirt],size:.5,from:'hand',ch:.06,back:true,arc:.25,trail:['cube',pants]},
  };
  const ids=[...new Set(known)].filter(id=>Object.prototype.hasOwnProperty.call(all,id));if(!ids.length)ids.push('magic');
  return Object.fromEntries(ids.map(id=>[id,gold.includes(id)?golden(all[id]):all[id]]))}

/* the colours of a spell: for the magic in the hands and the pieces of the hit */
const colorsOf=o=>[...new Set([o.item&&o.item[1],o.color,o.cloud,...(o.colors||[]),...(o.items||[]).map(i=>i[1]),o.drop&&o.drop[1],o.orbit&&o.orbit[1],o.trail&&o.trail[1]].filter(Boolean))];

/* ---------- things that fly: small low-poly objects, each drawn once into a picture (16 turns when it rolls) ---------- */
const WOOD='#a86b3c', TURNS=16, TAU=Math.PI*2;
const ringMesh=(m,seed,n,r,top,bottom,z=0,flat=1)=>{const h=new LP.Mesh(m,seed),q=LP.ring(h,n,{r,z,ry:flat});LP.fan(h,h.add([0,0,top]),q);LP.fan(h,h.add([0,0,bottom]),q);h.center=[0,0,z];return h};
const SHAPE={
  orb:m=>[LP.icosphere(1,m,3).scale(47)],
  dome:m=>[LP.icosphere(1,m,5).scale(50)],
  chip:m=>[LP.icosphere(0,m,4).jitter(.22,LP.rng(4)).scale(42)],
  boulder:m=>[LP.icosphere(1,m,6).jitter(.1,LP.rng(6)).scale(47)],
  puff:m=>[LP.icosphere(1,m,8).jitter(.08,LP.rng(8)).scale(48)],
  ball:m=>{const b=LP.icosphere(2,LP.mat.ballWhite,2);b.f.forEach(f=>{if(f[0]<12||f[1]<12||f[2]<12)f[3]=m});return [b.rotZ(.35).scale(48)]},
  star:m=>LP.make.star({size:100,mat:m}).meshes.map(q=>q.move(0,0,-50)),
  cube:m=>{const h=new LP.Mesh(m,7),v=[];for(let i=0;i<8;i++)v.push(h.add([i&1?32:-32,i&2?32:-32,i&4?32:-32]));
    [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach(q=>{const c=[0,1,2].map(k=>q.reduce((s,i)=>s+h.v[v[i]][k],0)/4*1.14),o=h.add(c);q.forEach((i,j)=>h.tri(o,v[i],v[q[(j+1)%4]]))});h.center=[0,0,0];return [h.rotZ(.5)]},
  heart:m=>{const h=new LP.Mesh(m,9),r=[];for(let i=0;i<14;i++){const t=(i+.5)/14*TAU;r.push(h.add([16*Math.sin(t)**3*2.9,0,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*2.9+4]))}
    const a=h.add([0,-22,8]),b=h.add([0,22,8]);r.forEach((q,i)=>{h.tri(a,q,r[(i+1)%14]);h.tri(b,q,r[(i+1)%14])});h.center=[0,0,8];return [h]},
  shard:m=>[ringMesh(m,11,5,26,50,-50,8)],
  leaf:m=>[ringMesh(m,12,6,21,50,-46,0,.3)],
  drop:m=>[ringMesh(m,13,7,27,50,-40,-14)],
  arrow:m=>{const w=LP.dye(WOOD);return [LP.limb([-40,0,0],[28,0,0],2.6,2.6,w,1,5),LP.limb([24,0,0],[50,0,0],9,.5,LP.dye('#8d97a5'),2,4),LP.limb([-50,0,0],[-26,0,0],9,3,m,3,4)]},
  flame:()=>LP.make.flame({size:100,seed:2}).meshes.map(q=>q.move(0,0,-42)),
  shield:m=>[[50,8,m],[38,13,LP.mat.white]].map(([r,y,c],i)=>{const h=new LP.Mesh(c,20+i),q=[];for(let j=0;j<12;j++){const a=j/12*TAU;q.push(h.add([Math.cos(a)*r,-y+4,Math.sin(a)*r]))}const f=h.add([0,-y-3,0]);q.forEach((v,j)=>h.tri(f,v,q[(j+1)%12]));h.center=[0,40,0];return h}).concat(LP.make.star({size:46}).meshes.map(q=>q.move(0,-18,-23))),
  flower:m=>Array.from({length:6},(_,i)=>{const a=i/6*TAU;return LP.icosphere(0,m,30+i).scale(17,9,17).move(Math.cos(a)*30,0,Math.sin(a)*30)}).concat([LP.icosphere(0,LP.dye(GOLD),40).scale(16).move(0,-9,0)]),
  // these stand on the ground (their point is the middle of the base)
  spike:m=>[LP.cone(5,m,7,LP.rng(7),.52).scale(24,20,100)],
  rock:m=>LP.make.rock({size:92,mat:m,seed:4,h:1.15,rot:.5}).meshes,
  tuft:m=>[[-26,-22,58],[-13,-6,86],[0,4,100],[13,14,80],[25,26,52]].map(([x,dx,h],i)=>LP.limb([x,0,0],[x+dx*.6,0,h],9,.8,m,50+i,4)),
};
const ROLLS=new Set(['orb','chip','boulder','ball','cube','puff','star','shield']), BIG=new Set(['orb','dome','boulder','ball','shield','puff','arrow']), LAYERS=new Set(['shield','flower','arrow']);
const pics={};
function pic(kind,c,turn){
  const id=kind+c+turn;if(pics[id])return pics[id];
  const meshes=SHAPE[kind](LP.dye(c));if(turn)meshes.forEach(m=>m.rotY(turn/TURNS*TAU));
  return pics[id]=LP.picture({meshes,ordered:LAYERS.has(kind)},{a:.12,h:kind==='dome'?300:BIG.has(kind)?170:80});
}
/* size = the whole thing in px, ang = clockwise */
function put(g,[kind,c],x,y,size,ang=0){
  if(size<1)return;const roll=ROLLS.has(kind),turn=roll?((Math.round(-ang/TAU*TURNS)%TURNS)+TURNS)%TURNS:0,q=pic(kind,c,turn),k=size/100,[vx,vy,vw,vh]=q.vb;
  if(roll||!ang){g.drawImage(q.canvas,x+vx*k,y+vy*k,vw*k,vh*k);return}
  g.save();g.translate(x,y);g.rotate(ang);g.drawImage(q.canvas,vx*k,vy*k,vw*k,vh*k);g.restore();
}
/* the pictures of a fight are ready before the first spell */
function warm(list){const jobs=[];list.forEach(o=>[o.item,o.orbit,o.trail,...(o.items||[]),o.cloud&&['puff',o.cloud],o.drop,o.tip,o.eng==='rainbow'&&!o.tip&&['star',GOLD],o.eng==='beam'&&['chip',o.color],o.eng==='bubble'&&['dome',o.color]].filter(Boolean)
  .forEach(([k,c])=>{for(let i=0;i<(ROLLS.has(k)?TURNS:1);i++)jobs.push(()=>pic(k,c,i))}));
  // a big part at once, while the place is still empty and nobody moves; the rest between the frames, and never while a spell flies
  return new Promise(res=>{const t0=performance.now();let done=false;const step=()=>{const t=performance.now(),open=t-t0<1400;if(open||!FX.list.length)while(jobs.length&&performance.now()-t<(open?24:4))jobs.pop()();if(!done&&(!open||!jobs.length)){done=true;res()}if(jobs.length)setTimeout(step,open?0:32)};step()})}

const LIFT=.26;   // how high a whirl lifts its target, inside it (× the size of a fighter)
/* ---------- effects: one canvas over the stage, every spell is a function of its own time ---------- */
const FX={list:[],g:null,_b:null,used:false,raf:0,   // back: a second canvas behind the fighters, for the far side of what goes around them
  get back(){this.used=true;return this._b},set back(v){this._b=v},
  add(dur,draw){return new Promise(res=>{this.list.push({t0:performance.now(),dur,draw,res})})},
  mount(cv,cb,size=()=>[innerWidth,innerHeight]){this.g=cv.getContext('2d');this._b=cb.getContext('2d');let dirty=false;const loop=now=>{this.raf=requestAnimationFrame(loop);
      if(!this.list.length&&!dirty)return;   // nothing flies: the two canvases are clean and stay as they are
      const d=Math.min(LP.slow()?1:1.5,devicePixelRatio||1),[w,h]=size(),g=this.g,b=this._b;
      [g,b].forEach((g,i)=>{const c=g.canvas,W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H;c.style.width=w+'px';c.style.height=h+'px'}
        g.setTransform(d,0,0,d,0,0);if(!i||this.used)g.clearRect(0,0,w,h)});
      this.used=false;dirty=this.list.length>0;
      this.list=this.list.filter(e=>{const ms=Math.max(0,now-e.t0);if(ms>=e.dur){e.res();return false}g.save();b.save();e.draw(g,ms/e.dur,ms);g.restore();b.restore();return true})};
    this.raf=requestAnimationFrame(loop);return()=>{cancelAnimationFrame(this.raf);this.list=[]}}};
const clamp=v=>Math.max(0,Math.min(1,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
const fade=p=>Math.min(1,p*6,(1-p)*5);
const seeds=n=>Array.from({length:n},()=>[Math.random(),Math.random(),Math.random()]);
/* a colour's four tones, dark → light: flat faces drawn straight on the canvas (a beam, a rainbow, the wind) */
const tones={}, pal=c=>tones[c]||(tones[c]=LP.dye(c).stops.map(LP.rgb2hex));
function face(g,c,pts){g.fillStyle=c;g.beginPath();pts.forEach(q=>g.lineTo(q[0],q[1]));g.closePath();g.fill()}

/* k = {hand and over = the head of the staff, for whoever holds one (wand), eyes() (where the caster's eyes are now), over (above the caster), foot, mid (the target's chest), top, feet, floor, s (size), dir (+1 → right), move(kind), shake,
        edge (from the chest to the surface that stops the spell: the body, or the shield), shield (its kind, or null)}
   dur = the whole effect, first = when the first piece touches (the target flinches, a shield is already up), hit = when the target flies back (ms; hitShield: when it is a shield that stops it)
   A thing (arrow, ball, stone) stops with its own edge on that surface — stop(k, half its size, y) is where its middle stops — and bounces off. Wind, quake and light are not things. */
const stop=(k,half,y)=>k.mid[0]-k.dir*(k.edge*(k.shield==='flowers'?1:Math.sqrt(Math.max(.1,1-((y-k.mid[1])/(k.edge*1.35))**2)))+half);
const roofY=(k,dx)=>k.mid[1]-(k.shield?k.edge:k.s*.4)*Math.sqrt(Math.max(0,1-(dx/k.edge)**2));   // the surface from above
const HALF={arrow:.5,star:.4,flower:.42,heart:.42,cube:.42};
const halfOf=(it,size)=>size*(HALF[it[0]]||.46);
function rebound(g,k,it,x,y,size,ang,u,out=-k.dir){if(u<=0||u>=1)return;g.globalAlpha=clamp((1-u)*2.5);put(g,it,x+out*k.s*.42*u,y+k.s*(-.75*u+1.5*u*u),size,ang+out*u*5);g.globalAlpha=1}
/* sixteen places over the target, the middle ones first: those land on it, the rest around it */
const OVER=Array.from({length:16},(_,i)=>((i*.618)%1-.5)*1.05).sort((a,b)=>Math.abs(a)-Math.abs(b));
const ENG={
  volley:{dur:1650,first:882,hit:1330,pre:'windup',cast:'push',draw(g,p,k,o,sd,ms){const [x0,y0]=o.from==='foot'?[k.foot[0],k.floor-k.s*.12]:k.hand,n=o.count||16;
    for(let i=0;i<n;i++){const r=sd[i],it=o.items[i%o.items.length],t=(ms/1500*1.7-i*.72/n);if(t<0)continue;
      const big=k.s*(o.size||.15+.1*r[1]),size=big*(o.size?1:.6+.6*Math.min(1,t)),y1=k.mid[1]+(r[0]-.5)*k.s*.36,x1=stop(k,halfOf(it,size),y1),arrow=it[0]==='arrow',ang=arrow?Math.atan2(y1-y0,x1-x0):it[0]==='heart'?Math.sin(t*8+i)*.35:t*7+i;
      if(t<=1)put(g,it,lerp(x0,x1,t),lerp(y0,y1,t)+(arrow?0:Math.sin(t*9+i)*k.s*.13*Math.sin(t*Math.PI)),size,ang);
      else rebound(g,k,it,x1,y1,size,ang,(t-1)*2)}}},

  rain:{dur:1950,first:980,hit:1330,sky:true,pre:'windup',cast:'raise',up:true,sound:'sparkle',draw(g,p,k,o,sd,ms){
    for(let i=0;i<16;i++){const r=sd[i],it=o.items[i%o.items.length],size=k.s*(o.size||.17)*(.8+.4*r[2]),t=ms/1750*2-.12-i*.05;if(t<0)continue;
      const dx=OVER[i]*k.s,on=Math.abs(dx)<k.edge*.95,half=halfOf(it,size),yc=on?roofY(k,dx):k.floor+(r[1]-.5)*16,x=k.mid[0]+dx,xs=x-k.dir*k.s*.7,ys=-size,dir=Math.atan2(yc-ys,x-xs),arrow=it[0]==='arrow';
      const xe=x-(arrow?Math.cos(dir)*half:0),ye=yc-(arrow?Math.sin(dir)*half:half),ang=arrow?dir:it[0]==='shard'?dir+Math.PI/2:t*8+i;
      if(t<=1){const q=t*t;put(g,it,lerp(xs,xe,q),lerp(ys,ye,q),size,ang);continue}
      const u=t-1;if(on||!o.land){rebound(g,k,it,xe,ye,size,ang,u*2,dx<0?-1:1);continue}
      g.globalAlpha=clamp((1-p)*6);
      if(o.land==='stick')put(g,it,xe,ye,size,ang*(arrow?1:0)+Math.sin(u*50)*.12*Math.max(0,1-u*4));
      else put(g,it,xe+k.dir*(r[0]-.2)*k.s*.5*u,ye-Math.abs(Math.sin(u*5.2))*k.s*.24*Math.max(0,1-u),size,8+i+u*6*k.dir);
      g.globalAlpha=1}}},

  orb:{dur:o=>(o.dur||1500)+(o.back?0:380),hit:o=>(o.back?.5*(1-(o.ch||.45))+(o.ch||.45):1)*(o.dur||1500),pre:'raise',cast:'push',up:true,start(k,o){sfx.charge();setTimeout(sfx.whoosh,(o.ch||.45)*(o.dur||1500))},
    draw(g,_,k,o,sd,ms){const fl=o.dur||1500,p=Math.min(1,ms/fl),ch=o.ch||.45,size=k.s*(o.size||.42),y1=k.mid[1],x1=stop(k,halfOf(o.item,size),y1),[x0,y0]=o.from==='foot'?[k.foot[0]+k.dir*k.s*.12,k.floor-size/2]:o.from==='hand'?k.hand:k.over;
      const leg=t=>o.back&&t>.5?[(1-t)*2,-1]:[o.back?t*2:t,1],at=t=>{const [u,w]=leg(clamp(t)),e=o.back?u:Math.pow(u,1.6);return [lerp(x0,x1,e),lerp(y0,y1,e)-w*Math.sin(e*Math.PI)*k.s*(o.arc==null?.35:o.arc)]};
      const t=Math.max(0,(p-ch)/(1-ch)),[x,y]=at(t),[ax,ay]=at(t-.02),[bx,by]=at(t+.02),dir=t>0?Math.atan2(by-ay,bx-ax):Math.atan2(y1-y0,x1-x0),grow=o.from==='foot'?1:ease(clamp(p/Math.max(.12,ch*.8)));
      if(ms>fl){if(k.shield||!o.orbit)rebound(g,k,o.item,x1,y1,size,o.item[0]==='arrow'?dir:13*k.dir,(ms-fl)/380);return}
      if(t>0&&o.trail)for(let i=6;i>0;i--){const u=t-i*.045;if(u<=0)continue;const [tx,ty]=at(u),fire=o.trail[0]==='flame';
        put(g,o.trail,tx+(fire?0:Math.sin(i*2.4+p*9)*size*.22),ty+(fire?0:Math.cos(i*2.4+p*9)*size*.22),size*(fire?1.05-i*.1:.4-i*.045),fire?Math.atan2(-Math.cos(dir),Math.sin(dir))+Math.sin(p*60+i)*.15:p*14+i)}
      put(g,o.item,x,y,size*grow,o.item[0]==='arrow'?dir:p*(o.back?30:13)*k.dir);
      if(o.orbit)for(let i=0;i<5;i++){const a=p*15+i*TAU/5;put(g,o.orbit,x+Math.cos(a)*size*.72*grow,y+Math.sin(a)*size*.72*grow,k.s*.1*grow,a)}}},

  quake:{dur:1600,hit:850,pre:'windup',cast:'jump',start(k){sfx.thud();setTimeout(sfx.quake,250);setTimeout(k.shake,350)},draw(g,p,k,o,sd){const x0=k.foot[0],x1=k.shield?k.mid[0]-k.dir*k.edge:k.feet[0]+k.dir*k.s*.25,y=k.floor,front=clamp((p-.2)*2.2);
    g.globalAlpha=clamp((1-p)*6);const w=t=>k.s*.03*Math.sin(clamp(t)*Math.PI);
    if(front>0){const a=[],b=[];for(let i=0;i<=14;i++){const t=i/14;if(t>front)break;const x=lerp(x0,x1,t),z=(i%2?5:-4);a.push([x,y+z-w(t)-1]);b.unshift([x,y+z+w(t)+1])}if(a.length>1)face(g,'#2f2640',a.concat(b))}
    for(let i=0;i<15;i++){const r=sd[i],t=i/14,q=clamp((front-t)*5);if(!q)continue;const up=ease(q)*(1-ease(clamp((p-.62-t*.12)*4)));
      put(g,o.items[i%o.items.length],lerp(x0,x1,t)+(r[1]-.5)*k.s*.12,y+8+(i%3-1)*6,k.s*(.26+.3*r[0]*(.5+t))*up,(r[2]-.5)*.7)}}},

  beam:{dur:1500,hit:650,pre:'windup',cast:o=>o.from==='face'?'windup':'push',sound:'lamp',draw(g,p,k,o){const src=o.from==='face'?k.eyes():[k.hand],on=ease(clamp((p-.12)*5)),off=1-ease(clamp((p-.8)*5)),c=pal(o.color),n=6,K=src.length>1?.62:1,y1=k.mid[1],x1=stop(k,k.shield?0:-k.edge*.5,y1);
    src.forEach(([x0,y0],j)=>{const a0=Math.atan2(y1-y0,x1-x0)+Math.sin(p*12)*.03,L=Math.hypot(x1-x0,y1-y0)*on,w=k.s*.3*K*on*off;g.save();g.translate(x0,y0);g.rotate(a0);
    // flat faces, fan-shaped: the edge ones dark, the middle one light
    for(let i=0;i<n;i++){const a=(i/n*2-1),b=((i+1)/n*2-1),m=Math.min(i,n-1-i);g.globalAlpha=[.5,.68,.88][m];face(g,c[m+1],[[0,a*k.s*.035*K],[L*(1-.03*(i%2)),a*w],[L*(1-.03*((i+1)%2)),b*w],[0,b*k.s*.035*K]])}
    g.globalAlpha=off;for(let i=0;i<9;i++){const t=(p*2.6+i*.111+j*.05)%1,d=t*L;put(g,o.items[i%o.items.length],d,Math.sin(i*2.1+p*8)*w*.75*t,k.s*(.05+.07*t)*on*K,p*20+i)}
    put(g,['chip',o.color],0,0,k.s*(o.from==='face'?.1:.17)*on*off,p*12);g.restore()});
    // where the light ends, pieces fly off the surface
    if(on===1)for(let i=0;i<8;i++){const u=(p*3+i*.125)%1,a=(i/7-.5)*2.4,d=k.s*.32*u;g.globalAlpha=off*(1-u);put(g,o.items[i%o.items.length],x1-k.dir*(Math.cos(a)*d+k.s*.03),y1+Math.sin(a)*d,k.s*.09*(1-u*.5),p*15+i)}}},

  goo:{dur:1500,first:833,hit:1120,pre:'windup',cast:'push',sound:'goo',draw(g,p,k,o,sd){const [x0,y0]=k.hand,y1=k.mid[1],x1=stop(k,k.s*.09,y1);
    for(let i=0;i<18;i++){const r=sd[i],it=o.items[i%o.items.length],t=p*1.8-i*.04,size=k.s*(.16+.13*r[2]);if(t<0)continue;
      if(t<=1){const y=u=>lerp(y0,y1,u)-Math.sin(u*Math.PI)*k.s*.45,dir=Math.atan2(y(t+.03)-y(t),(x1-x0)*.03);put(g,it,lerp(x0,x1,t)+(r[0]-.5)*k.s*.16,y(t)+(r[1]-.5)*k.s*.16,size,dir-Math.PI/2)}
      else{const u=clamp((t-1)*1.5),a=r[0]*TAU;put(g,it,x1-k.dir*Math.abs(Math.cos(a))*k.s*.45*u,y1+Math.sin(a)*k.s*.3*u+u*u*k.s*.35,size*(1-u),a-Math.PI/2)}}}},

  storm:{dur:1900,hit:950,sky:true,pre:'windup',cast:'raise',up:true,start(){sfx.storm();[600,900,1250].forEach(t=>setTimeout(sfx.bolt,t))},draw(g,p,k,o,sd){const [x,top]=k.top,y=Math.max(k.s*.3,top-k.s*(k.shield?.72:.42)),q=ease(clamp(p*4)),c=pal(o.bolt);g.globalAlpha=clamp((1-p)*7);
    if(p>.22)for(let i=0;i<20;i++){const r=sd[i],t=(p*3.4+r[0])%1,dx=(r[1]-.5)*k.s*1.05;put(g,o.drop,x+dx,lerp(y,k.shield&&Math.abs(dx)<k.edge?roofY(k,dx)-k.s*.04:k.floor,t),k.s*(o.dropSize||.075),o.drop[0]==='leaf'?t*7+i:0)}
    [.3,.47,.65].forEach((t0,n)=>{if(p<t0||p>t0+.07)return;const w=k.s*.055,sx=n%2?-1:1,H=(k.shield?roofY(k,0):roofY(k,0)+k.s*.06)-y,z=[[0,0],[.13,.36],[-.05,.4],[.09,.72],[-.04,.74],[.03,1]].map(([a,b])=>[x+sx*a*k.s+(n-1)*k.s*.16,y+b*H]);
      for(let i=0;i<z.length-1;i++){const [a,b]=[z[i],z[i+1]],w1=w*(1-i*.17),w2=w*(1-(i+1)*.17);face(g,c[3],[[a[0]-w1,a[1]],[a[0],a[1]],[b[0],b[1]],[b[0]-w2,b[1]]]);face(g,c[2],[[a[0],a[1]],[a[0]+w1,a[1]],[b[0]+w2,b[1]],[b[0],b[1]]])}});
    [[-.4,.02,.4],[.42,.05,.36],[-.16,-.1,.52],[.2,-.06,.48],[.02,.07,.5]].forEach(([dx,dy,d],i)=>put(g,['puff',o.cloud],x+dx*k.s*q,y+dy*k.s+Math.sin(p*9+i)*2,d*k.s*q,i*1.3))}},

  bubble:{dur:1900,hit:1400,hitShield:690,pre:'windup',cast:'push',start(k){sfx.bubbles();setTimeout(()=>k.move('float'),600)},draw(g,p,k,o,sd){const sh=k.shield,[x0,y0]=k.hand,y1=k.mid[1],x1=sh?stop(k,k.s*.5,y1):k.mid[0],fly=ease(clamp(p/.35)),up=sh?0:ease(clamp((p-.33)/.4)),pop=sh?.363:.74;
    const x=lerp(x0,x1,fly),y=lerp(y0,y1,fly)-up*k.s*.45,r=lerp(k.s*.1,k.s*(sh?.5:.74),fly);
    if(p<pop){for(let i=0;i<4;i++){const a=p*7+i*TAU/4;put(g,o.items[0],x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72,k.s*.13*fly,Math.sin(a)*.4)}g.globalAlpha=.5;put(g,['dome',o.color],x,y,r*2)}
    else{const u=clamp((p-pop)/.26);if(u<1)for(let i=0;i<16;i++){const a=i*TAU/16,d=r*(1+u*.8);put(g,i%3?['chip',o.color]:o.items[0],x+Math.cos(a)*d,y+Math.sin(a)*d+u*u*k.s*.3,k.s*.13*(1-u),a+u*4)}}}},

  tornado:{dur:2700,hit:2250,hitShield:950,pre:'windup',cast:'push',start(k){sfx.wind();if(!k.shield)setTimeout(sfx.wind,1200);setTimeout(()=>k.move('spin'),820)},draw(g,p,k,o,sd){
    // open ribbons of wind around the target, which turns inside: the far side is drawn behind it, the near side in front and see-through. A shield stops it at its line
    const R=k.shield?Math.max(k.s*.13,Math.min(k.s*.27,Math.abs(stop(k,0,k.mid[1])-k.foot[0])*.24)):k.edge,cx=lerp(k.foot[0],k.shield?stop(k,R*1.5,k.mid[1]):k.feet[0],ease(clamp(p/.35))),y0=k.floor+4,H=k.s*1.3*ease(clamp(p*4)),fi=p*36,A=clamp(((k.shield?.62:1)-p)*6);if(!A)return;
    const at=h=>({x:cx+Math.sin(p*12+h*3.4)*k.s*.05*h,y:y0-h*H,w:R*(.5+h*1.6)}),far=FX.back,n=72,two=!o.ribbon,turns=two?2.4:3.2;
    for(let s=0;s<(two?2:1);s++){const q=[];for(let i=0;i<=n;i++){const h=i/n,c=at(h),a=h*TAU*turns+fi+s*Math.PI;q.push([c.x+Math.cos(a)*c.w,c.y+Math.sin(a)*c.w*.26,Math.sin(a),k.s*(two?.1:.13)*Math.min(1,h*5,(1-h)*5)])}
      for(let i=0;i<n;i++){const a=q[i],b=q[i+1],near=a[2]+b[2]>=0,l=near?g:far,c=pal(o.colors[two?s%o.colors.length:near?0:1]);l.globalAlpha=A*(near?.62:.8);face(l,near?c[2+(i>>1)%2]:c[(i>>1)%2],[[a[0],a[1]-a[3]*.5],[b[0],b[1]-b[3]*.5],[b[0],b[1]+b[3]*.5],[a[0],a[1]+a[3]*.5]])}}
    for(let i=0;i<10;i++){const r=sd[i],h=.12+.85*r[0],c=at(h),a=fi*.8+r[1]*TAU,near=Math.sin(a)>0,l=near?g:far;l.globalAlpha=A*(near?1:.7);put(l,o.items[i%o.items.length],c.x+Math.cos(a)*c.w*1.12,c.y+Math.sin(a)*c.w*.28,k.s*(.1+.06*r[2]),a+i)}}},

  rainbow:{dur:1600,hit:800,pre:'raise',cast:'push',up:true,sound:'sparkle',draw(g,p,k,o){const y1=k.mid[1],x1=stop(k,k.s*.12,y1),near=!k.wand&&Math.abs(x1-k.hand[0])<k.s*.8,[x0,y0]=near?[k.over[0],k.over[1]+k.s*.15]:k.hand,front=ease(clamp(p*2)),tail=ease(clamp((p-.62)*2.8)),B=k.s*.055,n=22,cx=(x0+x1)/2,rx=Math.abs(x1-x0)/2,ry=Math.min(k.s*.85,rx*1.3),nb=o.colors.length;
    const P=(t,j)=>{const a=Math.PI*(1-t),d=(nb/2-j)*B;return [cx+k.dir*Math.cos(a)*(rx+d),lerp(y0,y1,t)-Math.sin(a)*(ry+d)]};
    for(let i=0;i<n;i++){const a=Math.max(tail,i/n),b=Math.min(front,(i+1)/n+.004);if(b<=a)continue;for(let j=0;j<nb;j++)face(g,pal(o.colors[j])[i%2?2:3],[P(a,j),P(b,j),P(b,j+1),P(a,j+1)])}
    if(front<1||p<.62){const [x,y]=P(front,nb/2);put(g,o.tip||['star',GOLD],x,y,k.s*.26,p*10)}}},
};
const val=(v,o)=>typeof v==='function'?v(o):v;
const hitOf=(o,shield)=>{const e=ENG[o.eng];return shield&&e.hitShield||val(e.hit,o)}, firstOf=(o,shield)=>ENG[o.eng].first||hitOf(o,shield);
function cast(o,k){const e=ENG[o.eng],sd=seeds(20),s=o.sound||e.sound;if(s)sfx[s]();if(e.start)e.start(k,o);
  if(e.first)setTimeout(()=>k.move('flinch'),e.first);return FX.add(o.eng==='orb'?val(e.dur,o):e.dur,(g,p,ms)=>e.draw(g,p,k,o,sd,ms))}
/* the magic gathers in the caster's hands before the spell: pieces in its colours fly in and a stone grows from them */
function gather(o,b,eyes,tip){const c=colorsOf(o),sd=seeds(14),up=ENG[o.eng].up&&!o.from;return FX.add(620,(g,p)=>{const e=o.from==='face'&&eyes(),[x,y]=e&&e[0]?[e.reduce((s,q)=>s+q[0],0)/e.length,e[0][1]]:o.from==='foot'?[b.foot[0],b.floor-b.s*.2]:tip()||(up?b.over:[b.x+b.dir*b.s*.34,b.hand[1]]);
  sd.forEach((r,i)=>{const q=(p*1.5+r[0])%1,a=r[1]*TAU+p*4,d=(1-q)*b.s*.55;put(g,['chip',c[i%c.length]],x+Math.cos(a)*d,y+Math.sin(a)*d,b.s*.09*(.4+q)*(p>.85?(1-p)/.15:1),a*2)});
  if(!o.from)put(g,['chip',c[0]],x,y,b.s*.2*ease(p),p*7)})}
/* shields: a dome, a wall of flowers, a ring of crystals */
const SHIELDS=['dome','flowers','ring'], SHIELD_R={dome:.75,flowers:.68,ring:.74};   // how far from the chest each one stops a spell (× the size of a fighter)

function shield(kind,b,dur){const [x,y]=b.mid,s=b.s;sfx.shield();return FX.add(dur,(g,p,ms)=>{const q=ease(clamp(ms/250)),A=clamp((dur-ms)/210);p=ms/1500;
  if(kind==='dome'){g.globalAlpha=A*.5;put(g,['dome','#7fd0ea'],x,y,s*1.5*q)}
  else if(kind==='flowers'){g.globalAlpha=A;const bx=x+b.dir*s*.55;for(let i=0;i<12;i++){const u=clamp(p*9-i*.35);put(g,['flower',['#ee77ab',GOLD,'#a984dd'][i%3]],bx+(i%2?1:-1)*s*.09,b.floor-s*.08-i*s*.1,s*.25*ease(u),p*2*(i%2?1:-1)+i)}}
  else for(let i=0;i<12;i++){const a=p*8+i*TAU/12,front=Math.sin(a)>0;const l=front?g:FX.back;l.globalAlpha=A*(front?1:.7);put(l,['shard',i%3?GOLD:'#f7e08a'],x+Math.cos(a)*s*.66*q,y+Math.sin(a)*s*.2*q+Math.sin(p*8+i)*4,s*.24*q)}})}

/* ---------- the sign of each of the child's spells: what flies in it, standing still. In a square of S px around (x, y) ---------- */
function icon(g,id,o,x,y,S){
  const u=S/100,P=(it,a,b,size,ang)=>put(g,it,x+a*u,y+b*u,size*u,ang),F=(c,q)=>face(g,c,q.map(([a,b])=>[x+a*u,y+b*u])),at=(r,a,cx=0,cy=0)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];
  ({magic(){P(o.item,0,0,64);for(let i=0;i<5;i++)P(o.orbit,...at(39,i*TAU/5-1.2),24,0)},
    blocks(){[[-23,17,46,.2],[24,24,40,1.2],[6,-23,44,.7]].forEach(([a,b,z,r],i)=>P(o.items[i],a,b,z,r))},
    colors(){for(let i=0;i<5;i++){const w=12+i*8,b=36-i*17,c=pal(o.colors[i%2]),d=(i%2?-3:3);F(c[1],[[-w+d,b],[-w*.6+d,b-8],[w*.6+d,b-8],[w+d,b]]);F(c[3],[[-w+d,b],[w+d,b],[w*.6+d,b+8],[-w*.6+d,b+8]])}P(o.items[0],-34,14,24,.4);P(o.items[1],33,6,24)},
    eyes(){const c=pal(o.color);for(let i=-2;i<=2;i++){const a=i*.42-Math.PI/2;F(pal(o.items[1][1])[i%2?2:3],[at(46,a,0,6),at(30,a-.1,0,6),at(30,a+.1,0,6)])}
      F(c[0],[[-46,10],[-20,-16],[20,-16],[46,10],[20,36],[-20,36]]);F('#fff',[[-37,10],[-17,-9],[17,-9],[37,10],[17,29],[-17,29]]);P(['orb',o.color],0,10,38);P(['orb','#33363f'],0,10,17)},
    arc(){const n=9,B=9;for(let j=0;j<o.colors.length;j++)for(let i=0;i<n;i++){const a=-Math.PI+i*Math.PI/n,b=a+Math.PI/n+.01,r=46-j*B;F(pal(o.colors[j])[i%2?2:3],[at(r,a,0,20),at(r,b,0,20),at(r-B,b,0,20),at(r-B,a,0,20)])}P(o.tip,31,24,34,.3)},
    bubble(){P(o.items[0],0,2,40,.3);g.save();g.globalAlpha*=.5;P(['dome',o.color],0,0,92);g.restore();F('#fff',[[-28,-16],[-18,-29],[-10,-30],[-22,-13]])},
    storm(){const c=pal(o.bolt);F(c[3],[[6,-4],[-14,24],[0,24],[-8,48],[20,14],[5,14],[16,-4]]);F(c[2],[[16,-4],[5,14],[20,14],[-8,48],[2,20],[10,-4]]);P(o.drop,-31,27,23);P(o.drop,33,30,23);
      [[-24,-12,42],[25,-12,42],[0,-22,54]].forEach(([a,b,z],i)=>P(['puff',o.cloud],a,b,z,i*1.3))},
    comet(){P(o.trail,-19,19,62,-2.36);P(o.item,14,-13,62,.2)},
    crystals(){[[-24,1,54,-.42],[24,2,58,.42],[0,0,84,0]].forEach(([a,k,h,r])=>P(o.items[k],a,40,h,r))},
    flowers(){[[-23,19,46],[24,21,44],[2,-18,54]].forEach(([a,b,z],i)=>P(o.items[i],a,b,z,i))},
    paint(){const long=[1,.78,.95,.72,1.05,.8];   // a big splash and two small ones: blunt arms of uneven length around a wide middle
      [[2,12,38,0,.3],[-29,-26,19,1,1],[28,-29,16,2,2]].forEach(([a,b,r,k,turn])=>{const c=pal(o.items[k][1]),q=long.flatMap((l,i)=>[[.6,-.5],[l,-.2],[l,.2]].map(([w,d])=>at(r*w,turn+(i+d)*TAU/6,a,b)));q.forEach((v,i)=>F(c[1+(i*2)%3],[[a,b],v,q[(i+1)%q.length]]))});P(o.items[0],-40,22,20,-.9);P(o.items[1],43,2,18,1)},
    cube(){const c=pal(o.trail[1]),n=10,a0=-.35,a1=a0+TAU*.8;for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n)+.01;F(c[i%2?1:2],[at(42,a),at(42,b),at(32,b),at(32,a)])}
      F(c[2],[at(50,a1),at(38,a1+.55),at(23,a1)]);P(o.item,0,0,48,.5)}})[id]()}

return {GOLD,TAU,hero,colorsOf,pic,put,warm,LIFT,FX,clamp,lerp,ease,fade,seeds,face,ENG,val,hitOf,firstOf,cast,gather,SHIELDS,SHIELD_R,shield,icon};
}});
