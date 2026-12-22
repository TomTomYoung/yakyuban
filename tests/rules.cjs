const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/rules.js');
function start(n=1,seed=1){
 const g=R.init(n,seed);R.equip(g,'bat');return g;
}
const give=(g,kind,bases=0)=>R.apply(g,{kind,bases});
function outs(g){give(g,'out');give(g,'out');return give(g,'out')}
test('full count, foul at two strikes, then strikeout',()=>{
 const g=start();
 for(let i=0;i<3;i++)give(g,'ball');
 for(let i=0;i<4;i++)give(g,'foul');
 assert.equal(g.strike,2);assert.equal(g.ball,3);
 give(g,'strike');assert.deepEqual([g.out,g.ball,g.strike],[1,0,0]);
});
test('all base states, hits, home runs and forced advances on walks',()=>{
 for(let mask=0;mask<8;mask++){
  const runners=[mask&1,(mask>>1)&1,(mask>>2)&1];
  for(let n=1;n<=4;n++){
   const g=start();g.bases=[...runners];
   give(g,'hit',n);
   const moved=[...Array(n-1).fill(0),1,...runners];
   assert.deepEqual(g.bases,moved.slice(0,3));
   assert.equal(g.runs[0],moved.slice(3).reduce((a,b)=>a+b,0));
  }
  const g=start();g.bases=[...runners];
  for(let i=0;i<4;i++)give(g,'ball');
  assert.equal(g.runs[0],+(mask===7));assert.deepEqual(g.bases,[1,runners[1]|runners[0],runners[2]|(runners[1]&runners[0])]);
 }
});
test('change of side, walk-off, no unnecessary bottom half and draw',()=>{
 const g=start();give(g,'hit',1);
 assert.equal(outs(g).change,true);R.changeSides(g);R.equip(g,'bat');
 assert.deepEqual(g.bases,[0,0,0]);give(g,'hit',4);assert.equal(g.done,true);
 const h=start(3);h.half=4;h.runs=[0,2];h.byInning[0]=[0,0,0];outs(h);
 assert.ok(h.done);
 const j=start();outs(j);R.changeSides(j);R.equip(j,'bat');outs(j);
 assert.ok(j.done);assert.deepEqual(j.runs,[0,0]);
});
test('vanishing pitch is a ball only if taken, exact swing drives a homer',()=>{
 const g=start();let vanish=R.pitch(g,3,0);
 assert.ok(R.delivery(vanish,vanish.time*.9).gone);
 assert.equal(R.shoot(g,vanish,null).kind,'ball');assert.equal(R.shoot(g,vanish,0).kind,'strike');
 assert.equal(R.shoot(g,R.pitch(g,0,0),0).bases,4);
});
test('nine innings always offer three unique choices, last defence cannot go unused',()=>{
 for(let seed=1;seed<=120;seed++){
  const g=R.init(9,seed);
  for(let n=0;n<18;n++){
   const cards=R.choices(g);assert.equal(new Set(cards).size,3);
   if(n===17)assert.ok(cards.every(x=>R.mods[x][2]!=='守備'));
   const key=cards[(seed+n)%3];
   assert.ok(R.equip(g,key));assert.ok(!R.equip(g,key));R.changeSides(g);
  }
 }
});
test('physics contacts, scoring pockets, finite trajectories and repeatable outcomes',()=>{
 const events=new Set(),outcomes=new Set();
 for(const id of ['base',...Object.keys(R.mods)]){
  const g=R.init(1,144);g.gear[R.mods[id]?.[2]==='守備'?1:0].push(id);
  for(let lane=-1;lane<=1;lane++){
   const p=R.pitch(g,1,lane);
   for(let j=-100;j<=100;j++){
    const f=R.shoot(g,p,j*p.window/100);
    f.events.forEach(e=>events.add(e.kind));outcomes.add(f.bases);
    assert.ok(f.frames.length<=440);assert.ok(f.frames.every(v=>v.every(Number.isFinite)));
    if(j%17===0)assert.deepEqual(f,R.shoot(g,p,j*p.window/100));
   }
  }
 }
 for(let name of ['bomb','warp','exit','wall','jet','pin','drone'])assert.ok(events.has(name),name);
 assert.deepEqual([...outcomes].sort(),[0,1,2,3,4]);
});
test('500 seeded matches from first pitch to the last out or walk-off',()=>{
 for(let n=1;n<=500;n++){
  const g=R.init([1,3,5,9][n%4],n*128);
  while(!g.done){
   const side=R.batting(g);
   if(g.gear[side].length<R.inning(g))assert.ok(R.equip(g,R.choices(g)[(n+g.half)%3]));
   const t=R.roll(g.seed,g.turn+3000),p=R.pitch(g,Math.floor(t*4),(g.turn%3)-1,n%3);
   let err=R.cpuTiming(g,p,n%3);g.previous=p.type;
   const event=R.apply(g,R.shoot(g,p,err));
   if(event.change)R.changeSides(g);
   assert.ok(g.turn<1500);assert.ok(g.half<2*g.length);
   assert.ok(g.ball<4&&g.strike<3&&g.out<=3);
   for(let i=0;i<2;i++)assert.equal(g.runs[i],g.byInning[i].reduce((a,b)=>a+b,0));
  }
 }
});
