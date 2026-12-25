const topics=['סדרות','וקטורים במרחב','גדילה ודעיכה','פונקציה מעריכית','פונקציות לוגריתמיות'];
const topics471=[5,6,7,8,9,10,11,12];
const labels471=['מתאם ורגרסיה','התפלגות נורמלית','הסתברות','חקירת פולינומים ופונקציות מנה','חקירת פונקציות שורש','גאומטריה בלי מעגל','גאומטריה עם מעגל','בעיות קיצון'];
const state={form:'472',screen:'forms',topic:3,year:null,yearIndex:0,quiz:[],answers:[],exam:null,randomExam:null,categoryRoll:false,step:0,mode:null,reached:0,done:false};
const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>';
const examIcons={'summer-a':'sun','summer-b':'twoSuns',winter:'cloud',special:'sessions'};
const icons={
  sun,
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m3.9 4h.1m3.9 4h.1" stroke-linecap="round" stroke-width="2.8"/>',
  twoSuns:'<g>'+sun+'</g><g transform="translate(24 0)">'+sun+'</g>',
  cloud:'<path d="M7 18a4 4 0 1 1 .4-8A5.6 5.6 0 0 1 18 11a3.5 3.5 0 0 1 0 7z"/>',
  previous:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  next:'<path d="M20 12H5m6-6-6 6 6 6"/>',
  formulas:'<path d="M18 5H7l6 7-6 7h11"/>',
  guide:'<path d="M6 4h12v16l-6-4-6 4z"/>',
  thumbUp:'<path d="M7 10v11m0-11 4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.2 20H7m0 1H3V10h4"/>',
  hint:'<path d="M9 18h6m-5 3h4m-5-6c0-2-3-3-3-6a6 6 0 0 1 12 0c0 3-3 4-3 6z"/>',
  calculation:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6m-6 5h1m4 0h1m-6 4h1m4 0h1"/>',
  explanation:'<path d="M6 4h12v16H6zm3 5h6m-6 4h6m-6 4h4"/>',
  finish:'<path d="m5 12 4 4L19 6"/>',
  sessions:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4m8-4v4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z"/><g class="sound-waves"><path d="M15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></g><path class="sound-slash" d="m3 3 18 18"/>'
};
function icon(name){
  return '<svg viewBox="0 0 '+(name==='twoSuns'?'48':'24')+' 24" class="icon-'+name+'" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';
}
function iconButton(name,label,attributes,classes=''){
  return '<button type="button" class="icon-button '+classes+'" aria-label="'+label+'" title="'+label+'" '+attributes+'>'+icon(name)+'</button>';
}
const practiceTools=document.querySelector('.practice-tools');
practiceTools.innerHTML=iconButton('previous','חזרה למועדים','data-screen="sessions"')+
  iconButton('formulas','דף נוסחאות','data-dialog="formula-sheet" aria-haspopup="dialog" aria-controls="formula-sheet"')+
  iconButton('guide','דגשים','data-dialog="study-guide" aria-haspopup="dialog" aria-controls="study-guide"');
document.querySelectorAll('[data-close-icon]').forEach(control=>{control.innerHTML=icon('close');});
const view=document.querySelector('#view');
let lastScreen;
let explanationStep=0;
let continuedExplanation=false;
const examsByTopic={...exams371,0:sequenceExams,1:vectorExams,2:growthExams,3:exams,4:logarithmExams,5:regressionExams,6:normalExams,7:probabilityExams,8:algebraExams,9:rootExams,10:geometryExams,11:circleExams,12:optimizationExams};
const yearsByTopic=Object.fromEntries(Object.entries(examsByTopic).map(([topic,items])=>
  [topic,[...new Set(items.map(exam=>exam.year))].sort((a,b)=>b-a)]));
function currentExams(){return examsByTopic[state.topic]??[];}
const modes=['חישוב','הסבר מלא'];
const hintMode=modes.length;
const sceneImages=Object.fromEntries(['garden','gate','cool-gate'].map(name=>{
  const image=new Image();
  image.src=name+'.webp';
  return [name,{image,ready:image.decode().catch(()=>{})}];
}));
function button(label,type,value,selected=false){
  return '<button type="button" data-'+type+'="'+value+'"'+(type==='topic'||type==='mode'?' aria-pressed="'+selected+'"':'')+(selected?' class="on"':'')+'>'+label+'</button>';
}
function escapeText(text){
  return text.replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[char]);
}
const superscriptGlyphs=Object.fromEntries(
  [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵐⁿᵗᵘᵛˣʸʳ'].map((char,index)=>[char,[...'0123456789+−=()mntuvxyr'][index]])
);
function plainMath(text){
  return escapeText(text).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵐⁿᵗᵘᵛˣʸʳ]+/gu,run=>
    '<sup>'+[...run].map(char=>superscriptGlyphs[char]).join('')+'</sup>');
}
function mathExpression(expression){
  const markup=[];
  function atom(html){
    return '\uE000'+(markup.push(html)-1)+'\uE001';
  }
  function render(fragment){
    return plainMath(fragment).replace(/\uE000(\d+)\uE001/g,(_,index)=>markup[index]);
  }
  // Reduce innermost groups first, so a denominator can itself contain a fraction.
  const groups=/\[\[((?:(?!\[\[|\]\]|[()]).)*?)\|((?:(?!\[\[|\]\]|[()]).)*?)\]\]|\^?\([^()\[\]]*\)/gu;
  const word=String.raw`[\p{Script=Latin}\p{N}θπ∞′’₊₋₌ₐₑᵢⱼₖₙₘₚₛₜₓ⁺⁻⁼⁽⁾\uE000\uE001]+`;
  const placeholder=String.raw`\uE000\d+\uE001`;
  const log=String.raw`(?:ln|log)\s+`;
  const term=String.raw`(?:${log})?(?:√\s*)?(?:\|[^|/]+\||‖[^‖/]+‖|${word})(?:\.\d+(?:${word})?)?(?:º|°|%)?(?:\^${word})?`;
  const product=String.raw`${term}(?:\s*[·×]\s*${term})*`;
  const division=new RegExp(String.raw`(${product})\s*[/÷]\s*([+−-]?${term})`,'gu');
  function fractions(fragment){
    fragment=fragment.replace(/\^([+−-]?(?:\d+(?:\.\d+)?|[A-Za-zθ]))/gu,(_,power)=>atom('<sup>'+plainMath(power)+'</sup>'));
    let before;
    do{
      before=fragment;
      fragment=fragment.replace(division,(_,top,bottom)=>
        atom('<span class="fraction"><span>'+render(top)+'</span><span>'+render(bottom)+'</span></span>'));
    }while(before!==fragment);
    return fragment;
  }
  let previous;
  do{
    previous=expression;
    expression=expression.replace(groups,(group,top,bottom)=>{
      if(top!==undefined){
        return atom('<span class="fraction"><span>'+render(fractions(top))+'</span><span>'+render(fractions(bottom))+'</span></span>');
      }
      const powered=group.startsWith('^');
      const contents=render(fractions(group.slice(powered?2:1,-1)));
      return atom(powered?'<sup>'+contents+'</sup>':'('+contents+')');
    });
  }while(previous!==expression);
  expression=expression.replace(new RegExp(String.raw`\{\{([^;{}]+);(${placeholder})\}\}`,'gu'),
    (_,lower,upper)=>atom('<span class="math-limits"><span>'+render(upper)+'</span><span>'+render(lower)+'</span></span>'));
  return render(fractions(expression));
}

