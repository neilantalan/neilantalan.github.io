const fs=require('fs'),vm=require('vm'),assert=require('assert');const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const nodes=new Map(),saved=new Map();let rendered;let rainLines=0;let drawCalls=0;
function makeCanvas(id){return new Proxy({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:img=>{if(id==='stage'){rendered=img;drawCalls++}},lineTo:()=>{if(id==='weatherFX')rainLines++}}, {get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}})}
function element(id){if(!nodes.has(id)){const cv=makeCanvas(id);nodes.set(id,{id,hidden:id==='weatherFX',style:{},classList:{toggle(){}},setAttribute(){},getContext:type=>type==='webgl2'?null:cv})}return nodes.get(id)}
const ctx={document:{getElementById:element,querySelectorAll:()=>[],fullscreenEnabled:true},console,innerWidth:640,innerHeight:360,devicePixelRatio:.5,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},requestAnimationFrame:()=>{},addEventListener:()=>{},atob};vm.createContext(ctx);vm.runInContext(code,ctx,{timeout:45000});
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

// Auto quality: sustained slow frames lower detail, sustained fast frames recover it;
// paused/background gaps do not trigger adjustments, and a fixed selection is persisted.
const adaptive=vm.runInContext(`(function(){
 const m=newQualityMeter();let tier=2;
 for(let i=0;i<100;i++)tier=adaptQuality(m,tier,.05,true);
 if(tier!==1)throw Error('auto did not lower quality');
 for(let i=0;i<30;i++)tier=adaptQuality(m,tier,1,false);
 if(tier!==1)throw Error('background frames changed tier');
 for(let i=0;i<1000;i++)tier=adaptQuality(m,tier,1/60,true);
 if(tier!==2)throw Error('auto did not restore quality');
 setQualityMode(4);if(q!==3||qualityMode!==4)throw Error('manual tier');
 const manual=$('tier').textContent;
 setQualityMode(0);return {tier,manual,auto:$('tier').textContent};
})()`,ctx);assert.equal(adaptive.tier,2);assert(adaptive.auto.startsWith('A·'));assert.equal(saved.get('manila-run.graphics.v1'),'0');console.log('PASS adaptive graphics hysteresis, background handling, manual selection and save',adaptive);

// Static scene culling must produce byte-identical pixels at the same settings/pose.
let framesChecked=0,unculledMs=0,culledMs=0;
for(let area=0;area<5;area++)for(let view=0;view<3;view++){
 vm.runInContext(`career.area=sim.area=${area};career.stage=0;career.vehicle=sim.vehicle=9;panel=0;cam=0;career.timeMode=${view===2?3:1};career.rain=${view===1};syncTraffic(career,true);
 if(career.area){const p=courseAt(career.area,Roads[career.area].length*${.18+.23*view},-3.1);sim.x=p.x;sim.y=p.y;sim.yaw=p.theta;}
 else{sim.x=${view===2?100:-33};sim.y=${view===2?-230:-3.3};sim.yaw=${view===2?-Math.PI/2:0};}
 steeringCam=sim.yaw+${view===1?.82:0};q=1;resize();cpuBatchCulling=false;render({brake:false});`,ctx,{timeout:15000});
 let start=performance.now();vm.runInContext('render({brake:false})',ctx,{timeout:15000});unculledMs+=performance.now()-start;const original=Buffer.from(rendered.data);
 start=performance.now();vm.runInContext('cpuBatchCulling=true;render({brake:false})',ctx,{timeout:15000});culledMs+=performance.now()-start;
 const optimized=Buffer.from(rendered.data);assert(original.equals(optimized),`renderer pixel mismatch on map ${area}, view ${view}`);framesChecked++;
}
console.log('PASS pixel-identical conservative static mesh culling',{framesChecked,unculledMs:Math.round(unculledMs),culledMs:Math.round(culledMs)});
const wheeliePose=vm.runInContext(`(function(){
 career.area=sim.area=1;career.vehicle=sim.vehicle=6;career.stage=0;sim.roll=.14;sim.pitchBody=.05;sim.stuntKind=1;sim.stunt=1;panel=0;
 const root=gradePose('Rider',sim.x,sim.y,sim.yaw,-sim.pitchBody),tilt=arcadeWheeliePose(root,1);
 const oldAxle=wheelPose(root.m,-.69,0,.3,0,0),newAxle=wheelPose(tilt.m,-.69,0,.3,0,0),oldFront=wheelPose(root.m,.695,0,.3,0,0),newFront=wheelPose(tilt.m,.695,0,.3,0,0);
 if(Math.hypot(oldAxle.x-newAxle.x-tilt.x,oldAxle.y-newAxle.y-tilt.y,oldAxle.z-newAxle.z-tilt.dz)>1e-8)throw Error('rear axle pivot shifted');
 const rise=newFront.z+tilt.dz-oldFront.z;if(rise<.4)throw Error('front wheel did not lift');
 const calls=[];drawTransit((...args)=>calls.push(args),'Rider',sim.x,sim.y,sim.heave,sim.yaw,-sim.pitchBody,1.4,.1);
 if(calls.length!==3||!calls[0][6]||!calls[1][6])throw Error('articulated wheelie draws');
 q=1;resize();render({brake:false});routeDisplay();const visible=!$('stuntPick').hidden;
 $('stuntPick').onclick(); // virtual control persists selected mode
 return {rise,visible,selection:career.stuntChoice,mesh:playerStuntMesh()};
})()`,ctx,{timeout:15000});assert(wheeliePose.visible);assert(wheeliePose.rise>.4);assert.equal(wheeliePose.mesh,'Rider');assert(rendered.data.some(v=>v!==0));console.log('PASS rendered wheelie rear-axle pivot and front-wheel lift',wheeliePose);

