// Optional two-seat relay. Use "node server.cjs" for a private LAN match.
const {createServer}=require('node:http');
const {randomBytes}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const token=()=>randomBytes(18).toString('base64url');
const assets=new Map(['index.html','src/style.css','src/rules.js','src/pixel.js','src/sound.js','src/link.js','src/play.js'].map(file=>{
 let data=readFileSync(join(__dirname,file),'utf8');
 if(file==='index.html')data=data.replace('<body>','<body data-relay="1">');
 return ['/'+file,data];
}));
function makeServer(){
 const rooms=new Map(),seats=new Map();
 function end(room){
  if(!rooms.delete(room.id))return;
  clearTimeout(room.expire);
  for(const seat of room.players){seats.delete(seat.key);seat.stream?.end()}
 }
 function send(seat,message){
  if(!seat.stream||seat.stream.writableLength>65536){end(seat.room);return}
  seat.stream.write('data: '+JSON.stringify(message)+'\n\n');
 }
 function add(room){
  const seat={key:token(),room,stream:null};room.players.push(seat);seats.set(seat.key,seat);
  return seat;
 }
 function ready(room){
  if(room.players.length!==2||room.players.some(s=>!s.stream))return;
  clearTimeout(room.expire);
  room.expire=setTimeout(()=>end(room),4*3600000).unref();
  for(const seat of room.players)send(seat,['connected']);
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  const fail=(code)=>{res.writeHead(code);res.end()};
  const path=req.url==='/'?'/index.html':req.url;
  if(req.method==='GET'&&assets.has(path)){
   const type=path.endsWith('js')?'text/javascript':path.endsWith('css')?'text/css':'text/html';
   res.setHeader('Content-Type',type+'; charset=utf-8');res.end(assets.get(path));return;
  }
  if(req.headers['sec-fetch-site']==='cross-site')return fail(403);
  if(path.startsWith('/listen/')&&req.method==='GET'){
   const seat=seats.get(path.slice(8));
   if(!seat||seat.stream)return fail(404);
   res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
   seat.stream=res;res.write(': online\n\n');
   const keep=setInterval(()=>res.write(': ping\n\n'),15000);
   res.on('close',()=>{clearInterval(keep);end(seat.room)});
   ready(seat.room);return;
  }
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return fail(404);
  if(!Number.isInteger(Number(req.headers['content-length']))||Number(req.headers['content-length'])>2048)return fail(413);
  let input;
  try{
   let body='';for await(const chunk of req)body+=chunk;
   input=JSON.parse(body);if(!input||typeof input!=='object')return fail(400);
  }catch{return fail(400)}
  res.setHeader('Content-Type','application/json');
  if(path==='/room'){
   let room;
   if(input.id){
    room=rooms.get(input.id);
    if(!room||room.players.length!==1||!room.players[0].stream)return fail(409);
   }else{
    if(rooms.size>=100)return fail(503);
    room={id:token(),players:[]};rooms.set(room.id,room);
    room.expire=setTimeout(()=>end(room),300000).unref();
   }
   const seat=add(room);res.end(JSON.stringify({id:room.id,key:seat.key}));return;
  }
  if(path==='/play'){
   const seat=seats.get(input.key);
   if(!seat||!seat.stream||!Array.isArray(input.packet))return fail(403);
   const other=seat.room.players.find(s=>s!==seat);
   if(!other?.stream)return fail(409);
   if(!['mod','start','pitch','swing','ready','replay'].includes(input.packet[0]))return fail(400);
   send(other,input.packet);res.end('{}');return;
  }
  fail(404);
 });
 server.on('close',()=>{for(const room of rooms.values())end(room)});
 return server;
}
module.exports=makeServer;
if(require.main===module){
 const port=Number(process.env.PORT||8080);
 makeServer().listen(port,process.env.HOST||'0.0.0.0',()=>console.log('魔改造スタジアム  http://localhost:'+port+'/'));
}