// Isolate Hebrew parentheticals as a unit before isolating the math inside them.
function mathText(text){
  text=text.replace(/[ \t]*(<=|>=|!=|[<>≤≥≠]|(?<![=!])=(?!=))[ \t]*/gu,' $1 ');
  const prose=/[א-ת]/u.test(text);
  if(!prose)return mathRuns(text,false);

  const stack=[], groups=new Map();
  for(let i=0;i<text.length;i++){
    if(text[i]==='(')stack.push(i);
    if(text[i]===')'&&stack.length){
      const start=stack.pop();
      if(/[א-ת]/u.test(text.slice(start+1,i)))groups.set(start,i);
    }
  }
  function render(start,end){
    let html='', pending=start;
    for(let i=start;i<end;i++){
      const close=groups.get(i);
      if(close===undefined)continue;
      html+=mathRuns(text.slice(pending,i),true);
      html+='<bdi dir="rtl">('+render(i+1,close)+')</bdi>';
      i=close;
      pending=close+1;
    }
    return html+mathRuns(text.slice(pending,end),true);
  }
  return render(0,text.length);
}
function mathRuns(text,prose){
  return text.split(/([\u0590-\u05ff]+)/u).map((part,index)=>{
    if(index%2===1)return escapeText(part);
    const match=part.match(/^(\s*[,.:;·]*\s*)(.*?)([\s,.:;·!?…]*)$/su);
    if(!match)return escapeText(part);
    const [,before,expression,after]=match;
    if(!/[\p{L}0-9√∞∫±−+…⇔⇒→=]/u.test(expression))return escapeText(part);
    return escapeText(before)+'<bdi dir="ltr" class="math-inline">'+mathExpression(expression+(prose?'':after.trimEnd()))+'</bdi>'+escapeText(prose?after.replace(/^(\s*)([.!?…]+)(?=\s|$)/u,'$1\u200F$2'):after.slice(after.trimEnd().length));
  }).join('');
}
function learner(pose){
  return '<div class="learner '+pose+'" aria-hidden="true"><i class="shadow"></i><i class="leg one"></i><i class="leg two"></i><i class="coat"></i><i class="hair"></i><i class="face"></i><i class="fringe"></i><i class="eye"></i><i class="book"></i></div>';
}
function sceneParticles(welcome){
  const positions=welcome?[[22,36],[25,36],[28,38],[72,16],[75,17],[78,14],[31,39],[74,19],[24,39],[77,20]]:[[36,56],[43,50],[48,61],[57,47],[60,64],[48,42],[38,67],[55,58]];
  const kind=welcome?'leaf':'firefly';
  return '<div class="scene-particles">'+positions.map(([x,y],i)=>
    '<i class="'+kind+'" style="--x:'+x+'%;--y:'+y+'%;--drift:'+((i%3-1)*36)+'px;--delay:'+(-i*1.91)+'s;--duration:'+(6+(i%4)*1.35)+'s"></i>').join('')+'</div>';
}
function scene(name){
  const welcome=name==='garden';
  const anchor='<div class="scene-anchor">'+learner(welcome?'seated':'standing')+
    '<span class="thought thought-one">'+(welcome?'?':'eˣ')+'</span><span class="thought thought-two">'+(welcome?'·':'√')+'</span><span class="thought thought-three">✧</span></div>';
  const image='<img alt="" src="'+sceneImages[name==='gate'&&state.form==='471'?'cool-gate':name].image.src+'">';
  return '<div class="scene scene-'+name+'" aria-hidden="true">'+
    (welcome?image:'<div class="gate-plane">'+image+anchor+'</div>')+
    '<div class="scene-wash"></div>'+sceneParticles(welcome)+(welcome?anchor:'')+'</div>';
}
function carouselLabels(kind){
  const isTopic=kind==='topic';
  const labels=isTopic?(state.form==='371'?labels371:state.form==='471'?labels471:topics):yearsByTopic[state.topic];
  const index=isTopic?(state.form==='371'?topics371.indexOf(state.topic):state.form==='471'?state.topic-5:state.topic):state.yearIndex;
  return [-1,0,1].map(offset=>labels[(index+offset+labels.length)%labels.length]);
}
function carousel(kind,label){
  const labels=carouselLabels(kind);
  const texts=labels.map(text=>'<span dir="rtl" class="carousel-text">'+text+'</span>').join('');
  const action=kind==='topic'?'data-screen="sessions"':'data-year="'+labels[1]+'"';
  return '<div class="carousel" role="group" aria-label="'+label+'" data-carousel="'+kind+'">'+
    '<button type="button" class="carousel-main" '+action+' aria-label="'+labels[1]+'">'+
    '<span class="carousel-viewport" aria-hidden="true"><span class="carousel-track">'+texts+'</span></span></button>'+
    '<div class="carousel-arrows"><button type="button" data-slide="-1" aria-label="'+label+' שמאלה">←</button><button type="button" data-slide="1" aria-label="'+label+' ימינה">→</button></div></div>';
}
function backButton(action,label){
  return '<button type="button" class="round-back" '+action+' aria-label="'+label+'"><span aria-hidden="true">→</span></button>';
}
function topicLabel(){
  return state.form==='371'?labels371[topics371.indexOf(state.topic)]:state.form==='471'?labels471[state.topic-5]:topics[state.topic];
}
function formPicker(){
  return '<section class="form-picker" aria-labelledby="screen-title">'+
    '<h1 id="screen-title" tabindex="-1">בחירת מסלול</h1>'+
    [['371','3 יחידות'],['471','כיתה י״א'],['472','שאלון שני']].map(([number,label])=>
      '<button type="button" class="form-half form-'+number+'" data-form="'+number+'" aria-label="שאלון '+number+' · '+label+'">'+
      '<span class="form-number">'+number+'</span><span class="form-label">'+label+'</span></button>').join('')+
    '<a class="form-half form-worksheets" href="/bagrut/worksheets">'+
    '<span class="form-number">דפי עבודה</span></a></section>';
}
function renderMenu(screenClass,name,content){
  const shared=state.form==='471';
  const existing=shared?view.querySelector('[data-shared-gate]'):null;
  if(existing){
    for(const element of Array.from(existing.children).slice(1))element.remove();
    existing.insertAdjacentHTML('beforeend',content);
    return;
  }
  view.innerHTML='<section class="'+screenClass+(shared?'sessions':name)+'"'+(shared?' data-shared-gate':'')+'>'+
    scene(shared||name==='sessions'?'gate':'garden')+content+'</section>';
}
function render(){
  document.body.dataset.palette=state.screen==='forms'?'split':state.form;
  practiceTools.hidden=state.screen!=='practice';
  const back=practiceTools.querySelector('[data-screen]');
  back.dataset.screen=state.categoryRoll?'welcome':'sessions';
  back.title=state.categoryRoll?'חזרה לבחירת נושא':'חזרה למועדים';
  back.setAttribute('aria-label',back.title);
  const sceneKey=state.done&&state.screen==='practice'?'finished':state.screen;
  const animate=lastScreen!==sceneKey;
  lastScreen=sceneKey;
  const screenClass='screen '+(animate?'screen-enter ':'');
  if(state.screen==='forms'){
    view.innerHTML=formPicker();
    return;
  }
  if(state.screen==='welcome'){
    renderMenu(screenClass,'welcome',backButton('data-screen="forms"','חזרה לבחירת שאלון')+
      '<div class="welcome-copy arrive"><h1 class="sr-only" tabindex="-1" id="screen-title">שלום דניאלה</h1>'+
      '<div class="category-picker">'+carousel('topic','בחירת נושא')+
      iconButton('dice','שאלת בגרות אקראית · '+topicLabel(),'data-category-roll')+'</div></div>');
    return;
  }
  if(state.screen==='sessions'){
    const selectingYear=state.year===null;
    const items=currentExams();
    const sessions=items.map((exam,index)=>exam.year===state.year
      ?iconButton(examIcons[exam.slug.replace(/^\d+-/,'')],exam.name,'data-exam="'+index+'"'):'').join('')+(Object.hasOwn(randomPracticeSets,state.topic)
      ?iconButton('dice','תרגול אקראי · '+topicLabel(),'data-random="'+state.topic+'"'):'');
    const hasExams=items.length>0;
    const back=hasExams&&!selectingYear?backButton('data-year=""','חזרה לבחירת שנה'):backButton('data-screen="welcome"','חזרה לפתיחה');
    const yearSelector=hasExams?carousel('year','בחירת שנה'):'';
    renderMenu(screenClass,'sessions',back+
      '<div class="session-copy arrive"><h1 class="sr-only" id="screen-title" tabindex="-1">'+(selectingYear?'בחירת שנה':'בחירת מועד')+'</h1>'+
      (hasExams?(selectingYear?yearSelector:'<div class="pick-grid exam-buttons" role="group" aria-label="מועד בחינה">'+sessions+'</div>'):
        '<p class="muted unavailable">התרגול בנושא הזה יתווסף בהמשך.</p>')+'</div>');
    return;
  }
  const exam=state.randomExam??currentExams()[state.exam];
  const tiles=exam.sections.map((_,i)=>'<span'+(i<=state.reached?' class="lit"':'')+'></span>').join('');
  const progress='<div class="path" role="img" aria-label="סעיף '+(state.step+1)+' מתוך '+exam.sections.length+'"><div class="tiles">'+tiles+'</div>'+learner('tiny')+'</div>';
  view.innerHTML='<section class="'+screenClass+'practice">'+progress+
    (state.done?'<div class="panel finished arrive">'+learner('celebrating')+'<h1 id="screen-title" tabindex="-1">סיימת את השאלה!</h1>'+scoreText()+
      (state.categoryRoll?iconButton('dice','שאלת בגרות אקראית נוספת','data-category-roll'):
       exam.random?iconButton('dice','שאלה אקראית נוספת','data-random="'+state.topic+'"'):iconButton('sessions','בחירת מועד נוסף','data-screen="sessions"'))+'</div>':question(exam))+'</section>';
  view.querySelectorAll('canvas[data-graph]').forEach(drawGraph);
}
function scoreText(){
  const eligible=state.quiz.filter(Boolean).length;
  if(!eligible)return '';
  const correct=state.quiz.reduce((count,choices,index)=>count+(choices?.[state.answers[index]?.[0]]?.correct?1:0),0);
  return '<p class="quiz-score"><strong dir="ltr">'+Math.round(correct*100/eligible)+'%</strong><span>'+correct+' מתוך '+eligible+' סעיפים עם בחירה</span></p>';
}
function isSolved(){
  const lastAttempt=state.answers[state.step]?.at(-1);
  return state.quiz[state.step]?.[lastAttempt]?.correct===true;
}
function answerChoices(){
  const choices=state.quiz[state.step];
  if(!choices)return '';
  const attempts=state.answers[state.step]??[];
  const options=choices.map(({text},index)=>{
    const rejected=attempts.includes(index);
    return '<button type="button" class="answer-choice'+(rejected?' incorrect':'')+'" data-choice="'+index+'"'+
      (rejected?' disabled':'')+'>'+mathText(text)+'</button>';
  }).join('');
  const feedback=attempts.length?'<p id="choice-feedback" class="choice-feedback" role="status" tabindex="-1">עוד ניסיון?</p>':'';
  return '<div class="quiz-options" role="group" aria-label="בחרי תשובה">'+options+'</div>'+feedback;
}
function explanationLines(text){
  return text.trim().split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean).map(line=>'<p>'+mathText(line)+'</p>');
}
function guidedExplanation(lines){
  const more=explanationStep<lines.length-1;
  const label='אוקיי, תמשיך';
  const control=more?'<button type="button" class="explanation-continue" data-explanation-next aria-label="'+label+'">'+
    (continuedExplanation?icon('thumbUp'):label)+'</button>':'';
  const previous=lines.slice(0,explanationStep).join('');
  const current=lines[explanationStep];
  const latest=current.startsWith('<p>')?current.slice(0,-4)+control+'</p>':current+control;
  return '<div class="guided-explanation">'+previous+
    '<div class="guided-current" tabindex="-1">'+latest+'</div></div>';
}
function question(exam){
  const [letter,prompt,answer,calculation,explanation,graph]=exam.sections[state.step];
  const context=exam.sections.slice(0,state.step).map(([part,text])=>'<details class="step"><summary>'+part+' · '+mathText(text)+'</summary><p class="muted">לפתרון של סעיף זה לחצו על הכפתור.</p>'+iconButton('next','פתח סעיף '+part,'data-step="'+exam.sections.findIndex(s=>s[0]===part)+'"')+'</details>').join('');
  const finalAnswer=mathText(answer), working=mathText(calculation);
  const formulas=exam.steps?.[letter]??solutionSteps.get(state.topic+':'+exam.slug+':'+letter)??[];
  const markedLine=(label,text)=>'<p><strong>'+label+'</strong> '+mathText(text)+'</p>';
  const formulaSteps=formulas.map(([formula,substitution])=>
    '<div class="formula-step">'+markedLine('נוסחה',formula)+markedLine('הצבה',substitution)+'</div>').join('');
  const solved=isSolved();
  const mode=solved?1:state.mode;
  const guided=mode===1&&!solved;
  const hint=mode===hintMode?'<div class="hint" aria-live="polite">'+mathText((exam.hints??sectionHints[exam.slug])[state.step])+'</div>':'';
  const questionFigure={2:growthFigure,3:questionFigures,4:logarithmFigure,6:normalBell}[state.topic];
  const vectorMode=mode===hintMode?'hint':solved?'solution':'question';
  const vectorFigure=state.topic===1?vectorDiagram(exam,state.step,vectorMode):'';
  const solutionFigure=mode===1?({4:()=>logarithmFigure(exam.slug,letter,true),7:()=>probabilityAid(exam.slug),8:()=>algebraSketch(exam.sketch),9:()=>state.step>=exam.sketchStart?algebraSketch(exam.sketch):''}[state.topic]?.()??''):'';
  const plot=graph?'<canvas id="plot" width="700" height="380" data-graph="'+graph+'" aria-label="גרף הפונקציה"></canvas>':'';
  const finalLine='<p><strong>'+finalAnswer+'</strong></p>';
  const lines=guided?[
    ...formulas.flatMap(([formula,substitution])=>[markedLine('נוסחה',formula),markedLine('הצבה',substitution)]),
    ...explanationLines(explanation),...explanationLines(calculation),finalLine,plot,solutionFigure,
    state.topic===1?vectorDiagram(exam,state.step,'solution'):''
  ].filter(Boolean):[];
  const answerText=guided?guidedExplanation(lines):formulaSteps+
    (mode===1?'<p>'+mathText(explanation)+'</p>':'')+'<p>'+working+'</p>'+(mode===1?finalLine:'')+plot+solutionFigure;
  const selected=mode===null||mode===hintMode?'':'<div id="section-solution" class="solution" tabindex="-1" aria-live="polite">'+answerText+'</div>';
  const previous=state.step>0&&!solved?iconButton('previous','לסעיף הקודם','data-step="'+(state.step-1)+'"'):'';
  const studyControls=solved?'':[['hint','רמז',hintMode],['calculation',modes[0],0],['explanation',modes[1],1]]
    .filter(([, ,index])=>index!==0||state.topic!==1||state.quiz[state.step])
    .map(([name,label,index])=>iconButton(name,label,'data-mode="'+index+'" aria-pressed="'+(mode===index)+'"')).join('');
  const readyClass=mode===1&&(!guided||explanationStep===lines.length-1)?'advance ready':'advance';
  const next=state.step<exam.sections.length-1
    ?iconButton('next','לסעיף הבא','data-step="'+(state.step+1)+'"',readyClass)
    :iconButton('finish','סיום השאלה','data-finish',readyClass);
  return '<article class="panel"><h3 class="exam-heading">'+(exam.random?'תרגול אקראי':exam.name+' '+exam.year)+' · '+mathText(exam.title)+'</h3>'+
  '<div class="context">'+mathText(exam.intro)+(exam.tables?regressionTables(exam.tables)+regressionScatter(exam):'')+'<p>'+mathText(exam.note)+'</p>'+(exam.paper?'<details class="paper-source" open><summary>השאלה המלאה והשרטוט מהבגרות</summary><a target="_blank" rel="noopener" href="'+exam.paper+'">פתיחת עמוד השאלה בטופס הרשמי ↗</a><iframe loading="lazy" title="עמוד השאלה המקורי" src="'+exam.paper+'"></iframe></details><a target="_blank" rel="noopener" href="'+exam.key+'">תשובות משרד החינוך ↗</a>':'')+'</div>'+
  (context?'<details class="prior-sections"><summary>סעיפים קודמים</summary>'+context+'</details>':'')+'<div class="question" id="current" tabindex="-1"><h3>סעיף '+letter+'</h3><p>'+mathText(prompt)+'</p>'+(state.topic===1?vectorFigure:exam.points?geometryDiagram(exam):questionFigure?.(exam.slug,letter)??'')+'</div>'+(!solved?answerChoices():'')+
  ((state.topic===1||state.topic>=10)&&!state.quiz[state.step]&&mode===null?'<p class="muted">סעיף פתוח · אפשר לפתור במחברת.</p>':'')+hint+selected+
  '<div class="section-tools" role="group" aria-label="כלים לסעיף">'+previous+studyControls+next+'</div></article>';
}
function questionFigures(slug,letter){
  const options={
    '2026-winter:א':['26w-di','26w-dii'],
    '2026-summer-b:ה(1)':['26b-oi','26b-oii','26b-oiii','26babs'],
    '2025-winter:א':['25w-di','25w-dii'],
    '2025-summer-b:ג':['25b-d'],
    '2024-winter:א':['24w-d','24w'],
    '2023-summer-b:ג':['23b-di','23b-dii','23b-diii']
  }[slug+':'+letter];
  if(!options)return '';
  return '<p class="muted" style="font-size:13px;margin-top:8px">איור סכמטי</p><div class="choices">'+options.map((key,i)=>'<figure><figcaption>'+
    (options.length===1?'גרף הנגזרת':['I','II','III','IV'][i])+
    '</figcaption><canvas width="700" height="380" data-graph="'+key+'" aria-label="איור לתרגיל"></canvas></figure>').join('')+'</div>';
}
function drawGraph(canvas){
  const f26b=x=>(3*x*x-9)*Math.exp(x);
  const e=Math.exp, l=Math.log, s=Math.sqrt;
  const q=x=>(2*x*x-11*x+14)*e(4-x), a=x=>e(x)*(e(x)-6)**2;
  const w=x=>(Math.log(x)-1)*(Math.log(x)-3);
  const d26w=x=>28*x*(1-x*x)/e(x*x+3);
  const d25w=x=>-2*(x+1)*(x-2)*e(1-2*x);
  const d23b=x=>-(2*x-5)*(x-5)*e(4-x);
  const graphs={
    '25a':[x=>e(2*x)/(x-2)**2,-1,4.3,-80,1200,[3],2],
    '25w':[x=>(x*x-2)*e(1-2*x),-1.55,4.4,-23,8,[-1,-s(2),0,s(2),2]],
    '24b':[x=>e(2*x-1)/x**2,-2.5,2.7,-1,13,[1],0],
    '24a':[x=>e(2*x)/(e(x)-3),-2,2.85,-10,30,[0,l(6)],l(3)],
    '23b':[q,1.45,8,-6,12,[2,2.5,3.5,5]],
    '23a':[a,-4,2.26,-4,47,[0,l(2),l(6)]],
    '23aboth':[a,-4,2.26,-4,62,[l(3)],undefined,x=>e(3*x)],
    '23w':[w,.2,30,-2,6,[e(1),e(2),e(3)]],
    '23wabs':[x=>Math.abs(w(x)),.2,30,-.5,6,[e(1),e(2),e(3)]],
    '26w-di':[d26w,-3,3,-.5,.5,[]],
    '26w-dii':[x=>-d26w(x),-3,3,-.5,.5,[]],
    '26b-oi':[x=>Math.abs((x-1)*e(.1*x))+1,-5,4,-1,12,[]],
    '26b-oii':[x=>Math.abs(f26b(-x)),-2.1,7,-2,20,[]],
    '26b-oiii':[x=>Math.abs((3*x*x-9)*e(-.35*x)),-4,5,-2,36,[]],
    '25w-di':[d25w,-1.25,4,-14,16,[]],
    '25w-dii':[x=>-d25w(x),-1.25,4,-14,16,[]],
    '25b-d':[x=>e(2*x)*(e(x)-8)/(e(x)-4)**2,-1,2.7,-30,20,[l(8)],l(4)],
    '24w':[x=>(x-4)**2*e(x-3),-1,5.15,-1,6,[]],
    '24w-d':[x=>(x-4)*(x-2)*e(x-3),-1,5.15,-1,6,[]],
    '23b-di':[x=>-d23b(x),1.6,8,-9,9,[]],
    '23b-dii':[d23b,1.6,8,-9,9,[]],
    '23b-diii':[x=>d23b(x)+3,1.6,8,-9,9,[]],
    '26b':[f26b,-8,2.18,-19,10,[-3,-s(3),0,1,s(3)]],
    '26babs':[x=>Math.abs(f26b(x)),-8,2.1,-2,20,[-3,-s(3),1,s(3)]],
    '26a':[x=>(10-4*x)*e(2*x-1),-3,2.7,-30,47,[0,2,2.5]],
    '26w':[x=>14*x*x/e(x*x+3),-3.5,3.5,-.035,.32,[-1,0,1]],
    '25b':[x=>e(2*x)/(e(x)-4),-2,3,-12,32,[0,l(8)],l(4)]
  };
  const [f,min,max,low,high,points,asymptote,extra]=graphs[canvas.dataset.graph];
  const ctx=canvas.getContext('2d'), X=x=>28+(x-min)/(max-min)*644,Y=y=>348-(y-low)/(high-low)*320;
  function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  ctx.direction='ltr';
  ctx.strokeStyle='#8ca09c';line(28,Y(0),675,Y(0));if(min<=0&&max>=0)line(X(0),350,X(0),24);
  ctx.fillStyle='#425956';ctx.font='18px Arial';ctx.fillText('x',681,Y(0)+4);ctx.fillText('y',X(0)+6,23);
  if(asymptote!==undefined){ctx.setLineDash([6,6]);line(X(asymptote),28,X(asymptote),348);ctx.setLineDash([]);}
  ctx.save();ctx.beginPath();ctx.rect(28,28,644,320);ctx.clip();
  ctx.beginPath();ctx.strokeStyle='#197660';ctx.lineWidth=3;let previous;
  for(let i=0;i<=800;i++){
    const x=min+(max-min)*i/800;
    const y=f(x);
    if(!Number.isFinite(y)){previous=undefined;continue;}
    if(previous===undefined||(previous<asymptote&&x>=asymptote))ctx.moveTo(X(x),Y(y));
    else ctx.lineTo(X(x),Y(y));
    previous=x;
  }
  ctx.stroke();
  if(extra){ctx.beginPath();ctx.strokeStyle='#926021';ctx.setLineDash([7,5]);for(let i=0;i<=800;i++){const x=min+(max-min)*i/800;if(i===0)ctx.moveTo(X(x),Y(extra(x)));else ctx.lineTo(X(x),Y(extra(x)));}ctx.stroke();}
  ctx.restore();
  ctx.fillStyle='#146855';
  for(const x of points){ctx.beginPath();ctx.arc(X(x),Y(f(x)),5,0,2*Math.PI);ctx.fill();ctx.fillText(Number(x.toFixed(2)),X(x)-12,Y(f(x))+(f(x)>high*.75?23:-9));}
}
function beginExercise(examIndex,generatedExam=null,categoryRoll=false){
  const exam=generatedExam??currentExams()[examIndex];
  Object.assign(state,{exam:examIndex,randomExam:generatedExam,categoryRoll,
    step:0,mode:null,reached:0,done:false,answers:[],quiz:prepareQuiz(exam)});
}
const lastCategoryExam={};
function rollCategoryExam(){
  const items=currentExams();
  const previous=lastCategoryExam[state.topic];
  const skip=items.length>1&&previous!==undefined;
  let index=Math.floor(Math.random()*(items.length-(skip?1:0)));
  if(skip&&index>=previous)index++;
  lastCategoryExam[state.topic]=index;
  beginExercise(index,null,true);
  moveTo('practice');
}
function moveTo(screen){
  state.screen=screen;
  render();
  window.scrollTo(0,0);
  document.querySelector('#screen-title, #current')?.focus({preventScroll:true});
}
function slideCarousel(carousel,direction){
  if(carousel.dataset.sliding)return;
  const kind=carousel.dataset.carousel;
  const track=carousel.querySelector('.carousel-track');
  const offset=track.children[1].offsetLeft-track.children[0].offsetLeft;
  let animation;
  const select=()=>{
    if(!carousel.isConnected)return;
    if(kind==='topic'){
      const ids=state.form==='371'?topics371:state.form==='471'?topics471:topics.map((_,index)=>index);
      state.topic=ids[(ids.indexOf(state.topic)+direction+ids.length)%ids.length];
      state.year=null;
      state.yearIndex=0;
    }else{
      const length=yearsByTopic[state.topic].length;
      state.yearIndex=(state.yearIndex+direction+length)%length;
    }
    const labels=carouselLabels(kind);
    const button=carousel.querySelector('.carousel-main');
    Array.from(track.children).forEach((label,index)=>{label.textContent=labels[index];});
    button.setAttribute('aria-label',labels[1]);
    if(kind==='year'){
      button.dataset.year=labels[1];
    }else{
      const dice=view.querySelector('[data-category-roll]');
      dice.title='שאלת בגרות אקראית · '+topicLabel();
      dice.setAttribute('aria-label',dice.title);
    }
    carousel.style.removeProperty('--drag');
    animation?.cancel();
    // Commit the centered track before restoring transitions for the next drag.
    getComputedStyle(track).transform;
    delete carousel.dataset.sliding;
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){select();return;}
  carousel.dataset.sliding='true';
  const from=getComputedStyle(track).transform;
  animation=track.animate([{transform:from},{transform:'translateX(calc(var(--track-center) + '+(-direction*offset)+'px))'}],
    {duration:320,easing:'cubic-bezier(.2,.75,.25,1)',fill:'forwards'});
  animation.onfinish=select;
}
let swipeStart;
let ignoreClickUntil=0;
document.addEventListener('pointerdown',event=>{
  const carousel=event.target.closest('[data-carousel]');
  if(carousel&&!event.target.closest('[data-slide]')&&!carousel.dataset.sliding&&event.isPrimary&&event.button===0){
    swipeStart={carousel,x:event.clientX,y:event.clientY};
  }
});
document.addEventListener('pointermove',event=>{
  if(!swipeStart||!event.isPrimary)return;
  const {carousel,x,y}=swipeStart;
  const dx=event.clientX-x;
  if(!swipeStart.dragging&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(event.clientY-y))swipeStart.dragging=true;
  if(swipeStart.dragging){
    const limit=carousel.clientWidth*.7;
    carousel.style.setProperty('--drag',Math.max(-limit,Math.min(limit,dx))+'px');
    carousel.dataset.dragging='true';
  }
});
function finishSwipe(event,cancelled=false){
  if(!swipeStart||!event.isPrimary)return;
  const {carousel,x,dragging}=swipeStart;
  swipeStart=undefined;
  if(!dragging)return;
  const dx=event.clientX-x;
  delete carousel.dataset.dragging;
  ignoreClickUntil=performance.now()+350;
  if(!cancelled&&Math.abs(dx)>=30)slideCarousel(carousel,-Math.sign(dx));
  else carousel.style.removeProperty('--drag');
}
document.addEventListener('pointercancel',event=>finishSwipe(event,true));
document.addEventListener('pointerup',event=>finishSwipe(event));
document.addEventListener('keydown',event=>{
  const carousel=event.target.closest('[data-carousel]');
  if(!carousel||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  slideCarousel(carousel,event.key==='ArrowRight'?1:-1);
});
document.addEventListener('click',event=>{
  const arrow=event.target.closest('button[data-slide]');
  if(arrow){slideCarousel(arrow.closest('[data-carousel]'),Number(arrow.dataset.slide));return;}
  const target=event.target.closest('button[data-category-roll],button[data-random],button[data-form],button[data-dialog],button[data-screen],button[data-finish],button[data-year],button[data-exam],button[data-step],button[data-mode],button[data-choice],button[data-explanation-next]');
  if(!target||target.disabled||target.closest('.category-picker, .session-copy')?.querySelector('[data-sliding]'))return;
  if(event.detail&&target.closest('[data-carousel]')&&performance.now()<ignoreClickUntil)return;
  const {random,form,dialog,screen,finish,year,exam,step,mode,choice}=target.dataset;
  if(target.hasAttribute('data-explanation-next')){
    continuedExplanation=true;
    explanationStep++;
    render();
    const latest=document.querySelector('.guided-current');
    latest?.focus({preventScroll:true});
    latest?.scrollIntoView({block:'nearest'});
    return;
  }
  if(target.hasAttribute('data-category-roll')){
    rollCategoryExam();
    return;
  }
  if(random){
    beginExercise(null,randomPractice(Number(random)));
    moveTo('practice');
    return;
  }
  if(form){
    Object.assign(state,{form,topic:form==='371'?13:form==='471'?5:3,year:null,yearIndex:0,exam:null,randomExam:null,categoryRoll:false,done:false});
    const destination='welcome';
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      moveTo(destination);
      return;
    }
    const picker=target.closest('.form-picker');
    picker.querySelectorAll('button').forEach(button=>{button.disabled=true;});
    picker.dataset.selected=form;
    setTimeout(()=>moveTo(destination),420);
    return;
  }
  if(dialog){
    if(dialog==='study-guide')renderGuide();
    if(dialog==='formula-sheet')renderFormulaSheet();
    if(dialog==='vector-diagram-dialog'){
      const mode=isSolved()||target.closest('#section-solution')?'solution':state.mode===hintMode?'hint':'question';
      document.querySelector('#vector-diagram-large').innerHTML=vectorDiagram(state.randomExam??currentExams()[state.exam],state.step,mode,true);
    }
    document.getElementById(dialog).showModal();
    return;
  }
  if(screen){
    if(screen==='sessions'&&state.screen==='welcome'&&state.form!=='471'){
      const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(motion)view.querySelector('.welcome').classList.add('depart');
      view.querySelector('.carousel').querySelectorAll('button').forEach(control=>{control.disabled=true;});
      const transition=motion?new Promise(resolve=>setTimeout(resolve,280)):Promise.resolve();
      Promise.all([sceneImages.gate.ready,transition]).then(()=>moveTo(screen));
    }else moveTo(screen);
    return;
  }
  if(finish!==undefined){
    state.done=true;
    render();
    window.scrollTo(0,0);
    document.querySelector('#screen-title')?.focus({preventScroll:true});
    return;
  }
  if(choice!==undefined){
    const choices=state.quiz[state.step];
    const picked=Number(choice);
    const attempts=state.answers[state.step]??[];
    if(choices?.[picked]&&!attempts.includes(picked)&&!isSolved()){
      state.answers[state.step]=[...attempts,picked];
      render();
      if(isSolved())document.querySelector('#section-solution')?.focus();
      else document.querySelector('#choice-feedback')?.focus({preventScroll:true});
    }
    return;
  }
  if(year!==undefined){
    state.year=year===''?null:Number(year);
    render();
    document.querySelector('#screen-title')?.focus({preventScroll:true});
    return;
  }
  if(exam!==undefined){
    beginExercise(Number(exam));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const stage=view.querySelector('.sessions');
      stage.classList.add('crossing');
      stage.querySelectorAll('button').forEach(control=>{control.disabled=true;});
      setTimeout(()=>moveTo('practice'),360);
    }else moveTo('practice');
    return;
  }
  if(step!==undefined){
    state.step=Number(step);
    state.reached=Math.max(state.reached,state.step);
    state.mode=null;
    render();
    document.querySelector('#current')?.focus();
    return;
  }
  const index=Number(mode);
  explanationStep=0;
  state.mode=state.mode===index?null:index;
  render();
  if(state.mode===1)document.querySelector('#section-solution')?.focus();
  else document.querySelector('[data-mode="'+index+'"]')?.focus();
});
const requestedForm = new URLSearchParams(window.location.search).get('form');
if (requestedForm === '371' || requestedForm === '471' || requestedForm === '472') {
  Object.assign(state, { form: requestedForm, screen: 'welcome', topic: requestedForm === '371' ? 13 : requestedForm === '471' ? 5 : 3 });
}

