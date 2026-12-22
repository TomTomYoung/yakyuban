// Run with Playwright and optional CHROMIUM_PATH. The game only sees ordinary input events.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
let target=pathToFileURL(process.argv[2]||'index.html').href;
const errors=[];
const button=(p,key)=>p.locator('[data-id="'+key+'"]');
const click=(p,key)=>button(p,key).click({timeout:4000});
const wait=(p,key)=>p.waitForSelector(key,{timeout:8000});
const state=p=>p.evaluate(()=>[...['inning','run0','run1','flash','cue','controls'].map(id=>document.getElementById(id).innerText)]);
async function load(b,mobile=false){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile});
 p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  // Advance the animation timeline without changing the peer negotiation clock.
  const queue=[];
  const random=Math.random;Math.random=()=>{Math.random=random;return 1.1/2147483647};
  window.requestAnimationFrame=fn=>queue.push(fn);
  let timestamp=performance.now()+60;
  window.advance=(n=1)=>{
   for(let i=0;i<n;i++){
    timestamp+=60;
    for(let cb of queue.splice(0))cb(timestamp);
   }
  };
 });
 await p.goto(target);
 await p.evaluate(()=>advance(1));
 await click(p,'length-');return p;
}
const step=(p,n=1)=>p.evaluate(n=>advance(n),n);
async function until(p,query,n=400){
 if(!await p.evaluate(({query,n})=>{
  for(let i=0;i<n;i++){if(document.querySelector(query))return true;advance()}
  return false;
 },{query,n}))throw Error('Timeout '+query+' '+JSON.stringify(await state(p)));
}
async function connect(a,b){
 if(target.startsWith('http:')){
  await click(a,'mode2');await click(a,'start');await click(a,'room');await wait(a,'#outgoing');
  const link=await a.inputValue('#outgoing');
  await b.goto('about:blank');await b.goto(link);await step(b,1);await click(b,'room');
  await Promise.all([a,b].map(p=>wait(p,'#draft:not([hidden])')));
  console.log('Two browsers connected by room link');
  return;
 }
 for(const p of [a,b]){
  await click(p,'mode2');await click(p,'start');await p.uncheck('#stun');
 }
 await click(a,'host');await wait(a,'#outgoing');
 await b.fill('#code',await a.inputValue('#outgoing'));
 await click(b,'join');await wait(b,'#outgoing');
 await a.fill('#reply',await b.inputValue('#outgoing'));await click(a,'accept');
 await Promise.all([a,b].map(p=>wait(p,'#draft:not([hidden])')));
 console.log('Connected with WebRTC');
}
async function pairUntil(a,b,selector,limit=90){
 for(let i=0;i<limit;i++){
  await Promise.all([step(a,4),step(b,4)]);
  if(await a.locator(selector).count())return;
 }
 throw Error('Peer did not reach '+selector+': '+JSON.stringify([await state(a),await state(b)]));
}
async function online(browser){
 const a=await load(browser),b=await load(browser);
 await connect(a,b);
 await click(a,'mod-bat');
 await pairUntil(b,a,'[data-id="throw"]:enabled');
 // A well-timed guest pitch and a home run, then three strikeouts.
 await click(b,'throw');await step(a,1);
 await a.waitForTimeout(90);
 await until(a,'[data-id="swing"]:enabled');
 await step(a,12);await a.keyboard.press('Space');
 await pairUntil(b,a,'[data-id="throw"]:enabled');
 for(const p of [a,b])assert.equal((await state(p))[1],'1');
 // Three strikeouts with the hitter taking the pitches. Then swap sides.
 for(let i=0;i<9;i++){
  await click(b,'throw');
  if(i<8)await pairUntil(b,a,'[data-id="throw"]:enabled');
 }
 await pairUntil(b,a,'#draft:not([hidden]) [data-id="mod-bat"]:enabled');
 await click(b,'mod-bat');await pairUntil(a,b,'[data-id="throw"]:enabled');
 assert.equal((await state(a))[0],'1回裏');
 await click(a,'pitch3');await click(a,'throw');
 await pairUntil(a,b,'[data-id="throw"]:enabled');
 for(const p of [a,b])assert.equal(await p.locator('#bso .lit').count(),1);
 await click(a,'throw');await pairUntil(b,a,'[data-id="swing"]:enabled');
 await b.keyboard.press('Space');await pairUntil(a,b,'[data-id="throw"]:enabled');
 for(const p of [a,b])assert.equal(await p.locator('#bso .lit').count(),2);
 for(let i=0;i<8;i++){
  await click(a,'throw');if(i<7)await pairUntil(a,b,'[data-id="throw"]:enabled');
 }
 await pairUntil(a,b,'[data-id="again"]');await pairUntil(b,a,'[data-id="again"]');
 assert.deepEqual((await state(a)).slice(0,3),['試合終了','1','0']);
 assert.deepEqual((await state(b)).slice(0,3),['試合終了','1','0']);
 await click(a,'again');await click(b,'again');
 await wait(a,'#draft:not([hidden])');await wait(b,'#draft:not([hidden])');
 await b.close();await wait(a,'[data-id="fallback"]');await click(a,'fallback');await click(a,'mod-bat');
 await until(a,'[data-id="swing"]:enabled');
 console.log('Network match, score sync, rematch and fallback OK');await a.close();
}
async function local(browser){
 const p=await load(browser);await click(p,'mode1');await click(p,'start');await click(p,'mod-bat');
 await until(p,'[data-id="throw"]:enabled');
 await p.keyboard.press('Digit4');await p.keyboard.press('Enter');await step(p,65);
 assert.equal(await p.locator('#bso .lit').count(),1);
 await p.keyboard.press('Enter');await step(p,11);await p.keyboard.press('Space');await step(p,45);
 assert.equal(await p.locator('#bso .lit').count(),2);
 await p.keyboard.press('Escape');assert.ok(await p.locator('dialog').isVisible());
 await click(p,'home');await click(p,'start');await click(p,'mod-bat');
 for(let i=0;i<18;i++){
  if(i===9){await until(p,'#draft:not([hidden])');await click(p,'mod-bat')}
  await until(p,'[data-id="throw"]:enabled');await p.keyboard.press('Enter');await step(p,1);
 }
 await until(p,'[data-id="again"]');
 await click(p,'details');await click(p,'close');await click(p,'again');
 await wait(p,'#draft:not([hidden])');await p.close();
 console.log('Shared keyboard, count, side change, score details, rematch OK');
}
async function solo(browser){
 const p=await load(browser,true);
 await p.locator('#guide').tap();await p.locator('dialog .primary').tap();
 await p.locator('#sound').tap();await p.locator('#sound').tap();
 await click(p,'stage+');await click(p,'stage+');await click(p,'stage+');
 await click(p,'start');await click(p,'mod-bat');
 await until(p,'[data-id="swing"]:enabled');await step(p,12);
 await p.locator('#field').tap();await step(p,26);
 let score=await state(p);
 assert.ok(/ホームラン|ヒット|ツーベース|スリーベース/.test(score[3]),score.join(' '));
 await until(p,'[data-id="throw"]:enabled',1400);await click(p,'auto');
 await until(p,'[data-id="again"]',5000);assert.equal((await state(p))[0],'試合終了');
 console.log('Touch swing, CPU game, auto pitch, final score', (await state(p)).slice(0,3));
 await click(p,'highlight');await step(p,65);await until(p,'[data-id="again"]');assert.deepEqual((await state(p)).slice(0,3),['試合終了','1','1']);
 console.log('Replay and return without mutating score OK');
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 let server;
 try{
  if(process.env.CASE!=='online'){await local(b);await solo(b)}
  if(process.env.CASE!=='solo'){
   if(!process.env.TEST_WEBRTC){
    server=require('../server.cjs')();
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    target='http://127.0.0.1:'+server.address().port+'/';
   }
   await online(b);
  }
  assert.deepEqual(errors,[]);
 }finally{
  if(errors.length)console.error(errors);await b.close();server?.closeAllConnections();server?.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});
