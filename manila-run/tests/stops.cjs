const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const environment={assert,console,document:{getElementById:()=>({})},addEventListener:()=>{}};
vm.runInNewContext(source.slice(0,source.indexOf('const models='))+`
const coast={gas:false,left:false,right:false,boost:false,brake:false,slide:false};
let tests=0;
for(let area=0;area<5;area++)for(const vehicle of [1,4,5,6,9,10,11])for(const rain of [false,true]){
 const state=createCareer(),d=new Drive();depart(state,d,area,vehicle,true);
 state.rain=rain;
 // 20 m/s through the pickup AND drop-off must never cause a fare, a forced stop or a brake.
 for(const st of [1,3]){
   state.stage=st;
   const dest=Stops[stopID(state)];d.y=dest.y;d.speed=20;
   for(let i=-45;i<=45;i++){
     d.x=dest.x+i;serviceStep(state,d);
     assert.equal(state.stage,st);assert.equal(d.speed,20);assert.equal(state.trips,0);
   }
   assert.equal(state.revenue,0);
 }
 const stop=Stops[stopID(state)];
 d.x=stop.x+13;d.y=stop.y;d.yaw=0;d.speed=0;
 serviceStep(state,d);assert.equal(state.stage,3);
 assert.equal(routeCue(roadRoute(area,d,stop),d,0).label,'TURN BACK');
 // Return to the ring and brake naturally with the real controller.
 d.x=stop.x+5.4;d.y=stop.y;d.speed=9;d.yaw=Math.PI;state.grace=800;
 for(let tick=0;tick<120&&state.stage===3;tick++){
   const before=d.speed;
   advance(state,d,{...coast,brake:true});
   assert(d.speed>=0&&before-d.speed<.27);
   if(d.speed>0)assert.equal(state.stage,3);
 }
 assert.equal(d.speed,0);assert.equal(state.stage,4);assert.equal(state.revenue,0);
 for(let j=0;j<143;j++)advance(state,d,coast);
 assert.equal(state.trips,0);
 advance(state,d,coast);assert.equal(state.trips,1);
 const balance=state.wallet;
 for(let j=0;j<100;j++)advance(state,d,coast);
 assert.equal(state.wallet,balance);assert.equal(state.trips,1);
 tests++;
}
console.log('PASS drive past pickup and drop-off, turn back, brake by hand, payout once at handoff',tests);
`,environment);
