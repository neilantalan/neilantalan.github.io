const fs=require('fs'),vm=require('vm'),assert=require('assert');const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const nodes=new Map(),saved=new Map();let rendered;let rainLines=0;let drawCalls=0;
function makeCanvas(id){return new Proxy({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:img=>{if(id==='stage'){rendered=img;drawCalls++}},lineTo:()=>{if(id==='weatherFX')rainLines++}}, {get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}})}
function element(id){if(!nodes.has(id)){const cv=makeCanvas(id);nodes.set(id,{id,hidden:id==='weatherFX',style:{},classList:{toggle(){}},setAttribute(){},getContext:type=>type==='webgl2'?null:cv})}return nodes.get(id)}
const ctx={document:{getElementById:element,querySelectorAll:()=>[],fullscreenEnabled:true},console,innerWidth:640,innerHeight:360,devicePixelRatio:.5,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},requestAnimationFrame:()=>{},addEventListener:()=>{},atob};vm.createContext(ctx);vm.runInContext(code,ctx,{timeout:10000});
for(const area of [1,2,3,4]){
 const result=vm.runInContext(`openPanel(3);$('map${area}').onclick();$('jobCar${area%2?10:11}').onclick();$('jobGo').onclick();career.timeMode=1;career.rain=false;career.stage=3;sim.working=true;frame(${1000+area*16});syncEnvironment();JSON.stringify({area:career.area,vehicle:career.vehicle,traffic:career.crowd.length,route:$('goal').textContent})`,ctx,{timeout:15000});
 assert.equal(JSON.parse(result).area,area);assert(nodes.get('gpsRemain').textContent.includes('GPS'));assert(nodes.get('distance').textContent.includes('M'));assert(rendered&&rendered.data.length>0);console.log('regional frame',result);
 assert(rendered.data.some(v=>v!==0));
}
assert.equal(drawCalls,4);console.log('PASS actual CPU software render across four provincial maps and route controls');
const reroute=vm.runInContext(`const originalNavigation=currentRoute();sim.x=90;sim.y=-110;career.ticks+=22;const updatedNavigation=currentRoute();JSON.stringify({changed:originalNavigation!==updatedNavigation,start:updatedNavigation.points[0],distance:updatedNavigation.length})`,ctx);assert(JSON.parse(reroute).changed);assert.equal(JSON.parse(reroute).start.x,90);assert.equal(JSON.parse(reroute).start.y,-110);console.log('PASS GPS recalculation after wrong turn');
for(const mode of [1,2,3]){vm.runInContext(`openPanel(0);career.timeMode=${mode};career.rain=${mode===3};frame(${1100+mode*16});syncEnvironment()`,ctx,{timeout:15000});assert(rendered.data.length>0);assert(nodes.get('worldBadge').textContent.includes(['','DAY','SUNSET','NIGHT'][mode]));}
assert(rainLines>0);assert.equal(nodes.get('weatherFX').hidden,false);vm.runInContext('$("worldWeather").onclick();frame(1200);',ctx);assert.equal(nodes.get('weatherFX').hidden,true);assert.equal(JSON.parse(saved.get('manila-run.pista.v1')).rain,false);console.log('PASS software day/night frames, UI toggles, rain overlay and local save');

// Actual animated geometry: every motorcycle/taxi uses a split wheel mesh, including stunt poses.
const wheels=vm.runInContext(`(function(){
 const identity=[1,0,0,0,1,0,0,0,1],a=wheelPose(identity,.7,0,.3,.2,0),b=wheelPose(identity,.7,0,.3,.2,1);
 if(a.x!==b.x||a.z!==b.z||a.m.every((v,i)=>v===b.m[i]))throw Error('spin must rotate wheel without moving axle');
 const plans={};for(const name of ['Rider','Habal','RiderStunt4','Sidecar','TukTuk']){
   for(const tier of [1,2]){q=tier;const calls=[];drawTransit((...args)=>calls.push(args),name,sim.x,sim.y,.03,.63,-.05,2.2,.4);
     const count=name==='Sidecar'||name==='TukTuk'?3:2;if(calls.length!==count+1)throw Error(name+' wheel count');
     for(const args of calls.slice(1)){if(!args[0].endsWith(tier===1?'Lite':'Wheel')||!args[6]||!args[6].m.every(Number.isFinite))throw Error('missing tier or matrix '+name);}
     plans[name+':'+tier]=calls.length-1;
   }
 }
 // Verify transform on a steep grade, with a banked player root. The wheel orientation stays orthonormal.
 career.area=4;career.vehicle=9;sim.roll=.19;const root=gradePose('Habal',sim.x,sim.y,.8,.06);const pose=wheelPose(root.m,.695,0,.3,.4,1.8);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){const dot=pose.m[i*3]*pose.m[j*3]+pose.m[i*3+1]*pose.m[j*3+1]+pose.m[i*3+2]*pose.m[j*3+2];if(Math.abs(dot-(i===j?1:0))>1e-7)throw Error('nonrigid wheel');}
 return plans;})()`,ctx);assert.equal(wheels['TukTuk:2'],3);assert.equal(wheels['RiderStunt4:1'],2);console.log('PASS independent axle spin, front steering, grade/roll and quality tiers',wheels);