// Driver-road camera: cycle the actual controls, render distinct pixels in both orientations,
// and bound eye movement for all vehicle seating profiles without altering the simulation.
const cameraChecks=vm.runInContext(`(()=>{
 openPanel(0);career.area=sim.area=0;career.stage=0;career.vehicle=sim.vehicle=9;sim.x=-33;sim.y=-3.3;sim.yaw=steeringCam=0;sim.heave=0;sim.pitchBody=0;impactShake=0;syncTraffic(career,true);
 setCameraMode(0);for(let i=0;i<3;i++)$('camera').onclick();
 if(cam!==3||$('cameraBadge').hidden||!$('camera').title.includes('Driver road view'))throw Error('camera cycle');
 for(let i=0;i<Cars.length;i++)for(const yaw of [-Math.PI,0,Math.PI]){
   const d={yaw,heave:.6,pitchBody:2};const eye=roadCamera(d,i,yaw+Math.PI*.99);
   if(!Object.values(eye).every(Number.isFinite)||eye.ht<1||eye.ht>2.6||eye.dist>=0||Math.abs(eye.az-yaw)>.18||Math.abs(eye.pitch)>.14)throw Error('unstable profile '+i);
 }
 career.stage=4;career.doors=78;career.eventTime=0;
 if(!handoffShot(1.78))throw Error('handoff override lost');
 render({brake:false});career.stage=0;
 return {profiles:Cars.length,cam};
})()`,ctx,{timeout:20000});assert.equal(cameraChecks.profiles,12);assert.equal(cameraChecks.cam,3);
let roadViews=0;
for(const [width,height] of [[640,360],[360,640]]){
 ctx.innerWidth=width;ctx.innerHeight=height;
 for(const [area,vehicle] of [[0,1],[1,6],[2,9],[3,10],[4,11]]){
   vm.runInContext(`career.area=sim.area=${area};career.vehicle=sim.vehicle=${vehicle};career.stage=0;career.timeMode=1;career.rain=false;syncTraffic(career,true);panel=0;
   if(career.area){const p=courseAt(career.area,Roads[career.area].length*.34,-3.1);sim.x=p.x;sim.y=p.y;sim.yaw=p.theta;}
   else{sim.x=-33;sim.y=-3.3;sim.yaw=0}steeringCam=sim.yaw;q=1;resize();setCameraMode(0);render({brake:false});`,ctx,{timeout:15000});
   const chase=Buffer.from(rendered.data);
   const before=vm.runInContext('JSON.stringify([sim.x,sim.y,sim.yaw,sim.speed,career.wallet,career.stage])',ctx);
   vm.runInContext('setCameraMode(3);render({brake:false})',ctx,{timeout:15000});
   assert.equal(vm.runInContext('JSON.stringify([sim.x,sim.y,sim.yaw,sim.speed,career.wallet,career.stage])',ctx),before);
   assert(!chase.equals(Buffer.from(rendered.data)));assert(rendered.data.some(v=>v!==0));roadViews++;
 }
}
vm.runInContext("$('camera').onclick();if(cam!==0||!$('cameraBadge').hidden)throw Error('camera wrap')",ctx);
console.log('PASS driver road view, 12 seating profiles, 10 rendered landscape/portrait views, cinematic override and unchanged simulation',{roadViews});

