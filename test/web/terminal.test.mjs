import test from 'node:test';
import assert from 'node:assert/strict';
import {World, OBJECTS} from '../../web/world.js';

// Exercise the real movement and interaction code without a canvas or a database.
function office(x,y){
  const opened=[], hints=[], errors=[];
  const world=Object.assign(Object.create(World.prototype),{
    player:{x,y}, enabled:true, keys:new Set(), path:[], target:null,
    callbacks:{
      blocked:()=>false, move:()=>{}, room:()=>{},
      hint:o=>hints.push(o?.id), interact:o=>opened.push(o.id), toast:m=>errors.push(m)
    }
  });
  assert.ok(world.free(x,y),`Blocked test position: ${x},${y}`);
  return {world,opened,hints,errors};
}

for(const [id,positions,chairs] of [
  ['logs',[[182,448],[285,464],[240,480]],[[182,452],[285,451]]],
  ['network',[[703,480],[710,496]],[[704,477]]]
]){
  const desk=OBJECTS.find(o=>o.id===id);
  test(`${id}: keyboard and click match the hint around the desk`,()=>{
    for(const [x,y] of positions){
      const {world,opened,hints,errors}=office(x,y);
      world.tick(1/60);
      assert.equal(hints.at(-1),id,`Hint at ${x},${y}`);
      world.interact();
      world.go(desk.x,desk.y,desk);
      assert.deepEqual(opened,[id,id]);
      assert.equal(world.path.length,0);
      assert.deepEqual(errors,[]);
    }
    for(const [x,y] of chairs)assert.equal(OBJECTS.find(o=>World.prototype.hit(o,{x,y})),desk);
  });
  test(`${id}: a distant click walks to a reachable edge and opens once`,()=>{
    const {world,opened,errors}=office(500,550);
    world.go(desk.x,desk.y,desk);
    assert.ok(world.path.length);
    assert.equal(opened.length,0);
    for(let i=0;i<600;i++)world.tick(1/60);
    assert.deepEqual(opened,[id]);
    assert.equal(world.nearest(),desk);
    assert.deepEqual(errors,[]);
  });
}

test('Clicking the current marker selects its destination, including the NPC above the desk',()=>{
  const {world}=office(500,550);
  for(const [id,x,y] of [['board',830,91],['raka',340,168],['sari',535,368],['naya',970,283],
                          ['logs',225,286],['network',715,283],['files',245,466],['report',570,161]]){
    world.quest=id;
    assert.equal(OBJECTS.find(o=>world.hit(o,{x,y}))?.id,id);
  }
  world.quest='journal';
  assert.equal(OBJECTS.find(o=>world.hit(o,{x:340,y:168})),undefined);
});

test('Nearby colleagues, other desks and empty floor keep their own interactions',()=>{
  for(const [x,y,id] of [[340,285,'raka'],[930,390,'naya'],[535,490,'sari'],
                         [304,640,'files'],[570,335,'report'],[830,280,'board']]){
    assert.equal(office(x,y).world.nearest()?.id,id);
  }
  const {world,opened,errors}=office(620,580);
  world.interact();
  assert.equal(opened.length,0);
  assert.equal(errors.length,1);
  assert.equal(OBJECTS.find(o=>world.hit(o,{x:230,y:455})),undefined);
});

test('The aisle between the decision desk and network terminal is walkable both ways',()=>{
  for(const y of [320,335,336]){
    for(const [x,key,direction] of [[560,'d',1],[864,'arrowleft',-1]]){
      const {world,opened,errors}=office(x,y);
      world.keys.add(key);
      for(let i=0;i<120;i++)world.tick(1/60);
      assert.ok((world.player.x-x)*direction>300,`Blocked moving ${key} at y=${y}`);
      assert.equal(world.player.y,y);
      assert.deepEqual(opened,[]);
      assert.deepEqual(errors,[]);
    }
  }
});

test('Aisle clicks walk directly through the gap without opening either desk',()=>{
  const {world,opened,errors}=office(560,336);
  for(const [x,y] of [[640,320],[864,320],[560,336]]){
    assert.equal(OBJECTS.find(o=>world.hit(o,{x,y})),undefined);
    world.go(x,y);
    assert.ok(world.path.length);
    assert.ok(world.path.every(p=>p.y>=320&&p.y<=336),'Unexpected detour around terminal');
    for(let i=0;i<240&&world.path.length;i++)world.tick(1/60);
    assert.deepEqual([world.player.x,world.player.y],[x,y]);
  }
  assert.deepEqual(opened,[]);
  assert.deepEqual(errors,[]);
  world.setPosition(640,335);
  assert.deepEqual([world.player.x,world.player.y],[640,335]);
  for(const [y,id] of [[250,'report'],[390,'network']]){
    assert.equal(world.free(640,y),false);
    assert.equal(OBJECTS.find(o=>world.hit(o,{x:640,y}))?.id,id);
  }
});

