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
 if(!clear(50,12.4)||clear(50,13.2)||!openRoad(4,0,-187.6)||openRoad(4,0,-185))throw Error('road boundary');
 const r=createCareer(),a=new Drive();a.x=50;a.y=12.4;a.yaw=Math.PI/2;a.speed=15;for(let i=0;i<20;i++)a.step(no,1/120);if(a.y>12.82)throw Error('wall escaped');
 const test= createCareer(), car=new Drive();car.next=1;car.armed=true;car.x=route[1].x-.5;car.y=route[1].y;car.yaw=0;car.speed=10;advance(test,car,no);if(car.next!==2||test.wallet<2)throw Error('checkpoint bonus');
 const ss=createCareer(),sd=new Drive();ss.vehicle=6;sd.x=0;sd.y=-200;sd.speed=18;ss.area=1;sd.x=0;sd.y=-200;
 for(let i=0;i<125;i++)advance(ss,sd,{...no,gas:true,slide:true});
 if(sd.stunt<.8||sd.stuntTicks<90)throw Error('stunt pose did not enter');
 advance(ss,sd,{...no,gas:true});if(ss.stunts!==1||ss.wallet!==3)throw Error('stunt payout '+ss.stunts+' '+ss.wallet);
 for(let i=0;i<70;i++)advance(ss,sd,{...no,gas:true,slide:true});if(ss.stunts!==1)throw Error('stunt cooldown');
 return {results,gutterY:d.y,wallY:a.y,checkpointCoins:test.wallet,stuntCoins:ss.wallet};};`,ctx);
console.log('PASS core',ctx.test());
// Parse actual render assets using original decoder, including generated meshes.
const a=code.indexOf('const models='),z=code.indexOf('const canvas=');vm.runInContext(code.slice(a,z)+`\n globalThis.checkModels=()=>Object.fromEntries(['Habal','Sidecar','TukTuk','Checkpoint','Pillion','RiderStunt1','RiderStunt2','RiderStunt3','RiderStunt4'].map(k=>{const b=unpackMesh(models[k]),h=new Uint32Array(b.buffer,0,3);if(h[0]!==0x314d524a||b.length!==12+20*h[1]+4*h[2])throw Error(k);return [k,[h[1],h[2]]]}))`,Object.assign(ctx,{atob}));console.log('PASS mesh integrity',ctx.checkModels());

// Validate actual local save code, including legacy nine-vehicle saves.
const storage=new Map();ctx.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};const legacy={wallet:55,owned:1,paint:0,pin:0,stat:[0,0,0,0,0,0],fleet:115,vehicle:1,levels:[1,0,2,0,0,0,0,0,0],damage:[0,2,0,3,0,0,0,0,0]};storage.set('manila-run.pista.v1',JSON.stringify(legacy));
const a2=code.indexOf('const career=createCareer()'),z2=code.indexOf('resumeCareer();',a2);vm.runInContext('const sim=new Drive();'+code.slice(a2,z2)+`\nresumeCareer();globalThis.saved=()=>[career.wallet,career.vehicle,career.levels[2],career.damage[3],career.levels.length,(career.fleet>>9)&7];globalThis.write=()=>{career.stunts=4;career.vehicle=10;saveCareer();}`,ctx);assert.deepStrictEqual(Array.from(ctx.saved()),[55,1,2,3,12,7]);ctx.write();const saved=JSON.parse(storage.get('manila-run.pista.v1'));assert.equal(saved.stunts,4);assert.equal(saved.vehicle,10);assert.equal(saved.levels.length,12);console.log('PASS old save migration and new save round trip');
