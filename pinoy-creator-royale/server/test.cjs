'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const {readFileSync:read}=require('node:fs'),path=require('node:path');
const {WebSocket}=require('ws'),{makeServer}=require('./rooms.cjs');
const {Combat,FIGHTERS}=require('../combat.js');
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
test('all 32 distinct fighters use one special each on both sides',()=>{
 assert.equal(FIGHTERS.length,32);
 for(const k of ['name','special','key'])assert.equal(new Set(FIGHTERS.map(f=>f[k])).size,32);
 for(const f of FIGHTERS)for(const side of [0,1]){
  const c=new Combat(),rival=FIGHTERS[(f.id+1)%32];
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
