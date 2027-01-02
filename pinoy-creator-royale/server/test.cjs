'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const {readFileSync:read}=require('node:fs'),path=require('node:path');
const {WebSocket}=require('ws'),{makeServer}=require('./rooms.cjs');
const {Combat,FIGHTERS,TagCombat}=require('../combat.js');
const version=require('./package.json').version;
const file=name=>read(path.join(__dirname,'..',name),'utf8');
test('complete offline release and synchronized versions',()=>{
 const html=file('index.html'),sw=file('sw.js'),engine=file('combat.js');
 assert(html.includes('data-build="'+version+'"'));assert(sw.includes("VERSION='"+version+"'"));
 assert(engine.includes('engine '+version));assert(html.includes('data-rooms="off"'));
 assert(file('server/rooms.cjs').includes("BUILD='"+version+"'"));
 for(const icon of JSON.parse(file('manifest.webmanifest')).icons){
  const png=read(path.join(__dirname,'..',icon.src));
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
  assert(sw.includes(icon.src))
 }
 new (require('node:vm').Script)(html.split('<script>').at(-1).split('</script>')[0])
});
test('all 44 distinct fighters use one special each on both sides',()=>{
 assert.equal(FIGHTERS.length,44);
 for(const k of ['name','special','key'])assert.equal(new Set(FIGHTERS.map(f=>f[k])).size,44);
 for(const f of FIGHTERS)for(const side of [0,1]){
  const c=new Combat(),rival=FIGHTERS[(f.id+1)%FIGHTERS.length];
  c.reset(side?[rival,f]:[f,rival],[[-.8,0],[.8,0]]);
  const a=c.actors[side],b=c.actors[1-side];a.meter=100;
  let hits=0;
  for(let i=0;i<65;i++){
   const inputs=[{},{}];inputs[side]={attack:i?'':'special'};inputs[1-side]={block:true};
   c.step(1/60,inputs);hits+=c.events.length;
  }
  assert.equal(a.meter,0);assert.equal(hits,1);assert.equal(b.hp,rival.hp-f.finisher.damage*f.power)
 }
});
async function fixture(t){
 const srv=makeServer({log:()=>{}});srv.server.listen(0,'127.0.0.1');await once(srv.server,'listening');
 const origin='http://127.0.0.1:'+srv.server.address().port;
 t.after(()=>srv.shutdown());
 async function connect(msg){
  const client=new WebSocket(origin.replace('http:','ws:')+'/api/v1/arena',{origin});
  await once(client,'open');client.send(JSON.stringify({version,arena:0,fighter:0,...msg}));return client
 }
 return {...srv,connect,origin}
}
const receive=async c=>JSON.parse((await once(c,'message'))[0]);
test('health checks, static allowlist, throttling and metrics',{timeout:8000},async t=>{
 const {origin}=await fixture(t);
 for(const p of ['livez','readyz','combat.js','metrics'])assert.equal((await fetch(origin+'/'+p)).status,200);
 assert.equal((await fetch(origin+'/server/package.json')).status,404);
 assert.match(await (await fetch(origin+'/')).text(),/data-rooms="on"/);
 const cloud=await Promise.all(Array.from({length:80},()=>fetch(origin+'/metrics').then(r=>r.status)));
 assert(cloud.includes(429))
});
test('pair by invite, reject duplicate input, simulate, release a disconnected room',{timeout:7500},async t=>{
 const {connect,metrics,rooms}=await fixture(t);
 const a=await connect({type:'host'}),{code}=await receive(a);
 assert.match(code,/^[0-9A-F]{10}$/);
 const first=receive(a);const b=await connect({type:'join',code,fighter:31}),guest=await receive(b);
 assert.equal(guest.side,1);assert.equal((await first).side,0);
 assert.equal(guest.actors[1].fighter,31);
 const c=await connect({type:'join',code});assert.equal((await once(c,'close'))[0],1008);
 const cmd={type:'input',seq:1,x:1,z:0,block:false,attack:''};
 a.send(JSON.stringify(cmd));a.send(JSON.stringify(cmd));
 let next;do{next=await receive(b)}while(next.actors[0].x===-2);
 assert.equal(metrics.duplicates,1);assert.equal(next.actors[0].hp,FIGHTERS[0].hp);
 const left=once(b,'close');a.close();await left;assert.equal(rooms.size,0)
});
test('reject invalid fighters and expired room codes',{timeout:5000},async t=>{
 const {connect}=await fixture(t);
 for(const msg of [{type:'host',fighter:-1},{type:'join',code:'EXPIRED123'}]){
  const c=await connect(msg);assert.equal((await once(c,'close'))[0],1008)
 }
});
test('compute a match result and retire its state exactly once',{timeout:7000},async t=>{
 const {connect,metrics,rooms}=await fixture(t);
 const a=await connect({type:'host'}),{code}=await receive(a);
 const b=await connect({type:'join',code,fighter:17});await receive(b);
 rooms.get(code).sim.actors[1].hp=0;
 let m;do{m=await receive(a)}while(!m.done);
 assert.equal(m.winner,0);assert.equal(metrics.completed,1);assert.equal(rooms.size,0)
});