const clouds=vm.runInContext(`(()=>{
 let count=0,wet=0,dry=0,drift=0;
 for(let i=0;i<96;i++)for(let j=0;j<20;j++){
   const a=i*Math.PI*2/96,z=.02+j*.05,x=Math.cos(a),y=Math.sin(a);
   const c=cloudMask(x,y,z,0,0,2),r=cloudMask(x,y,z,0,1,2),d=cloudMask(x,y,z,7,0,2);
   if(![c,r,d].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||r+1e-12<c)throw Error('invalid cloud field');
   if(Math.abs(c-cloudMask(x*3,y*3,z*3,0,0,2))>1e-10)throw Error('not directional');
   dry+=c;wet+=r;drift+=Math.abs(c-d);count++;
 }
 if(cloudMask(1,2,-.01,0,0,3)!==0||wet<dry*1.2||drift<20)throw Error('rain, drift or horizon fade');
 return {samples:count,dry,wet,drift};
})()`,ctx);assert.equal(clouds.samples,1920);
ctx.innerWidth=640;ctx.innerHeight=360;
vm.runInContext(`career.area=sim.area=2;career.vehicle=sim.vehicle=9;career.stage=0;career.timeMode=1;career.rain=false;career.ticks=0;panel=0;syncTraffic(career,true);const cloudPoint=courseAt(2,Roads[2].length*.18,-3);sim.x=cloudPoint.x;sim.y=cloudPoint.y;sim.yaw=steeringCam=cloudPoint.theta;setCameraMode(3);q=2;resize();render({brake:false});`,ctx);
const sunnySkies=Buffer.from(rendered.data);vm.runInContext('career.ticks=36000;render({brake:false})',ctx);const driftedSkies=Buffer.from(rendered.data);assert(!sunnySkies.equals(driftedSkies));
vm.runInContext('career.rain=true;render({brake:false})',ctx);assert(!driftedSkies.equals(Buffer.from(rendered.data)));console.log('PASS directional cloud coverage, rain density, drift and software sky pixels',clouds);
// Verify the actual road-trip buttons, destination choices, renderer and device save.
const lakeSmoke=vm.runInContext(`(()=>{
 depart(career,sim,2,0,false);career.timeMode=1;career.rain=false;career.visits=0;
 openPanel(3);$('poi').value='16';$('poi').onchange();
 const pos=globalPoint(career.area,sim);
 if(!$('tourStart').hidden||$('tourGPS').hidden)throw Error('district launch');
 $('tourGPS').onclick();
 if(panel||career.area!==2||career.tripGoal!==16||tripPath().length<5000||pos.x!==globalPoint(career.area,sim).x)throw Error('set GPS');
 openPanel(3);$('tourClear').onclick();if(career.tripGoal!==-1)throw Error('clear route');
 const loaded=new Set(),seen=new Set();
 let open=0;
 for(let id=0;id<12;id++){
   openPanel(3);$('poi').value=String(id);$('poi').onchange();
   if($('tourStart').hidden)throw Error('missing start button');
   $('tourStart').onclick();hud();careerHUD();
   const w=Waypoints[id],loc=localPoint(career.area,w);
   if(panel||career.tripGoal!==id||$('gpsRemain').hidden||$('goal').textContent!==w.name.toUpperCase())throw Error('road trip HUD '+id);
   const dist=hypot(sim.x-loc.x,sim.y-loc.y);
   if(dist<25||dist>85||!openRoad(career.area,sim.x,sim.y))throw Error('start lane '+id);
   islandScene(key=>loaded.add(key),sim.yaw);
   for(const key of ['StopShop'+w.brand,'StopSign'+w.brand,'Island'+w.h.id,'Fiesta'])if(!loaded.has(key))throw Error('missing geometry '+key);
   render(controls());seen.add(w.brand);open++;
   sim.x=loc.x;sim.y=loc.y;sim.speed=0;advance(career,sim,controls());hud();careerHUD();
   if(!$('distance').textContent.includes('+10'))throw Error('arrival receipt');
   loaded.clear();
 }
 saveCareer();career.visits=0;resumeCareer();if(career.visits!==4095)throw Error('saved visits');
 depart(career,sim,0,1,true);openPanel(3);$('tourStart').onclick();$('tourGPS').onclick();
 if(!career.stage||panel!==3||!$('tourStart').hidden||!$('tourGPS').hidden)throw Error('shift guard');
 return [seen.size,open,career.visits];
})()`,ctx);
assert.deepEqual([...lakeSmoke],[10,12,4095]);
console.log('PASS GPS, nearby start, all 12 storefronts, visit save and active shift guard');