test('Automatic walking between the mission board and decision desk uses the aisle',()=>{
  for(const [from,to] of [['board','report'],['report','board']]){
    const start=OBJECTS.find(o=>o.id===from),dest=OBJECTS.find(o=>o.id===to);
    const {world,opened,errors}=office(start.x,start.y);
    world.go(dest.x,dest.y,dest);
    const route=[world.player,...world.path];
    assert.ok(route.slice(1).some((p,i)=>Math.min(route[i].x,p.x)<=640&&Math.max(route[i].x,p.x)>=640&&p.y>=310&&p.y<=347));
    for(let i=0;i<360;i++)world.tick(1/60);
    assert.deepEqual(opened,[to]);
    assert.deepEqual(errors,[]);
  }
});

test('The lower aisle stays open but the lounge chairs and table stop downward movement',()=>{
  for(const x of [860,920,980]){
    const {world}=office(x,480);
    world.keys.add('s');
    for(let i=0;i<60;i++)world.tick(1/60);
    assert.ok(world.player.y>=490&&world.player.y<=496,`Walked into furniture at ${x}`);
    assert.equal(world.free(x,500),false);
    assert.equal(world.free(x,560),false);
    world.setPosition(x,505);
    assert.deepEqual([world.player.x,world.player.y],[x,496]);
  }
});

test('Both directions through the lower aisle work on foot and by clicking',()=>{
  for(const [from,to,key] of [[768,1056,'ArrowRight'],[1056,768,'ArrowLeft']]){
    for(const y of [480,496]){
      const {world,errors,opened}=office(from,y);
      world.keys.add(key.toLowerCase());
      for(let i=0;i<111;i++)world.tick(1/60);
      assert.ok(Math.abs(world.player.x-to)<5);
      assert.equal(world.player.y,y);
      world.stop();
      world.go(from,y);
      assert.ok(world.path.length&&world.path.every(p=>p.y===y));
      for(let i=0;i<240&&world.path.length;i++)world.tick(1/60);
      assert.deepEqual([world.player.x,world.player.y],[from,y]);
      assert.deepEqual([...errors,...opened],[]);
    }
  }
});

for(const [id,pts] of Object.entries({
 files:[[428,530],[420,488],[245,466],[74,530],[530,565]],
 network:[[860,390],[776,272],[710,540],[576,390]],
 logs:[[400,390],[180,282],[227,496]],report:[[704,266],[438,238]]
})){
 test(id+' hanya bisa dibuka dari depan, klik mengantar dan menghadap meja',()=>{
  const desk=OBJECTS.find(o=>o.id===id);
  for(const [x,y] of pts){
   const {world,opened}=office(x,y);
   assert.notEqual(world.nearest()?.id,id);
   world.interact(desk);assert.deepEqual(opened,[]);
   world.go(desk.x,desk.y,desk);assert.deepEqual(opened,[]);
   assert.ok(world.path.length);
   for(let i=0;i<1200&&world.path.length;i++)world.tick(1/60);
   assert.deepEqual(opened,[id]);assert.equal(world.player.dir,3);
   const [l,r,t,b]=desk.front,p=world.player;
   assert.ok(p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b);
  }
 });
}
test('Lorong antara terminal log dan berkas terbuka ke kiri termasuk area lampu',()=>{
 for(const y of [446,456,474,488,496,512,532]){
  const {world}=office(438,y);
  world.keys.add('arrowleft');
  for(let i=0;i<120;i++)world.tick(1/60);
  assert.ok(world.player.x<140);assert.equal(world.player.y,y);
 }
});

test('Jalan berkelanjutan di grid, tombol arah membatalkan tujuan sebelumnya',()=>{
 const {world,opened}=office(540,550);
 const dest=OBJECTS.find(o=>o.id==='files');
 world.go(dest.x,dest.y,dest);
 for(let i=0;i<12;i++){
  const {x,y}=world.player;
  world.tick(1/60);
  assert.ok(Math.hypot(world.player.x-x,world.player.y-y)>1);
 }
 world.stop();world.keys.add('arrowright');
 for(let i=0;i<50;i++)world.tick(1/60);
 assert.deepEqual(opened,[]);
});