test('each fighter has a unique line and can taunt from either side',()=>{
 assert.equal(new Set(FIGHTERS.map(d=>d.banat)).size,44);
 for(const f of FIGHTERS)for(const side of [0,1]){
  assert.ok(f.banat.length>0);
  const c=new Combat(),r=FIGHTERS[(f.id+1)%FIGHTERS.length];
  c.reset(side?[r,f]:[f,r],[[-2,0],[2,0]]);
  const a=c.actors[side],b=c.actors[1-side],inputs=[{},{}];
  b.meter=35;inputs[side]={attack:'trash'};
  const events=[];
  for(let i=0;i<100;i++){c.step(1/60,inputs);events.push(...c.events)}
  assert.equal(events.length,1);assert.equal(events[0].attacker,side);
  assert.deepEqual([a.meter,b.meter,a.combo,a.hp,b.hp],[20,25,0,f.hp,r.hp]);
  assert.ok(a.trashCD>8&&a.trashCD<9);
  for(let i=0;i<510;i++)c.step(1/60,[{},{}]);
  assert.equal(a.trashCD,0);
  c.step(1/60,inputs);assert.equal(a.move,'trash')
 }
});
test('Trash Talk honors guard, range, interruption and meter limits',()=>{
 for(const action of ['guard','far','jab','cap']){
  const c=new Combat();c.reset(FIGHTERS.slice(0,2),[[0,0],[action==='far'?5.2:1.4,0]]);
  const [a,b]=c.actors;a.meter=93;b.meter=4;
  let event;
  for(let i=0;i<60;i++){
   c.step(1/60,[{attack:i?'':'trash'},{block:action==='guard',attack:i===4&&action==='jab'?'jab':''}]);
   event??=c.events.find(e=>e.move==='trash')
  }
  assert.ok(a.trashCD>8);
  if(action==='jab'){assert.ok(event.interrupted);assert.equal(b.meter,4+13);assert.ok(a.hp<a.data.hp)}
  else if(action==='cap')assert.deepEqual([a.meter,b.meter,event.gain,event.drain],[100,0,7,4]);
  else{assert.ok(action==='guard'?event.block:event.miss);assert.deepEqual([a.meter,b.meter],[93,4])}
 }
});
test('private duel broadcasts taunt and authoritative cooldown',{timeout:6000},async t=>{
 const {connect}=await fixture(t);
 const a=await connect({type:'host'}),{code}=await receive(a);
 const b=await connect({type:'join',code,fighter:5});await receive(b);
 a.send(JSON.stringify({type:'input',seq:1,x:0,z:0,block:false,attack:'trash'}));
 let frame;do{frame=await receive(b)}while(!frame.events.length&&frame.tick<90);
 assert.equal(frame.events[0].move,'trash');
 assert.equal(frame.actors[0].meter,20);assert.ok(frame.actors[0].trashCD>9);
});
test('parody names preserve fighter keys and existing duel slots',()=>{
 const keys='kiko aya barya jet nina pao punch luz ben bim suki sketch bea ding lino scout mina nico meme tala tobi iron chef pixel tanso vera diva alab riff pia cue gulo jay jas laj bill doc kev velo buro dudut rich issa beth'.split(' ');
 assert.deepEqual(FIGHTERS.map(f=>f.key),keys);
 assert.equal(FIGHTERS.filter(f=>f.crew==='The Kooltos').length,12);
 for(const f of ['faces-a.webp','faces-b.webp','kong-poses.webp','kooltos.webp','studio.webp','adventure.webp','stars.webp','guests.webp','quiapo.webp','plaza.webp']){
  assert.ok(file('sw.js').includes(f));
  assert.equal(read(path.join(__dirname,'..',f)).toString('ascii',8,12),'WEBP')
 }
});
test('tag swaps keep state, reject duplicates, respect cooldown and replace knocked out leads',()=>{
 const c=new TagCombat(),pair=FIGHTERS.slice(0,2),points=[[-2,0],[2,0]];
 assert.throws(()=>c.reset(pair,points,pair));
 c.reset(pair,points,FIGHTERS.slice(2,4));
 const [a,b]=c.actors;a.hp=50;a.meter=90;
 c.step(1/60,[{tag:true},{}]);assert.equal(c.reserve[0],a);assert.equal(c.actors[0].data.id,2);
 c.step(1/60,[{tag:true},{}]);assert.equal(c.reserve[0],a);
 c.actors[0].hp=0;c.step(1/60,[{},{}]);assert.equal(c.done,false);assert.equal(c.actors[0],a);
 assert.deepEqual([a.hp,a.meter],[50,90]);assert.ok(c.swaps[0].forced);
 a.hp=0;c.step(1/60,[{},{}]);assert.equal(c.done,true);assert.equal(c.winner(),1);
 c.reset(pair,points,FIGHTERS.slice(2,4));c.reserve[1].hp-=12;c.time=.01;c.step(.02,[{},{}]);
 assert.equal(c.winner(),0);assert.equal(c.done,true)
});