for(const id of [6,9,10,11]){
 vm.runInContext(`career.vehicle=${id};sim.vehicle=${id};career.stage=0;sim.wheelTravel=1.75;sim.stunt=.8;career.timeMode=1;q=1;cam=2;frame(1300+${id}*16)`,ctx,{timeout:15000});assert(rendered.data.some(v=>v!==0));
}
console.log('PASS moving scooter/stunt, habal-habal, sidecar and tuk-tuk CPU frames');

const stopLight=vm.runInContext(`(function(){
 const a=career.crowd[0],old={x:a.x,y:a.y,braking:a.braking};a.x=sim.x+8;a.y=sim.y;a.braking=true;
 let light=false,braked=false;
 streetScene((name,x,y)=>{if(name===TrafficMesh[a.kind]&&Math.abs(x-a.x)<.01&&Math.abs(y-a.y)<.01&&light)braked=true},()=>{},0,60,b=>light=b,false);
 Object.assign(a,old);return {braked,restored:light===false};
 })()`,ctx);assert(stopLight.braked&&stopLight.restored);console.log('PASS NPC brake lamp isolation and player light restoration');

const shedCount=vm.runInContext(`(function(){let n=0;for(let area=0;area<5;area++){career.area=area;const calls=[];sceneryScene((...args)=>calls.push(args),()=>true);if(calls.length!==6||calls.some(a=>a[0]!=='Shelter'+area||a[6].m[8]!==1))throw Error('bad shelter draw '+area);n+=calls.length;}return n;})()`,ctx);assert.equal(shedCount,30);console.log('PASS terrain-surveyed waiting shelters in all five maps');

const contractUI=vm.runInContext(`(function(){
 openPanel(3);$('map2').onclick();$('jobCar6').onclick();$('contract2').onclick();
 const ticket=$('contractTip').textContent;const quote=$('quote').textContent;
 $('jobGo').onclick();const accepted=career.contract===2&&career.stage===1;
 let stop=Stops[stopID(career)];sim.x=stop.x;sim.y=stop.y;sim.speed=0;serviceStep(career,sim);for(let i=0;i<144;i++)serviceStep(career,sim);routeDisplay();
 const status=$('contractStatus').textContent;const budget=career.tripBudget;openPanel(3);const resume=$('jobGo').textContent;$('jobGo').onclick();
 return {ticket,quote,accepted,status,budget,resume,stage:career.stage};})()`,ctx);assert(contractUI.ticket.includes('12'));assert(contractUI.quote.includes('+12'));assert(contractUI.accepted);assert(contractUI.status.includes('S LEFT'));assert(contractUI.budget>=3600);assert(contractUI.resume.includes('RESUME'));assert.equal(contractUI.stage,3);assert.equal(JSON.parse(saved.get('manila-run.pista.v1')).preferredContract,2);console.log('PASS choose priority, pickup timer, and shift resume',contractUI);
const frames=vm.runInContext(`(()=>{
 let count=0;openPanel(0);syncTraffic(career,true);
 for(const vehicle of [1,4,5,6,9,10,11]){
   depart(career,sim,0,vehicle,true);
   career.stage=4;sim.x=33;sim.y=-204;steeringCam=0;career.rain=false;
   let lastValue;
   for(const [stage,doors] of [[4,144],[4,78],[4,1],[5,265],[5,202],[5,138]]){
     career.stage=stage;career.doors=doors;
     const shot=handoffShot(1.8),calls=[];drawExchange((...args)=>calls.push(args),shot);
     const [item]=calls.filter(a=>a[0]===(delivery(vehicle)?'Shipment':'FareNote'));
     if(!item||calls.some(a=>a.slice(1,6).some(x=>!Number.isFinite(x))||a[6].m.some(x=>!Number.isFinite(x))))throw Error('invalid exchange transform');
     const palms=calls.filter(a=>a[0]==='Palm');
     if(palms.length!==4||Math.min(...palms.map(a=>Math.hypot(a[1]-item[1],a[2]-item[2],a[3]-item[3])))>.24)throw Error('floating item');
     if(stage===5&&doors===265&&Math.abs(lastValue-item[2])>.01)throw Error('item jumped at credit');
     lastValue=item[2];count++;
   }
   career.stage=4;career.eventTime=300;
   if(handoffShot(1.78)!==null)throw Error('incident must resolve before exchange');
   career.eventTime=0;career.doors=16;render(controls());
 }
 saveCareer();const before=career.wallet;
 career.stamps=21;saveCareer();career.stamps=0;resumeCareer();if(career.stamps!==21||career.wallet!==before)throw Error('passport save');
 return count;
})()`,ctx,{timeout:18000});
console.log('PASS exchange poses, hand contact, all seven vehicles, pending incident and passport save',frames);

