// Single-owner match server. Each room runs the browser's combat rules on fixed steps.
'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {randomBytes,randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {WebSocketServer}=require('ws');
const {FIGHTERS,Combat}=require('../combat.js');
const BUILD='0.13.1', route='/api/v1/arena';
const order=['grab','counter','jab','kick','heavy','special','trash'];
const waitLimit=90_000;
function makeServer({origin=process.env.PUBLIC_ORIGIN,limit=50,log=console.info}={}){
 const root=path.join(__dirname,'..');
 const rooms=new Map(), tokens=new Map(), metrics={connections:0,limited:0,rejected:0,dropped:0,duplicates:0,started:0,completed:0,disconnected:0};
 let draining=false, running=false;
 const times=new Float64Array(512);let samples=0;
 const report=(event,room)=>log(JSON.stringify({ts:new Date().toISOString(),event,trace:room?.trace,rooms:rooms.size}));
 const ws=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false,clientTracking:true});
 const staticFiles=new Map();
 for(const [file,type] of Object.entries({'quiapo.webp':'image/webp','plaza.webp':'image/webp','kooltos.webp':'image/webp','adventure.webp':'image/webp','guests.webp':'image/webp','faces-a.webp':'image/webp','faces-b.webp':'image/webp','kong-poses.webp':'image/webp','kong-tko.glb':'model/gltf-binary','glb-viewer.js':'text/javascript','stars.webp':'image/webp','studio.webp':'image/webp','index.html':'text/html; charset=utf-8','combat.js':'text/javascript','icon-192.png':'image/png','icon-512.png':'image/png','manifest.webmanifest':'application/manifest+json'})){
  let body=fs.readFileSync(path.join(root,file));
  if(file==='index.html')body=Buffer.from(body.toString().replace('data-rooms="off"','data-rooms="on"'));
  staticFiles.set('/'+file,{body,type});
 }
 function take(peer,rate,burst){
  const t=performance.now();peer.budget=Math.min(burst,peer.budget+(t-peer.last)*rate/1000);peer.last=t;
  if(peer.budget<1){metrics.limited++;return false}peer.budget--;return true;
 }
 function admit(req){
  const key=req.socket.remoteAddress;
  let item=tokens.get(key);
  if(!item){
   if(tokens.size>=4096)return false;
   item={budget:50,last:performance.now()};tokens.set(key,item)
  }
  return take(item,5,50)
 }
 const server=http.createServer({requestTimeout:8000,headersTimeout:5000},(req,res)=>{
  const reply=(code,msg,type='text/plain')=>{res.writeHead(code,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});res.end(msg)};
  const url=req.url.split('?')[0];
  if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,'Method not allowed');
  if(url==='/livez')return reply(200,'alive');
  if(url==='/readyz')return reply(!draining&&running&&rooms.size<limit?200:503,'rooms');
  if(!admit(req))return reply(429,'Slow down');
  if(url==='/metrics'){
   const sorted=times.slice(0,Math.min(samples,times.length)).sort();
   const fields={...metrics,rooms:rooms.size,peers:ws.clients.size,step_p99_ms:sorted[Math.ceil(.99*sorted.length)-1]||0};
   return reply(200,Object.entries(fields).map(([k,v])=>'bardagulan_'+k+' '+v+'\n').join(''),'text/plain; version=0.0.4')
  }
  const f=staticFiles.get(url==='/'?'/index.html':url);
  return f?reply(200,f.body,f.type):reply(404,'Unknown path');
 });
 server.maxConnections=300;
 server.on('upgrade',(req,socket,head)=>{
  const reject=code=>socket.end('HTTP/1.1 '+code+'\r\nConnection: close\r\n\r\n');
  const allowOrigin=origin||('http://'+req.headers.host);
  if(req.url!==route||req.headers.origin!==allowOrigin||(!origin&&!/^((127\.0\.0\.1|localhost)(:\d+)?)$/.test(req.headers.host||'')))return reject('403 Forbidden');
  if(draining||ws.clients.size>=2*limit+12)return reject('503 Busy');
  if(!admit(req))return reject('429 Too Many Requests');
  ws.handleUpgrade(req,socket,head,c=>ws.emit('connection',c,req))
 });
 function send(peer,data){
  if(peer.readyState!==1)return;
  if(peer.bufferedAmount>131072){metrics.dropped++;if(++peer.lag>20)peer.terminate();return}
  peer.lag=0; peer.send(JSON.stringify(data))
 }
 function end(room,reason){
  if(!rooms.delete(room.code))return;
  metrics[reason==='finished'?'completed':'disconnected']++;
  for(const peer of room.players){peer.room=null;if(peer.readyState===1)peer.close(1000,reason)}
  report(reason,room);
 }
 function output(room){
  const sim=room.sim, actors=sim.actors.map(({data,...a})=>({...a,fighter:data.id}));
  const msg={type:'frame',tick:room.tick,arena:room.arena,actors,sequence:sim.sequence,lastFinish:sim.lastFinish,bolts:sim.bolts,time:sim.time,events:room.events,done:sim.done,winner:sim.done?sim.winner():null};
  for(const [side,p] of room.players.entries())send(p,{...msg,side});
  room.events.length=0;
 }
 function runStep(room){
  const now=performance.now();
  const inputs=room.players.map(p=>{
   const cmd=now-p.at>250?{}:{...p.cmd};
   p.cmd.attack='';p.cmd.path=[];return cmd
  });
  room.sim.step(1/60,inputs);room.tick++;room.events.push(...room.sim.events);
  if(room.tick%3===0||room.sim.done)output(room);
  if(room.sim.done)end(room,'finished')
 }
 ws.on('connection',p=>{
  const now=performance.now();
  Object.assign(p,{at:now,budget:70,last:now,cmd:{},seq:-1,lag:0,alive:true,joined:false});
  metrics.connections++;
  const fail=reason=>{metrics.rejected++;p.close(1008,reason)};
  p.on('error',()=>p.terminate());
  p.on('pong',()=>{p.alive=true});
  p.on('close',()=>{if(p.room)end(p.room,'peer left')});
  p.on('message',(data,binary)=>{
   if(p.readyState!==1)return;
   if(binary||!take(p,48,70))return fail('input limit');
   let m;try{m=JSON.parse(data)}catch{return fail('invalid message')}
   if(!m||typeof m!=='object')return fail('invalid message');
   if(!p.joined){
    if(m.version!==BUILD||!Number.isInteger(m.fighter)||!FIGHTERS[m.fighter]||![0,1,2,3].includes(m.arena))return fail('update game');
    let room;
    if(m.type==='host'){
     if(rooms.size>=limit)return fail('rooms full');
     let code;do{code=randomBytes(5).toString('hex').toUpperCase()}while(rooms.has(code));
     room={code,trace:randomUUID(),players:[],arena:m.arena,tick:0,created:performance.now(),events:[]};rooms.set(code,room)
    }else if(m.type==='join'&&typeof m.code==='string')room=rooms.get(m.code);
    if(!room||room.players.length>=2)return fail('room unavailable');
    p.fighter=m.fighter;p.joined=true;p.room=room;room.players.push(p);
    if(room.players.length===1){send(p,{type:'waiting',code:room.code});return}
    room.sim=new Combat();room.sim.reset(room.players.map(x=>FIGHTERS[x.fighter]),[[-2,0],[2,0]]);
    metrics.started++;report('start',room);output(room);return
   }
   if(!p.room?.sim||m.type!=='input'||!Number.isSafeInteger(m.seq)||m.seq<0)return fail('invalid input');
   if(m.seq<=p.seq){metrics.duplicates++;return}
   if(![-1,0,1].includes(m.x)||![-1,0,1].includes(m.z)||typeof m.block!=='boolean'||(m.attack!==''&&!order.includes(m.attack)))return fail('invalid input');
   if(m.path!==undefined&&(!Array.isArray(m.path)||m.path.length>8||!m.path.every(n=>Number.isInteger(n)&&n>=1&&n<=9)))return fail('invalid direction');
   p.seq=m.seq;p.at=performance.now();
   p.cmd={x:m.x,z:m.z,block:m.block,attack:m.attack||p.cmd.attack,path:[...(p.cmd.path||[]),...(m.path||[])].slice(-8)};
  })
 });
 let previous=performance.now(),acc=0;
 const tick=setInterval(()=>{
  const now=performance.now();acc+=Math.min(100,now-previous);previous=now;
  while(acc>=1000/60){
   const begin=performance.now();
   for(const room of rooms.values())if(room.sim)runStep(room);
   times[samples++%times.length]=performance.now()-begin;acc-=1000/60
  }
 },8);
 const cleanup=setInterval(()=>{
  const now=performance.now();
  for(const [key,value] of tokens)if(now-value.last>60000)tokens.delete(key);
  for(const r of rooms.values())if(!r.sim&&now-r.created>waitLimit)end(r,'expired');
  for(const p of ws.clients){
   if(!p.alive||(!p.joined&&now-p.at>8000)){p.terminate();continue}
   if(p.readyState===1){p.alive=false;p.ping()}
  }
 },10000);
 server.on('listening',()=>{running=true;report('ready')});
 function shutdown(){
  draining=true;clearInterval(tick);clearInterval(cleanup);
  for(const r of rooms.values())end(r,'maintenance');
  for(const p of ws.clients)p.terminate();
  ws.close();return new Promise(resolve=>server.close(resolve))
 }
 return {server,shutdown,metrics,rooms}
}
module.exports={makeServer};
if(require.main===module){
 const svc=makeServer();
 svc.server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1');
 process.once('SIGTERM',svc.shutdown);process.once('SIGINT',svc.shutdown)
}
