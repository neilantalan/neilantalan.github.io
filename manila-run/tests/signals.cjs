const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const ctx={console,document:{getElementById:()=>({})},addEventListener:()=>{}};vm.createContext(ctx);
const result=vm.runInContext(code.slice(0,code.indexOf('const models='))+ `
(function(){
 let phases=0,poles=0;const stops=[];
 for(const signal of CitySignals){
   for(let ticks=0;ticks<28*120;ticks+=7){const h=signalPhase(signal,true,ticks),v=signalPhase(signal,false,ticks);if(h!=='Red'&&v!=='Red')throw Error('conflicting traffic flows');phases++;}
   for(let h=0;h<4;h++){const yaw=h*Turn,x=signal.x+13.95*(Math.cos(yaw)+Math.sin(yaw)),y=signal.y+13.95*(Math.sin(yaw)-Math.cos(yaw));if(openRoad(0,x,y))throw Error('mast in driving envelope');poles++;}
 }
 const signal=CitySignals.find(s=>s.x===0&&s.y===0),start=14*120-signal.offset;
 for(const rain of [false,true]){
  for(const direction of [1,-1]){
   const a={x:direction*-42,y:direction*-3.3,yaw:direction===1?0:Math.PI,speed:rain?9:12},cruise=a.speed,kind=2;
   let closest=100,braked=false,resumed=false;
   for(let t=0;t<24*120;t+=4){
    const target=signalTarget(a,kind,cruise,start+t,rain),before=a.speed;
    a.speed=approach(a.speed,target,(a.speed>target?(rain?4.8:6.8):2.8)/30);
    a.x+=direction*(before+a.speed)/60;
    if(t<13*120){closest=Math.min(closest,-direction*a.x);if(a.speed<.2)braked=true;}
    if(t>15*120&&a.speed>cruise*.8)resumed=true;
   }
   if(!braked||closest<17.8||!resumed)throw Error(JSON.stringify({rain,direction,closest,braked,resumed}));
   stops.push({rain,direction,closest});
  }
 }
 const entered={x:-10,y:-3.3,yaw:0,speed:7};if(signalTarget(entered,2,10,start,false)!==10)throw Error('vehicle already in intersection must clear it');
 const amber=11*120-signal.offset;if(signalTarget({...entered,x:-20,speed:16},2,16,amber,false)!==16)throw Error('late yellow should clear');
 if(upcomingSignal(0,-230,0,0))throw Error('Bay Run affected by city signals');
 return {intersections:CitySignals.length,phases,poles,stops};
})()`,ctx);
assert.equal(result.intersections,35);console.log('PASS crossing phase isolation, dry/wet stops and restart, clear entry and mast clearance',result);
