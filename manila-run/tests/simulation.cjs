const fs=require('fs'),vm=require('vm'),assert=require('assert');let code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
let prefix=code.slice(0,code.indexOf('const models='));
const ctx={console,document:{getElementById:()=>({})},addEventListener:()=>{}};vm.createContext(ctx);
vm.runInContext(prefix+`\n globalThis.test=()=>{const results=[];const no={gas:false,brake:false,left:false,right:false,boost:false,slide:false};
 for(const id of [9,10,11]){
  const s=createCareer(),d=new Drive();if(!depart(s,d,0,id,true))throw Error('depart '+id);
  const load=loadSize(s),fare=offer(s)+5;
  for(let stage of [1,3]){const t=Stops[stopID(s)];d.x=t.x;d.y=t.y;d.speed=0;advance(s,d,no);for(let i=0;i<145;i++)advance(s,d,no);}
  if(s.passengers!==load||s.revenue!==fare||s.trips!==1)throw Error(JSON.stringify({id,load,fare,s:s.stage,passengers:s.passengers,revenue:s.revenue}));
  results.push({id,load,fare});
 }
 const d=new Drive();d.x=50;d.y=10.4;d.yaw=Math.PI/2;d.speed=4.1;for(let i=0;i<50;i++)d.step(no,1/120);
 if(!(d.y>11.5&&d.impact===0))throw Error('gutter '+d.y+' '+d.impact);
 if(!clear(50,12.4)||!clear(50,13.2)||clear(50,13.6)||!openRoad(4,0,-187.6)||openRoad(4,0,-185))throw Error('road boundary');
 const r=createCareer(),a=new Drive();a.x=50;a.y=12.4;a.yaw=Math.PI/2;a.speed=15;for(let i=0;i<20;i++)a.step(no,1/120);if(a.y>13.58||!a.impact)throw Error('wall escaped');
 const test= createCareer(), car=new Drive();car.next=1;car.armed=true;car.x=route[1].x-.5;car.y=route[1].y;car.yaw=0;car.speed=10;advance(test,car,no);if(car.next!==2||test.wallet<2)throw Error('checkpoint bonus');
 const ss=createCareer(),sd=new Drive();ss.vehicle=6;sd.x=0;sd.y=-200;sd.speed=18;ss.area=1;sd.x=0;sd.y=-200;
 for(let i=0;i<125;i++)advance(ss,sd,{...no,gas:true,slide:true});
 if(sd.stunt<.8||sd.stuntTicks<90)throw Error('stunt pose did not enter');
 advance(ss,sd,{...no,gas:true});if(ss.stunts!==0||sd.stuntPending!==1)throw Error('stunt paid before recovery');for(let i=0;i<25;i++)advance(ss,sd,{...no,gas:true});if(ss.stunts!==1||ss.wallet!==3)throw Error('stunt payout '+ss.stunts+' '+ss.wallet);
 for(let i=0;i<70;i++)advance(ss,sd,{...no,gas:true,slide:true});if(ss.stunts!==1)throw Error('stunt cooldown');
 const day=worldLighting(1,0),night=worldLighting(3,InitialWorldClock),midnight=worldLighting(0,0),sunrise=worldLighting(0,21600),dusk=worldLighting(0,64800);
 if(day.day!==1||night.night!==1||midnight.night!==1||Math.abs(sunrise.day-.5)>1e-6||dusk.dusk!==1)throw Error('lighting presets or continuity');
 for(let t=0;t<DayCycle;t+=97){const e=worldLighting(0,t);if(Math.abs(e.day+e.night+e.dusk-1)>1e-7||e.day<0||e.night<0||e.dusk<-1e-7)throw Error('invalid lighting weights')}
 const dry=new Drive(),wet=new Drive();for(const each of [dry,wet]){each.x=0;each.y=-203;each.speed=18;each.yaw=0;}wet.rain=true;
 for(let i=0;i<35;i++){dry.step({...no,brake:true},1/120);wet.step({...no,brake:true},1/120)}
 if(!(wet.speed>dry.speed&&wet.grip<dry.grip))throw Error('wet braking');
 const timed=createCareer(),clockCar=new Drive();timed.worldClock=DayCycle-1;advance(timed,clockCar,no);if(timed.worldClock!==0)throw Error('clock wrap');
 const regionCounts=[];for(let area=1;area<Areas.length;area++){
   const region=trafficFor(area),veh=region.filter(x=>x.kind!==6),ped=region.filter(x=>x.kind===6);
   if(veh.length<8||ped.length<4||!veh.some(x=>x.kind===9)||!veh.some(x=>x.kind===10)||!veh.some(x=>x.kind===8))throw Error('missing provincial vehicles '+area);
   for(let t=0;t<90000;t+=181){
      for(const line of region){const npc={};locateRegional(npc,line,area,t);if(!Number.isFinite(npc.yaw)||!openRoad(area,npc.x,npc.y))throw Error('traffic outside road '+JSON.stringify({area,t,line,npc}));}
   }
   const sr=createCareer(),dr=new Drive();depart(sr,dr,area,9,true);if(sr.trafficArea!==area||sr.crowd.length!==region.length)throw Error('regional route load');
   const first=sr.crowd[0],x0=first.x,y0=first.y;sr.ticks+=120;syncTraffic(sr,true);if(Math.hypot(sr.crowd[0].x-x0,sr.crowd[0].y-y0)<.2)throw Error('NPC motion');
   // Actual player contact routine, away from pedestrians and roadside geometry.
   sr.stage=3;const npc=sr.crowd[0];dr.x=npc.x;dr.y=npc.y;dr.speed=15;sr.grace=0;streetStep(sr,dr,dr.x,dr.y);if(dr.impact<=0||sr.hitTicks<=0||dr.speed>=15)throw Error('missing collision '+area);
   dr.impact=0;dr.x=npc.x;dr.y=npc.y;dr.yaw=npc.yaw+Math.PI;dr.speed=10;sr.grace=0;advance(sr,dr,no);if(sr.damage[9]<=0)throw Error('missing regional vehicle damage '+area);
   // A single region-to-region change must replace every traffic record with its own layout.
   depart(sr,dr,0,9,false);if(sr.trafficArea!==0||sr.crowd.length!==PeopleCount)throw Error('Manila restoration');
   regionCounts.push({area,vehicles:veh.length,pedestrians:ped.length});
 }
 const contracts=[];for(const [mode,scenario,extra,stars] of [[0,'clean',0,5],[1,'clean',8,5],[1,'rough',0,4],[2,'clean',12,5],[2,'late',0,4],[2,'impact',0,3]]){
   const state=createCareer(),driver=new Drive();depart(state,driver,2,6,true,mode);
   let t=Stops[stopID(state)];driver.x=t.x;driver.y=t.y;driver.speed=0;serviceStep(state,driver);for(let i=0;i<144;i++)serviceStep(state,driver);
   if(state.stage!==3||state.tripBudget<3600||state.tripTicks!==0)throw Error('contract did not start on pickup');
   if(scenario==='rough'){driver.boosting=true;for(let i=0;i<300;i++)serviceStep(state,driver);driver.boosting=false;}
   if(scenario==='late')state.tripTicks=state.tripBudget+1;
   if(scenario==='impact'){driver.impact=.2;serviceStep(state,driver);driver.impact=0;}
   t=Stops[stopID(state)];driver.x=t.x;driver.y=t.y;driver.speed=0;serviceStep(state,driver);
   const clock=state.tripTicks;for(let i=0;i<144;i++)serviceStep(state,driver);
   const payout=offer(state)+(scenario==='impact'?0:5)+extra;
   if(state.stage!==5||state.wallet!==payout||state.lastRating!==stars||state.lastContractBonus!==extra||state.tripTicks!==clock||state.ratedTrips!==1)throw Error('contract result '+JSON.stringify({mode,scenario,payout,stars,state}));
   const paid=state.wallet;finishTrip(state);if(state.wallet!==paid)throw Error('duplicate payout');
   contracts.push({mode,scenario,payout,stars});
 }
 const rank=createCareer();rank.fiveStar=4;rank.ratedTrips=4;rank.ratingTotal=20;rank.vehicle=6;rank.stage=4;finishTrip(rank);
 if(driverRank(rank).name!=='BRONZE'||rank.lastRankBonus!==20||rank.wallet!==offer(rank)+5+20)throw Error('rank milestone');
 finishTrip(rank);if(rank.ratedTrips!==5||rank.fiveStar!==5)throw Error('rank paid twice');
 endJob(rank);if(rank.fiveStar!==5||rank.contract!==0||rank.tripTicks!==0)throw Error('end job lost career');
  const stuntCareer=createCareer(),bike=new Drive(),neutral={slide:false,brake:false},held={slide:true,brake:false};stuntCareer.vehicle=6;bike.vehicle=6;bike.speed=14;
 const stepStunt=(k,trick=true)=>{stuntCareer.ticks++;updateStunts(stuntCareer,bike,k,trick)};
 for(let i=0;i<100;i++)stepStunt(held);if(bike.stuntKind!==0||bike.stunt<.9)throw Error('Superman selection');
 stepStunt(neutral);if(stuntCareer.wallet!==0||!bike.stuntPending)throw Error('premature stunt payout');
 for(let i=0;i<25;i++)stepStunt(neutral);if(stuntCareer.wallet!==3||stuntCareer.stunts!==1)throw Error('clean landing payout');
 for(let i=0;i<300;i++)stepStunt(neutral);
 stuntCareer.stuntChoice=1;for(let i=0;i<100;i++)stepStunt(held);if(bike.stuntKind!==1)throw Error('wheelie selection');
 stepStunt(neutral);for(let i=0;i<25;i++)stepStunt(neutral);
 if(stuntCareer.stunts!==2||stuntCareer.wheelies!==1||stuntCareer.stuntCombos!==1||stuntCareer.wallet!==12)throw Error('two-style combo payout');
 for(let i=0;i<300;i++)stepStunt(neutral);
 for(let i=0;i<100;i++)stepStunt(held);stepStunt(neutral);bike.impact=.25;for(let i=0;i<25;i++)stepStunt(neutral);bike.impact=0;
 if(stuntCareer.wallet!==12||stuntCareer.stunts!==2||bike.stuntPending)throw Error('crashed stunt paid');
 for(let i=0;i<120;i++)stepStunt(held,false);if(bike.stuntTicks||stuntCareer.wallet!==12)throw Error('stunt allowed on job');
  const trafficScenarios=[];
 for(const rain of [false,true]){
   const state=createCareer(),driver=new Drive();depart(state,driver,4,9,false);state.rain=rain;
   const a=state.crowd[0],basis=trafficFor(4)[0].speed,heading=a.yaw;
   if(a.corner)throw Error('traffic test must start on straight');
   driver.x=a.x+22*Math.cos(heading);driver.y=a.y+22*Math.sin(heading);driver.yaw=heading;driver.speed=0;
   const initialTravel=a.travel;
   let minGap=Infinity,brakeFrames=0;
   for(let tick=0;tick<120*9;tick++){state.ticks++;syncTraffic(state,false,driver);const gap=(driver.x-a.x)*Math.cos(heading)+(driver.y-a.y)*Math.sin(heading);minGap=Math.min(minGap,gap);if(a.braking)brakeFrames++;if(!openRoad(4,a.x,a.y))throw Error('braking traffic left road');}
   if(minGap<4.0||a.speed>.30||brakeFrames<60||a.travel<=initialTravel)throw Error('NPC failed to queue '+JSON.stringify({rain,minGap,brakeFrames,speed:a.speed}));
   const stopped=a.travel;driver.x+=40;driver.y+=40;
   for(let tick=0;tick<120*4;tick++){state.ticks++;syncTraffic(state,false,driver);}
   if(a.speed<basis*.55||a.travel<stopped+8)throw Error('NPC did not resume '+JSON.stringify({rain,speed:a.speed}));
   trafficScenarios.push({rain,minGap,brakeFrames,resumed:a.speed});
 }
 const leader={kind:2,x:8,y:0,yaw:0,speed:0},follower={kind:2,x:0,y:0,yaw:0,speed:9};
 if(trafficTarget(follower,2,9,[leader,follower],null)>=3||trafficTarget(follower,2,9,[{...leader,y:6},follower],null)!==9||trafficTarget(follower,2,9,[{...leader,yaw:Math.PI},follower],null)!==9)throw Error('traffic lane/queue logic');
 // Run every map continuously at 30 Hz. Positions remain finite; travel and route clocks never reverse.
 let trafficUpdates=0;
 for(let area=0;area<Areas.length;area++){
  const state=createCareer(),driver=new Drive();depart(state,driver,area,9,false);driver.x=9999;driver.y=9999;
  for(let t=0;t<3600;t+=4){const prev=state.crowd.map(a=>a.travel);state.ticks+=4;syncTraffic(state,false,driver);for(let i=0;i<state.crowd.length;i++){const a=state.crowd[i];if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(a.speed)||a.speed<0||a.travel<prev[i])throw Error('invalid moving traffic '+area);if(area&&!openRoad(area,a.x,a.y))throw Error('regional traffic off road');trafficUpdates++;}}
 }
 let shelterSamples=0;
 if(StopShelters.length!==30||new Set(StopShelters.map(a=>a[0]*6+a[1])).size!==30)throw Error('missing station shelter');
 for(const [area,station,x,y,z,h] of StopShelters){
   if(!Number.isFinite(z)||Math.abs(z-altitude(area,x))>1.2)throw Error('shelter terrain base');
   const yaw=h*Turn,c=Math.cos(yaw),sn=Math.sin(yaw),road=(x,y)=>area?openRoad(area,x,y):clear(x,y);
   for(let u=-2.28;u<=2.281;u+=.12)for(let v=-.91;v<=.911;v+=.07){if(road(x+u*c-v*sn,y+u*sn+v*c))throw Error('shelter overlaps drivable road');shelterSamples++;}
   const stop=Stops[area*6+station];if(Math.hypot(x-stop.x,y-stop.y)>24)throw Error('shed too far from stop');
 }
 let gpsPairs=0,gpsSamples=0;
 for(let area=0;area<Areas.length;area++){
   const graph=RoadGraphs[area],isRoad=(x,y)=>area?openRoad(area,x,y):clear(x,y);
   const startPoints=Stops.slice(area*6,area*6+6).concat(graph.edges.filter((_,i)=>i%3===0).map(e=>({x:(graph.nodes[e.a].x+graph.nodes[e.b].x)/2,y:(graph.nodes[e.a].y+graph.nodes[e.b].y)/2})));
   for(const a of startPoints)for(const b of Stops.slice(area*6,area*6+6)){
     const plan=roadRoute(area,a,b);if(plan.length+1e-6<Math.hypot(a.x-b.x,a.y-b.y)||!Number.isFinite(plan.length)||plan.points.length<1)throw Error('invalid GPS path');
     for(let i=1;i<plan.points.length;i++){
        const p=plan.points[i-1],q=plan.points[i],steps=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/2));
        for(let j=0;j<=steps;j++){const f=j/steps,x=p.x+(q.x-p.x)*f,y=p.y+(q.y-p.y)*f;if(!isRoad(x,y))throw Error('GPS crossed a wall '+JSON.stringify({area,a,b,p,q,x,y}));gpsSamples++;}
     }
     gpsPairs++;
   }
 }
 const turn=roadRoute(0,{x:50,y:-200},{x:100,y:-100}),cue=routeCue(turn,{x:50,y:-200},0);if(cue.label!=='TURN LEFT'||Math.abs(cue.distance-50)>.1)throw Error('left turn cue '+JSON.stringify(cue));
 const reverse=routeCue(turn,{x:50,y:-200},Math.PI);if(reverse.label!=='TURN BACK')throw Error('wrong-way cue');
 const right=roadRoute(0,{x:50,y:-100},{x:100,y:-160}),rightCue=routeCue(right,{x:50,y:-100},0);if(rightCue.label!=='TURN RIGHT'||Math.abs(rightCue.distance-50)>.1)throw Error('right turn cue');
 const close=routeCue(roadRoute(0,{x:37,y:-203},{x:39,y:-204}),{x:37,y:-203},0);if(close.label!=='BRAKE & STOP')throw Error('stop cue');
 return {results,gutterY:d.y,wallY:a.y,checkpointCoins:test.wallet,stuntCoins:ss.wallet,dryBrake:dry.speed,wetBrake:wet.speed,regionCounts,gpsPairs,gpsSamples,trafficScenarios,trafficUpdates,shelterSamples,contracts};};`,ctx);