test('artwork is served intact from the release image',async t=>{
 const {origin}=await fixture(t);
 for(const f of ['faces-a.webp','faces-b.webp','kong-poses.webp','kooltos.webp','studio.webp','adventure.webp','stars.webp','guests.webp','quiapo.webp','plaza.webp']){
  const response=await fetch(origin+'/'+f);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),read(path.join(__dirname,'..',f)))
 }
});
function duel(reverse=false,distance=1.3){
 const sim=new Combat();
 sim.reset([FIGHTERS[0],FIGHTERS[4]],[[0,0],[distance*(reverse?-1:1),0]]);return sim
}
const tick=(sim,user={},other={})=>sim.step(1/60,[user,other]);
test('2D jump is edge-triggered, crosses sides, lands, then crouches',()=>{
 const sim=duel(),[a,b]=sim.actors;
 for(let frame=0;frame<70;frame++){
  tick(sim,{x:1,z:-1});
  if(frame===19){assert(a.y>1.1);assert(a.x>0)}
  assert.equal(a.z,0)
 }
 assert.equal(a.y,0);assert(a.x>b.x);assert.equal(a.face,-1);
 const x=a.x;tick(sim,{x:1,z:1});assert(a.crouch);assert.equal(a.x,x);
 tick(sim,{});assert(!a.crouch);tick(sim,{path:[8,5]});assert(a.y>0)
});
test('crouch avoids jabs, low guard reduces sweep damage and jumping clears sweeps',()=>{
 const damage=(cmd,defender)=>{
  const sim=duel(),b=sim.actors[1];
  for(let i=0;i<19;i++)tick(sim,i?{}:cmd,defender);
  return b.data.hp-b.hp
 };
 const low={z:1,attack:'kick'};
 assert.equal(damage({attack:'jab'},{z:1}),0);
 assert(damage({attack:'heavy'},{z:1})>10);
 assert(damage(low,{block:true})>10);
 assert(damage(low,{block:true,z:1})<4);
 assert.equal(damage(low,{z:-1}),0);
 assert(damage({attack:'kick',z:-1},{block:true,z:1})>10)
});
test('directional motions work facing either side, expire, and cannot be requested by move ID',()=>{
 for(const reverse of [false,true]){
  for(const [attack,path,move] of [['jab',[2,3,6],'burst'],['heavy',[6,2,3],'rising'],['kick',[2,1,4],'spin']]){
   const sim=duel(reverse),a=sim.actors[0],b=sim.actors[1];
   tick(sim,{attack,path:reverse?path.map(n=>({2:2,3:1,6:4,1:3,4:6})[n]):path});
   assert.equal(a.move,move);assert(a.labelTime>0);
   for(let j=0;j<30;j++)tick(sim);
   assert(b.hp<b.data.hp);
   if(move==='rising')assert(b.y>0);
  }
 }
 const sim=duel();tick(sim,{attack:'burst'});assert.equal(sim.actors[0].move,null);
 tick(sim,{path:[2,3,6]});for(let j=0;j<40;j++)tick(sim);
 tick(sim,{attack:'jab'});assert.equal(sim.actors[0].move,'jab')
});
test('a timed jab, jab, kick chains three distinct contacts',()=>{
 for(const reverse of [false,true]){
  const sim=duel(reverse),hits=[];
  for(let j=0;j<48;j++){
   tick(sim,{attack:({0:'jab',11:'jab',22:'kick'})[j]||''});
   hits.push(...sim.events.map(e=>e.move))
  }
  assert.deepEqual(hits,['jab','jab','ender']);assert.equal(sim.actors[0].combo,3)
 }
});
test('Kidlat travels, can be jumped, and never scores more than one hit',()=>{
 for(const jump of [false,true]){
  const sim=duel(false,4.6);let hits=0;
  for(let frame=0;frame<98;frame++){
   tick(sim,frame?{}:{path:[2,3,6],attack:'jab'},jump&&frame===24?{z:-1}:{});
   if(frame===20)assert.equal(sim.bolts.length,1);
   hits+=sim.events.length
  }
  assert.equal(hits,jump?0:1);assert.equal(sim.bolts.length,0)
 }
});
test('tag cannot cancel a jump and reserves enter grounded',()=>{
 const sim=new TagCombat();sim.reset(FIGHTERS.slice(0,2),[[-2,0],[2,0]],FIGHTERS.slice(2,4));
 tick(sim,{z:-1});tick(sim,{tag:true});assert.equal(sim.actors[0].data.id,0);
 for(let i=0;i<55;i++)tick(sim);
 tick(sim,{tag:true});assert.equal(sim.actors[0].data.id,2);assert.equal(sim.actors[0].y,0)
});
test('private duel broadcasts controller motions and rejects invalid paths',{timeout:7500},async t=>{
 const {connect}=await fixture(t);
 const a=await connect({type:'host'}),{code}=await receive(a);
 const b=await connect({type:'join',code,fighter:13});await receive(b);
 const cmd={type:'input',seq:1,x:1,z:0,block:false,path:[2,3,6],attack:'jab'};
 a.send(JSON.stringify(cmd));
 let frame;do{frame=await receive(b)}while(!frame.bolts.length&&frame.tick<75);
 assert.equal(frame.bolts[0].owner,0);
 a.send(JSON.stringify({...cmd,seq:2,path:[0,18]}));assert.equal((await once(a,'close'))[0],1008)
});

