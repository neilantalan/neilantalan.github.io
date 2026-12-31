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
test('all 38 distinct fighters use one special each on both sides',()=>{
 assert.equal(FIGHTERS.length,38);
 for(const k of ['name','special','key'])assert.equal(new Set(FIGHTERS.map(f=>f[k])).size,38);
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
 assert.equal(new Set(FIGHTERS.map(d=>d.banat)).size,38);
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
 const keys='kiko aya barya jet nina pao punch luz ben bim suki sketch bea ding lino scout mina nico meme tala tobi iron chef pixel tanso vera diva alab riff pia cue gulo jay jas laj bill doc kev'.split(' ');
 assert.deepEqual(FIGHTERS.map(f=>f.key),keys);
 assert.equal(FIGHTERS.filter(f=>f.crew==='The Kooltos').length,12);
 for(const f of ['kooltos.webp','quiapo.webp','plaza.webp']){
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
 for(const f of ['kooltos.webp','quiapo.webp','plaza.webp']){
  const response=await fetch(origin+'/'+f);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),read(path.join(__dirname,'..',f)))
 }
});
