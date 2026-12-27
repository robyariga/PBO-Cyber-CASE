// Original 2.5D game art. Object anchors follow world.js so the visible furniture,
// collision rectangles, click targets and saved positions share one coordinate system.
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
const line=(c,x,y,w,h,color)=>rect(c,x,y,w,h,color);
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function text(c,s,x,y,color='#c7d4e7',size=9){c.fillStyle=color;c.font='bold '+size+'px Consolas, monospace';c.fillText(s,x,y)}
function wallFrame(c,x,y,w,h){
 rect(c,x+5,y+7,w,h,'#111622');rect(c,x,y,w,h,'#151b2a');rect(c,x+3,y+3,w-6,h-6,'#626784');rect(c,x+6,y+6,w-12,h-12,'#303951');
}
function screen(c,x,y,w=48,h=34,color='#54e4e9'){
 rect(c,x+4,y+7,w,h,'#17172277');rect(c,x,y,w,h,'#141a2b');rect(c,x+2,y+2,w-4,h-5,'#576c88');rect(c,x+5,y+5,w-10,h-11,'#142e47');
 line(c,x+8,y+9,w-22,2,color);line(c,x+8,y+14,w-31,2,'#8db1c3');line(c,x+8,y+19,w-27,2,'#42b4c0');
 if(w>50){for(let i=0;i<5;i++)rect(c,x+29+i*5,y+21-i*3,3,4+i*3,'#4ce9db')}
 rect(c,x+w/2-2,y+h,4,6,'#1b202b');rect(c,x+w/2-11,y+h+5,22,3,'#151b28');
}
function desk(c,x,y,w,theme='wood'){
 const light=theme==='wood'?'#c38f70':'#a3a8b6', top=theme==='wood'?'#a97961':'#828e9f';
 poly(c,[[x+6,y+4],[x+w+5,y+4],[x+w+13,y+12],[x+13,y+12]],'#17152380');
 rect(c,x+7,y+9,w,49,'#17182590');rect(c,x+7,y+31,8,31,'#33303d');rect(c,x+w-14,y+31,8,31,'#33303d');
 rect(c,x,y+29,w,17,'#4a3841');rect(c,x+3,y+32,w-6,10,'#71505a');
 rect(c,x,y,w,32,'#4d3e48');rect(c,x+3,y+3,w-6,25,top);rect(c,x+5,y+4,w-10,3,light);rect(c,x+3,y+27,w-6,3,'#d2ad93');
 rect(c,x+6,y+44,18,2,'#242635');rect(c,x+w-25,y+44,17,2,'#242635');
}
function chair(c,x,y){
 rect(c,x-13,y-4,30,24,'#171b2a77');rect(c,x-12,y-8,28,17,'#212638');rect(c,x-9,y-6,22,12,'#59637e');rect(c,x-7,y-5,18,3,'#8190aa');
 rect(c,x-10,y+8,24,9,'#303c55');rect(c,x-7,y+10,18,4,'#5d6d88');rect(c,x+1,y+17,3,10,'#202534');rect(c,x-8,y+25,21,3,'#252b3a');
}
function plant(c,x,y){
 rect(c,x+2,y+23,23,17,'#302a36');rect(c,x+4,y+22,19,14,'#bb927e');rect(c,x+6,y+24,15,3,'#dbb8a0');
 rect(c,x+12,y-4,3,29,'#426b58');rect(c,x+2,y+5,15,7,'#4b8c69');rect(c,x+11,y-3,15,8,'#69a97b');rect(c,x-2,y+12,17,8,'#74bb88');rect(c,x+13,y+8,16,8,'#487f63');rect(c,x+5,y-8,10,8,'#84c98d');
}
function paper(c,x,y){rect(c,x+2,y+3,22,15,'#332d3a');rect(c,x,y,22,15,'#ede3d3');for(let j=0;j<3;j++)rect(c,x+3,y+3+j*3,13+(j%2)*4,1,'#8c9cab');}
function binders(c,x,y){for(let i=0;i<4;i++){rect(c,x+i*8,y,7,24,'#2a3042');rect(c,x+1+i*8,y+2,5,19,['#647a9e','#915d70','#4d7187','#a17b71'][i]);rect(c,x+2+i*8,y+17,3,2,'#d7c9b8')}}
function lamp(c,x,y){rect(c,x+2,y+18,16,4,'#242631');rect(c,x+8,y+1,3,20,'#343542');poly(c,[[x+2,y+2],[x+14,y+2],[x+17,y+9],[x-1,y+9]],'#d1b488');rect(c,x+1,y+8,14,2,'#ffe3a3');glow(c,x+8,y+13,52,'#ffcf8455')}
function cabinet(c,x,y,w,h){
 rect(c,x+5,y+5,w,h,'#171a2a77');rect(c,x,y,w,h,'#292a3b');rect(c,x+3,y+3,w-6,h-6,'#64647b');
 for(let i=0;i<3;i++){rect(c,x+7,y+7+i*(h-14)/3,w-14,(h-22)/3,'#4a4c62');rect(c,x+w/2-5,y+12+i*(h-14)/3,10,2,'#b7aeb1')}
}
function rack(c,x,y){
 rect(c,x+5,y+6,44,143,'#17192399');rect(c,x,y,43,143,'#1c2332');rect(c,x+3,y+3,37,137,'#60657b');
 for(let j=0;j<6;j++){let yy=y+7+j*21;rect(c,x+6,yy,31,17,'#1a2c3d');rect(c,x+9,yy+3,15,2,'#516e7f');rect(c,x+9,yy+8,15,2,'#3d5b6a');rect(c,x+28,yy+3,3,3,j%2?'#69e7ae':'#68bdff');rect(c,x+28,yy+10,3,2,'#f4ce83')}
}
function board(c,x,y){
 rect(c,x+6,y+7,144,62,'#26233277');rect(c,x,y,144,62,'#614c4a');rect(c,x+3,y+3,138,55,'#c69475');rect(c,x+8,y+8,128,45,'#a67965');
 for(const [a,b,w,h] of [[15,13,27,18],[57,10,31,20],[103,13,25,16],[37,35,31,13],[91,34,25,13]]){rect(c,x+a+2,y+b+2,w,h,'#69464c');rect(c,x+a,y+b,w,h,'#e7dbcb');rect(c,x+a+4,y+b+5,w-8,2,'#9c9c9e');rect(c,x+a+w/2,y+b-2,3,3,'#f5c87b')}
 c.strokeStyle='#bd535d';c.lineWidth=1;c.beginPath();c.moveTo(x+39,y+25);c.lineTo(x+72,y+20);c.lineTo(x+112,y+23);c.moveTo(x+72,y+20);c.lineTo(x+107,y+40);c.stroke();
}
function monitorDesk(c,x,y,w,which){
 glow(c,x+w*.5,y-8,78,'#75ddeb27');desk(c,x,y,w,which==='report'?'wood':'work');
 if(which==='logs'){screen(c,x+30,y-16,56,36);rect(c,x+98,y+6,18,25,'#272f3f');rect(c,x+102,y+11,9,2,'#81dccb')}
 else if(which==='network'){screen(c,x+12,y-16,50,35,'#73d8ff');screen(c,x+70,y-16,50,35,'#75e6cf')}
 else if(which==='files'){paper(c,x+17,y+5);paper(c,x+44,y+3);binders(c,x+79,y-1)}
 else {screen(c,x+40,y-16,54,35,'#f9d482');paper(c,x+101,y+7)}
 rect(c,x+35,y+24,40,7,'#202837');for(let i=0;i<7;i++)rect(c,x+38+i*5,y+26,3,1,'#90a6af');
}
export function paintOffice25D(c){
 const W=1152,H=704; c.imageSmoothingEnabled=false;
 rect(c,0,0,W,H,'#171729');
 // Flooring: dim lavender gray tile in three contiguous office areas.
 for(let y=158;y<650;y+=32)for(let x=32;x<1120;x+=32){
   const tint=((x/32+y/32)%2===0)?'#777789':'#717183';
   rect(c,x,y,31,31,tint);rect(c,x+1,y+1,29,1,'#c8c1ce18');rect(c,x+1,y+29,29,1,'#24283b30');
 }
 // Long runner unites the rooms and marks the collision-free corridor.
 rect(c,32,441,1088,81,'#4b5366');rect(c,32,441,1088,4,'#8798aa');rect(c,32,517,1088,5,'#303848');
 for(let x=42;x<1110;x+=32){rect(c,x,475,15,2,'#9bb3c455');rect(c,x,482,15,2,'#263b4e44')}
 // Back wall, front fascia, and tiled visual depth.
 rect(c,16,56,1120,113,'#27273b');rect(c,24,65,1104,87,'#55546d');rect(c,24,65,1104,6,'#9892ad');rect(c,24,146,1104,13,'#25283b');
 for(let x=32;x<1120;x+=80){rect(c,x,72,2,72,'#33354b55');rect(c,x+3,74,74,1,'#ada5b31c')}
 rect(c,16,157,16,501,'#2c3041');rect(c,1120,157,16,501,'#2c3041');rect(c,20,158,5,491,'#9291aa');rect(c,1120,158,5,491,'#9291aa');
 rect(c,16,650,1120,22,'#23283a');rect(c,24,650,1104,5,'#afa5b1');rect(c,20,669,1112,8,'#151a2a');
 // Dividing walls leave broad doorways; exact footprints match collision geometry.
 for(const x of [382,774]){
  rect(c,x,157,18,285,'#34364d');rect(c,x,521,18,130,'#34364d');rect(c,x,158,5,282,'#a2a0b3');rect(c,x,522,5,128,'#a2a0b3');
  rect(c,x+13,158,5,282,'#242b3d');rect(c,x+13,522,5,128,'#242b3d');rect(c,x-4,439,26,5,'#c2c0bc');rect(c,x-4,518,26,5,'#c2c0bc');
 }
 // Office windows and raised wall sign.
 for(const x of [254,512,886]){wallFrame(c,x,85,103,51);rect(c,x+8,93,87,30,'#395a70');rect(c,x+11,96,81,24,'#597f90');rect(c,x+48,92,4,32,'#25384c');rect(c,x+8,125,87,3,'#c6b8ae');for(let n=0;n<4;n++)rect(c,x+15+n*20,99,3,17,'#82a5ab55')}
 wallFrame(c,41,88,145,43);rect(c,46,93,135,33,'#28384f');rect(c,54,99,14,15,'#5fe5ed');rect(c,57,102,8,9,'#20475b');text(c,'CYBERCASE',74,109,'#e5f2f5',13);text(c,'FORENSIC DIVISION',75,119,'#9bc9d1',7);
 for(const x of [290,586,927]){
  rect(c,x-28,48,65,6,'#292b3d');rect(c,x-25,54,59,5,'#b8b3bc');rect(c,x-20,56,49,3,'#ffe3a8');glow(c,x+5,140,112,'#ffd59522');
 }
 // Workspaces and evidence objects at their original interactive positions.
 board(c,78,166);text(c,'PAPAN KASUS',101,246,'#e9d3b8',8);
 desk(c,81,290,136);screen(c,121,273,49,34);paper(c,91,299);lamp(c,183,284);chair(c,139,359);
 monitorDesk(c,472,229,130,'logs');chair(c,525,315);
 monitorDesk(c,628,341,126,'files');chair(c,688,424);
 monitorDesk(c,862,229,132,'network');chair(c,923,315);
 monitorDesk(c,472,549,146,'report');chair(c,539,624);
 // Human-scaled office storage, sofas, work table and server bays.
 cabinet(c,425,550,29,72);cabinet(c,644,552,90,47);cabinet(c,877,562,155,48);
 for(const x of [1008,1055])rack(c,x,169);
 rect(c,69,561,153,50,'#262b3d');rect(c,69,558,153,39,'#59647d');rect(c,74,561,143,10,'#91a0b3');
 for(let x=77;x<210;x+=46){rect(c,x,575,41,20,'#718099');rect(c,x+2,577,37,2,'#aeb9c6');rect(c,x,594,41,4,'#30384c')}
 rect(c,255,577,65,35,'#302e3c');rect(c,255,574,65,29,'#a67866');rect(c,259,577,57,22,'#c69d7d');paper(c,274,582);
 rect(c,835,362,76,36,'#30374a');rect(c,835,358,76,30,'#8f8f9a');rect(c,840,362,66,22,'#b4acaf');paper(c,852,366);
 for(const [x,y]of [[44,176],[339,180],[730,176],[1072,578]])plant(c,x,y);
 // Wall plaques and trim complete the 2.5D room.
 for(const [x,y]of [[215,94],[417,91],[796,89]]){wallFrame(c,x,y,25,32);rect(c,x+7,y+7,11,17,'#d8c9b8');rect(c,x+9,y+11,7,2,'#7c9ca4');rect(c,x+9,y+17,6,2,'#a98289')}
 text(c,'01  /  BRIEFING',50,190,'#d3c7c4',8);text(c,'02  /  LAB ANALISIS',414,190,'#c6d9dd',8);text(c,'03  /  SERVER',806,190,'#c5d6df',8);
 text(c,'ARSIP & LAPORAN',481,645,'#d0c8bf',8);
 // Low contrast ambient lighting, painted beneath actors.
 glow(c,191,292,76,'#ffe0a515');glow(c,540,255,95,'#79dbe50e');glow(c,929,255,95,'#76d1ff10');
}
// Setiap kolom memuat pose utuh. Titik pijak tetap di lantai walaupun tinggi pose berubah.
const frames=[
 [[116,35,162,346],[404,35,161,349],[691,33,161,342],[978,36,161,348]],
 [[119,439,156,350],[405,439,166,350],[691,435,157,354],[980,439,177,347]],
 [[117,846,160,360],[401,847,164,359],[692,847,160,346],[979,847,160,359]]
];
export function gait(p){
 const row=p.dir===3?2:p.dir===0?0:1;
 const tick=p.moving&&!p.reduced?Math.floor(p.step*3/Math.PI)%6:0;
 const col=(row===1?[1,2,0,3,0,2]:[1,2,0,3,2,0])[tick];
 // Pada tampak depan kedua ayunan memakai kaki berlawanan.
 const flip=row===1?p.dir===1:row===0?tick===3||tick===4:tick===4;
 return {rect:frames[row][p.moving&&!p.reduced?col:0],flip,row};
}
function drawInvestigator(c,x,y,p){
 const {rect:[sx,sy,sw,sh],flip,row}=gait(p);
 const h=105, w=sw*(h/[346,350,358][row])*1.06;
 const lift=p.reduced?0:p.moving?Math.abs(Math.sin(p.step))*2.6:p.idle||0;
 c.save();
 c.fillStyle='#090e21a3';c.beginPath();
 c.ellipse(x,y+1,17+(p.moving?2:0),5,0,0,Math.PI*2);c.fill();
 c.translate(x,y-lift);
 if(flip)c.scale(-1,1);
 c.imageSmoothingEnabled=true;
 c.drawImage(p.walkSheet,sx,sy,sw,sh,-w/2,-h,w,h);
 c.restore();
}
export function drawCharacter25D(c,x,y,p){
 if(p.player&&p.walkSheet?.naturalWidth===1254)return drawInvestigator(c,x,y,p);
 const sheet=p.sprites;
 if(sheet&&sheet.complete&&sheet.naturalWidth===2172&&sheet.naturalHeight===724){
  const boxes=[[160,81,272,592],[690,91,258,585],[1204,102,270,574],[1729,89,312,588]];
  const [sx,sy,sw,sh]=boxes[p.sprite||0],height=p.player?108:103,width=height*sw/sh*1.09;
  const bob=p.moving?Math.sin(p.step*2)*1.7:p.idle||0;
  c.save();c.fillStyle='#10152a99';c.beginPath();c.ellipse(x,y+3,16,6,0,0,Math.PI*2);c.fill();
  c.translate(x,y+bob);if(p.dir===1)c.scale(-1,1);
  c.imageSmoothingEnabled=true;c.drawImage(sheet,sx,sy,sw,sh,-width/2,-height,width,height);c.restore();return;
 }
 const scale=1.45, bob=p.moving?Math.round(Math.sin(p.step*2))*1.5:0;
 const coat=p.player?'#3b6486':(p.coat||'#7887a0'), hair=p.hair||'#273242', skin=p.skin||'#dab393';
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 c.fillStyle='#12172588';c.beginPath();c.ellipse(0,3,16,6,0,0,Math.PI*2);c.fill();
 c.translate(0,bob);
 const r=(x,y,w,h,col)=>rect(c,x,y,w,h,col),stride=p.moving?Math.round(Math.sin(p.step)*4):0;
 // Dark pixel outline makes the sprites legible against the detailed floor.
 r(-11,-16,22,17,'#20202e');r(-10,-14,8,12+stride,'#344459');r(2,-14,8,12-stride,'#344459');
 r(-12,-4+stride,10,5,'#1a202d');r(2,-4-stride,10,5,'#1a202d');
 r(-15,-36,30,23,'#252838');r(-12,-33,24,19,coat);r(-17,-31,6,17,'#292c3b');r(-16,-30,5,13,coat);r(11,-31,6,17,'#292c3b');r(12,-30,4,13,coat);
 r(-15,-17,5,5,skin);r(11,-17,5,5,skin);r(-10,-15,20,3,'#222e3c');
 if(p.dir!==3){r(-4,-33,8,15,'#e2e4df');r(-1,-30,2,10,'#486c7b');r(7,-29,3,5,'#f4d58e')}
 else{r(-8,-31,16,13,'#405b6e');r(-5,-29,10,2,'#799aa4')}
 r(-12,-53,24,20,'#25232d');r(-10,-50,20,17,skin);r(-12,-51,24,7,hair);r(-9,-55,18,5,hair);r(-12,-46,5,7,hair);r(8,-47,4,7,hair);
 r(-7,-52,14,2,'#a5a5a640');
 if(p.dir===3)r(-10,-46,20,11,hair);
 else{if(p.dir!==2){r(-7,-42,3,3,'#222c37');r(-7,-43,4,1,'#ffffffaa')}if(p.dir!==1){r(4,-42,3,3,'#222c37');r(4,-43,4,1,'#ffffffaa')}r(-2,-36,5,2,'#a76e62')}
 if(p.player){r(-3,-63,6,5,'#dffff8');r(-1,-58,2,3,'#8af5e3')}
 c.restore();
}