test('single roster and corrected fighter profiles',()=>{
 assert.deepEqual(FIGHTERS.filter(f=>f.newcomer).map(f=>f.key),['velo','buro','dudut','rich','issa','beth']);
 for(const key of ['lino','mina','tala','vera'])assert.equal(FIGHTERS.find(f=>f.key===key).gender,key==='lino'?'woman':'man');
});

test('Kong skin contains every combat clip and loads with the offline game', async t=>{
 const {origin}=await fixture(t);
 const name='kong-tko.glb';
 const res=await fetch(origin+'/'+name);
 assert.equal(res.status,200);
 assert.equal(res.headers.get('content-type'),'model/gltf-binary');
 const b=Buffer.from(await res.arrayBuffer());
 assert.equal(b.readUInt32LE(0),0x46546c67);
 assert.equal(b.readUInt32LE(8),b.length);
 assert.equal(b.readUInt32LE(4),2);
 const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(g.scenes[0].extras.bardagulan,FIGHTERS[0].key);
 assert.equal(g.skins[0].joints.length,17);
 assert(g.images.every(i=>i.uri===undefined&&g.bufferViews[i.bufferView]));
 const anims=new Set(g.animations.map(a=>a.name));
 for(const clip of ['idle','walk','crouch','jump','hit','guard','lowguard',...Object.keys(require('../combat.js').MOVES)]){
  assert(anims.has(clip),clip)
 }
 assert(file('sw.js').includes(name));
 assert.deepEqual(b,read(path.join(__dirname,'..',name)));
 assert(g.accessors[g.meshes[0].primitives[0].indices].count<=90000)
});