const signalRender=vm.runInContext(`(function(){
 career.area=sim.area=0;career.stage=0;career.ticks=1200;syncTraffic(career,true);sim.x=-33;sim.y=-3.3;sim.yaw=0;steeringCam=0;panel=0;
 let lights=0;streetScene((name)=>{if(name.startsWith('Signal'))lights++},()=>{},0,60,()=>{},false);
 routeDisplay();render({brake:false});
 return {lights,hud:$('trafficSignal').textContent,hidden:$('trafficSignal').hidden};
})()`,ctx,{timeout:15000});assert(signalRender.lights>=4);assert(signalRender.hud.includes('SIGNAL'));assert(!signalRender.hidden);assert(rendered.data.some(v=>v!==0));console.log('PASS actual city signal geometry and HUD',signalRender);
const deckUI=vm.runInContext(`(()=>{
 endJob(career);
 let ramps=0;
 for(let i=0;i<5;i++){
   openPanel(3);$('map'+i).onclick();
   if($('flyover').hidden!==(i===1))throw Error('map shortcut state');
   if(i===1)continue;
   $('flyover').onclick();
   if(panel||career.stage||sim.area!==i||sim.speed!==0||!sim.flyoverTour||!openRoad(i,sim.x,sim.y))throw Error('bad launch');
   if(!i){
     hud();routeDisplay();
     if(!$('distance').textContent.includes('BAY EXIT'))throw Error('wrong tour HUD');
   }
   for(const [lo,hi,peak] of Flyovers[i]){
     const point=courseAt(i,lo+(hi-lo)*.18,-3.1);
     sim.x=point.x;sim.y=point.y;sim.yaw=steeringCam=point.theta;
     const pose=gradePose('BodyEco',sim.x,sim.y,sim.yaw,0);
     const height=altitude(i,sim.x,sim.y);
     if(Math.abs(height-pose.z)>.001||Math.abs(height-altitude(i,sim.x))<1)throw Error('deck alignment');
     for(let c=0;c<3;c++)for(let j=0;j<3;j++){
       const m=pose.m,dp=m[c*3]*m[j*3]+m[c*3+1]*m[j*3+1]+m[c*3+2]*m[j*3+2];
       if(Math.abs(dp-(c===j?1:0))>1e-7)throw Error('invalid ramp normals');
     }
     render(controls());ramps++;
   }
 }
 openPanel(3);$('map0').onclick();$('explore').onclick();
 career.roadSeed=42;career.rain=true;career.ticks=102;
 const field=ensureSurface(career),p=field.pits[0];
 const shot=()=>{const names=[];drawRoadConditions(name=>names.push(name),()=>true);return names};
 const first=shot();
 for(const name of ['WorksSign','WorksBeacon','WorksCone','RoadCrew','RoadRoller','FreshTar'])if(!first.includes(name))throw Error('work site missing '+name);
 if(!surfaceCue(career,sim,0).includes('DPWH'))throw Error('no approach cue');
 sim.x=p.x-10;sim.y=p.y;render(controls());
 if(!surfaceCue(career,sim,0).includes('POTHOLE')||!shot().includes('Puddle'+p.size))throw Error('rain hazard');
 career.rain=false;if(shot().includes('Puddle'+p.size))throw Error('dry puddle');
 saveCareer();career.roadSeed=777;ensureSurface(career);resumeCareer();
 if(career.roadSeed!==42||JSON.stringify(ensureSurface(career).pits)!==JSON.stringify(field.pits))throw Error('lost pothole layout');
 career.stage=3;openPanel(3);const before=career.roadSeed;
 $('flyover').onclick();if(!$('flyover').hidden||career.stage!==3||career.roadSeed!==before)throw Error('tour cancelled job');
 return ramps;
})()`,ctx,{timeout:30000});
assert.equal(deckUI,7);
console.log('PASS flyover menu, free drive, deck poses, active job guard, warnings, DPWH props, puddles and per-device road save');
