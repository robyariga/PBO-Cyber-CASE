// The new 2.5D office uses the same logical grid and object collision map.
import {paintOffice25D, drawCharacter25D} from './visuals25.js';
export const OBJECTS=[
 {id:'board',name:'Papan misi',x:830,y:280,box:[720,100,220,155],kind:'board'},
 {id:'raka',name:'Raka · Administrator sistem',x:340,y:275,box:[322,225,36,48],kind:'npc'},
 {id:'logs',name:'Terminal Log',x:408,y:390,box:[70,295,310,140],kind:'station',chairs:[[150,215],[256,320]]},
 {id:'files',name:'Meja Berkas',x:430,y:570,box:[85,475,320,160],kind:'station'},
 {id:'sari',name:'Sari · Staf arsip',x:535,y:475,box:[517,425,36,48],kind:'npc'},
 {id:'network',name:'Terminal Jaringan',x:860,y:390,box:[590,292,250,165],kind:'station',chairs:[[670,748]]},
 {id:'naya',name:'Naya · Analis jaringan',x:970,y:390,box:[952,340,36,48],kind:'npc'},
 {id:'report',name:'Meja keputusan',x:570,y:335,box:[455,170,230,145],kind:'report'}
];
// Hanya bagian meja yang menyentuh lantai yang menghalangi langkah.
// Layar dan berkas di atas meja tetap termasuk dalam area interaksi (box).
const REPORT_RIGHT=685, REPORT_BOTTOM=302, NETWORK_LEFT=590, NETWORK_TOP=352;
// Sisakan dua jalur grid (y=480 dan 496) di belakang kursi meja bundar.
const LOUNGE_LEFT=810, LOUNGE_RIGHT=1030, LOUNGE_TOP=501;
const FOOT_HALF_WIDTH=10, FOOT_FRONT=5;
const BLOCKS=[
 [24,82,1104,76],[24,650,1104,32],[8,82,24,600],[1120,82,24,600],
 [104,90,185,180],[290,145,130,115],[720,100,220,155],
 [70,295,310,140],[85,475,320,160],[NETWORK_LEFT,NETWORK_TOP,840-NETWORK_LEFT,457-NETWORK_TOP],
 [455,170,REPORT_RIGHT-455,REPORT_BOTTOM-170],
 [LOUNGE_LEFT,LOUNGE_TOP,LOUNGE_RIGHT-LOUNGE_LEFT,640-LOUNGE_TOP],
 [322,250,36,25],[517,450,36,25],[952,365,36,25]
];
const W=1152,H=704;
const INTERACTION_RADIUS=76;
function chairDepth(o,x){
  return o.chairs?.some(([left,right])=>x>=left&&x<=right)?30:0;
}
function marker(o){
  return {x:o.box[0]+o.box[2]/2,y:o.kind==='npc'?o.y-114:o.box[1]-16};
}
// Ukur jarak kaki pemain ke tepi meja tanpa memperlebar penghalang di lorong kursi.
function deskDistance(o,p){
 const [x,y,w,h]=o.box;
 return Math.hypot(Math.max(x-p.x,0,p.x-x-w),Math.max(y-p.y,0,p.y-y-h-chairDepth(o,p.x)));
}
function interactionDistance(o,p){
 const anchor=Math.hypot(p.x-o.x,p.y-o.y);
 // Pertahankan titik interaksi lama. Beri prioritas ke NPC di dekat meja.
 return o.chairs?Math.min(anchor,deskDistance(o,p)+16):anchor;
}
export class World{
 constructor(canvas,{interact,hint,move,room,toast,blocked}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.callbacks={interact,hint,move,room,toast,blocked};this.player={x:500,y:550,dir:0,step:0,moving:false};this.keys=new Set();this.path=[];this.enabled=false;this.target=null;this.hover=null;this.quest=null;this.time=0;
  this.background=document.createElement('canvas');this.background.width=W;this.background.height=H;paintOffice25D(this.background.getContext('2d'));
  this.officeArt=new Image();this.officeArt.onload=()=>{const ctx=this.background.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.drawImage(this.officeArt,0,0,W,H);};this.officeArt.onerror=()=>this.callbacks.toast('Gambar kantor tidak dapat dimuat. Periksa file game lalu jalankan ulang.');this.officeArt.src=new URL('office-25d.png', import.meta.url).href;
  this.sprites=new Image();this.sprites.src=new URL('characters-25d.png', import.meta.url).href;
  window.addEventListener('keydown',e=>{if(!this.enabled||blocked()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D','e','E'].includes(e.key)){e.preventDefault();if(e.key.toLowerCase()==='e'){if(!e.repeat)this.interact();}else{this.keys.add(e.key.toLowerCase());this.path=[];this.target=null;}}});
  window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>this.stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});
  canvas.addEventListener('pointermove',e=>{const p=this.point(e);this.hover=OBJECTS.find(o=>this.hit(o,p))||null;canvas.style.cursor=this.hover?'pointer':'crosshair';});
  canvas.addEventListener('pointerleave',()=>this.hover=null);
  canvas.addEventListener('click',e=>{if(!this.enabled||blocked())return;canvas.focus();const p=this.point(e),obj=OBJECTS.find(o=>this.hit(o,p));if(obj)this.go(obj.x,obj.y,obj);else this.go(p.x,p.y);});
  document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(this.enabled&&!blocked()){this.path=[];this.target=null;this.keys.add(b.dataset.move.toLowerCase());}});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>this.keys.delete(b.dataset.move.toLowerCase()));});
  let prev=performance.now();const frame=t=>{const dt=Math.min((t-prev)/1000,.035);prev=t;this.time=t/1000;this.tick(dt);this.draw();requestAnimationFrame(frame);};requestAnimationFrame(frame);
 }
 point(e){const b=this.canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};}
 hit(o,p){
  const [x,y,w,h]=o.box;
  if(this.enabled&&o.id===this.quest){
    const badge=marker(o);
    if(Math.abs(p.x-badge.x)<=18&&Math.abs(p.y-badge.y-7)<=18)return true;
    if(o.kind==='npc'&&Math.abs(p.x-o.x)<=26&&p.y>=o.y-96&&p.y<=o.y+22)return true;
  }
  // Klik di celah kedua meja mengarahkan pemain ke lorong.
  if(p.x>=NETWORK_LEFT-FOOT_HALF_WIDTH&&p.x<=REPORT_RIGHT+FOOT_HALF_WIDTH&&p.y>REPORT_BOTTOM&&p.y<NETWORK_TOP)return false;
  // Sertakan kaki kursi di bawah meja, sisakan lantai untuk berjalan.
  return p.x>x-8&&p.x<x+w+8&&p.y>y-8&&p.y<y+h+Math.max(8,chairDepth(o,p.x));
 }
 stop(){this.keys.clear();this.path=[];this.target=null;this.player.moving=false;}
 setPosition(x,y){
  // Geser posisi dari versi lama ke tepi lorong jika kini berada di dalam kursi.
  const edge=LOUNGE_TOP-FOOT_FRONT;
  if(x>LOUNGE_LEFT-FOOT_HALF_WIDTH&&x<LOUNGE_RIGHT+FOOT_HALF_WIDTH&&y>edge&&y<=505)y=edge;
  if(this.free(x,y)){this.player.x=x;this.player.y=y;}
  else{this.player.x=500;this.player.y=550;}
 }
 free(x,y){
  return x>=42&&x<=1110&&y>=170&&y<=640&&!BLOCKS.some(([bx,by,bw,bh])=>
   x+FOOT_HALF_WIDTH>bx&&x-FOOT_HALF_WIDTH<bx+bw&&y+FOOT_FRONT>by&&y-8<by+bh);
 }
 nearest(p=this.player){
  let best=null,d=INTERACTION_RADIUS;
  for(const o of OBJECTS){
   const dist=interactionDistance(o,p);
   if(dist<d){d=dist;best=o;}
  }
  return best;
 }
 interact(o=this.nearest()){
  if(this.callbacks.blocked()||!this.enabled)return;
  if(!o||interactionDistance(o,this.player)>=INTERACTION_RADIUS){
   this.callbacks.toast('Dekati meja atau petugas, lalu tekan E. Kamu juga bisa langsung mengekliknya.');
   return;
  }
  this.stop();
  this.callbacks.interact(o);
 }
 go(x,y,target=null){
  if(target&&interactionDistance(target,this.player)<INTERACTION_RADIUS){
   this.interact(target);
   return;
  }
  const cell=16,cols=72;const key=(a,b)=>b*cols+a;let start=[Math.round(this.player.x/cell),Math.round(this.player.y/cell)];
  const reachable=(a,b)=>{for(let i=1;i<=8;i++)if(!this.free(this.player.x+(a-this.player.x)*i/8,this.player.y+(b-this.player.y)*i/8))return false;return true;};
  let starts=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const a=(start[0]+dx)*cell,b=(start[1]+dy)*cell;if(this.free(a,b)&&reachable(a,b))starts.push([start[0]+dx,start[1]+dy]);}
  starts.sort((a,b)=>Math.hypot(a[0]*cell-this.player.x,a[1]*cell-this.player.y)-Math.hypot(b[0]*cell-this.player.x,b[1]*cell-this.player.y));if(!starts.length){this.callbacks.toast('Geser sedikit dengan tombol arah, lalu coba lagi.');return;}start=starts[0];
  let goal=[Math.round(x/cell),Math.round(y/cell)];
  if(!this.free(goal[0]*cell,goal[1]*cell)){let candidates=[];for(let dx=-5;dx<=5;dx++)for(let dy=-5;dy<=5;dy++)if(this.free((goal[0]+dx)*cell,(goal[1]+dy)*cell))candidates.push([goal[0]+dx,goal[1]+dy]);candidates.sort((a,b)=>Math.hypot(a[0]*cell-x,a[1]*cell-y)-Math.hypot(b[0]*cell-x,b[1]*cell-y));if(!candidates.length)return;goal=candidates[0];}
  const queue=[start],parents=new Map([[key(...start),null]]);let end=null;
  for(let i=0;i<queue.length&&i<5000;i++){
   const n=queue[i],point={x:n[0]*cell,y:n[1]*cell};
   // Saat terminal diklik dari jauh, berhenti di sisi terdekat yang bisa dijangkau.
   const arrived=target?.chairs
       ?deskDistance(target,point)<=2*cell&&this.nearest(point)===target
       :n[0]===goal[0]&&n[1]===goal[1];
   if(arrived){end=n;break;}
   for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
    const a=n[0]+dx,b=n[1]+dy,k=key(a,b);
    if(!parents.has(k)&&this.free(a*cell,b*cell)){parents.set(k,n);queue.push([a,b]);}
   }
  }
  if(!end){this.callbacks.toast('Jalur terhalang. Coba titik lantai di dekatnya.');return;}
  const route=[];while(end){route.push({x:end[0]*cell,y:end[1]*cell});end=parents.get(key(...end));}this.path=route.reverse();this.target=target;this.keys.clear();
 }
 tick(dt){
  const p=this.player;p.moving=false;if(!this.enabled||this.callbacks.blocked()){this.keys.clear();return;}
  let dx=0,dy=0;const k=this.keys;if(k.has('w')||k.has('arrowup'))dy--;if(k.has('s')||k.has('arrowdown'))dy++;if(k.has('a')||k.has('arrowleft'))dx--;if(k.has('d')||k.has('arrowright'))dx++;
  const speed=157;
  if(dx||dy){const len=Math.hypot(dx,dy);dx=dx/len*speed*dt;dy=dy/len*speed*dt;}else if(this.path.length){const dest=this.path[0],dist=Math.hypot(dest.x-p.x,dest.y-p.y);if(dist<3){p.x=dest.x;p.y=dest.y;this.callbacks.move(p);this.path.shift();if(!this.path.length&&this.target)this.interact(this.target);return;}dx=(dest.x-p.x)/dist*Math.min(dist,speed*dt);dy=(dest.y-p.y)/dist*Math.min(dist,speed*dt);}
  if(dx||dy){const oldx=p.x,oldy=p.y;if(this.free(p.x+dx,p.y))p.x+=dx;if(this.free(p.x,p.y+dy))p.y+=dy;p.moving=Math.hypot(p.x-oldx,p.y-oldy)>.01;if(!p.moving&&this.path.length){this.path=[];this.target=null;}if(Math.abs(dx)>Math.abs(dy))p.dir=dx>0?2:1;else p.dir=dy>0?0:3;p.step+=dt*10;if(p.moving)this.callbacks.move(p);}
  const near=this.nearest();this.callbacks.hint(near);this.callbacks.room(p.x<420?'01 — FORENSIK':p.x<820?'02 — ANALISIS':'03 — JARINGAN DAN MISI');
 }
 rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
 text(c,s,x,y,color='#9bafbc',size=9){c.font=size+'px Consolas,monospace';c.fillStyle=color;c.fillText(s,x,y);}
 drawForeground(c){
  if(!this.officeArt.naturalWidth)return;
  const {x,y}=this.player;
  let mask;
  if(y>=280&&y<NETWORK_TOP&&x>=570&&x<=860){
   mask=this.networkMask??=new Path2D('M594 365 V337 H607 V310 H648 V337 H656 V291 L741 299 L743 299 L820 315 V338 H830 L837 365 Z');
  }else if(y>=432&&y<LOUNGE_TOP&&x>=LOUNGE_LEFT&&x<=LOUNGE_RIGHT){
   // Siluet sandaran kiri, tanaman di atas meja, dan sandaran kanan pada gambar kantor.
   mask=this.loungeMask??=new Path2D(`
    M844 510 L840 457 Q852 446 879 443 Q891 443 892 452 L894 481
    L899 477 L908 475 L902 467 L916 469 L914 460 L922 464 L925 471
    L932 465 L940 466 L935 472 Q943 472 947 481
    L949 452 Q951 443 960 445 Q980 448 995 461 L1004 464 L1002 510 Z`);
  }else return;
  c.save();
  c.clip(mask);
  c.drawImage(this.background,0,0);
  c.restore();
 }
 drawTrophy(c){
  const x=this.officeArt.naturalWidth?608:482,y=this.officeArt.naturalWidth?213:532;
  if(this.trophy){c.drawImage(this.trophy,x-2,y);return;}
  const sprite=document.createElement('canvas');
  sprite.width=32;sprite.height=30;
  this.trophy=sprite;
  const brush=sprite.getContext('2d');
  const art=[
   '..ggggggggg..',
   '..ywwyyyyyb..',
   'gggyyyyyyyggg',
   'y.yyyyyyyyb.y',
   'y.ywyyyyybb.y',
   '.ggywwyybbgg.',
   '...gyyybbg...',
   '....ggbbg....',
   '.....gyb.....',
   '.....gyb.....',
   '....gyybg....',
   '...ddddddd...',
   '..ddgyyygdd..',
   '..ddddddddd..'
  ];
  const colors={g:'#bd7028',y:'#ffce55',w:'#fff6bb',b:'#df8825',d:'#41283b'};
  this.rect(brush,0,26,32,4,'#110e2377');
  art.forEach((row,j)=>[...row].forEach((pixel,i)=>{
    if(colors[pixel])this.rect(brush,2+i*2,j*2,2,2,colors[pixel]);
  }));
  c.drawImage(sprite,x-2,y);
 }
 draw(){
  const c=this.ctx;c.clearRect(0,0,W,H);c.drawImage(this.background,0,0);
  if(this.enabled&&this.completed)this.drawTrophy(c);
  // Soft pools of screen light remain pixel-aligned.
  const chars=[{x:340,y:275,sprite:1,coat:'#dfd7cd',hair:'#443b41',dir:0},{x:535,y:475,sprite:2,coat:'#d6d0cd',hair:'#72504b',skin:'#ddb997',dir:1},{x:970,y:390,sprite:3,coat:'#8294bb',hair:'#263646',skin:'#b88e74',dir:1},{...this.player,sprite:0,player:true,coat:'#568f9e'}];chars.sort((a,b)=>a.y-b.y).forEach(p=>drawCharacter25D(c,p.x,p.y,{...p,sprites:this.sprites}));
  this.drawForeground(c);
  for(const [id,label]of [['raka','RAKA'],['sari','SARI'],['naya','NAYA']]){const o=OBJECTS.find(a=>a.id===id);this.rect(c,o.x-19,o.y+9,38,14,'#192337e8');this.text(c,label,o.x-12,o.y+19,'#dcefff',8);}
  if(this.enabled){const p=this.player;this.rect(c,p.x-22,p.y-115,44,17,'#16223be8');this.rect(c,p.x-22,p.y-115,44,2,'#62e9f3');this.text(c,'KAMU',p.x-13,p.y-103,'#dffcff',9);}
  const near=this.enabled&&!this.callbacks.blocked()?this.nearest():null;
  for(const o of OBJECTS){
    if(this.enabled&&o.id===this.quest){
      const {x:px,y}=marker(o);
      const py=y+Math.round(Math.sin(this.time*3)*3);
      this.rect(c,px-7,py-3,14,20,'#251c18');
      this.rect(c,px-2,py,4,8,'#ffdc86');
      this.rect(c,px-2,py+10,4,4,'#ffdc86');
    }
    if(near?.id===o.id||this.hover?.id===o.id){const [x,y,w,h]=o.box;c.strokeStyle='#a4efd0';c.lineWidth=2;c.setLineDash([5,5]);c.strokeRect(x-4,y-5,w+8,h+9);c.setLineDash([]);}
  }
  if(this.path.length){const p=this.path[this.path.length-1];c.strokeStyle='#93e1c5';c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y,10,5,0,0,Math.PI*2);c.stroke();}
  // Rack status lights animate independently from the static office.
  // Server lights belong to the painted scene; markers and sprites animate independently.
 }
}

