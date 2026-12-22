'use strict';
const Art=(()=>{
 const W=480,H=360,T=Math.PI*2,navy='#111631',ivory='#fffce6',gold='#ffdf51';
 const ctx=el=>{let g=el.getContext('2d');g.imageSmoothingEnabled=false;return g};
 let c=ctx(document.getElementById('field'));
 const field=c,mid=240,base=318,sy=.79;
 const px=Math.round,rand=(n)=>Rules.roll(12845,n);
 const screen=(x,y)=>[px(mid+x),px(base-y*sy)];
 function r(x,y,w,h,color){c.fillStyle=color;c.fillRect(px(x),px(y),px(w),px(h))}
 function el(x,y,w,h,color){
  for(let j=-px(h);j<=px(h);j++){
   const d=px(w*Math.sqrt(1-j*j/(px(h)+.23)**2));r(x-d,y+j,d*2+1,1,color);
  }
 }
 function l(x,y,u,v,col,w=1){
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=steps;i++)r(x+(u-x)*i/steps-w/2+.49,y+(v-y)*i/steps-w/2+.49,w,w,col);
 }
 function poly(p,col){
  const ys=p.map(a=>a[1]);
  for(let j=Math.floor(Math.min(...ys));j<=Math.max(...ys);j++){
   let hits=[];
   for(let i=0;i<p.length;i++){
    const [x,y]=p[i],[u,v]=p[(i+1)%p.length];
    if((y>j)!==(v>j))hits.push(x+(u-x)*(j-y)/(v-y));
   }
   hits.sort((a,b)=>a-b);
   for(let k=0;k<hits.length;k+=2)r(hits[k],j,px(hits[k+1])-px(hits[k])+1,1,col);
  }
 }
 const diamond=(x,y,w,h,col)=>poly([[x-w,y],[x,y-h],[x+w,y],[x,y+h+1]],col);
 function sprite(lines,pal,x,y,s=1,flip=false){
  for(let i=0;i<lines.length;i++)for(let j=0;j<lines[i].length;j++){
   const ch=lines[i][j];if(pal[ch])r(x+(flip?lines[i].length-1-j:j)*s,y+i*s,s,s,pal[ch]);
  }
 }
 const font={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191515131111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'111111110a0a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
  1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',0:'0e11131519110e','!':'04040404040004','-':'0000001f000000','>':'08100402041008'
 };
 function txt(x,y,str,color,size=1,space=1){
  x=px(x-(str.length*(5*size+space)-space)/2);
  for(let ch of str){
   const bits=font[ch];if(bits)for(let j=0;j<7;j++){
    let row=parseInt(bits.slice(2*j,2*j+2),16);
    for(let i=0;i<5;i++)if(row&(16>>i))r(x+i*size,y+j*size,size,size,color);
   }
   x+=size*5+space;
  }
 }
 function icon(id,draw){c=ctx(document.getElementById(id));draw();c=field}
 function ball(x,y,s=1){
  sprite(['...kkkkk...','..kwwwwok..','.krwwwrror.','kwwrwrwwwok','kwwrwrrwwok','kwwwrwwwook','kwwrrrwoook','korrworoogk','.kroooorgk.','..kgggggk..','...kkkkk...'],
   {k:navy,w:'#fffef3',o:'#d0e8fe',g:'#8fa1cd',r:'#f34b46'},x-5*s,y-5*s,s);
 }
 function emblems(){
  icon('logo',()=>{
   poly([[0,7],[37,7],[23,18]],'#ff533b');poly([[0,15],[34,15],[28,27]],'#ffb01d');
   poly([[5,24],[38,19],[33,33]],'#ff6339');r(9,10,18,2,ivory);r(4,16,25,2,gold);
   c.translate(34,18);c.rotate(-.28);ball(-1,-1,3);
  });
  icon('team0',()=>{
   const half=['.kk.............','.krkk...........','.krrrkk.........','.korrrrkkk......','.kowkrrrrrkkkkkk','.korwkrrrrrooooo','..krrrkoooorrroo','..krrroorrroorrr','..krrroorrrrrror','.krrrorrkrrrrror','krrrorrrkkkrrrro','kroowwrrkwkkrrro','.kwwwwwrrkkykrro','..kwwwwwrrrkkroo','.kwwwwwwwwrrooww','kwwwwwwwwwwwwwww','..kkwggwwwwwwwkk','....kkggwwwwwwkk','......kkggwwwwww','........kkggwwww','..........kkggww','............kkgg','..............kk'];
   sprite(half.map(s=>s+s.split('').reverse().join('')),{k:'#0d152c',r:'#ff4d39',o:'#ff922d',w:ivory,g:'#ffb582',y:gold},0,1);
  });
  icon('team1',()=>sprite([
   '.........kkk....................','.........kbbkk..................','.........kbcbbkk................','.........kbccbbbkk..............','.........kbcccccbbkkkkkk........','....kkkkkkbccwwwwwwccccckkk.....','...kbbbcbbcccccbbbbbbbbbbcck....','..kbbccbbbccbbbbbkbbbbbbbbbckk..','.kbbccbbbccbbbbbbkkkbbbbbbbbcck.','kbbccbbbbbbbbbbbbkwykkbbbbbbbcck','.kkcbbbkbbbkbbbbbbkkkbbbccccccck','..kbbbkbbbkbbbbbbccccccccwwwwwk.','..kbbbkbbbkbbcccwwwwwwwwwwkkkk..','.kbbbbbbbbbccwwwwkkwkkwkkwk.....','kbbbbbcccwwwkkkwwkrrrrrrrrk.....','.kkkkkbcwwwwwwkwkrrrkkkkkk......','....kbcwwwwwwwkrrrkkwwwwwwk.....','...kbbcwwwwwwwrkkwwwwwwwggk.....','..kbbccwggwwwwwwwwwwwgggkk......','..kbbccwgggggggggggggkkk........','..kbccwkkkgggggggkkkk...........','..kccwk...kkkkkkk...............','..kkkk..........................'
  ],{k:'#091431',b:'#1e80fe',c:'#5bdaff',w:ivory,g:'#8dbaec',y:gold,r:'#fd4453'},0,2));
 }
 const themes=[
  ['#332366','#a152a1','#ff8270','#ffd281','#fff387','#ffb787','#f9778f','#864180','#4b306d','#252455'],
  ['#153996','#2185da','#56cbff','#d5faff','#fffabc','#ffffff','#ace6ff','#659dda','#4573b4','#25457f'],
  ['#0c103e','#211c60','#493384','#9b49a5','#ffeecd','#9352bf','#5a3aa0','#362384','#28195d','#101039']
 ];
 function sky(theme){
  const pal=themes[theme],night=theme===2;
  let gr=c.createLinearGradient(0,0,0,102);
  for(let i=0;i<4;i++)gr.addColorStop(i/3,pal[i]);
  c.fillStyle=gr;c.fillRect(0,0,W,170);
  for(let i=0;i<66;i++){const x=rand(i*35)*W,y=rand(i*33)*55;
   if(theme!==1)r(x,y,1,1,'#fffcdf9a');if(i%12===0)star(x,y,ivory)}
  const sun=night?315:300,sh=night?24:53,sz=night?13:34;
  let halo=c.createRadialGradient(sun,sh,sz*.55,sun,sh,sz*2.25);
  halo.addColorStop(0,night?'#c89cff70':'#fff87e8c');halo.addColorStop(1,'#ff8e8800');c.fillStyle=halo;c.fillRect(0,0,W,113);
  el(sun,sh,sz,sz,pal[4]);
  if(night)el(sun-5,sh-4,11,11,pal[1]);
  if(!theme)for(let j=0;j<4;j++)r(sun-35,sh+j*6,70,j/2+1,pal[5]);
  for(let i=0;i<22;i++){
   let x=rand(34+i)*510-15,y=rand(8+i)*53+5,w=rand(101+i)*38+10;
   for(let j=0;j<6;j++)r(x+rand(j+i*34)*w-w/2,y+j,rand(j*11+i)*w*(.4+j*.18),1.5,pal[6]+'88');
   r(x-w*.25,y+6,w,1,pal[5]+'cf');
  }
  for(let h=0;h<3;h++){
   for(let x=-3,j=0;x<W;j++){
    let seed=h*500+j*11+100,w=5+px(rand(seed)*14),y=47+h*10+px(rand(seed+1)*22)-px(Math.pow(Math.abs(x-240)/240,1.6)*27);
    if(x>273&&x<332)y+=9;
    if(rand(seed+3)>.55){r(x+w/2,y-7,1,8,pal[7+h]);r(x+2,y-3,w-4,4,pal[7+h]);r(x+w/2,y-7,1,1,'#ff637d')}
    r(x,y,w,96,pal[7+h]);r(x,y,2,55,pal[6+h]);
    for(let u=3;u<w-1;u+=4)for(let v=y+3;v<96;v+=4)if(rand(u*8+v+j*89+h)>.49)r(x+u,v,2,2,rand(u+v+j)>.5?'#ffce71':'#ee7db1');
    x+=w+px(rand(seed+2)*4);
   }
  }
 }
 function star(x,y,color){r(x-2,y,5,1,color);r(x,y-2,1,5,color);r(x,y,1,1,ivory)}
 function tower(x,y,flip){
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  for(let j=0;j<7;j++){
   r(-4,j*10,3,12,navy);r(4,j*10,3,12,navy);r(-3,j*10,1,10,'#8d71a6');
   l(-3,j*10,4,j*10+10,'#151e42',2);l(5,j*10,-3,j*10+10,'#151e42',2);
  }
  const gl=c.createRadialGradient(0,0,8,0,0,46);gl.addColorStop(0,'#fffabc80');gl.addColorStop(1,'#ffffb000');
  c.fillStyle=gl;c.fillRect(-46,-46,92,92);c.rotate(-.2);
  r(-22,-12,45,26,navy);r(-21,-11,43,22,'#73658b');r(-21,10,43,2,'#313056');
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   r(i*6-20,j*7-10,5,6,'#ffc766');r(i*6-20,j*7-10,5,5,'#fff9ce');r(i*6-19,j*7-10,3,4,'#fff');
  }
  c.fillStyle=gl;c.fillRect(-46,-46,92,92);c.restore();
 }
 function stands(){
  const wall=x=>base-sy*Math.sqrt(Rules.radius**2-(x-240)**2);
  const crowd=['#ffbb76','#ffe4ab','#ebe3ff','#e05a5d','#3269ae','#ef8f97','#3ebdcd','#45457a','#ffca48','#91ace9'];
  for(let x=0;x<W;x++){
   const y=px(wall(x)),top=px(65+Math.abs((x-240)/240)**2*6);
   r(x,top-3,1,220,'#16224c');r(x,top-2,1,2,'#6b689a');
   r(x,top+3,1,2,'#371f50');r(x,top+6,1,y-top,'#42345c');
   if(x%3===2)for(let j=top+7;j<y-17;j+=4){
    const seed=x*777+j,d=rand(seed+2);
    if(d<.08||Math.floor((x+j*.1)/4)%12===0)continue;
    let a=x-2+px(rand(seed+9)),b=j+px(rand(seed+3));
    r(a,b+1,3,3,navy);r(a,b+1,2,2,crowd[Math.floor(rand(seed)*crowd.length)]);
    r(a,b,2,1,d>.4?'#ffd3a1':'#a17a85');
   }
   const tier=px((top+y-20)/2);
   if(y-top>62){r(x,tier,1,7,'#171d3d');r(x,tier+1,1,2,'#415688');r(x,tier+3,1,1,x%7===0?'#ffe18d':'#dd505c')}
  }
  for(let j of [7,82,116,154,326,364,398,473]){
   const y=65+Math.abs((j-240)/240)**2*6;
   r(j,y-20,1,20,ivory);poly([[j+1,y-20],[j+13,y-16],[j+1,y-12]],j%3===0?'#49d9ff':'#ff4f53');
  }
  for(let x=0;x<W;x++){
   let y=px(wall(x));r(x,y-17,1,18,'#0c1834');r(x,y-16,1,2,'#ffbb38');
   r(x,y-14,1,11,x%20===0?'#152244':'#214875');r(x,y-3,1,2,'#508ab1');
  }
  for(let side of [-1,1]){
   let x=240+side*119;
   r(x-27,64,55,14,'#141939');r(x-26,65,53,11,side<0?'#c7324a':'#2078b4');
   txt(x,67,side<0?'FOX':'SHARK',ivory);
   for(let s of [-1,1])star(x+s*21,70,gold);
  }
  // Centre field marquee.
  r(184,56,112,28,navy);r(181,59,118,22,navy);
  r(184,58,112,24,'#cc4e4c');r(183,60,114,20,'#ffb554');r(185,60,110,20,'#722d50');r(187,61,106,18,'#241937');
  for(let i=0;i<28;i++){r(186+i*4,58,2,1,ivory);r(186+i*4,81,2,1,gold)}
  txt(240,64,'HOME RUN','#ed4934',2,2);txt(240,63,'HOME RUN','#ffe870',2,2);
 }
 function grass(){
  const edge=Rules.radius,sl=Math.tan(Rules.limit);
  const grass=['#38b862','#46c76a'],deep=['#309f59','#39ae61'];
  for(let j=0;j<=edge*sy;j++){
   let y=j/sy,w=Math.min(y*sl,Math.sqrt(edge*edge-y*y));
   r(240-w,base-j,px(w)*2+1,1,grass[Math.floor(j/18)%2]);
   for(let x=-px(w);x<=w;x++){
    const len=Math.hypot(x,y),band=(Math.floor((x+y)*.037+1)&1);
    if((Math.floor((x-y)*.037)&1)===band)r(240+x,base-j,1,1,'#d1ff7b12');
    if(len>edge-10)r(240+x,base-j,1,1,len>edge-4?'#216149':deep[Math.floor(j/18)%2]);
    if(Math.abs(x)>y*.96)r(240+x,base-j,1,1,Math.abs(x)>y*1.23?'#278154':'#319a57');
   }
  }
  // The warning track, foul lines and bleachers continue behind the plate.
  for(let s of [-1,1]){
   c.save();c.translate(mid,base);c.scale(s,1);
   poly([[0,-8],[219,-138],[253,-130],[253,50],[0,50]],'#1a3e69');
   for(let j=0;j<8;j++){
    let y=-136+j*6;
    l(220,y,0,y+136,'#111b3c',5);l(220,y,0,y+136,j%2?'#2a5685':'#3c6da3',3);
   }
   for(let i=0;i<1600;i++){
    let x=rand(700+i)*244,y=-x*.61+rand(1100+i)*126+6;
    if(y<28||x>75)r(x,y,3,2,['#6972b1','#d46e77','#e4a66e','#92b49b','#4f74af'][i%5]);
   }
   for(let j=0;j<7;j++){
    l(245,-107+j*20,0,45+j*20,'#0b2347',4);l(245,-108+j*20,0,44+j*20,'#5866a4',1);
   }
   poly([[240,-44],[90,49],[240,49]],navy);
   l(240,-44,90,49,'#96ade4',3);l(240,-42,90,51,'#344970',2);
   poly([[240,-32],[118,44],[240,44]],s===1?'#224d9a':'#9b2c42');
   for(let j=0;j<8;j++)l(240,-30+j*8,120+j*13,44,s===1?'#285bae':'#b63544',3);
   for(let j=0;j<10;j++)l(237-j*9,-39+j*5.6,232-j*9,-36+j*5.6,j%2?'#ffe370':'#ff8c49',2);
   l(0,14,242,-135,'#0f213a',12);l(0,12,242,-137,'#5c90a9',4);l(0,10,242,-139,'#fac254',2);
   poly([[0,27],[228,-123],[218,-139],[0,-9]],'#35aa5d');
   poly([[0,14],[218,-128],[217,-136],[0,-9]],'#27945b');
   // Fair territory over the lip of the side rail.
   poly([[0,-4],[209,-129],[213,-123],[0,14]],'#299254');
   c.restore();
   let bx=240+s*206;
   txt(bx,341,s===1?'SHARKS':'FOXES',navy,2,1);
   txt(bx,339,s===1?'SHARKS':'FOXES',ivory,2,1);
  }
  // Sculpted clay fan and diamond.
  const dirt='#d78443';
  for(let j=0;j<=150;j++){
   let y=j/sy,w=Math.min(y*.99,Math.sqrt(Math.max(0,189*189-y*y)));
   r(240-w,base-j,2*px(w)+1,1,j>147?'#b66d39':dirt);
  }
  diamond(240,base-68,69,54,'#b36533');diamond(240,base-68,67,52,'#43ba60');
  for(let i=0;i<2500;i++){
   let x=rand(i+3000)*340-170,y=rand(i+5000)*260;
   if(Math.hypot(x,y)>251||Math.abs(x)>.95*y)continue;
   let [u,v]=screen(x,y);
   r(u,v,i%3===0?2:1,1,i%2?'#fff49a36':'#793e251f');
  }
  for(let s of [-1,1]){
   const [x,y]=screen(s*185,190);
   l(240,base,x,y,'#fffae0',1);
   l(x,y,x,y-36,'#a76529',3);l(x,y,x,y-36,'#ffd843',2);r(x,y-37,2,3,ivory);
   l(240+86*s,base-68,240,base-136,'#ffda9b',1);
  }
  for(let [dx,dy] of [[-86,86],[86,86],[0,172]]){
   const [x,y]=screen(dx,dy);diamond(x,y+2,8,6,'#95522c');diamond(x,y,8,6,ivory);diamond(x,y,5,4,'#fff');
  }
  el(240,248,23,15,'#ab623b');el(240,246,23,15,'#e7a05b');r(234,242,12,3,ivory);
  el(240,317,44,28,'#185646');el(240,314,44,28,'#c17445');el(240,312,43,28,'#e29a59');
  for(let s of [-1,1]){
   const x=240+(s===1?14:-33);
   for(let j=0;j<2;j++){r(x,299+26*j,20,1,ivory);r(x+19*j,299,1,27,ivory)}
  }
  poly([[233,313],[247,313],[247,319],[240,324],[233,319]],'#ac5833');
  poly([[234,312],[246,312],[246,317],[240,322],[234,317]],ivory);
 }
 function pockets(wide,lucky){
  for(let {angle,n} of Rules.slots){
   let [x,y]=screen(Math.sin(angle)*258,Math.cos(angle)*258);
   if(lucky&&Math.abs(angle)>.8)n=4;
   let col=['','#5cd7ff','#ffe25b','#ff96da','#ff6943'][n],w=wide?22:17;
   el(x,y+2,w+2,7,'#1f704a');el(x,y,w+1,7,navy);el(x,y,w,6,col);el(x,y-1,w-2,5,'#081227');
   r(x-13,y-18,27,14,navy);r(x-12,y-17,25,12,col);r(x-11,y-16,23,10,'#141d3a');
   txt(x,y-15,n===4?'HR':n+'B',col,1,2);
  }
 }
 let background=null,shade=-1,big=false,luck=false;
 function backdrop(theme,wide,lucky){
  if(background&&shade===theme&&wide===big&&lucky===luck)return;
  background=document.createElement('canvas');background.width=W;background.height=H;c=ctx(background);
  shade=theme;big=wide;luck=lucky;sky(theme);tower(42,25,false);tower(438,25,true);stands();grass();pockets(wide,lucky);c=field;
 }
 const colors=[
  {k:'#101530',h:'#8d1b3a',c:'#e8303c',m:'#ff6950',a:'#ffad79',s:'#efa462',f:'#ffdb9c',w:'#fffbe4',d:'#a5bbd5',p:'#732b22'},
  {k:'#0a1837',h:'#073c98',c:'#176fea',m:'#35bcff',a:'#73e7ff',s:'#e09856',f:'#ffcf87',w:'#f3fdff',d:'#85b8de',p:'#933f21'}
 ];
 const guard=[
  '....kkkkkk....','...kmccccck...','..kmccwwccck..','..kccwcwccck..','..khhhhhhhhk..','..kkkkkkkkkkk.',
  '.ksfsfffffsk..','.ksfkfffkfsk..','..kffffffffk..','...kssssssk...','..kwkcwwckwk..','..kckwccwkck..',
  '..kskwwwwksk..','...kchhhcck...','...kwk..kwk...','..khhk..khhk..','..kkkk..kkkk..'
 ];
 const pitcher=[
  '.....kkkkkkkk.....','....kaamccccck....','...kamcccwwwcck...','..kmccccwcccwcck..','..kccccccwwcccch..','..khhhhhhhhhhhhk..','..kkkkkkkkkkkkkkk.',
  '..ksfssfffffsssk..','.ksffkkffffkkffsk.','.ksffkkffffkkffsk.','..ksffffssffffsk..','...kffffffffffk...','....kssssssssk....',
  '...kwkkcwwwckwk...','..kccckwcccwkcck..','..kssskwwcwwkssk..','...kkkwwwwwwkkk...','.....khhhhhhk.....',
  '.....kwwkkwwk.....','....kdwwkkwwdk....','....kchhk..hhck...','...kkkkkk..kkkkk..'
 ];
 const hitter=[
  '.....kkkkkkkk.....','....kaammmccck....','...kammccccccck...','..kammcccccwwcck..','..kmccccccwccwck..',
  '..kccccccccwccck..','..khhccccccchhhkkk','..khhccckkkkkkkkkk','..khhccckfffffk...','..khhhcckffkkfk...',
  '...ksskkfffkkffk..','....kssffffffffk..','.....kssssssssk...','....kkcccwwkkk....','...kwwkcccwwck....',
  '...kwwckccwccwk...','...kdhhkkkkccwk...','...kdcwwwwksskk...','....khccccckk.....','....kwwwwwwwk.....',
  '...kdwwkkkwwk.....','...kwwdk..kwwk....','...kccck..kccck...','..khhhhk..khhhk...','..kkkkkk..kkkkkk..'
 ];
 function glove(x,y,size){
  sprite(['.kk.kk..','kookook.','kyooyook','kooopppk','.kooppk.','..kkkk..'],{k:navy,o:'#d57728',y:'#ffb34c',p:'#823722'},x,y,size);
 }
 function player(x,y,team,style,pose,t,bigGlove){
  const pal=colors[team],bat=style==='bat',pit=style==='pit',w=bat||pit?2:1;
  el(x+1,y+1,bat||pit?17:10,bat||pit?4:3,'#102a3e63');
  if(!pit&&!bat){el(x,y,9,3,navy);el(x,y-1,8,2,pal.h);r(x-5,y-3,11,2,pal.m)}
  let bob=px(Math.sin(t*3+x)*.65);
  if(bat){
   let angle=-2.46+pose.swing*4.1;
   const X=x-5+px(12*pose.swing),Y=y-18+bob,s=pose.big?1.35:1;
   function drawBat(){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    l(X,Y,X+dx*34*s,Y+dy*34*s,navy,4*s);
    l(X,Y,X+dx*33*s,Y+dy*33*s,'#cf7530',2*s);
    l(X+dx*14,Y+dy*14,X+dx*36*s,Y+dy*36*s,navy,7*s);
    l(X+dx*14,Y+dy*14,X+dx*36*s,Y+dy*36*s,'#ee9231',5*s);
    l(X+dx*14-1,Y+dy*14-1,X+dx*35*s-1,Y+dy*35*s-1,'#ffe583',2*s);
    r(X-3,Y-3,7,7,navy);r(X-2,Y-2,5,5,ivory);
   }
   if(pose.swing<.2)drawBat();
   sprite(hitter,pal,x-18+px(pose.swing*5),y-50+bob,2);
   if(pose.swing>=.2)drawBat();
  }else if(pit){
   sprite(pitcher,pal,x-18,y-44+bob,2);
   glove(x-(pose.wind?2:8),y-23+bob,2);
   if(pose.wind){l(x-11,y-15,x-20,y-33,pal.c,6);ball(x-20,y-35)}
   if(pose.throwing){l(x-12,y-16,x-7,y-8,pal.c,6);el(x-6,y-6,4,4,pal.f)}
  }else{
   sprite(guard,pal,x-7,y-18+bob,1,x<240);
   glove(x+(x<240?2:-10),y-9+bob,bigGlove?1.6:1);
  }
 }
 function mine(x,y,t){
  el(x,y+2,13,7,'#13293e6e');el(x,y,12,7,navy);el(x,y-2,11,6,'#ca333a');el(x,y-3,10,5,'#ff8c3f');el(x,y-4,8,4,'#5f2130');
  for(let a=0;a<6;a++)r(x+9*Math.cos(a*T/6)-1,y-3+5*Math.sin(a*T/6),2,2,ivory);
  el(x,y-6,5,4,'#ff4e36');el(x,y-7,3,2,Math.sin(5*t)>0?gold:'#ff9b5a');r(x-2,y-9,3,2,ivory);
 }
 function portal(x,y,t,hue){
  const col=['#ff68fd','#39eaff','#a8ff3d'][hue];
  el(x,y,16,9,col+'4b');el(x,y,14,8,navy);el(x,y-1,13,7,col);el(x,y-1,11,6,ivory);el(x,y-1,10,5,'#331b67');
  for(let i=0;i<6;i++){
   const a=t*3+i*T/6;
   r(x+Math.cos(a)*8-1,y+Math.sin(a)*4-1,3,1,col);
   r(x+Math.cos(a)*12,y-3-(i*7+t*11)%14,1,2,col);
  }
  star(x+Math.cos(t*3)*13,y+Math.sin(t*3)*7,col);
 }
 function jet(x,y){
  el(x,y,11,8,navy);
  for(let j of [-4,1,6]){
   l(x-6,y+j,x,y+j-4,gold,3);l(x,y+j-4,x+6,y+j,gold,3);
  }
 }
 function bumper(x,y){
  el(x,y+2,13,8,navy);el(x,y,12,8,'#72285a');el(x,y-3,12,7,'#fc3671');
  el(x,y-3,10,6,'#ffb549');el(x,y-3,7,4,'#dc2264');star(x,y-4,ivory);
 }
 function drone(x,y,t){
  el(x,y,9,6,navy);el(x,y,8,5,'#83c0fa');el(x,y,5,3,'#1c4176');
  r(x-2,y-1,2,2,ivory);r(x+2,y-1,2,2,ivory);
  for(let s of [-1,1]){r(x+10*s-2,y-4,5,5,navy);let w=5+px(Math.cos(t*35)*2);r(x+10*s-w,y-4,w*2+1,2,ivory)}
 }
 function modBadge(id,name){
  icon(id,()=>{
   el(24,24,22,22,'#10203b');el(24,24,20,20,'#1a3256');
   if(name==='bat'||name==='rocket'){
    l(12,37,36,11,navy,7);l(12,37,36,11,'#bd7026',4);l(23,24,36,11,navy,10);
    l(23,24,36,11,'#f08b28',8);l(22,22,35,9,gold,4);r(10,36,6,4,ivory);
    if(name==='rocket'){l(9,28,22,12,'#ff4935',4);l(14,26,20,18,gold,3)}
   }else if(name==='boom')mine(24,28,.2);
   else if(name==='gate')portal(24,26,1,2);
   else if(name==='shift')for(let x of [15,34])player(x,32,1,'',{},0);
   else if(name==='glove')glove(12,14,3);
   else if(name==='turbo')jet(24,25);
   else if(name==='pin')bumper(24,26);
   else if(name==='rescue')drone(24,24,0);
   else if(name==='hustle'){diamond(24,26,16,12,'#fe86ad');txt(24,22,'RUN',ivory)}
   else if(name==='slope'){l(8,34,39,19,'#55e783',4);ball(24,20)}
   else{el(24,27,16,8,gold);el(24,27,13,6,navy);txt(24,23,name==='lucky'?'HR':'3B',ivory)}
  });
 }
 function paint(g,v,t){
  const b=Rules.batting(g),d=Rules.layout(g);
  backdrop(v.theme,d.mouth>.08,d.lucky);
  c.save();
  if(v.shake>0){c.translate(px(Math.sin(t*141)*v.shake),px(Math.cos(t*127)*v.shake))}
  c.drawImage(background,0,0);
  for(let x of [42,438]){
   let a=t*1.5+(x===42?0:2);if(Math.cos(a)>.55)star(x+13*Math.cos(a),22+Math.sin(a)*5,ivory);
  }
  for(let [i,q] of d.gates.entries()){
   portal(...screen(q[0],q[1]),t,i<2?i:2);
   if(i>1)portal(...screen(-q[0],224),-t,2);
  }
  for(let q of d.mines)mine(...screen(...q),t);
  for(let q of d.jets)jet(...screen(...q));
  for(let q of d.pins)bumper(...screen(...q));
  if(d.rescue)drone(240+Math.sin(t*1.25)*143,44+Math.cos(t*4)*4,t);
  if(d.slope)for(let i=-1;i<2;i++){
   let x=240+i*14+px(Math.sin(t*4)*3),s=d.slope;
   l(x-3*s,151,x+2*s,155,ivory,2);l(x+2*s,155,x-3*s,159,ivory,2);
  }
  for(let [x,y] of d.guards)player(...screen(x,y),1-b,'',{},t,d.glove);
  for(let [i,on] of g.bases.entries())if(on){
   const x=[326,240,154][i],y=[247,179,247][i];diamond(x,y+2,10,7,gold);sprite(guard,colors[b],x-7,y-18,1);
  }
  player(240,249,1-b,'pit',v,t);
  if(v.zone){
   const x=240+v.lane*13,y=310;
   el(x,y,15,6,v.active?'#fff477':'#fffce571');el(x,y,12,4,'#da7b3d');
   for(let j of [-1,1]){
    r(x+j*16,y-6,2,13,ivory);r(x+j*16-(j===1?4:0),y-6,6,2,ivory);r(x+j*16-(j===1?4:0),y+5,6,2,ivory);
   }
   if(v.progress!==null){
    // A second timing marker stays visible even while the ball overlaps the pitcher.
    r(276,257,8,64,navy);r(278,259,4,60,'#526a8a');r(278,302,4,15,gold);
    r(277,309,6,2,ivory);r(274,px(258+52*v.progress)-1,12,3,v.active?'#7aff95':'#fff');
   }
  }
  player(211,327,b,'bat',{swing:v.swing,big:d.bat},t);
  if(v.ball){
   const [x,y]=screen(v.ball.x,v.ball.y),z=px(v.ball.z*.66);
   el(x,y,6,2,'#1016327a');
   for(let j=0;j<v.tail.length;j++){
    let [u,w,h]=v.tail[j];const s=screen(u,w);
    el(s[0],s[1]-h*.66,1+(j*.28),1+(j*.28),v.hot?'#ffbd2bba':'#e9fbff9b');
   }
   ball(x,y-z);
  }
  for(let p of v.parts){
   if(p.caption)txt(p.x,p.y,p.caption,p.color);
   else r(p.x,p.y,p.size,p.size,p.color);
  }
  c.restore();
 }
 return {paint,emblems,modBadge,screen};
})();