test('the low graphics atlas fits every sequence and turntable angle',()=>{
 const img=read(path.join(__dirname,'..','kong-poses.webp'));
 assert.equal(img.toString('ascii',12,16),'VP8X');
 const columns=(img.readUIntLE(24,3)+1)/320;
 const rows=(img.readUIntLE(27,3)+1)/256;
 const poses=JSON.parse(file('index.html').match(/const poseMap=(\{.*?\});/)[1]);
 let offset=0;
 for(const [first,length] of Object.values(poses)){
  assert.equal(first,offset);offset+=length
 }
 assert.equal(columns,10);
 assert.equal(offset,142);
 assert(rows*columns>=offset+16);
 assert(file('sw.js').includes('kong-poses.webp'));
});

test('both 3D face sheets provide square tiles and load with the offline viewer',()=>{
 const html=file('index.html'),sw=file('sw.js');
 assert(html.includes('m.loadKong(FIGHTERS,STYLES'));
 assert(html.includes("drawKong('demo'"));
 for(const name of ['faces-a.webp','faces-b.webp']){
  const data=read(path.join(__dirname,'..',name));
  assert.equal(data.toString('ascii',12,16),'VP8 ');
  assert.equal(data.readUInt16LE(26)&16383,1024);
  assert.equal(data.readUInt16LE(28)&16383,1536);
  assert.equal(sw.split("'"+name+"'").length,2);
  assert(file('glb-viewer.js').includes(name))
 }
});

