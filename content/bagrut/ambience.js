const ambience=(()=>{
  const chords=[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,69]];
  const notes=[[76,79,81,79],[76,77,81,84],[79,76,74,76],[74,71,69,71]];
  const Audio=window.AudioContext||window.webkitAudioContext;
  let context, master, timer, next, beat=0, enabled=Boolean(Audio), starting=false;

  function tone(note,time,length,volume,type='sine'){
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.type=type;
    oscillator.frequency.value=440*2**((note-69)/12);
    envelope.gain.setValueAtTime(0,time);
    envelope.gain.linearRampToValueAtTime(volume,time+Math.min(.65,length*.1));
    envelope.gain.exponentialRampToValueAtTime(.00005,time+length);
    oscillator.connect(envelope).connect(master);
    oscillator.start(time);
    oscillator.stop(time+length+.03);
  }

  function schedule(){
    if(context.state!=='running')return;
    if(next<context.currentTime)next=context.currentTime+.05;
    while(next<context.currentTime+.24){
      const chord=Math.floor(beat/8)%chords.length;
      const position=beat%8;
      if(position===0)chords[chord].slice(0,3).forEach((note,index)=>tone(note,next+index*.06,5.6,.043));
      if(position%2===0)tone(notes[chord][position/2],next,2.15,.105,'triangle');
      if(position===3||position===7)tone(chords[chord][3]+12,next,1.45,.016);
      beat++;
      next+=.73;
    }
  }

  async function start(){
    if(!enabled||timer||starting||document.hidden)return;
    starting=true;
    try {
      if(!context){
        context=new Audio();
        master=context.createGain();
        master.gain.value=0;
        master.connect(context.destination);
      }
      await context.resume();
      if(!enabled)return;
      master.gain.setTargetAtTime(.23,context.currentTime,.1);
      next=context.currentTime+.06;
      schedule();
      timer=setInterval(schedule,120);
    }catch{
      // A later interaction can retry playback if the browser blocked it.
    }finally{
      starting=false;
    }
  }

  function toggle(){
    if(!Audio)return;
    enabled=!enabled;
    if(enabled){
      start();
    }else{
      clearInterval(timer);
      timer=undefined;
      if(master)master.gain.setTargetAtTime(0,context.currentTime,.032);
    }
  }

  document.addEventListener('visibilitychange',()=>{
    if(!context||!enabled)return;
    if(document.hidden)context.suspend().catch(()=>{});
    else if(timer)context.resume().catch(()=>{});
    else start();
  });
  return {start,toggle,get enabled(){return enabled;}};
})();
