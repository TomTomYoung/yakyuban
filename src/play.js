'use strict';
(()=>{
 const $=id=>document.getElementById(id),R=Rules,svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
 const ui=$('controls'),modal=$('modal'),board=$('stadium'),draft=$('draft');
 const levels=['やさしい','ふつう','つよい'],lengths=[1,3,5,9],stages=['夕焼け湾岸','青空パーク','月夜球場'];
 const cfg={mode:0,level:1,length:1,stage:0};
 let g=R.init(),phase='menu',clock=0,me=0,online=false,host=false,joinRound=0,remoteReady=-1;
 let pending=[],type=0,lane=0,pitch=null,decision,flight,resolved,botTime;
 let batAt=-10,now=0,paused=false,overlay='',packed=0,autoPitch=false;
 let best=null,replay=null;
 const v={theme:0,parts:[],tail:[],shake:0,swing:0,ball:null,progress:null};
 const meBat=()=>R.batting(g)===me,cpu=()=>cfg.mode===0&&!meBat(),local=()=>cfg.mode===1;
 const canSwing=()=>local()||meBat(),canPitch=()=>local()||!meBat();
 const name=i=>cfg.mode===0?(i===me?'YOU':'CPU'):local()?'PLAYER '+(i+1):i===me?'YOU':'RIVAL';
 const label=i=>cfg.mode===0?(i===me?'あなた':'CPU'):local()?(i+1)+'P':i===me?'あなた':'相手';
 const fresh=()=>Math.floor(Math.random()*2147483647);
 const inningText=()=>R.inning(g)+'回'+(R.batting(g)?'裏':'表');
 const btn=(id,html,cls='',extra='')=>'<button data-id="'+id+'" class="'+cls+'" '+extra+'>'+html+'</button>';
 const primary=(id,text,cls='')=>btn(id,svg('play')+text,'primary '+cls);
 const title=(symbol,text,sub='')=>'<div class="sectionTitle">'+svg(symbol)+text+'<small>'+sub+'</small></div>';
 function setPhase(key){phase=key;clock=0}
 function score(){
  $('inning').textContent=phase==='over'?'試合終了':inningText();
  $('maxinning').textContent=g.length+'回制';
  for(let i=0;i<2;i++){
   $('pilot'+i).textContent=name(i);
   $('run'+i).textContent=g.runs[i];
   const el=$('side'+i).querySelector('.atk');
   el.textContent=i===R.batting(g)&&phase!=='over'?'攻撃':'';
  }
  $('bso').innerHTML=['B','S','O'].map((s,i)=>'<b style="color:'+['#52ecc1','#ffdd48','#ff625d'][i]+'">'+s+'</b><div style="--lamp:'+['#3febbb','#ffdb3f','#ff5b50'][i]+'">'+Array.from({length:[3,2,2][i]},(_,j)=>'<i class="'+(j<[g.ball,g.strike,g.out][i]?'lit':'')+'"></i>').join('')+'</div>').join('');
  [...document.querySelectorAll('.bases i')].forEach((el,i)=>el.classList.toggle('on',!!g.bases[i]));
 }
 function cue(msg='',top=false){
  $('cue').textContent=msg;$('cue').className=top?'call':'';$('cue').hidden=!msg;
 }
 function flash(msg='',tip='',color='#ffde45'){
  const el=$('flash');el.hidden=!msg;
  if(!msg){el.replaceChildren();return}
  el.innerHTML='<strong style="color:'+color+'">'+msg+'</strong>'+(tip?'<span>'+tip+'</span>':'');
  el.getAnimations?.().forEach(a=>{a.cancel();a.play()});
 }
 function clearStage(){
  flash();cue();draft.hidden=true;batAt=-10;
  Object.assign(v,{theme:cfg.stage,ball:null,tail:[],parts:[],shake:0,swing:0,wind:false,throwing:false,zone:false,progress:null});
  board.classList.remove('batting');
 }
 function step(id,key,arr){
  return '<div class="setting">'+key+'<div class="step">'+btn(id+'-',svg('left'),'','aria-label="'+key+'を前へ"')+arr[cfg[id]]+btn(id+'+',svg('right'),'','aria-label="'+key+'を次へ"')+'</div></div>';
 }
 function menu(){
  online=false;overlay='';best=replay=null;Link.close();pending=[];me=0;paused=false;joinRound++;autoPitch=false;
  if(modal.open)modal.close();
  setPhase('menu');clearStage();$('hold').hidden=true;$('guide').hidden=false;
  g=R.init(lengths[cfg.length]);score();
  ui.innerHTML=title('pad','対戦モード')+'<div class="modes">'+['CPU戦','ふたり','通信対戦'].map((s,i)=>btn('mode'+i,svg(['cpu','pair','net'][i])+s,cfg.mode===i?'on':'','aria-pressed="'+(cfg.mode===i)+'"')).join('')+'</div>'+
   (cfg.mode===0?step('level','CPUの強さ',levels):'<div class="note">'+(local()?'同じ端末で対戦。1Pが先攻、2Pが後攻です。':'コードを交換して2台で対戦。主催者の設定を使います。')+'</div>')+
   step('length','イニング',lengths.map(x=>x+' 回'))+step('stage','球場',stages)+primary('start',cfg.mode===2?'通信対戦へ':'プレイボール');
 }
 function begin(seed){
  overlay='';best=replay=null;g=R.init(lengths[cfg.length],seed);pending=[];remoteReady=-1;autoPitch=false;
  paused=false;if(modal.open)modal.close();
  $('hold').hidden=false;$('guide').hidden=online;
  Sound.play('start');choose();
 }
 function modNames(i){return g.gear[i].map(k=>R.mods[k][0]).join('・')||'なし'}
 function choose(){
  setPhase('draft');clearStage();score();
  const b=R.batting(g),selectable=canSwing(),opts=R.choices(g);
  const head=label(b)+'の改造タイム';
  draft.innerHTML='<h2>'+head+'</h2><p>'+(selectable?'この試合で使う改造を１つ選んでください':label(b)+'が改造を選択中…')+'</p><div class="cards">'+opts.map((id,j)=>{
   const [n,d,kind]=R.mods[id],color={'打撃':'#ffda54','盤面':'#53e6cd','守備':'#64bdff','走塁':'#ff8ead'}[kind];
   return btn('mod-'+id,'<small>'+kind+'</small><canvas id="badge'+j+'" width="48" height="48"></canvas><b>'+n+'</b><span>'+d+'</span>','','style="--tint:'+color+'" '+(selectable?'':'disabled'));
  }).join('')+'</div>';
  draft.hidden=false;opts.forEach((id,j)=>Art.modBadge('badge'+j,id));
  ui.innerHTML=title('wrench','改造パーツ',inningText())+'<div class="inset">攻撃の前に１つ追加。<br>効果は試合終了まで続きます。</div>'+
   [0,1].map(i=>'<div class="mods"><b style="color:var(--'+(i?'blue':'red')+')">'+R.teams[i]+'</b><br>'+modNames(i)+'</div>').join('')+
   '<div class="note">'+(selectable?'カードを選択すると試合が始まります。':'対戦相手の選択を待っています。')+'</div>';
 }
 function select(id,remote=false){
  if(phase!=='draft'||(!remote&&!canSwing())||!R.equip(g,id))return;
  if(online&&!remote)Link.send(['mod',g.half,id]);
  Sound.play('draft');draft.hidden=true;
  setPhase('intro');flash(R.mods[id][0]+'！',label(R.batting(g))+'が装着　／　'+inningText());
  score();panel();
 }
 function panel(){
  const b=R.batting(g),both=local(),hitting=canSwing();
  board.classList.toggle('batting',hitting);
  const info='<div class="mods">'+svg('wrench')+' '+modNames(b)+'</div>';
  if(canPitch()){
   const chooseType=R.pitches.map((txt,i)=>btn('pitch'+i,txt,!both&&i===type?'on':'')).join('');
   ui.innerHTML=title('ball',both?label(1-b)+' 投球':'あなたの投球',both?label(b)+' 打撃':'守備中')+
   '<div class="picks">'+chooseType+'</div><div class="row course">'+['左','中央','右'].map((s,i)=>btn('lane'+i,s,i===lane+1?'on':'')).join('')+'</div>'+
   '<div class="note">'+(both?'投手は 1〜4 で球種、Enter で投球。打者は Space か球場タップ。':'消える魔球は見送られるとボール。球種を混ぜて三振を狙おう。')+'</div>'+
   (cfg.mode===0?btn('auto',autoPitch?'自動投球　ON':'自動投球　OFF',autoPitch?'on':''):'')+
   primary('throw','投げる','action');
  }else{
   ui.innerHTML=title('ball','あなたの打席','攻撃中')+info+
    '<div class="inset">ボールがホームの<span class="callout">黄色い枠</span>に重なる瞬間にスイング！<br>消える魔球は見送ろう。</div>'+
    '<div class="note">早めで左、遅めで右へ打ち分け。<br>スペースキーか球場タップでも操作できます。</div>'+
    primary('swing','スイング','action');
  }
  lockButtons();
 }
 function lockButtons(){
  const waiting=phase==='ready',ok=!online||remoteReady===g.turn;
  ui.querySelectorAll('.picks button,.course button,[data-id="throw"]').forEach(el=>el.disabled=!waiting||autoPitch);
  const fire=ui.querySelector('[data-id="throw"]');
  if(fire){
   fire.disabled=!waiting||!ok||autoPitch;
   fire.innerHTML=svg('play')+(waiting?(autoPitch?'自動投球中':ok?'投げる':'相手の準備中'):'投球中');
  }
  const hit=ui.querySelector('[data-id="swing"]');
  if(hit)hit.disabled=phase!=='pitch'||decision!==undefined;
 }
 function ready(){
  setPhase('ready');flash();score();type=0;lane=0;v.progress=null;v.zone=true;v.active=false;v.lane=0;
  v.ball=null;v.tail=[];v.wind=false;v.throwing=false;v.swing=0;batAt=-10;
  decision=undefined;flight=null;panel();
  if(online&&meBat())Link.send(['ready',g.turn]);
  cue(local()?'投手は Enter ／ 打者は Space':meBat()?online?'相手の投球を待っています':'投球に備えよう':autoPitch?'CPU に自動投球中':'球種とコースを選ぼう',true);
 }
 function cpuPitch(){
  let k=R.roll(g.seed,1000+g.turn*2),x=R.roll(g.seed,1001+g.turn*2);
  if(!g.turn)return fire(0,0);
  const p=k<[.48,.33,.27][cfg.level]?0:k<.65?1:k<.83||g.ball>=3?2:3;
  fire(p,x<.33?-1:x<.67?0:1);
 }
 function fire(t=type,x=lane){
  if(phase!=='ready'||(online&&!meBat()&&remoteReady!==g.turn))return;
  if(online&&!meBat())Link.send(['pitch',g.turn,t,x]);
  pitch=R.pitch(g,t,x,cfg.mode===0?cfg.level:1);
  decision=undefined;botTime=cpu()?R.cpuTiming(g,pitch,cfg.level):null;g.previous=t;
  setPhase('wind');v.wind=true;v.lane=x;cue('セット…',true);lockButtons();
 }
 function swing(){
  if(!canSwing()||phase!=='pitch'||decision!==undefined||paused)return;
  const time=R.clamp(clock+R.clamp((performance.now()-last)/1000,0,.075),0,pitch.time+pitch.window+.02);
  decide(time-pitch.time);
 }
 function decide(error){
  if(online&&meBat())Link.send(['swing',g.turn,error]);
  decision=error;lockButtons();
 }
 function contact(){
  let play=R.shoot(g,pitch,decision);
  if(decision!==null){batAt=now;Sound.play('swing')}
  v.zone=false;v.progress=null;v.tail=[];v.ball=null;v.throwing=false;cue();
  flight=play;packed=0;
  if(play.frames.length){
   setPhase('flight');Sound.play(play.perfect?'perfect':'bat');
   burst(240+pitch.x,309,'#fffa85',play.perfect?24:11);
   if(play.perfect){v.shake=2;cue('ジャストミート！',true)}
  }else{
   setPhase('miss');Sound.play('catch');
   cue(pitch.type===3?'消える魔球！':R.pitches[pitch.type],true);
  }
 }
 function result(){
  const item=flight;
  const before=item.frames.length?JSON.parse(JSON.stringify(g)):null;
  resolved=R.apply(g,item);
  if(before&&item.kind!=='foul'){
   const rank=resolved.run*3+item.bases+item.events.length*1.5+Number(g.done)*2;
   if(!best||best.rank<=rank)best={rank,game:before,play:item,caption:resolved.label,runs:resolved.run};
  }
  const {label:call,run}=resolved;
  setPhase('result');score();cue();v.zone=false;v.ball=null;v.tail=[];
  const strike=item.kind==='strike'||item.kind==='out',hr=item.bases===4;
  flash(call,(run?'＋'+run+'点　':'')+(g.done&&g.runs[1]>g.runs[0]&&R.batting(g)?'サヨナラ！':resolved.change?'３アウト チェンジ':item.tip),strike?'#ff937d':item.kind==='hit'?'#ffde41':'#f5ffff');
  if(hr||run){
   Sound.play(hr?'home':'run');v.shake=hr?3:1;
   for(let x of [80,240,400])burst(x,110,'#ffdf52',36);
  }else Sound.play(item.kind==='hit'?'hit':strike&&resolved.ab?'out':'catch');
 }
 function highlight(){
  if(!best||replay)return;
  clearStage();replay=best;clock=0;packed=0;flight=replay.play;
  const game=replay.game,at=R.inning(game)+'回'+(R.batting(game)?'裏':'表');
  cue('▶ REPLAY　'+at+'　'+R.teams[R.batting(game)]+'　0.5倍速',true);
  batAt=now;Sound.play(flight.perfect?'perfect':'bat');
  burst(240+flight.frames[0][0],309,'#ffdf51',18);
  ui.innerHTML=title('ball','ハイライト','REPLAY')+
   '<div class="inset">'+at+'　'+R.teams[R.batting(game)]+'<br>'+R.pitches[game.previous]+'を打ち返した一打</div>'+
   '<div class="mods">'+game.gear[R.batting(game)].map(id=>R.mods[id][0]).join('・')+'</div>'+primary('skip','結果に戻る');
 }
 function finish(silent=false){
  replay=null;setPhase('over');clearStage();score();if(!silent)Sound.play('end');
  const [a,b]=g.runs,winner=+(b>a);
  flash(a===b?'引き分け！':R.teams[winner]+'の勝利！',a+' － '+b+'　試合終了');
  const stat=(key,val)=>'<div class="stat"><span>'+key+'</span><b>'+val+'</b></div>';
  ui.innerHTML=title('ball','試合結果',g.turn+' 球')+'<div class="inset">'+stat('得点',a+' － '+b)+stat('安打',g.hits.join(' － '))+stat('本塁打',g.homers.join(' － '))+'</div>'+
   (best?btn('highlight',svg('play')+' ハイライト再生','on'):'')+'<div class="row finalRow">'+btn('details','得点表')+btn('home','タイトルへ')+'</div>'+primary('again',online?'再戦を希望':'もう一試合');
  board.classList.remove('batting');
 }
 function burst(x,y,color,n,caption=''){
  for(let i=0;i<n;i++){
   const t=Math.random()*6.28,s=25+Math.random()*94;
   v.parts.push({x,y,vx:s*Math.cos(t),vy:s*Math.sin(t)-40,life:.3+Math.random()*.52,size:1+pxrand(3),color:i%4===0?'#ffffff':i%4===1?'#ff6548':color});
  }
  if(caption)v.parts.push({x,y,vx:0,vy:-37,life:.61,color:'#fffbd3',caption});
 }
 const pxrand=n=>Math.floor(Math.random()*n);
 function stepFlight(){
  const k=Math.min(flight.frames.length-1,Math.floor(clock*(replay?51:102)));
  const [x,y,z]=flight.frames[k];
  v.ball={x,y,z};v.hot=flight.perfect;v.tail=flight.frames.slice(Math.max(0,k-9),k);
  while(packed<flight.events.length&&flight.events[packed].i<=k){
   const e=flight.events[packed++],pt=Art.screen(e.x,e.y);
   if(e.kind==='bomb'){v.shake=3.4;burst(...pt,'#ffca41',35,'BOOM!');cue('地雷で打球が急上昇！',true)}
   else if(e.kind==='pin'||e.kind==='drone'){
    burst(...pt,'#ffe864',22,e.kind==='pin'?'PING!':'SAVE!');cue(e.kind==='pin'?'バンパーが打球を弾いた！':'救援ドローン発動！',true);
   }
   else if(e.kind==='wall')burst(...pt,'#99ccff',6);
   else{burst(...pt,'#33ebff',18,e.kind==='exit'?'':e.kind==='jet'?'JET!':'WARP!');cue(e.kind==='jet'?'ジェット加速！':'ワープ！',true)}
   Sound.play(e.kind);
  }
  if(k>=flight.frames.length-1&&clock>.16){
   if(!replay)result();
   else if(!replay.ended){
    replay.ended=clock;flash(replay.caption,replay.runs?'＋'+replay.runs+'点':'');
    Sound.play(replay.play.bases===4?'home':replay.play.bases?'hit':'out');
   }
  }
 }
 function tick(dt){
  clock+=dt;now+=dt;v.shake=Math.max(0,v.shake-dt*12);
  const moving=now-batAt;
  v.swing=moving<.12?moving/.12:moving<.24?1:Math.max(0,1-(moving-.24)*6);
  for(const p of v.parts){p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;if(!p.caption)p.vy+=dt*172}
  v.parts=v.parts.filter(p=>p.life>0);
  if(replay){
   if(!replay.ended)stepFlight();
   else if(clock>replay.ended+1.4){delete replay.ended;finish(true)}
   return;
  }
  if(online)drain();
  if(phase==='draft'&&cpu()&&clock>1.2){
   const opts=R.choices(g).filter(id=>R.inning(g)!==g.length||R.mods[id][2]!=='守備');
   const pool=opts.length?opts:R.choices(g);select(pool[Math.floor(R.roll(g.seed,g.half+199)*pool.length)],true);
  }else if(phase==='intro'&&clock>1.35)ready();
  else if(phase==='ready'&&cfg.mode===0&&clock>.48&&(meBat()||autoPitch))cpuPitch();
  else if(phase==='wind'&&clock>.52){
   setPhase('pitch');cue();v.wind=false;v.throwing=true;v.hot=false;Sound.play('throw');lockButtons();
  }else if(phase==='pitch'){
   const k=clock/pitch.time;
   const ball=R.delivery(pitch,clock);
   v.progress=Math.min(1.16,k);v.active=Math.abs(clock-pitch.time)<=pitch.window;
   v.throwing=clock<.24;
   if(!ball.gone&&k<=1.19){
    v.ball=ball;v.tail.push([ball.x,ball.y,ball.z]);v.tail=v.tail.slice(-4);
   }else{
    if(ball.gone&&v.ball){burst(...Art.screen(v.ball.x,v.ball.y),'#c895ff',15);Sound.play('warp')}
    v.ball=null;v.tail=[];v.active=false;
   }
   if(cpu()&&decision===undefined&&botTime!==null&&clock>=pitch.time+botTime)decide(botTime);
   if(clock>pitch.time+pitch.window+.025&&decision===undefined){
    if(online&&!meBat())cue('相手の打撃を待っています',true);
    else decide(null);
   }
   if(decision!==undefined&&(decision===null?clock>=pitch.time+pitch.window:clock>=pitch.time+decision))contact();
  }else if(phase==='flight')stepFlight();
  else if(phase==='miss'&&clock>.29)result();
  else if(phase==='result'&&clock>(resolved.change||resolved.run||g.done?1.7:1.13)){
   if(g.done)finish();
   else if(resolved.change){R.changeSides(g);choose()}
   else ready();
  }
 }
 let last=performance.now(),drawAt=0;
 function frame(ts){
  const dt=R.clamp((ts-last)/1000,0,.075);last=ts;
  if(!paused){
   tick(dt);
   if(ts-drawAt> (phase==='menu'||phase==='draft'?40:0)){Art.paint(replay?replay.game:g,v,now);drawAt=ts}
  }
  requestAnimationFrame(frame);
 }
 function popup(key,heading,html,stop=!online){
  overlay=key;paused=stop;
  modal.innerHTML='<div class="head"><h2>'+heading+'</h2>'+btn('close',svg('cross'),'','aria-label="閉じる"')+'</div>'+html;
  if(!modal.open)modal.showModal();
 }
 function dismiss(){
  if(overlay==='link'||overlay==='lost'){menu();return}
  modal.close();paused=false;overlay='';last=performance.now();
 }
 function guide(){
  popup('help','遊び方',
   '<h3>01　攻撃前に改造</h3><p>３枚の候補から１枚を選びます。打撃・走塁・盤面パーツは自分の攻撃中、守備パーツは自分の守備中に発動。試合中は効果が積み重なります。</p>'+
   '<h3>02　タイミングを合わせて打つ</h3><p>ボールがホームの黄色い枠に来たら、<b class="callout">Space または球場をタップ</b>。右のゲージが黄色に入るのも目印です。早めで左、遅めで右、芯に当たればホームランのチャンス！</p>'+
   '<h3>03　ポケットを狙おう</h3><p>1B・2B・3Bはそれぞれ単打・二塁打・三塁打。HRとフェンス越えは本塁打。野手に捕まるか球が止まるとアウト。赤い地雷で跳ね上がり、光る穴に入るとワープします。</p>'+
   '<h3>04　守備で投げ分け</h3><p><b class="callout">1〜4</b> で球種、<b class="callout">A・S・D</b> でコースを選び <b class="callout">Enter</b> で投球。消える魔球は振ればストライク、見送ればボール。４ボールで出塁、３ストライクで三振、３アウトで交代です。</p>'+
   '<p>ふたり対戦では投手が Enter、打者が Space を使い、攻守交代で操作も入れ替えます。球種は画面に表示されません。最終回同点は引き分けです。</p>'+primary('close','わかった'));
 }
 function hold(){
  if(phase==='menu'||modal.open)return;
  const text=[0,1].map(i=>'<h3>'+R.teams[i]+'</h3><p>'+modNames(i)+'</p>').join('');
  popup('pause',online?'試合メニュー':'タイム！',text+(online?'<p>通信中は試合が続きます。タイトルへ戻ると接続が切れます。</p>':'')+
   '<div class="row">'+btn('home','タイトルへ')+btn('close','試合に戻る','on')+'</div>');
 }
 function details(){
  popup('details','イニング別の得点',Array.from({length:g.length},(_,i)=>'<div class="stat">'+(i+1)+'回 <b>'+g.byInning.map(a=>a[i]??'×').join('　－　')+'</b></div>').join('')+'<p>左がフォックス、右がシャークスです。</p>');
 }
 let replaySelf=false,replayOther=false,stageCode='';
 const invite=()=>location.hash.match(/^#room=([a-zA-Z0-9_-]{24})$/)?.[1]||'';
 async function roomLink(){
  const id=invite(),seq=++joinRound;host=!id;me=host?0:1;
  netText('通信を準備中…');modal.querySelector('[data-id="room"]').disabled=true;
  try{
   const room=await Link.relay(id,()=>{
    if(seq!==joinRound)return;
    online=true;replaySelf=replayOther=false;
    if(host)hostStart();
    else {history.replaceState(null,'',location.pathname);netText('接続完了。試合開始を待っています。')}
   },readPacket,lost);
   if(seq!==joinRound){Link.close();return}
   if(!host||online)return;
   stageCode=location.origin+'/#room='+room;
   popup('link','対戦相手を待っています','<p>５分以内にこのリンクを相手に送ってください。相手が参加すると試合が始まります。</p>'+
    '<textarea readonly id="outgoing" rows="3" aria-label="招待リンク"></textarea>'+
    '<div class="row">'+btn('copy','招待リンクをコピー')+'</div><p id="netStatus"></p>'+
    '<p>localhost で開いた場合は、リンクの localhost を主催者PCの LAN 内アドレスに置き換えて共有してください。</p>');
   $('outgoing').value=stageCode;
  }catch{if(seq===joinRound&&overlay==='link'){netText('接続できません。部屋の有効期限とネットワークを確認してください。');modal.querySelector('[data-id="room"]').disabled=false}}
 }
 function connect(){
  if(Link.hasRelay){
   popup('link','通信対戦','<p>同じサーバーに接続する２人で対戦します。招待リンクは配信に映さず直接相手に送ってください。</p><p id="netStatus"></p>'+primary('room',invite()?'対戦に参加する':'招待リンクを作る'));
   return;
  }
  if(!Link.available()){
   popup('link','通信対戦','<p>このブラウザでは WebRTC が使えません。新しい Chrome や Edge で開いてください。</p>');return;
  }
  popup('link','通信対戦',
   '<p>同じバージョンを開いた２人で接続コードを交換します。主催者が先攻です。カメラ・マイクは使いません。</p>'+
   '<div class="inset">接続コードには通信先情報が含まれます。信頼できる相手に個別に渡し、配信には映さないでください。</div>'+
   '<p><label><input id="stun" type="checkbox" checked> インターネット経由で接続する</label><br>有効時は Google の STUN サーバーを利用します。同じ LAN 専用なら両方でチェックを外せます。回線によっては直接接続できません。</p>'+
   primary('host','部屋を作る')+'<h3>招待された方</h3><textarea id="code" rows="3" aria-label="招待コード" placeholder="相手からの招待コードを貼り付け"></textarea>'+
   '<div class="row">'+btn('join','返信コードを作る')+'</div><p id="netStatus" role="status"></p>');
 }
 const netText=s=>{if($('netStatus'))$('netStatus').textContent=s};
 function lost(){
  if(!online&&overlay!=='link')return;
  const keep=online&&phase!=='over'&&phase!=='menu';
  online=false;pending=[];Link.close();
  popup('lost','接続が切れました',keep?'<p>現在の得点と改造を引き継ぎ、相手を CPU に変更できます。</p><div class="row">'+btn('home','タイトルへ')+btn('fallback','CPU 戦で続行','on')+'</div>':'<p>コードを作り直すか、同じ LAN で試してください。直接通信を制限している回線では接続できません。</p>'+primary('home','タイトルへ'),true);
 }
 async function signaling(create){
  host=create;me=host?0:1;
  const seq=++joinRound,code=$('code').value.trim(),internet=$('stun').checked;
  netText('接続コードを準備中…');modal.querySelectorAll('[data-id="host"],[data-id="join"]').forEach(b=>b.disabled=true);
  try{
   stageCode=await Link.create(host,internet,code,()=>{
    if(seq!==joinRound)return;
    online=true;replaySelf=replayOther=false;
    if(host)hostStart();
    else netText('接続完了。試合の開始を待っています。');
   },readPacket,lost);
   if(seq!==joinRound||online||overlay!=='link')return;
   popup('link',host?'招待コード':'返信コード','<p>'+(host?'① このコードを対戦相手に送ってください。':'このコードを主催者に送ってください。主催者が接続すると試合が始まります。')+'</p>'+
    '<textarea id="outgoing" aria-label="送信用コード" rows="3" readonly></textarea><div class="row">'+btn('copy','コードをコピー')+'</div>'+
    (host?'<p>② 相手の返信コードをここに貼り付けます。</p><textarea id="reply" rows="3" aria-label="返信コード"></textarea>'+primary('accept','接続する'):'')+
    '<p id="netStatus" role="status"></p>'+btn('resetLink','作り直す'));
   $('outgoing').value=stageCode;
  }catch(e){
   if(seq!==joinRound)return;
   Link.close();netText(e.message==='network'?'接続経路が見つかりません。別の回線か、付属サーバーでの対戦をお試しください。':'コードを確認できません。招待コード全体を貼り直してください。');
   modal.querySelectorAll('[data-id="host"],[data-id="join"]').forEach(b=>b.disabled=false);
  }
 }
 function hostStart(){
  const seed=fresh();replaySelf=replayOther=false;
  if(Link.send(['start',cfg.length,cfg.stage,seed]))begin(seed);
 }
 function readPacket(packet){
  if(!online)return;
  const [cmd,a,b,d]=packet,integer=Number.isInteger;
  if(cmd==='start'&&!host&&(phase==='menu'||replaySelf)&&integer(a)&&lengths[a]&&integer(b)&&stages[b]&&integer(d)){
   cfg.length=a;cfg.stage=b;replaySelf=replayOther=false;begin(d);return;
  }
  if(cmd==='replay'){
   replayOther=true;if(replaySelf&&host)hostStart();
   else if(phase==='over')cue('相手が再戦を希望しています',true);
   return;
  }
  if(cmd==='ready'&&integer(a)&&a>=g.turn&&a<=g.turn+1){remoteReady=a;if(phase==='ready')lockButtons();return}
  if(!integer(a)||pending.length>12)return;
  if(cmd==='mod'&&Object.hasOwn(R.mods,b)&&typeof b==='string'&&a>=g.half&&a<=g.half+1||
     cmd==='pitch'&&integer(b)&&R.pitches[b]&&integer(d)&&Math.abs(d)<=1&&a===g.turn||
     cmd==='swing'&&(b===null||(Number.isFinite(b)&&Math.abs(b)<2))&&a===g.turn)pending.push(packet);
 }
 function drain(){
  while(pending.length){
   const [cmd,id,k,d]=pending[0];
   if(cmd==='mod'&&phase==='draft'&&!meBat()&&id===g.half)select(k,true);
   else if(cmd==='pitch'&&phase==='ready'&&meBat()&&id===g.turn)fire(k,d);
   else if(cmd==='swing'&&!meBat()&&id===g.turn&&(phase==='wind'||phase==='pitch')&&decision===undefined)decide(k);
   else if(id>=(cmd==='mod'?g.half:g.turn))break;
   pending.shift();
  }
 }
 function action(key){
  Sound.init();
  if(key==='close')return dismiss();
  if(key==='home')return menu();
  if(key==='highlight')return highlight();
  if(key==='skip'&&replay){delete replay.ended;return finish(true)}
  if(key==='details')return details();
  if(key==='again'&&phase==='over'){
   if(!online)return begin(fresh());
   replaySelf=true;Link.send(['replay']);cue('再戦の返事を待っています',true);
   if(host&&replayOther)hostStart();return;
  }
  if(key==='fallback'&&overlay==='lost'){
   cfg.mode=0;cfg.level=1;paused=false;overlay='';modal.close();$('guide').hidden=false;
   if(['wind','pitch','ready'].includes(phase))ready();
   else if(phase==='draft')choose();
   else panel();
   score();return;
  }
  if(key==='room')return roomLink();
  if(key==='host'||key==='join')return signaling(key==='host');
  if(key==='resetLink'){joinRound++;Link.close();return connect()}
  if(key==='copy'){
   $('outgoing').select();
   try{if(document.execCommand('copy'))return netText('コピーしました。')}catch{}
   if(navigator.clipboard)navigator.clipboard.writeText(stageCode).then(()=>netText('コピーしました。')).catch(()=>netText('選択したコードを手動でコピーしてください。'));
   else netText('選択したコードを手動でコピーしてください。');
   return;
  }
  if(key==='accept'){
   const ok=modal.querySelector('[data-id="accept"]');ok.disabled=true;netText('接続中…');
   Link.accept($('reply').value.trim()).catch(()=>{ok.disabled=false;netText('返信コードを確認してください。')});return;
  }
  if(phase==='menu'){
   if(key==='start')return cfg.mode===2?connect():begin(fresh());
   if(key.startsWith('mode'))cfg.mode=Number(key.at(-1));
   else{
    const prop=key.slice(0,-1),count={length:lengths.length,stage:stages.length,level:levels.length}[prop];
    if(!count)return;
    cfg[prop]=(cfg[prop]+count+(key.endsWith('+')?1:-1))%count;
   }
   Sound.play('menu');return menu();
  }
  if(key.startsWith('mod-'))return select(key.slice(4));
  if(key==='swing')return swing();
  if(key==='auto'){
   autoPitch=!autoPitch;
   if(phase==='ready')cue(autoPitch?'CPU に自動投球中':'球種とコースを選ぼう',true);
   return panel();
  }
  if(phase!=='ready'||!canPitch()||autoPitch)return;
  if(key==='throw')return fire();
  if(key.startsWith('pitch'))type=Number(key.at(-1));
  else if(key.startsWith('lane')){lane=Number(key.at(-1))-1;v.lane=lane}
  Sound.play('menu');panel();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-id]');
  if(!b||b.disabled)return;
  if(b.dataset.id==='swing'&&e.detail)return;
  action(b.dataset.id);
 });
 document.addEventListener('pointerdown',e=>{
  Sound.init();
  if(!e.isPrimary||e.button!==0||modal.open)return;
  if((e.target===$('field')||e.target.closest('[data-id="swing"]'))&&phase==='pitch'&&canSwing()){e.preventDefault();swing()}
 });
 $('guide').onclick=()=>{Sound.init();guide()};
 $('hold').onclick=hold;
 $('sound').onclick=()=>{
  const on=Sound.toggle();$('sound').innerHTML=svg(on?'audio':'silent');
  $('sound').setAttribute('aria-label',on?'音を切る':'音を出す');
 };
 if(!document.fullscreenEnabled)$('full').hidden=true;
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('full').hidden=true}
 };
 modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 window.addEventListener('keydown',e=>{
  if(modal.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)hold();return}
  if(phase==='menu'){
   if(e.code==='Space'&&e.target===document.body&&!e.repeat){e.preventDefault();action('start')}
   return;
  }
  if(phase==='over')return;
  if(phase==='draft'){
   if(!e.repeat&&/^Digit[123]$/.test(e.code)&&canSwing()){
    const id=R.choices(g)[Number(e.key)-1];if(id)select(id);
   }
   return;
  }
  if(!['Space','Enter','KeyA','KeyS','KeyD','Digit1','Digit2','Digit3','Digit4'].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='Space')return swing();
  if(!canPitch()||phase!=='ready')return;
  if(e.code==='Enter')action('throw');
  if(e.code.startsWith('Digit'))action('pitch'+(Number(e.code.at(-1))-1));
  if(e.code.startsWith('Key'))action('lane'+'ASD'.indexOf(e.code.at(-1)));
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!online&&phase!=='menu'&&phase!=='over'&&!modal.open)hold();
 });
 Art.emblems();if(Link.hasRelay&&invite())cfg.mode=2;menu();if(Link.hasRelay&&invite())connect();requestAnimationFrame(frame);
})();
