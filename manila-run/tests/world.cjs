// Verify the exact single-file game in a fresh context. No browser extensions or build tools.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const box={console,assert,atob,document:{getElementById:()=>({})},addEventListener(){}};
const run=src=>vm.runInNewContext(src,box);
run(code.slice(0,code.indexOf('const models='))+ `
const neutral={gas:false,left:false,right:false,slide:false,brake:false,boost:false};
// Follow the whole road with throttle and steering inputs, with NPCs disabled.
const k={gas:false,brake:false,boost:false,left:false,right:false,slide:false};
for(const [a,b] of [[2,4],[4,2]]){
 const d=new Drive(),s=createCareer();depart(s,d,a,0,false);s.tripGoal=12+b;
 const plan=worldPath(a,Stops[a*6],Waypoints[12+b]);
 const pts=plan.road.map(p=>globalPoint(a,p));const last=pts[pts.length-1];
 const first=pointOnPath(plan.road,7);d.x=plan.road[0].x;d.y=plan.road[0].y;
 d.yaw=Math.atan2(first.y-d.y,first.x-d.x);d.guided=true;
 let j=1,swaps=0,hits=0,meters=0;
 for(let t=0;t<70000;t++){
   const p=globalPoint(s.area,d),dist=q=>Math.hypot(p.x-q.x,p.y-q.y);
   if(dist(last)<5.5&&s.area===b)break;
   while(j+1<pts.length&&dist(pts[j])<7)j++;
   const target=pts[j];
   const psi=Math.atan2(target.y-p.y,target.x-p.x)-d.yaw;
   const turn=Math.atan2(Math.sin(psi),Math.cos(psi));
   d.step({...k,left:turn>.036,right:turn<-.036,gas:d.speed<10},1/60);
   const before=s.area;travelStep(s,d);meters+=d.speed/60;
   if(before!==s.area)swaps++;
   if(d.impact>0){hits++;console.log('hit',t,j,s.area,p,target);break}
 }
 const end=globalPoint(s.area,d);
 assert.equal(hits,0);assert.equal(swaps,4);assert.equal(s.area,b);
 assert(Math.hypot(end.x-last.x,end.y-last.y)<5.5);
 console.log('PASS end-to-end steering on clear roads',Areas[a].name,Areas[b].name,Math.round(meters),'m');
}
let samples=0,handoffs=0,paths=0;
assert.equal(Highways.length,4);
assert.equal(PlaceCount,12);
assert.equal(Waypoints.length,17);
for(const h of Highways){
 for(const [a,id,v] of [[h.a,h.from,0],[h.b,h.to,160]]){
   const q=globalPoint(a,RoadGraphs[a].nodes[id]),p=roadPosition(h,v);
   assert(Math.hypot(p.x-q.x,p.y-q.y)<.003,'end disconnected');
 }
 for(const b of [0,1])for(const sign of [-1,1]){
   for(const offset of [-9,-3.1,0,3.1,9]){
     const d=new Drive();
     for(let v=0;v<=160;v+=.5){
       const p=roadPosition(h,v,b,offset),a=p.x<h.cross?h.a:h.b,loc=localPoint(a,p);
       const {x,y}=loc;
       assert(openRoad(a,x,y),'road blocked '+[h.name,b,v,offset]);
       const height=altitude(a,x,y)+Origins[a][2];
       assert(Math.abs(height-p.z)<.02,'grade mismatch '+[h.name,b,v,offset,height,p.z]);
       const yaw=p.theta+(sign<0?Math.PI:0);
       Object.assign(d,{area:a,vehicle:0,x,y,yaw,speed:15,hit:null,cooldown:0,impact:0,steer:0,slip:0});
       d.step(neutral,1/120);
       assert(!d.hit&&!d.impact&&d.speed>14,'false impact '+[h.name,b,v,offset,sign]);samples++;
     }
   }
   // Simulate crossing at speed with a paying passenger on board.
   const s=createCareer(),d=new Drive(),old=sign>0?h.a:h.b,next=sign>0?h.b:h.a;
   s.fleet|=1<<1;assert(depart(s,d,old,1,true));s.stage=3;s.grace=120;
   const stop=globalPoint(old,toStop(s)),fare=offer(s),cash=s.wallet;
   const p=roadPosition(h,80-sign*.025,b,-3.1*sign),r=localPoint(old,p);
   Object.assign(d,{x:r.x,y:r.y,speed:20,yaw:p.theta+(sign<0?Math.PI:0)});
   const entryYaw=d.yaw;
   for(let t=0;t<8;t++)advance(s,d,neutral);
   assert.equal(s.area,next);assert.equal(d.area,next);assert.equal(s.home,old);
   assert.equal(s.vehicle,1);assert.equal(s.stage,3);assert.equal(offer(s),fare);assert.equal(s.wallet,cash);
   const dest=globalPoint(next,toStop(s)),after=globalPoint(next,d);
   assert(Math.hypot(dest.x-stop.x,dest.y-stop.y)<1e-6);
   const m=Math.hypot(after.x-p.x,after.y-p.y);
   assert(m>1&&m<1.6&&d.speed>18&&Math.abs(d.yaw-entryYaw)<.02&&!d.hit);
   const back=localPoint(next,roadPosition(h,80-sign*.1,b));d.x=back.x;d.y=back.y;
   travelStep(s,d);assert.equal(s.area,old);assert.equal(s.home,null);assert.equal(offer(s),fare);handoffs++;
 }
}
console.log('PASS both directions, main roads and scenic loops, vehicle contacts and job continuity',samples,handoffs);
for(let a=0;a<5;a++)for(const p of Waypoints){
 const start=Stops[a*6],path=worldPath(a,start,p),g=globalPoint(a,start);
 assert(Number.isFinite(path.length)&&path.length>=Math.hypot(p.x-g.x,p.y-g.y)-.01);
 assert(path.road.length>0&&path.length<16000);
 for(const v of path.road){
   const q=globalPoint(a,v);
   assert(Origins.some(([x,y],i)=>Math.abs(x-q.x)<1020&&openRoad(i,q.x-x,q.y-y)),'path through wall '+[a,p.label,q.x,q.y]);
 }
 paths++;
}
const longest=worldPath(2,Stops[12],Waypoints[16]);
assert(longest.length>5000);
console.log('PASS connected GPS routes',paths,'Kaybiang to Baguio metres',Math.round(longest.length));
const s=createCareer(),d=new Drive(),startCash=s.wallet;
for(let pass=0;pass<2;pass++)for(let id=0;id<PlaceCount;id++){
 const w=Waypoints[id],a=w.x<w.h.cross?w.h.a:w.h.b,loc=localPoint(a,w);
 assert(depart(s,d,a,0,false));s.tripGoal=id;s.grace=800;
 Object.assign(d,{x:loc.x,y:loc.y,yaw:w.theta,speed:9});
 const cash=s.wallet;
 for(let i=0;i<12;i++)advance(s,d,neutral);
 assert.equal(s.tripGoal,id);assert(d.speed>6);assert.equal(s.wallet,cash);
 for(let i=0;i<150;i++)advance(s,d,{...neutral,brake:true});
 assert.equal(d.speed,0);assert.equal(s.lastVisit,id);assert.equal(s.tripGoal,-1);assert.equal(s.wallet,cash+(pass?0:10));
}
assert.equal(s.wallet-startCash,120);assert.equal(visitCount(s.visits),12);
console.log('PASS manual stop and one-time payment at all 12 landmarks');
`);
run(code.slice(code.indexOf('const models='),code.indexOf('const canvas='))+`
let count=0;
for(const h of Highways){
 const mesh=unpackMesh(models['Island'+h.id]),dv=new DataView(mesh.buffer);
 for(let i=12;i<12+dv.getUint32(4,true)*20;i+=20){
   if(mesh[i+19]!==24)continue;
   const x=dv.getFloat32(i,true),y=dv.getFloat32(i+4,true),z=dv.getFloat32(i+8,true);
   const a=x<h.cross?h.a:h.b,[ox,oy,oz]=Origins[a],r=linkAt(a,x-ox,y-oy);
   assert(r&&r.edge<10.51);
   const err=Math.abs(z-altitude(a,x-ox,y-oy)-oz);
   assert(err<.071,'road and wheel gap '+[a,x,y,z,err]);count++;
 }
}
assert(count>4200);
console.log('PASS highway surface geometry and chassis height',count);
`);
