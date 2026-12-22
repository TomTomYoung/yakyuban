'use strict';
// Board coordinates are measured from home plate. Rendering foreshortens depth.
const Rules = (() => {
 const teams=['フォックス','シャークス'], pitches=['ストレート','カーブ','超スロー','消える魔球'];
 const mods={
  bat:['巨大バット','打てる時間が35%長くなり、芯で捉えやすくなる。','打撃'],
  boom:['地雷原','内野に地雷を3個追加。踏んだ打球が空高く跳ねる。','盤面'],
  gate:['ワープ増設','内野からフェンス前へ直行する緑のゲートを開く。','盤面'],
  shift:['鉄壁シフト','守備のとき、外野の隙間に捕球人形を2体追加。','守備'],
  slope:['傾く球場','打球が左右どちらかへ曲がり続ける。方向は一球ごとに反転。','盤面'],
  rocket:['ロケット砲','打球の初速を20%上げ、フェンスを越えやすくする。','打撃'],
  magnet:['お宝ポケット','すべての安打ポケットの入り口を広げる。','盤面'],
  glove:['ビッググラブ','味方の野手全員の捕球範囲と高さが大きくなる。','守備'],
  lucky:['ラッキーゾーン','両端の１Ｂポケットがホームランに変わる。引っ張り・流し打ちが狙い目。','盤面'],
  rescue:['救援ドローン','外野フェンスから跳ね返る打球を１球につき１度、上空へ打ち返す。','盤面'],
  pin:['ピンボール','外野に反発バンパーを２つ設置。打球の向きを中央へ弾き返す。','盤面'],
  hustle:['全力疾走','ヒットのとき、塁上の走者が追加でもう１つ先の塁まで進む。','走塁'],
  turbo:['ジェット送風','内野の左右に加速パネルを設置。通過すると一気に外野へ。','盤面']
 };
 const radius=265,limit=.92,slots=[1,2,1,3,4,3,1,2,1].map((n,i)=>({angle:(i-4)*.205,n}));
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 function roll(seed,n){
  let a=(seed+Math.imul(n,0x9e3779b9))|0;
  a=Math.imul(a^(a>>>16),0x21f0aaad);a=Math.imul(a^(a>>>15),0x735a2d97);
  return ((a^(a>>>15))>>>0)/4294967296;
 }
 function init(length=3,seed=1){
  return {length,seed,half:0,turn:0,previous:-1,ball:0,strike:0,out:0,bases:[0,0,0],
   runs:[0,0],hits:[0,0],homers:[0,0],gear:[[],[]],byInning:[[],[]],done:false};
 }
 const batting=g=>g.half%2, inning=g=>1+(g.half>>1);
 function choices(g){
  let available=Object.keys(mods).filter(m=>!g.gear[batting(g)].includes(m));
  if(g.half===2*g.length-1){
   const attack=available.filter(m=>mods[m][2]!=='守備');
   if(attack.length)available=attack;
  }
  const take=(a,i)=>a[Math.floor(roll(g.seed,g.half*9+i)*a.length)];
  let out=[];
  // Give each opening a visible, interactive change and an alternative hitting tool.
  if(g.half<2)out=['bat',take(['boom','gate','turbo'],3),take(g.half===2*g.length-1?['magnet','slope','rocket']:['shift','slope','glove'],4)];
  while(out.length<Math.min(3,available.length))out.push(take(available.filter(m=>!out.includes(m)),out.length));
  return out;
 }
 function equip(g,id){
  if(!choices(g).includes(id)||g.gear[batting(g)].length!==inning(g)-1)return false;
  g.gear[batting(g)].push(id);g.byInning[batting(g)].push(0);return true;
 }
 function layout(g){
  const atk=g.gear[batting(g)],def=g.gear[1-batting(g)],has=m=>atk.includes(m);
  const guards=[[-99,125],[99,125],[-46,163],[46,163],[-152,166],[152,166],[0,211]];
  if(def.includes('shift'))guards.push([-37,192],[37,192]);
  const mines=[[-57,97],[57,97]];
  if(has('boom'))mines.push([0,135],[-86,147],[86,147]);
  const gates=[[-91,188,1],[91,188,0]];
  if(has('gate'))gates.push([-26,66,3],[26,66,2]);
  const jets=has('turbo')?[[-38,116],[38,116]]:[];
  return {guards,mines,gates,jets,lucky:has('lucky'),pins:has('pin')?[[-55,204],[55,204]]:[],rescue:has('rescue'),glove:def.includes('glove'),bat:has('bat'),rocket:has('rocket'),
   slope:has('slope')?(g.turn%2?1:-1):0,mouth:has('magnet')?.096:.072};
 }
 function pitch(g,type,lane,level=1){
  const v=[.73,.89,1.1,.86][type]*[1.21,1,.86][level]*(.94+.12*roll(g.seed,g.turn+71));
  return {type,lane,x:lane*13,time:v,window:(g.gear[batting(g)].includes('bat')?.235:.174)*[1.18,1,.9][level]};
 }
 function cpuTiming(g,p,level){
  const k=roll(g.seed,5000+g.turn*3),u=roll(g.seed,5001+g.turn*3);
  const repeat=g.previous===p.type;
  if(p.type===3){
   if(k<([.32,.52,.69][level]+(repeat?.19:0)))return null;
   return -.04+u*.08;
  }
  if(k<[.29,.18,.08][level])return null;
  const variation=[.55,.36,.237][level]*(p.type===1?1.07:1)*(repeat?.83:1);
  const error=(u-.5)*2*variation;
  return error>p.window+.02?null:error;
 }
 function delivery(p,t){
  const k=t/p.time;
  return {x:p.x*k+(p.type===1?(p.lane>0?-1:1)*23*Math.sin(k*Math.PI):0),y:95-85*k,
   z:Math.max(0,11*(1-k)+Math.sin(k*Math.PI)*(p.type===2?16:4)),gone:p.type===3&&k>.8};
 }
 // Compute a trajectory once at a fixed rate. Peers animate the same sampled path.
 function shoot(g,p,error){
  const empty={frames:[],events:[],bases:0};
  if(p.type===3||error===null||Math.abs(error)>p.window){
   const kind=error===null&&p.type===3?'ball':'strike';
   return {...empty,kind,tip:error===null?(kind==='ball'?'魔球を見切った！':'見逃し'):p.type===3?'魔球に手を出した！':error<0?'振るのが早い！':'振るのが遅い！'};
  }
  const n=error/p.window,a=n*1.16+p.lane*.16,board=layout(g);
  const perfect=Math.abs(n)<.104;
  const speed=(283-61*Math.abs(n))*(board.rocket?1.2:1);
  let x=p.x,y=8,z=3,vx=Math.sin(a)*speed,vy=Math.cos(a)*speed;
  let vz=perfect?183:45+Math.max(0,1-Math.abs(n)*2)*56;
  const frames=[],events=[],used=new Set();
  const finish=(kind,bases=0,tip='')=>({frames,events,kind,bases,tip,perfect});
  const fx=(kind)=>events.push({kind,x,y,i:frames.length-1});
  const dt=1/120;
  for(let i=0;i<420;i++){
   vx+=(board.slope*103-vx*(z>0?.07:.5))*dt;vy-=vy*(z>0?.07:.5)*dt;
   x+=vx*dt;y+=vy*dt;vz-=300*dt;z+=vz*dt;
   if(z<=0){z=0;vz=vz< -34?-vz*.29:0}
   frames.push([x,y,z]);
   const rad=Math.hypot(x,y),ang=Math.atan2(x,y);
   if(i>13&&(Math.abs(a)>limit||Math.abs(ang)>limit||y<0))return finish('foul',0,n<0?'引っ張りすぎ！':'振り遅れ！');
   if(rad>=radius){
    if(z>=20){
     for(let j=1;j<=12;j++)frames.push([x+vx*j*dt,y+vy*j*dt,z+vz*j*dt-150*(j*dt)**2]);
     return finish('hit',4,'フェンス越え');
    }
    const slot=slots.find(s=>Math.abs(s.angle-ang)<=board.mouth);
    if(slot)return finish('hit',board.lucky&&Math.abs(slot.angle)>.8?4:slot.n,'ポケットイン');
    // A missed pocket bounces off the fence. It can ricochet into another slot.
    const dx=x/rad,dy=y/rad,dot=dx*vx+dy*vy;
    if(board.rescue&&!used.has('rescue')){
     used.add('rescue');fx('drone');
     x=dx*(radius-18);y=dy*(radius-18);vx=dx*86;vy=dy*86;vz=166;continue;
    }
    x=dx*(radius-1);y=dy*(radius-1);
    vx=(vx-2*dot*dx)*.61;vy=(vy-2*dot*dy)*.61;fx('wall');
   }
   const close=(q,r)=>Math.hypot(x-q[0],y-q[1])<r;
   for(const [j,q] of board.pins.entries()){
    if(z<=24&&!used.has('p'+j)&&close(q,14)){
     used.add('p'+j);fx('pin');vx=-Math.sign(x)*177;vy=192;vz=85;
    }
   }
   for(const [j,q] of board.gates.entries()){
    if(z>18||used.has('g'+j)||!close(q,12))continue;
    used.add('g'+j);used.add('g'+q[2]);fx('warp');
    const end=board.gates[q[2]];
    x=end[0];y=j<2?end[1]+5:224;
    vx=j<2?-vx*.61:Math.sign(x)*100;vy=Math.abs(vy)+52;vz=35;z=5;fx('exit');
   }
   for(const [j,q] of board.mines.entries()){
    if(z>15||used.has('m'+j)||!close(q,9))continue;
    used.add('m'+j);fx('bomb');
    vz=105;z=6;vx=vx*.65+Math.sign(q[0])*64;vy=Math.abs(vy)+92;
   }
   for(const [j,q] of board.jets.entries()){
    if(used.has('j'+j)||!close(q,13))continue;
    used.add('j'+j);fx('jet');vy+=140;vz+=80;
   }
   if(z<=(board.glove?26:18)&&board.guards.some(q=>close(q,board.glove?15:10.5)))return finish('out',0,'野手がキャッチ！');
   if(Math.hypot(vx,vy)<68)return finish('out',0,'内野でストップ');
  }
  return finish('out',0,'フェンスからの返球');
 }
 function apply(g,play){
  const b=batting(g);let label='',run=0,change=false,ab=true;
  if(play.kind==='hit'){
   const n=play.bases,advance=n+Number(g.gear[b].includes('hustle'));
   g.hits[b]++;if(n===4)g.homers[b]++;
   label=['','ヒット！','ツーベース！','スリーベース！','ホームラン！'][n];
   for(let j=2;j>=0;j--)if(g.bases[j]){
    g.bases[j]=0;if(j+advance>=3)run++;else g.bases[j+advance]=1;
   }
   if(n===4)run++;else g.bases[n-1]=1;
  }else if(play.kind==='out'){g.out++;label='アウト！'}
  else if(play.kind==='foul'){g.strike=Math.min(2,g.strike+1);label='ファウル';ab=false}
  else if(play.kind==='ball'){
   if(++g.ball===4){
    label='フォアボール';
    let j=g.bases.findIndex(x=>!x);if(j<0)run++;else g.bases[j]=1;
   }else{label='ボール';ab=false}
  }else if(++g.strike===3){g.out++;label='三振！'}
  else{label='ストライク';ab=false}
  g.turn++;
  if(ab){g.ball=0;g.strike=0;}
  g.runs[b]+=run;g.byInning[b][inning(g)-1]+=run;
  if(inning(g)===g.length&&g.runs[1]>g.runs[0]&&(b===1||g.out===3))g.done=true;
  if(g.out===3&&!g.done){
   if(b===1&&inning(g)===g.length)g.done=true;
   else change=true;
  }
  return {run,label,change,ab};
 }
 function changeSides(g){g.half++;g.previous=-1;g.bases=[0,0,0];g.out=g.ball=g.strike=0;}
 return {teams,pitches,mods,init,choices,equip,layout,pitch,cpuTiming,delivery,shoot,apply,changeSides,batting,inning,roll,slots,limit,radius,clamp};
})();
if(typeof module!=='undefined')module.exports=Rules;
