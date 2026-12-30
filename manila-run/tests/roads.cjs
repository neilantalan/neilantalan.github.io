// Verify the exact single-file game in a fresh context. No browser extensions or build tools.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const box={console,assert,document:{getElementById:()=>({})},addEventListener(){}};
const run=src=>vm.runInNewContext(src,box);
run(code.slice(0,code.indexOf('const models='))+ `
let checks=0,bridges=0,sites=0,holes=0;
const input={left:false,right:false,gas:false,brake:false,slide:false,boost:false};
for(let a=0;a<5;a++){
 const stops=Stops.slice(6*a,6*a+6);
 for(const t of stops)assert.equal(deckAt(a,t.x,t.y),null);
 for(const [start,end,H] of Flyovers[a]){
   bridges++;
   for(const offset of [-11.7,-6,-3.1,0,3.1,6,11.7]){
     let last=0,peak=0;
     for(let m=start-3;m<=end+3;m+=.73){
       const p=courseAt(a,m,offset),actual=altitude(a,p.x,p.y)-altitude(a,p.x);
       const height=deckProfile(a,m)?.z||0;
       const grade=travelGrade(a,p.x,p.y,p.theta);
       assert(Math.abs(actual-height)<.004,'incorrect lane projection '+[a,m,offset]);
       assert(Math.abs(actual-last)<.13&&Math.abs(grade)<.34,'seam or steep discontinuity');
       assert(openRoad(a,p.x,p.y));
       assert(Math.abs(grade+travelGrade(a,p.x,p.y,p.theta+Math.PI))<1e-6);
       last=actual;peak=Math.max(peak,actual);checks++;
     }
     assert(Math.abs(peak-H)<.001);assert.equal(last,0);
   }
   // Restart on each side of a ramp with a worn vehicle in rain.
   for(const m of [start+(end-start)*.2,end-(end-start)*.2]){
     const p=courseAt(a,m,-3.1);
     for(let v=0;v<Cars.length;v++){
       const d=new Drive();Object.assign(d,{area:a,vehicle:v,wear:100,rain:true,x:p.x,y:p.y,yaw:p.theta+(m>(start+end)*.5?Math.PI:0)});
       for(let i=0;i<100;i++)d.step({...input,gas:true},1/120);
       assert(d.speed>1&&!d.hit,'stalled on ramp '+[a,v,m,d.speed]);
     }
   }
 }
 const f=makeSurface(a,98763);
 assert.deepEqual(f.pits,makeSurface(a,98763).pits);
 assert.notDeepEqual(f.pits,makeSurface(a,7478).pits);
 for(const z of f.zones){
   sites++;
   for(const p of [...z.signs,...z.cones,z.crew,z.truck]){
     assert(openRoad(a,p.x,p.y)&&laneEdge(a,p.x,p.y)<9.2);
     assert(stops.every(t=>Math.hypot(t.x-p.x,t.y-p.y)>15));
   }
   const npc={x:z.x,y:z.y,yaw:z.theta};
   assert(workSpeed(f,npc,14)<8);clearWorks(f,npc);
   assert(openRoad(a,npc.x,npc.y)&&Math.hypot(npc.x-z.x,npc.y-z.y)>3.7);
   const s=createCareer(),d=new Drive();
   s.area=d.area=a;d.surface=f;
   const cone=z.cones[3],sign=z.signs[0];
   for(const p of [cone,sign,z.truck]){
     Object.assign(d,{x:p.x,y:p.y,yaw:p.theta,speed:13});workContacts(s,d);
     assert(!d.impact&&!d.hit&&d.speed>0);
   }
   assert.equal(sign.down,0);assert.equal(cone.down,0);assert.equal(z.truck.touch,0);
 }
 for(let i=0;i<60;i++){
   const field=makeSurface(a,(i*17872737+1290873)>>>0);
   assert(field.pits.length>=8);
   for(const p of field.pits){
     assert(stops.every(t=>Math.hypot(t.x-p.x,t.y-p.y)>=18));
     assert(field.zones.every(t=>Math.hypot(t.x-p.x,t.y-p.y)>=22));
     assert(laneEdge(a,p.x,p.y)<=8);
     assert.equal(wheelDip(pitsHere(field,p.x,p.y),p.x,p.y),-p.depth);
     assert.equal(wheelDip([p],p.x+1.01*p.radius,p.y),0);
     holes++;
   }
 }
}
assert.equal(bridges,7);assert.equal(sites,16);
console.log('PASS raised decks, wet hill starts, lane and shoulder samples',bridges,checks);
console.log('PASS roadworks, NPC slowing and passing, breakaway props, 300 random maps with clear stops',sites,holes);
// Exercise an isolated front-left or front-right wheel and the rear axle.
let runs=0;
for(let v=0;v<Cars.length;v++)for(const rain of [true,false])for(const reverse of [true,false])for(const sign of [-1,1]){
 const field=makeSurface(0,42),p=field.pits[0],d=new Drive();
 const width=[5,6,9].includes(v)?.09:v===10?.77:v===11?.63:v===4?.49:.91;
 Object.assign(d,{x:p.x+(reverse?3.7:-3.7),y:p.y+sign*width,speed:reverse?-8:17,surface:field,vehicle:v,rain,working:true});
 let grip=1,heave=0,peak=0,bank=0;
 for(let i=0;i<(reverse?173:78);i++){
   d.step(input,1/120);
   grip=Math.min(grip,d.grip);heave=Math.max(heave,Math.abs(d.heave));peak=Math.max(peak,d.rumble);
   if(Math.abs(d.roll)>Math.abs(bank))bank=d.roll;
   assert(!d.hit&&d.impact===0&&Math.abs(d.speed)>1);
 }
 assert(grip<surfaceGrip(0,rain)*.95&&heave>.004&&peak>.12);
 assert(bank*sign>0,'left/right roll direction');runs++;
}
console.log('PASS wheel dip, roll direction, rebound and reduced grip in both directions, wet and dry',runs);
`);
// Verify the actual mesh bytes embedded in the HTML, independent of the generator.
box.atob=atob;
run(code.slice(code.indexOf('const models='),code.indexOf('const canvas='))+`
let vertices=0,worst=0;
for(const [a,key] of ['Bay','Luneta','Kaybiang','Tagaytay','Baguio'].entries()){
 const mesh=unpackMesh(models[key]),dv=new DataView(mesh.buffer);
 let count=0;
 for(let i=12;i<12+dv.getUint32(4,true)*20;i+=20){
   if(mesh[i+19]!==24)continue;
   const x=dv.getFloat32(i,true),y=dv.getFloat32(i+4,true),z=dv.getFloat32(i+8,true);
   const err=Math.abs(z-altitude(a,x,y)-(a?0:.011));
   worst=Math.max(worst,err);
   assert(err<.009,'mesh does not follow drive height '+[key,x,y,z,err]);
   vertices++;count++;
 }
 assert(count>650,key+' missing asphalt');
}
console.log('PASS asphalt vertices match simulated heights',vertices,'worst error in metres',worst);
`);
