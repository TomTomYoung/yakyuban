'use strict';
const Sound=(()=>{
 let context,master,enabled=true;
 function init(){
  if(!enabled)return;
  try{
   if(!context){
    context=new AudioContext();master=context.createGain();master.gain.value=.32;master.connect(context.destination);
   }
   if(context.state==='suspended')context.resume().catch(()=>{});
  }catch{context=null}
 }
 function toggle(){
  enabled=!enabled;init();if(master)master.gain.value=enabled?.32:0;
  play('menu');return enabled;
 }
 function tone(f,time=.12,kind='square',strength=.17,delay=0,end=0){
  const t=context.currentTime+delay,g=context.createGain(),osc=context.createOscillator();
  osc.type=kind;osc.frequency.setValueAtTime(f,t);
  if(end)osc.frequency.exponentialRampToValueAtTime(end,t+time);
  g.gain.setValueAtTime(strength,t);g.gain.exponentialRampToValueAtTime(.001,t+time);
  osc.connect(g);g.connect(master);osc.start(t);osc.stop(t+time);
 }
 function noise(time,hz,vol){
  const sr=context.sampleRate,b=context.createBuffer(1,Math.ceil(sr*time),sr),a=b.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;
  const n=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();
  n.buffer=b;f.type='bandpass';f.frequency.value=hz;g.gain.value=vol;
  n.connect(f);f.connect(g);g.connect(master);n.start();
 }
 function play(key){
  if(!enabled||!context)return;
  let melody={
   menu:[660,880],draft:[523,659,784,1047],start:[392,523,659,784,1047],
   hit:[784,988,1175],run:[523,659,784,1047,1319],home:[523,659,784,1047,1319,1175,1319,1568],
   out:[294,220,147],end:[392,523,659,784,659,784,988,1047]
  }[key];
  if(melody){
   const step=key==='end'?.14:key==='menu'?.05:.088;
   melody.forEach((n,i)=>{tone(n,.22,'square',.12,i*step);tone(n/2,.27,'triangle',.24,i*step)});
   if(['run','home','end'].includes(key))noise(1.5,1200,.29);
  }
  if(key==='bat'){noise(.09,2200,.82);tone(145,.13,'triangle',.65,0,50);tone(1420,.16,'sine',.3,0,1110)}
  if(key==='perfect'){play('bat');tone(1840,.5,'sine',.29);tone(2800,.36,'sine',.16,.03)}
  if(key==='throw')tone(400,.15,'triangle',.22,0,90);
  if(key==='swing')noise(.22,960,.55);
  if(key==='catch'){tone(144,.12,'triangle',.53,0,55);noise(.09,600,.63)}
  if(key==='bomb'){noise(.49,360,1.2);tone(165,.4,'sawtooth',.35,0,34)}
  if(key==='warp'||key==='jet')tone(300,.31,'triangle',.44,0,2200);
  if(key==='wall')tone(410,.11,'square',.15,0,180);
 }
 return {play,toggle,init};
})();
