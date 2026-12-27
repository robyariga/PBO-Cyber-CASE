// The new 2.5D office uses the same logical grid and object collision map.
import {paintOffice25D, drawCharacter25D} from './visuals25.js?v=gerak5';
export const OBJECTS=[
 {id:'board',name:'Papan misi',x:830,y:280,box:[720,100,220,155],kind:'board'},
 {id:'raka',name:'Raka · Administrator sistem',x:340,y:275,box:[322,225,36,48],kind:'npc'},
 {id:'logs',name:'Terminal Log',x:240,y:464,front:[146,321,444,489],box:[70,295,310,140],kind:'station',chairs:[[150,215],[256,320]]},
 {id:'files',name:'Meja Berkas',x:304,y:640,front:[149,337,627,648],box:[85,475,320,160],kind:'station'},
 {id:'sari',name:'Sari · Staf arsip',x:535,y:475,box:[517,425,36,48],kind:'npc'},
 {id:'network',name:'Terminal Jaringan',x:720,y:480,front:[650,795,467,508],box:[590,292,250,165],kind:'station',chairs:[[670,748]]},
 {id:'naya',name:'Naya · Analis jaringan',x:970,y:390,box:[952,340,36,48],kind:'npc'},
 {id:'report',name:'Meja keputusan',x:570,y:335,front:[493,647,310,347],box:[455,170,230,145],kind:'report'}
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
 [70,325,310,110],
 // Celah di depan terminal log berlanjut di belakang monitor berkas.
 [85,544,326,75],[415,555,55,74],[470,585,44,42],[NETWORK_LEFT,NETWORK_TOP,840-NETWORK_LEFT,457-NETWORK_TOP],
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
 if(o.front){
   const [left,right,top,bottom]=o.front;
   if(p.x<left||p.x>right||p.y<top||p.y>bottom)return Infinity;
   return Math.min(65,Math.hypot(p.x-o.x,p.y-o.y)*.35);
 }
 const anchor=Math.hypot(p.x-o.x,p.y-o.y);
 // Pertahankan titik interaksi lama. Beri prioritas ke NPC di dekat meja.
 if(o.kind==='npc')return anchor;
 const edge=deskDistance(o,p)+(o.chairs?16:32);
 return Math.min(anchor,edge);
}
export class World{
 constructor(canvas,{interact,hint,move,room,toast,blocked}){
  this.reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;this.canvas=canvas;this.ctx=canvas.getContext('2d');this.callbacks={interact,hint,move,room,toast,blocked};this.player={x:500,y:550,dir:0,step:0,moving:false};this.keys=new Set();this.path=[];this.enabled=false;this.target=null;this.hover=null;this.quest=null;this.time=0;
  this.background=document.createElement('canvas');this.canvas.width=this.background.width=1672;
  this.canvas.height=this.background.height=941;
  for(const ctx of [this.ctx,this.background.getContext('2d')])ctx.setTransform(1672/W,0,0,941/H,0,0);
  paintOffice25D(this.background.getContext('2d'));
  this.officeArt=new Image();this.officeArt.onload=()=>{const ctx=this.background.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.drawImage(this.officeArt,0,0,W,H);};this.officeArt.onerror=()=>this.callbacks.toast('Gambar kantor tidak dapat dimuat. Periksa file game lalu jalankan ulang.');this.officeArt.src=new URL('office-25d.png', import.meta.url).href;
  this.walkSheet=new Image();this.walkSheet.src=new URL('langkah.png',import.meta.url).href;
  this.sprites=new Image();this.sprites.src=new URL('characters-25d.png', import.meta.url).href;
  window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||!this.enabled||blocked()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D','e','E'].includes(e.key)){e.preventDefault();if(e.key.toLowerCase()==='e'){if(!e.repeat)this.interact();}else{this.keys.add(e.key.toLowerCase());this.path=[];this.target=null;}}});
  window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>this.stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});
  canvas.addEventListener('pointermove',e=>{const p=this.point(e);this.hover=OBJECTS.find(o=>this.hit(o,p))||null;canvas.style.cursor=this.hover?'pointer':'crosshair';});
  canvas.addEventListener('pointerleave',()=>this.hover=null);
  canvas.addEventListener('click',e=>{if(!this.enabled||blocked())return;canvas.focus();const p=this.point(e),obj=OBJECTS.find(o=>this.hit(o,p));if(obj)this.go(obj.x,obj.y,obj);else this.go(p.x,p.y);});
  document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(this.enabled&&!blocked()){this.path=[];this.target=null;this.keys.add(b.dataset.move.toLowerCase());}});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>this.keys.delete(b.dataset.move.toLowerCase()));});
  let prev=performance.now();const frame=t=>{const dt=Math.min((t-prev)/1000,.035);prev=t;this.time=t/1000;
   if(this.enabled&&!document.hidden&&!blocked()){
    this.tick(dt);
    if(this.wasMoving||this.player.moving||this.path.length||this.hover!==this.previousHover||!this.lastFrame||t-this.lastFrame>75){
     this.draw();this.wasMoving=this.player.moving;this.lastFrame=t;this.previousHover=this.hover;
    }
   }
   requestAnimationFrame(frame);};requestAnimationFrame(frame);
 }
 point(e){const b=this.canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};}
 hit(o,p){
  const [x,y,w,h]=o.box;
  if(o.kind==='npc'&&Math.abs(p.x-o.x)<=23&&p.y>=o.y-95&&p.y<=o.y+6)return true;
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
 stop(){this.keys.clear();this.path=[];this.target=null;this.player.moving=false;this.lastFrame=0;}
 setPosition(x,y){
  // Geser posisi dari versi lama ke tepi lorong jika kini berada di dalam kursi.
  const edge=LOUNGE_TOP-FOOT_FRONT;
  if(x>LOUNGE_LEFT-FOOT_HALF_WIDTH&&x<LOUNGE_RIGHT+FOOT_HALF_WIDTH&&y>edge&&y<=505)y=edge;
  if(this.free(x,y)){this.player.x=x;this.player.y=y;}
  else{// Pakai titik lantai terdekat jika posisi tersimpan berada di dalam lemari.
   for(let d=1;d<=80;d++)for(const [a,b] of [[x,y-d],[x+d,y],[x-d,y],[x,y+d]]){
    if(this.free(a,b)){this.player.x=a;this.player.y=b;return;}
   }
   this.player.x=540;this.player.y=550;}
 }
 free(x,y){
  return x>=42&&x<=1110&&y>=170&&y<=645&&!BLOCKS.some(([bx,by,bw,bh])=>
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
  if(!o||!this.free(this.player.x,this.player.y)||interactionDistance(o,this.player)>=INTERACTION_RADIUS){
   this.callbacks.toast('Dekati meja atau petugas, lalu tekan E. Kamu juga bisa langsung mengekliknya.');
   return;
  }
  this.stop();
  if(o.front||o.id==='board')this.player.dir=3;
  else this.player.dir=this.player.x>o.x?1:2;
  if(this.ctx)this.draw();
  this.callbacks.interact(o);
 }
 go(x,y,target=null){
  if(!this.enabled||this.callbacks.blocked())return;
  // Sisakan ruang agar wajah saksi tetap terlihat ketika pemain tiba.
  const besideWitness=p=>target?.kind!=='npc'||Math.abs(p.x-target.x)>=54;
  if(target&&besideWitness(this.player)&&interactionDistance(target,this.player)<INTERACTION_RADIUS){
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
   // Meja hanya menerima interaksi dari garis depan, termasuk saat dipilih lewat panel.
   const arrived=target?.kind==='npc'
       ?besideWitness(point)&&Math.abs(point.y-target.y)<=23&&interactionDistance(target,point)<INTERACTION_RADIUS
       :target?.front
       ?Math.abs(point.x-target.x)<=16&&Math.abs(point.y-target.y)<=8&&this.nearest(point)===target
       :n[0]===goal[0]&&n[1]===goal[1];
   if(arrived){end=n;break;}
   for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
    const a=n[0]+dx,b=n[1]+dy,k=key(a,b);
    if(!parents.has(k)&&this.free(a*cell,b*cell)){parents.set(k,n);queue.push([a,b]);}
   }
  }
  if(!end){this.callbacks.toast('Jalur terhalang. Coba titik lantai di dekatnya.');return;}
  const route=[];while(end){route.push({x:end[0]*cell,y:end[1]*cell});end=parents.get(key(...end));}// Buang simpul yang segaris agar kaki tidak berhenti tiap 16 piksel.
  this.path=route.reverse().filter((pt,i,all)=>{
   if(!i||i===all.length-1)return true;
   const a=all[i-1],b=all[i+1];
   return !(a.x===pt.x&&pt.x===b.x||a.y===pt.y&&pt.y===b.y);
  });
  this.target=target;this.keys.clear();
 }
 tick(dt){
  const p=this.player;p.moving=false;if(!this.enabled||this.callbacks.blocked()){this.keys.clear();return;}
  let dx=0,dy=0;const k=this.keys;if(k.has('w')||k.has('arrowup'))dy--;if(k.has('s')||k.has('arrowdown'))dy++;if(k.has('a')||k.has('arrowleft'))dx--;if(k.has('d')||k.has('arrowright'))dx++;
  const budget=157*(this.speed||1)*dt;
  const move=(vx,vy)=>{
   const x=p.x,y=p.y;
   if(this.free(x+vx,y))p.x+=vx;
   if(this.free(p.x,y+vy))p.y+=vy;
   const ax=p.x-x,ay=p.y-y,d=Math.hypot(ax,ay);
   if(d<.001)return false;
   p.dir=Math.abs(ax)>Math.abs(ay)?(ax>0?2:1):(ay>0?0:3);
   p.moving=true;
   p.step=(p.step||0)+d*Math.PI/39;
   this.callbacks.move(p);
   return true;
  };
  if(dx||dy){
   const distance=Math.hypot(dx,dy);
   move(dx*budget/distance,dy*budget/distance);
  }else{
   let left=budget;
   while(this.path.length&&left>.0001){
    const dest=this.path[0],vx=dest.x-p.x,vy=dest.y-p.y,d=Math.hypot(vx,vy);
    const stride=Math.min(d,left);
    if(d>.001&&!move(vx*stride/d,vy*stride/d)){this.stop();break;}
    if(d>stride+.001)break;
    p.x=dest.x;p.y=dest.y;left-=stride;this.path.shift();
    if(!this.path.length&&this.target){
     this.interact(this.target);return;
    }
   }
  }
  const near=this.nearest();this.callbacks.hint(near);this.callbacks.room(p.x<420?'01 — FORENSIK':p.x<820?'02 — ANALISIS':'03 — JARINGAN DAN MISI');
 }
 rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
 text(c,s,x,y,color='#9bafbc',size=9){c.font=size+'px Consolas,monospace';c.fillStyle=color;c.fillText(s,x,y);}
 drawForeground(c){
  if(!this.officeArt.naturalWidth)return;
  const {x,y}=this.player;
  let mask;
  if(y>=430&&y<544&&x>=55&&x<482){
   mask=this.filesMask??=new Path2D('M85 548 L85 515 H138 V480 L228 467 L325 476 V516 H365 V493 H377 V473 H400 V543 H414 V497 H470 V548 Z');
  }else if(y>=280&&y<NETWORK_TOP&&x>=570&&x<=860){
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
  c.drawImage(this.background,0,0,W,H);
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
  const c=this.ctx;c.clearRect(0,0,W,H);c.drawImage(this.background,0,0,W,H);
  if(this.enabled&&this.completed)this.drawTrophy(c);
  // Soft pools of screen light remain pixel-aligned.
  const chars=[{x:340,y:275,sprite:1,coat:'#dfd7cd',hair:'#443b41',dir:0},{x:535,y:475,sprite:2,coat:'#d6d0cd',hair:'#72504b',skin:'#ddb997',dir:1},{x:970,y:390,sprite:3,coat:'#8294bb',hair:'#263646',skin:'#b88e74',dir:1},{...this.player,sprite:0,player:true,coat:'#568f9e'}];chars.sort((a,b)=>a.y-b.y).forEach(p=>drawCharacter25D(c,p.x,p.y,{...p,idle:this.reduceMotion?0:Math.sin(this.time*2+p.sprite)*1.2,dir:p.player?p.dir:Number(this.player.x<p.x),sprites:this.sprites,walkSheet:this.walkSheet,reduced:this.reduceMotion}));
  this.drawForeground(c);
  const near=this.enabled&&!this.callbacks.blocked()?this.nearest():null;
  for(const o of OBJECTS){
    if(this.hover?.id===o.id||near?.id===o.id&&!this.hover){
      const [x,y,w,h]=o.kind==='npc'?[o.x-26,o.y-96,52,100]:o.box;
      const size=Math.min(w*.25,16);c.save();c.strokeStyle=o.id===this.quest?'#ffcc76':'#8bffec';
      c.lineWidth=3;c.shadowColor=c.strokeStyle;c.shadowBlur=9;
      for(const i of [0,1])for(const j of [0,1]){
       const a=x+i*w,b=y+j*h;c.beginPath();c.moveTo(a+(1-i*2)*size,b);c.lineTo(a,b);c.lineTo(a,b+(1-j*2)*size);c.stroke();
      }
      c.restore();
    }
  }
  if(!this.path.length&&!this.callbacks.blocked()){
    const dock=this.hover?.front?this.hover:OBJECTS.find(o=>o.id===this.quest&&o.front);
    if(dock&&dock!==near){
     c.save();
     c.translate(dock.x,dock.y);
     c.globalAlpha=this.reduceMotion?.74:.72+Math.sin(this.time*3)*.16;
     c.fillStyle='#24192aba';c.strokeStyle=dock.id===this.quest?'#ffce76':'#80fbe1';
     c.lineWidth=1.8;c.beginPath();c.ellipse(0,0,18,6,0,0,Math.PI*2);c.fill();c.stroke();
     c.beginPath();c.moveTo(-5,1);c.lineTo(0,-2);c.lineTo(5,1);c.stroke();c.restore();
    }
  }
  if(this.path.length){
    c.save();const p=this.path.at(-1);
    c.fillStyle='#73ffe0';c.strokeStyle='#a0fdea';c.lineWidth=2;
    let from=this.player;
    c.setLineDash([2,11]);c.lineCap='round';c.lineWidth=3;
    c.beginPath();c.moveTo(from.x,from.y);for(const q of this.path)c.lineTo(q.x,q.y);c.stroke();
    c.setLineDash([]);c.lineWidth=2;
    c.beginPath();c.ellipse(p.x,p.y,13,6,0,0,Math.PI*2);c.stroke();c.restore();
  }
  // Local ambient lighting, respecting the player's motion preference.
  if(this.officeArt.naturalWidth&&!this.reduceMotion){
    c.save();c.globalCompositeOperation='screen';
    for(const [x,y,r,color] of [[195,333,85,'#16ccff19'],[711,334,92,'#41dfff15'],[278,500,86,'#33ddff16'],[488,204,55,'#ff9a3420']]){
      c.globalAlpha=.75+.23*Math.sin(this.time*2+x);
      const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.restore();
  }
  if(!this.reduceMotion && this.officeArt.naturalWidth){
    c.save();c.globalCompositeOperation='screen';
    // Lampu aktivitas server dan garis pemindai pada layar log.
    const scan=(1+Math.sin(this.time*1.5))*.5;
    c.fillStyle='#61eeff60';c.fillRect(165,308+44*scan,48,1.5);
    c.fillStyle='#58ffe2aa';c.fillRect(742,323+16*scan,4,2);
    for(let i=0;i<6;i++){
      c.fillStyle=Math.sin(this.time*4+i*9)>.2?'#79f8d582':'#19344333';
      c.fillRect(111+(i%2)*40,115+Math.floor(i/2)*29,4,2);
    }
    c.restore();
  }
 }
}