console.log('PASS core',ctx.test());
// Parse actual render assets using original decoder, including generated meshes.
const a=code.indexOf('const models='),z=code.indexOf('const canvas=');vm.runInContext(code.slice(a,z)+`\n globalThis.checkModels=()=>Object.fromEntries(['Habal','Sidecar','TukTuk','Checkpoint','Pillion','RiderStunt1','RiderStunt2','RiderStunt3','RiderStunt4','CabinPassenger','NavChevron','Rider','MotoWheel','TaxiWheel','SideWheel','MotoWheelLite','TaxiWheelLite','SideWheelLite','Shelter0','Shelter1','Shelter2','Shelter3','Shelter4','SignalRed','SignalAmber','SignalGreen'].map(k=>{const b=unpackMesh(models[k]),h=new Uint32Array(b.buffer,0,3);if(h[0]!==0x314d524a||b.length!==12+20*h[1]+4*h[2])throw Error(k);return [k,[h[1],h[2]]]}))`,Object.assign(ctx,{atob}));console.log('PASS mesh integrity',ctx.checkModels());

// Validate actual local save code, including legacy nine-vehicle saves.
const storage=new Map();ctx.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};const legacy={wallet:55,owned:1,paint:0,pin:0,stat:[0,0,0,0,0,0],fleet:115,vehicle:1,levels:[1,0,2,0,0,0,0,0,0],damage:[0,2,0,3,0,0,0,0,0]};storage.set('manila-run.pista.v1',JSON.stringify(legacy));
const a2=code.indexOf('const career=createCareer()'),z2=code.indexOf('resumeCareer();',a2);vm.runInContext('const sim=new Drive();'+code.slice(a2,z2)+`\nresumeCareer();globalThis.saved=()=>[career.wallet,career.vehicle,career.levels[2],career.damage[3],career.levels.length,(career.fleet>>9)&7];globalThis.write=()=>{career.stunts=4;career.wheelies=2;career.stuntCombos=1;career.stuntChoice=1;career.ratedTrips=5;career.ratingTotal=23;career.fiveStar=3;career.contractWins=2;career.preferredContract=2;career.vehicle=10;career.worldClock=12345;career.timeMode=3;career.rain=true;saveCareer();}`,ctx);assert.deepStrictEqual(Array.from(ctx.saved()),[55,1,2,3,12,7]);ctx.write();const saved=JSON.parse(storage.get('manila-run.pista.v1'));assert.equal(saved.stunts,4);assert.equal(saved.wheelies,2);assert.equal(saved.stuntCombos,1);assert.equal(saved.stuntChoice,1);assert.equal(saved.vehicle,10);assert.equal(saved.levels.length,12);assert.equal(saved.timeMode,3);assert.equal(saved.rain,true);assert.equal(saved.ratedTrips,5);assert.equal(saved.ratingTotal,23);assert.equal(saved.fiveStar,3);assert.equal(saved.contractWins,2);assert.equal(saved.preferredContract,2);assert.equal(saved.worldClock,12345);console.log('PASS old save migration and new save round trip');