render();

const formulas = [
 ['סדרות',['חשבונית: aₙ=a₁+(n−1)d','Sₙ=[[n(a₁+aₙ)|2]]','הנדסית: aₙ=a₁qⁿ⁻¹','Sₙ=[[a₁(qⁿ−1)|q−1]] כאשר q≠1; אם q=1, אז Sₙ=na₁']],
 ['גדילה ודעיכה',['M(t)=M₀qᵗ','גדילה: q=1+[[p|100]]','דעיכה: q=1−[[p|100]]','t=[[ln M − ln M₀|ln q]] כאשר q>0 ו־q≠1']],
 ['וקטורים במרחב',['u·v=u₁v₁+u₂v₂+u₃v₃','|u|=√(u₁²+u₂²+u₃²)','cos θ=[[u·v|‖u‖·‖v‖]]','S=[[ab sin θ|2]] · שטח משולש','V=[[Bh|3]] · נפח פירמידה','V=Bh · נפח מנסרה']],
 ['כללי גזירה',['(uv)′=u′v+uv′','([[u|v]])′=[[u′v−uv′|v²]]','(f(g(x)))′=f′(g(x))g′(x)','(e^u)′=u′e^u','(a^u)′=u′a^u ln a','(ln u)′=[[u′|u]] כאשר u>0']],
 ['אינטגרלים',['∫e^(ax+b) dx=[[e^(ax+b)|a]]+C כאשר a≠0','∫u′e^u dx=e^u+C','∫[[u′|u]] dx=ln|u|+C','∫ₐᵇ f′(x)dx=f(b)−f(a)','שטח בין גרפים: אינטגרל של עליונה פחות תחתונה בכל קטע.']],
 ['חזקות ולוגריתמים',['aᵐ·aⁿ=aᵐ⁺ⁿ','a⁻ⁿ=[[1|aⁿ]]','ln(uv)=ln u+ln v','ln([[u|v]])=ln u−ln v','ln(uʳ)=r ln u','eˣ=y ⇔ x=ln y כאשר y>0']]
];
function exampleDisclosure(examples){
  return '<details class="examples"><summary>דוגמאות</summary><ol>'+examples.map(example=>'<li>'+mathText(example)+'</li>').join('')+'</ol></details>';
}
function renderFormulaSheet(){
  const normal=state.topic===6;
  const regression=state.topic===5;
  const probability=state.topic===7;
  const algebra=state.topic===8;
  const roots=state.topic===9;
  const geometry=state.topic===10;
  const circles=state.topic===11;
  const optimization=state.topic===12;
  document.querySelector('#sheet-title').textContent='דף נוסחאות · '+state.form;
  document.querySelector('#sheet-content').innerHTML='<div class="sheet-grid">'+(state.form==='371'?[[topicLabel(),[units371[state.topic-13][2]]]]:optimization?optimizationFormulas:circles?circleFormulas:geometry?geometryFormulas:roots?rootFormulas:algebra?algebraFormulas:probability?probabilityFormulas:normal?normalFormulas:regression?regressionFormulas:formulas).map(([title,rows],groupIndex)=>
    '<section><h3>'+title+'</h3><ul>'+rows.map((row,formulaIndex)=>
      '<li>'+mathText(row)+(state.form==='371'||regression||normal||probability||algebra||roots||geometry||circles||optimization?'':exampleDisclosure(formulaExamples[groupIndex][formulaIndex]))+'</li>').join('')+'</ul></section>').join('')+'</div>'+(normal?normalTable():'');
}
function renderGuide(){
  const unit=state.form==='371'?units371[state.topic-13]:null;
  const [title,entries]=unit?[unit[0],[[unit[0],unit[1],[currentExams()[0].sections[0][3]]]]]:{
    0:['דגשים לסדרות',sequenceGuidance],
    1:['דגשים לווקטורים',vectorGuidance],
    2:['דגשים לגדילה ודעיכה',growthGuidance],
    4:['דגשים לפונקציות לוגריתמיות',logarithmGuidance],
    5:['דגשים למתאם ורגרסיה',regressionGuidance],
    6:['דגשים להתפלגות נורמלית',normalGuidance],
    7:['דגשים להסתברות',probabilityGuidance],
    8:['דגשים לפולינומים ופונקציות מנה',algebraGuidance],
    9:['דגשים לחקירת פונקציות שורש',rootGuidance],
    10:['דגשים לגאומטריה בלי מעגל',geometryGuidance],
    11:['דגשים לגאומטריה עם מעגל',circleGuidance],
    12:['דגשים לבעיות קיצון',optimizationGuidance]
  }[state.topic]??['דגשים לחקירה',guidance];
  document.querySelector('#guide-title').textContent=title;
  document.querySelector('#guide-content').innerHTML='<div class="sheet-grid">'+entries.map(([title,detail,examples])=>
  '<section><h3>'+mathText(title)+'</h3><p>'+mathText(detail)+'</p>'+exampleDisclosure(examples)+'</section>').join('')+'</div>';
}

const soundButton=document.querySelector('#sound-toggle');
soundButton.insertAdjacentHTML('afterbegin',icon('sound'));
function renderSoundButton(){
  soundButton.setAttribute('aria-pressed',String(ambience.enabled));
  soundButton.title=ambience.enabled?'כיבוי מוזיקה':'הפעלת מוזיקה';
}
soundButton.addEventListener('click',()=>{
  ambience.toggle();
  renderSoundButton();
});
document.addEventListener('click',event=>{
  if(!soundButton.contains(event.target))ambience.start();
},true);
renderSoundButton();
