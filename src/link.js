'use strict';
// Manual WebRTC signaling keeps the static build usable without a matchmaking service.
const Link=(()=>{
 let peer=null,channel=null,onData,onLost,deadline;
 let stream=null,postQueue=Promise.resolve(),seatKey='';
 const hasRelay=document.body.dataset.relay==='1';
 async function post(path,data){
  const result=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!result.ok)throw Error('接続エラー');
  return result.json();
 }
 async function relay(id,connected,data,lost){
  close();const session=await post('room',{id});
  seatKey=session.key;
  const link=stream=new EventSource('/listen/'+seatKey);
  const fail=()=>{if(link===stream){close();lost()}};
  onLost=fail;postQueue=Promise.resolve();
  link.onerror=fail;
  link.onmessage=e=>{
   if(link!==stream)return;
   const packet=JSON.parse(e.data);
   if(packet[0]==='connected')connected();
   else data(packet);
  };
  return new Promise((resolve,reject)=>{
   link.onopen=()=>resolve(session.id);
   link.onerror=()=>{reject(Error('relay'));fail()};
  });
 }
 function available(){return typeof RTCPeerConnection!=='undefined'}
 function close(){
  clearTimeout(deadline);
  stream?.close();stream=null;seatKey='';
  const old=peer;peer=null;
  if(channel){channel.onclose=channel.onmessage=channel.onerror=null;channel.close();channel=null}
  if(old)old.close();
 }
 function send(packet){
  if(stream){
   const s=stream,key=seatKey,fail=onLost;
   postQueue=postQueue.then(()=>{if(s===stream)return post('play',{key,packet})}).catch(fail);
   return true;
  }
  if(channel?.readyState!=='open')return false;
  try{channel.send(JSON.stringify(packet));return true}catch{close();onLost();return false}
 }
 function watch(ch,open){
  channel=ch;
  ch.onopen=()=>{clearTimeout(deadline);open()};
  ch.onmessage=e=>{
   if(typeof e.data!=='string'||e.data.length>1024)return;
   let message;
   try{message=JSON.parse(e.data)}catch{return}
   if(Array.isArray(message))onData(message);
  };
  ch.onclose=ch.onerror=()=>{if(ch===channel){close();onLost()}};
 }
 function decode(code,type){
  if(!code.startsWith('TD1:')||code.length>65536)throw Error('code');
  const msg=JSON.parse(atob(code.slice(4)));
  if(msg.type!==type||typeof msg.sdp!=='string')throw Error('type');
  return {type,sdp:msg.sdp};
 }
 async function create(host,internet,code,open,data,lost){
  close();
  const offer=host?null:decode(code,'offer');
  onData=data;onLost=lost;
  const pc=peer=new RTCPeerConnection({iceServers:internet?[{urls:'stun:stun.l.google.com:19302'}]:[]});
  pc.onconnectionstatechange=()=>{
   if(pc===peer&&pc.connectionState==='failed'){close();lost()}
  };
  if(host)watch(pc.createDataChannel('turbo-diamond-v1',{ordered:true}),open);
  else{
   pc.ondatachannel=e=>{
    if(pc===peer&&!channel&&e.channel.label==='turbo-diamond-v1')watch(e.channel,open);
    else e.channel.close();
   };
   await pc.setRemoteDescription(offer);
  }
  await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer());
  await new Promise(resolve=>{
   const finish=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()};
   const timer=setTimeout(finish,4500);
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')finish()};
   if(pc.iceGatheringState==='complete')finish();
  });
  if(peer!==pc)throw Error('closed');
  if(!pc.localDescription.sdp.includes('a=candidate:'))throw Error('network');
  return 'TD1:'+btoa(JSON.stringify(pc.localDescription.toJSON()));
 }
 async function accept(code){
  await peer.setRemoteDescription(decode(code,'answer'));
  if(channel?.readyState!=='open')deadline=setTimeout(()=>{close();onLost()},22000);
 }
 return {available,close,create,accept,send,relay,hasRelay};
})();
