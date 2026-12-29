// Verify the exact single-file game in a fresh context. No browser extensions or build tools.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const box={console,assert,document:{getElementById:()=>({})},addEventListener(){}};
const run=src=>vm.runInNewContext(src,box);
run(code.slice(0,code.indexOf('const models='))+ `
const neutral={gas:false,left:false,right:false,slide:false,boost:false,brake:false},gas={...neutral,gas:true},reverse={...neutral,brake:true},dt=1/120;
let n=0;
for(let area=0;area<5;area++)for(let id=0;id<Cars.length;id++)for(const rain of [true,false]){
 const d=new Drive();Object.assign(d,{x:-45,y:-191,area,vehicle:id,rain,yaw:Turn,speed:9});
 let lip=false,flex=false;
 for(let i=0;i<120&&!d.impact;i++){
   const last=d.y;d.step(gas,dt);
   if(!d.impact){assert(d.y>last&&d.speed>0);lip||=d.y>-187.69;flex||=Math.abs(d.heave)>.006&&d.edgeLoad>.5}
 }
 assert(lip&&flex&&d.impact>0&&d.hit.kind==='wall','expected a real wall after the gutter '+[area,id,rain,d.y]);
 assert(d.hit.closing>4&&d.verticalRate>0);
 d.speed=-8;d.impact=0;
 for(let t=0;t<120;t++){d.step(reverse,dt);assert(d.impact===0&&d.speed<0)}
 assert(d.y<-193);
 Object.assign(d,{x:-66,y:-211.8,yaw:0,speed:0,wear:100});
 for(let t=0;t<240;t++){d.step(gas,dt);assert(d.speed>0&&!d.impact)}
 assert(d.x>-64.5);
 n++;
}
console.log('PASS forward/reverse curb, suspension, real wall and hill launch with maximum wear',n);
const visits=[];
for(let area=0;area<5;area++){
 const road=Roads[area];let count=0,bends=0;
 for(let distance=1;distance<road.length;distance+=1.1){
   for(const lane of [-11.7,-3.4,0,3.4,11.7]){
     const p=courseAt(area,distance,lane);
     assert(openRoad(area,p.x,p.y),'unreachable road surface '+[area,distance,lane,p.x,p.y]);
     const d=new Drive();Object.assign(d,{x:p.x,y:p.y,yaw:p.theta,speed:19,area});
     d.step(gas,dt);assert(!d.impact&&d.speed>0,'corner flagged '+[area,distance,lane]);count++;
   }
   if(Math.abs(courseAt(area,distance).bend)>.06)bends++;
 }
 assert(bends>50);
 visits.push([area,Math.round(road.length),count]);
}
console.log('PASS curved sections and both road shoulders [id, metres, samples]',visits);
for(const sign of [-1,1]){
 const d=new Drive();Object.assign(d,{x:50,y:sign*13.57,speed:21,yaw:sign*.08});
 for(let i=0;i<70;i++){d.step(gas,dt);assert(!d.impact&&d.speed>20)}
 assert(d.x>60);
}
for(const v of [6,28]){
 const d=new Drive(),s=createCareer();Object.assign(d,{x:50,y:13.56,yaw:Turn,speed:v});
 advance(s,d,neutral);assert(d.hit&&s.damage[0]>0);
 const damage=s.damage[0];assert(v===6?damage<=4:damage>8);
 for(let t=0;t<330;t++)advance(s,d,neutral);
 assert.equal(s.damage[0],damage);assert.equal(d.impact,0);
 assert(Math.abs(d.rollRate)+Math.abs(d.pitchRate)<.03);
}
for(const b of Barriers){
 const d=new Drive(),s=createCareer(),i=Barriers.indexOf(b);
 Object.assign(d,{x:b.x-(b.axis?0:1.8),y:b.y-(b.axis?1.8:0),yaw:b.axis?Turn:0,speed:18});
 advance(s,d,neutral);assert(d.speed>0&&s.fallen[i]&&s.hitKind===7);
 d.x=b.x;d.y=b.y;d.speed=0;s.fallen[i]=1;streetStep(s,d,d.x,d.y);assert.equal(s.fallen[i],1);
 d.x+=12;streetStep(s,d,d.x,d.y);assert.equal(s.fallen[i],0);
}
const d=new Drive();d.speed=12;
assert(!trafficContact(d,{x:d.x+3,y:d.y,yaw:0,speed:12},1));
assert(!trafficContact(d,{x:d.x-3,y:d.y,yaw:0,speed:1},1));
assert(trafficContact(d,{x:d.x+3,y:d.y,yaw:Math.PI,speed:6},1));
assert(d.speed>0&&d.hit.kind==='traffic');
console.log('PASS light scrapes, impulse-scaled damage, suspension settling, traffic separation and all breakaway roadworks');
const stamps=createCareer();
for(const area of [2,2,1,4,0,3,4]){
 const before=stamps.wallet,was=stamps.stamps;
 Object.assign(stamps,{stage:4,vehicle:1,area,doors:0,cleanTrip:true});
 finishTrip(stamps);const earned=stamps.stamps===31&&was!==31?75:0;
 assert.equal(stamps.wallet,before+stamps.lastFare+earned);
 assert.equal(stamps.newStamp,was!==stamps.stamps);
 const paid=stamps.wallet;finishTrip(stamps);assert.equal(stamps.wallet,paid);
}
assert.equal(stampCount(stamps),5);
const gold=new Drive(),race=createCareer();gold.x=70.8;gold.y=-203.1;gold.speed=11;gold.nitro=.20;gold.next=1;
advance(race,gold,neutral);assert(gold.nitro>=.45&&race.wallet>=5);
console.log('PASS passport reward exactly once, five unique regions, bonus racing line');
`);