test('fighter viewer only exposes the bundled cast',()=>{
 const html=file('index.html'),viewer=file('glb-viewer.js');
 assert.doesNotMatch(html,/tripo(Button|Status|Input)|customModel|displayGLB|releaseGLB|localModel|type=["']file["']/i);
 assert.doesNotMatch(viewer,/\bloadGLB\b|Choose a GLB 2\.0 export/);
 assert.match(viewer,/\bloadKong\b/);
 assert(html.includes('id="studio"')&&html.includes('id="zoom"'));
 assert(viewer.includes('kong-tko.glb'));
});

test('viewer exposes all three outfits and both preview actions in the offline release',()=>{
 const html=file('index.html');
 assert.deepEqual([...html.matchAll(/<button data-look="(\d)"[^>]*><i[^>]*><\/i>([^<]+)<\/button>/g)]
  .map(m=>m.slice(1)),[['0','Signature'],['1','Street'],['2','Pamana']]);
 assert(html.includes('id="studioTaunt"'));
 assert(html.includes('id="studioMove"'));
 assert(html.includes('saveLocal(outfitKey,wardrobe)'));
 assert(html.includes('model.change(f.id,wardrobe[f.key])'));
 assert(file('sw.js').includes('glb-viewer.js'))
});

test('all fighters can buffer the finisher during the second jab, in both directions',()=>{
 for(const f of FIGHTERS)for(const side of [0,1])for(const kick of [10,15,16,22]){
  const c=new Combat(),other=FIGHTERS[(f.id+1)%44],hits=[];
  c.reset(side?[other,f]:[f,other],[[-.62,0],[.62,0]]);
  for(let i=0;i<75;i++){
   const controls=[{},{}];
   controls[side]={attack:i===0||i===9?'jab':i===kick?'kick':''};
   c.step(1/60,controls);
   hits.push(...c.events);
  }
  assert.deepEqual(hits.map(e=>e.move),['jab','jab','ender'],f.name);
  assert(hits.every(e=>e.attacker===side&&e.side===(side?-1:1)&&Number.isFinite(e.contact)));
  assert.equal(c.actors[side].buffer,null);
 }
});
test('blocked and ducked second jabs do not unlock the combo',()=>{
 for(const defend of [{z:1},{block:true}])for(const reverse of [false,true]){
  const c=duel(reverse),hits=[];
  for(let i=0;i<77;i++){
   tick(c,{attack:({0:'jab',21:'jab',26:'kick'})[i]||''},i>=23&&i<35?defend:{});
   hits.push(...c.events);
  }
  assert.equal(hits.at(-1).move,'kick');
  assert(!hits.some(e=>e.move==='ender'));
  assert.equal(hits.filter(e=>!e.block&&e.move==='jab').length,1)
 }
});
test('a late jump tap survives recovery once, expires early and cancels on guard',()=>{
 for(const inputAt of [3,16])for(const cancel of [false,true]){
  const c=duel(false,4),a=c.actors[0];let jumps=0;
  for(let i=0;i<110;i++){
   const grounded=!a.y;
   tick(c,{attack:i===0?'jab':'',path:i===inputAt?[9,5]:[],block:cancel&&i===17});
   if(grounded&&a.y>0)jumps++
  }
  assert.equal(jumps,!cancel&&inputAt===16?1:0);
  assert.equal(a.jump,null)
 }
});
test('a buffered down kick uses the stance at the time of the press',()=>{
 const c=duel();
 for(let i=0;i<42;i++)tick(c,i===0?{attack:'heavy'}:i===33?{attack:'kick',z:1}:{});
 assert.equal(c.actors[0].move,'sweep')
});

// Exercise both network slots, both orientations and the same 60 Hz rules as the browser.
function atCloseRange(f,side){
 const rival=FIGHTERS[(f.id+1)%44],sim=new Combat();
 sim.reset(side?[rival,f]:[f,rival],[[-.62,0],[.62,0]]);
 const a=sim.actors[side],b=sim.actors[1-side];
 const play=(cmd={},opp={})=>sim.step(1/60,side?[opp,cmd]:[cmd,opp]);
 return {sim,a,b,play}
}
test('44 fighters throw a guarding opponent across either hip and gain meter once',()=>{
 for(const f of FIGHTERS)for(const side of [0,1]){
  const {sim,a,b,play}=atCloseRange(f,side),dir=a.face,hits=[];
  let top=0;
  for(let i=0;i<55;i++){
   play(i?{}:{attack:'grab'},{block:true});
   hits.push(...sim.events);top=Math.max(top,b.y)
  }
  assert.equal(hits.length,1);assert.equal(hits[0].move,'grab');
  assert(top>=1);assert.equal(b.y,0);assert.equal(a.face,-dir);assert.equal(b.face,dir);
  assert.equal(a.meter,16);assert.equal(b.hp,b.data.hp-f.power*16);
  assert.equal(sim.sequence,null);assert.equal(a.hp,f.hp)
 }
});
test('simultaneous grabs break, jumping avoids a throw and jabbing interrupts it',()=>{
 for(const side of [0,1])for(const response of [{attack:'grab'},{z:-1},{attack:'jab'}]){
  const {sim,a,b,play}=atCloseRange(FIGHTERS[0],side),events=[];
  for(let i=0;i<55;i++){
   play(i?{}:{attack:'grab'},i?{}:response);events.push(...sim.events);
   assert.equal(sim.sequence,null)
  }
  assert.equal(b.hp,b.data.hp);
  if(response.attack==='grab'){assert.deepEqual(events.map(e=>e.cue),['break']);assert.equal(a.hp,a.data.hp)}
  if(response.attack==='jab')assert(a.hp<a.data.hp)
 }
 const far=duel(false,1.6);for(let i=0;i<60;i++)tick(far,i?{}:{attack:'grab'});
 assert.equal(far.actors[0].meter,0)
});
test('44 fighters reverse a heavy from either side, without taking the original hit',()=>{
 for(const f of FIGHTERS)for(const side of [0,1]){
  const {sim,a,b,play}=atCloseRange(f,side),hits=[];
  for(let i=0;i<60;i++){
   play(i===7?{attack:'counter'}:{},i?{}:{attack:'heavy'});
   hits.push(...sim.events)
  }
  assert.equal(a.hp,f.hp);assert.equal(a.meter,22);assert.equal(b.hp,b.data.hp-f.power*21);
  assert.deepEqual(hits.map(e=>[e.move,e.attacker]),[['counter',side]])
 }
});
test('late or early parry, low, throw, airborne jab and bolt all punish a counter stance',()=>{
 for(const [move,start] of [['jab',6],['heavy',-10],['sweep',4],['grab',0],['airjab',0],['burst',0]]){
  const sim=duel(),[a,b]=sim.actors;
  if(move==='airjab'){b.y=.26;b.vy=1}
  if(move==='burst')sim.bolts.push({owner:1,x:1.3,v:-7.6,life:.92});
  for(let i=Math.min(0,start);i<60;i++){
   const cmd=move==='sweep'?{z:1,attack:'kick'}:move==='airjab'?{attack:'jab'}:move==='burst'?{}:{attack:move};
   tick(sim,i===start?{attack:'counter'}:{},i===0?cmd:{});
  }
  assert(a.hp<a.data.hp,move);assert.equal(b.hp,b.data.hp)
 }
});
test('44 unique three-impact finishes in either direction freeze time, suppress inputs and resolve once',()=>{
 assert.equal(new Set(FIGHTERS.map(f=>f.finale.title)).size,44);
 assert.equal(new Set(FIGHTERS.map(f=>f.finale.clips.join('/'))).size,44);
 for(const f of FIGHTERS)for(const side of [0,1]){
  const {sim,a,b,play}=atCloseRange(f,side),events=[];
  a.meter=100;b.hp=b.data.hp*.25;
  let frozen=null,held=false;
  for(let i=0;i<200;i++){
   play(!i?{attack:'special'}:sim.sequence?{attack:'jab',z:-1}:{},sim.sequence?{attack:'grab'}:{block:true});
   events.push(...sim.events);
   if(sim.sequence){
    assert.equal(sim.sequence.kind,'finish');assert.equal(sim.sequence.owner,side);
    frozen??=sim.time;assert.equal(sim.time,frozen);assert.equal(a.move,null);assert.equal(b.move,null);
    assert.equal(sim.done,false);if(!b.hp)held=true
   }
  }
  assert(held);assert.equal(sim.time,frozen);assert.equal(a.hp,f.hp);assert.equal(a.meter,0);
  assert.deepEqual(events.map(e=>e.cue||e.beat),['intro',1,2,3,'land']);
  assert.equal(a.combo,3);assert.equal(sim.lastFinish,f.finale.title);
  assert.equal(sim.done,true);assert.equal(b.hp,0);assert.equal(sim.winner(),side)
 }
});
test('full meter and quarter HP gate the finish, which can miss, be interrupted or be reversed',()=>{
 for(const [button,meter,hp,want] of [['finish',100,.25,null],['special',99,.24,null],['special',100,.251,'special'],['special',100,.25,'finish']]){
  const sim=duel(),[a,b]=sim.actors;a.meter=meter;b.hp=b.data.hp*hp;tick(sim,{attack:button});assert.equal(a.move,want)
 }
 for(const escape of ['distance','jump','counter','jab']){
  const sim=duel(false,escape==='distance'?3:1.3),[a,b]=sim.actors;
  a.meter=100;b.hp=1;
  for(let i=0;i<90;i++)tick(sim,i?{}:{attack:'special'},i!==4?{}:escape==='jump'?{z:-1}:{attack:escape});
  assert.equal(b.hp,1,escape);assert.equal(sim.lastFinish,null);assert(!sim.done);
  if(['counter','jab'].includes(escape))assert(a.hp<a.data.hp);else assert.equal(a.meter,0)
 }
});
test('tag holds both slots until the finish, then brings in the reserve exactly once',()=>{
 const sim=new TagCombat();sim.reset(FIGHTERS.slice(0,2),[[-6.5,0],[-5.3,0]],FIGHTERS.slice(2,4));
 sim.actors[0].meter=100;sim.actors[1].hp=1;
 const changes=[];
 for(let i=0;i<185;i++){
  tick(sim,i?{tag:!!sim.sequence}:{attack:'special'},{tag:!!sim.sequence});
  changes.push(...sim.swaps);
  for(const a of sim.actors)assert(Math.abs(a.x)<=6.5)
 }
 assert.deepEqual(changes,[{side:1,name:FIGHTERS[3].name,forced:true}]);
 assert.equal(sim.lastFinish,null);assert(!sim.done);assert.equal(sim.reserve[1].hp,0)
});
test('every cinematic clip has complete, finite joint tracks on the compact rig',()=>{
 const b=read(path.join(__dirname,'..','kong-tko.glb')),size=b.readUInt32LE(12);
 const g=JSON.parse(b.subarray(20,20+size)),clips=new Map(g.animations.map(c=>[c.name,c]));
 assert.equal(g.meshes.length,1);assert(g.accessors[0].count<16000);assert.equal(clips.size,33);
 const required=new Set(['grab','counter','finish','toss','caught','riposte','fall',...FIGHTERS.flatMap(f=>f.finale.clips)]);
 for(const name of required){
  const clip=clips.get(name);assert(clip,name);
  if(clip.name.startsWith('ko_')||['grab','counter','finish','toss','caught','riposte','fall'].includes(name)){
   assert.equal(clip.channels.length,18);
   for(const s of clip.samplers){
    const acc=g.accessors[s.output],view=g.bufferViews[acc.bufferView];
    assert.equal(acc.count,g.accessors[s.input].count);
    for(let i=0;i<view.byteLength;i+=4)assert(Number.isFinite(b.readFloatLE(28+size+view.byteOffset+i)))
   }
  }
 }
});
test('private room broadcasts a server-owned grab and rejects a forged finish command',{timeout:6500},async t=>{
 const {connect,rooms}=await fixture(t);
 const a=await connect({type:'host'}),{code}=await receive(a);
 const b=await connect({type:'join',code,fighter:4});await receive(b);
 const {sim}=rooms.get(code);sim.actors[0].x=-.61;sim.actors[1].x=.61;
 const cmd={type:'input',seq:1,x:0,z:0,block:false,attack:'grab'};
 a.send(JSON.stringify(cmd));
 let msg;do{msg=await receive(b)}while(!msg.sequence);
 assert.equal(msg.sequence.owner,0);assert.equal(msg.sequence.kind,'grab');
 b.send(JSON.stringify({...cmd,attack:'finish'}));assert.equal((await once(b,'close'))[0],1008)
});
