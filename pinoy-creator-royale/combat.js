// Bardagulan Royale engine 0.13.1 — shared rules for both local and private matches.
'use strict';
const ArcadeCombat=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hypot=Math.hypot;
// The roster uses permanent keys so the last pick survives later additions.
// Crew, role, clothes and special technique belong to each individual fighter.
const CREWS=['Team Payaman','The Kooltos','Pencilbox Comedy','Capinpin Family','Kolokoys TV','Solo Stars','Bonus Stars'];
// Original playful lines performed by fictional fighters. These are not real quotes.
const banat={
 velo:'Mic check, bagsak ka!',buro:'Pambungad pa lang ’yan!',dudut:'Bilis! May lakad pa ako!',
 rich:'Cut! Ulit tayo!',issa:'Sipa muna bago selfie!',beth:'Umuwi ka na, anak!',
 jay:'Sarado na, boss!',jas:'Bulaklak lang katapat mo!',laj:'Uy, may mas nakakatawa pa!',
 bill:'Ang bagal ng replay mo!',doc:'Kasaysayan ka na!',kev:'Dito ka lang sa kanto!',
 kiko:'Kuha ulit! Mali ang suntok!',aya:'I-cut ko na talo mo?',barya:'Kulang pa sa puhunan!',jet:'Ilaw lang ang tumama!',nina:'Nasa tono ka ba?',pao:'Pati suntok mo, malabo!',
 punch:'Biro ba ’yang banat mo?',luz:'Bakit ako ang nahihiya?',ben:'Talo ka na, improv pa!',bim:'Naka-mute ba suntok mo?',suki:'Ulit? Wala pang tumawa!',riff:'Wala ka sa beat, pare!',
 sketch:'Talo ka sa script!',bea:'Acting lang ’yang tapang!',ding:'Props ba ’yang kamao?',lino:'Spoiler! Talo ka!',pia:'Bagay sa ’yo ang talo!',cue:'Teka, wala ka pang cue!',
 scout:'Naliligaw ka na ba?',mina:'Hanggang diyan ka lang?',nico:'Anod ka sa banat ko!',
 meme:'Pang-replay ’yang sablay!',tala:'Challenge mo, tumama!',tobi:'Prank ba ’yang suntok?',gulo:'Ay! Akala ko tutorial!',
 iron:'Warm-up pa lang ’to!',chef:'Hilaw pa ang galaw mo!',pixel:'Lag ba o talagang ganyan?',
 tanso:'Kahit libre, lugi ako!',vera:'Mas mabigat pa bag ko!',diva:'Hanggang backup ka lang!',alab:'Ihaw ka na, boss!'
};
const TECH={
 rush:['Rush','Closes the gap',.25,2.26,25,.35,.63,.55],
 drive:['Power','Heavy knockback',.36,2.08,32,.41,1.02,.08],
 lift:['Uppercut','Launches on hit',.31,2.2,28,.58,.38,.16],
 sweep:['Sweep','Long kick reach',.34,2.87,24,.44,.67,0],
 counter:['Quick draw','Fast startup',.17,2.25,24,.32,.40,.10],
 burst:['Burst','Wide two-hand strike',.32,2.60,27,.42,.68,.10]
};
const records=[
 // Each member gets a distinct slot, look, and move that both sides can use.
 // key, alias, crew, creator role, jersey, HP, strength, stride, move, technique, hair, costume, palette, build, height, accessory
 ['kiko','Kong TKO',0,'Vlog captain','f05b34',105,1.02,4.2,'Take Two','rush','swoop','varsity',0,1.06,1.02,'cans'],
 ['aya','Vee Cuttez',0,'Video editor','12b5aa',93,.95,4.95,'Jump Cut','counter','tail','track',1,.90,1,'specs'],
 ['barya','Boss Ka-Ching',0,'Producer','edb13c',115,1.14,3.35,'Payday Smash','drive','slick','vest',2,1.13,1.02,'beard'],
 ['jet','Junnie Boom',0,'Lighting lead','6264ec',96,.97,4.65,'Flash Frame','lift','rows','sport',3,.98,1.08,'shades'],
 ['nina','Vien Ikot',0,'Dance host','e94384',98,1,4.58,'Loop Step','sweep','buns','hood',4,.94,.96,'hoops'],
 ['pao','Yow Zoom',0,'Cameraman','3596d9',107,1.03,3.99,'Wide Shot','burst','cap','utility',5,1.05,1,'cam'],
 ['punch','GB Labanador',1,'Stand-up host','292536',100,1,3.9,'Mic Drop','drive','widow','comic',0,1.04,1,'goatee'],
 ['luz','Jams Karaan',1,'Roast comic','494962',95,.97,4.69,'Clapback','counter','shave','comic',2,1.08,1,'goatee'],
 ['ben','Nonong Banat',1,'Improv comic','427197',109,1.05,3.74,'Crowd Work','burst','flatcap','denim',0,1.2,0.98,'sun'],
 ['bim','Ryan Rhymes',1,'Podcast host','2e2637',96,.97,4.52,'Last Laugh','lift','waves','rock',1,1.02,1.03,'shades'],
 ['suki','Muman Reps',1,'Touring comic','1c2239',102,.99,4.39,'Encore','sweep','shave','neon',0,1.08,1.07,'trim'],
 ['sketch','Pat Trick',2,'Sketch director','27c4bd',95,.94,4.8,'Plot Twist','counter','beret','jacket',1,.9,.98,'moustache'],
 ['bea','Cha-Rush',2,'Character actor','ed6261',97,.99,4.68,'Quick Change','rush','bob','hood',4,.95,.98,'bow'],
 ['ding','JP Agyera',2,'Prop maker','f09d34',114,1.09,3.64,'Set Break','drive','curls','utility',3,1.13,1,'goggles'],
 ['lino','Dyn Altira',2,'Scriptwriter','658bff',101,1.01,4.2,'Reversal','lift','tail','vest',5,.95,1.01,'specs'],
 ['scout','Ser Geymwin',3,'Hike guide','78ba44',105,.98,4.2,'Trailblazer','sweep','bucket','camp',3,1.01,1.05,'scarf'],
 ['mina','Kap Kickzy',3,'Climbing host','ec6748',94,.97,4.73,'Summit Lift','lift','swoop','sport',0,1.04,1.03,'goggles'],
 ['nico','Chief All-In',3,'River guide','26b4d4',111,1.08,3.62,'High Tide','burst','waves','utility',1,1.13,.98,'beard'],
 ['meme','Malupiston',4,'Meme host','af6ceb',97,1.02,4.5,'Viral Storm','burst','quiff','hood',4,.92,.99,'shades'],
 ['tala','Happy Frenzy',4,'Challenge host','ec4482',99,.99,4.58,'Bilis Blitz','rush','curls','varsity',5,1.01,.97,'mic'],
 ['tobi','Awutch',4,'Prank editor','f7b02b',103,1.02,4.25,'Double Take','counter','cap','track',2,1.02,1.03,'scarf'],
 ['iron','Wil Dashoflex',5,'Fitness coach','ec405d',120,1.2,3.25,'Final Rep','drive','fade','sport',3,1.22,1.09,'band'],
 ['chef','Erwan Heatsup',5,'Food vlogger','ec9132',108,1.05,3.8,'Sizzle Strike','lift','toque','apron',2,1.12,.97,'moustache'],
 ['pixel','Lagodia',5,'Game streamer','4578ec',92,.93,5,'Lag Breaker','rush','rows','tech',1,.89,1.04,'visor'],
 ['tanso','Boss Tuyo',6,'Rare coin dealer','0ba994',103,1.01,4.35,'Huling Tawad','counter','topper','dealer',6,1.01,1.0,'monocle'],
 ['vera','Rendong Bakal',6,'Powerlifter','3878ea',117,1.12,3.52,'Buhat Bagyo','lift','fade','power',7,1.18,1.06,'wraps'],
 ['diva','Kween Yaslam',6,'Pop performer','bb46db',94,.98,4.76,'Birit Boom','burst','comet','stage',8,.94,1.02,'halo'],
 ['alab','Ninong Fry',6,'Grill master','eb4a29',100,1.03,4.15,'Sili Spin','sweep','flame','grill',9,1.03,1.03,'knot'],
 ['riff','Rojer Naldo',1,'Musical comic','302938',99,.98,4.59,'Sound Check','rush','bald','tee',2,0.99,1.04,'plain'],
 ['pia','Donna Kadyak',2,'Costume artist','e04991',95,.98,4.7,'Wig Flip','sweep','comet','vest',4,.93,1,'bow'],
 ['cue','Jarvin Pasok',2,'Stage manager','169578',103,1.01,4.1,'Cut to Black','burst','cap','track',3,1.06,1.04,'cans'],
 ['gulo','Don Armores',4,'Stunt comic','ef6951',110,1.09,3.68,'Fake Out','drive','bucket','varsity',1,1.09,.99,'goggles'],
 ['jay','Jomar Yay',1,'Club bouncer','374247',114,1.12,3.53,'Last Call','drive','shave','tee',0,1.21,1.03,'plain'],
 ['jas','Jaspar Rayes',1,'Warm-up act','f36b17',101,1.04,4.48,'Floral Fist','rush','fringe','polo',2,1.04,1.01,'sleeve'],
 ['laj','Kuya Laugh',1,'Fiesta clown','9b9394',104,1.02,4.02,'Perya Pop','burst','flatcap','bib',2,1.13,.98,'specs'],
 ['bill','Bill Bilis',1,'Show producer','99bfe9',95,.97,4.88,'Bilis Balik','counter','part','barong',0,1,1.06,'plain'],
 ['doc','Dok Siyaw',1,'History buff','f7e0b5',111,1.07,3.86,'Balik-Tanaw','lift','part','barong',1,1.12,1.01,'specs'],
 ['kev','Kev In',1,'Street comic','252238',98,.98,4.46,'Kanto Sweep','sweep','bucket','polo',1,1.01,1.03,'sun'],
 ['velo','Pat Veloz',0,'Live emcee','16beb2',96,.98,4.66,'Mic Check Wave','burst','tail','varsity',1,.95,1,'hoops'],
 ['buro','Buro Smash',0,'Food host','285be2',114,1.1,3.64,'Salo Slam','drive','curls','varsity',0,1.16,1.01,'beard'],
 ['dudut','Dudut Lakas',0,'Beat maker','ee4242',99,1,4.51,'Beat Blitz','rush','swoop','track',3,1,1,'cans'],
 ['rich','Richie Tansan',2,'Sketch director','ed5b31',102,1.02,4.2,'Final Cut','counter','part','track',0,1,1,'specs'],
 ['issa','Issa Sipa',2,'Dance comic','f5b817',95,.98,4.7,'Ikot Sipa','sweep','bob','jacket',1,.94,.99,'hoops'],
 ['beth','Mommy Betay',3,'Family host','b62344',108,1.05,3.95,'Aruga Lift','lift','bun','barong',0,1.05,.98,'hoops']
];
const palettes=[
 ['#d78c57','#261e2c','#273353','#ffdc6a'],['#bd744a','#171d2a','#34485a','#fff5d9'],
 ['#efac73','#562e2a','#3b3651','#ffeaad'],['#a65f41','#181b26','#27344a','#ffd78c'],
 ['#eaa070','#4a2454','#332947','#fff2c6'],['#c77c58','#322535','#293550','#7cebdc'],
 ['#b36c42','#252139','#2b2456','#ffce4a'],['#985337','#171b29','#152645','#5ce8ff'],
 ['#d68c5b','#3cecd6','#302363','#ffe15a'],['#edaa70','#58221f','#332738','#ffc340']
];
const women=new Set(['aya','nina','bea','lino','pixel','diva','pia','velo','issa','beth']);
const FIGHTERS=records.map(([key,name,group,role,col,hp,power,speed,special,tech],id)=>{
 const [style,tip,impact,reach,damage,stun,push,dash]=TECH[tech];
 return {id,key,name,gender:women.has(key)?"woman":"man",newcomer:id>=38,banat:banat[key],group,crew:CREWS[group],role,color:'#'+col,hp,power,speed,special,tech,style,tip,
   finisher:{duration:impact+.43,impact,reach,damage,stun,push,dash,gain:0}};
});
// Each spotlight technique changes timing, reach or displacement as well as the pose.
const variations={
 tanso:{impact:.145,reach:2.12,damage:23,stun:.37,push:.25,dash:.16},
 vera:{impact:.36,reach:2.09,damage:29,stun:.59,push:.53,dash:.07},
 diva:{impact:.32,reach:2.88,damage:25,stun:.37,push:.88,dash:0},
 alab:{impact:.285,reach:2.65,damage:25,stun:.40,push:.61,dash:.14},
 riff:{impact:.22,reach:2.16,damage:24,stun:.34,push:.46,dash:.73},
 pia:{impact:.29,reach:2.73,damage:24,stun:.4,push:.49,dash:.09},
 cue:{impact:.30,reach:2.50,damage:27,stun:.43,push:.64,dash:.13},
 gulo:{impact:.33,reach:2.02,damage:30,stun:.39,push:.96,dash:.10}
};
for(const f of FIGHTERS){
 const v=variations[f.key];
 if(v)Object.assign(f.finisher,v,{duration:v.impact+.43});
}
const STYLES=records.map(row=>{
 const [hairdo,fit,palette,build,tall,gear]=row.slice(10);
 const [skin,hair,pants,accent]=palettes[palette];
 return {hairdo,fit,build,tall,gear,skin,hair:row[0]==="beth"?"#555059":hair,pants,accent};
});

// Side-view simulation. Direction samples use a number pad seen from the player.
// The vertical axis (-1 up, +1 down) never changes the depth of a fighter.
// Named closers. The first two beats are authored per fighter. The last is
// a new full-body clip based on the fighter's style, shared by every costume.
const closers={
 kiko:['Walang Cut','jab','kick'],
 aya:['Splice Queen','sweep','jab'],
 barya:['Tubong Panalo','heavy','lowjab'],
 jet:['Ilaw ng Maynila','jab','spin'],
 nina:['Huling Sayaw','spin','kick'],
 pao:['Panorama','lowjab','spin'],
 punch:['One Last Bit','jab','heavy'],
 luz:['Bawi sa Banat','jab','kick'],
 ben:['Tawanan sa Likod','kick','jab'],
 bim:['Huling Tugma','spin','jab'],
 suki:['Standing Ovation','jab','sweep'],
 sketch:['Eksena Finale','lowjab','kick'],
 bea:['Bilis Bihis','kick','lowjab'],
 ding:['Wasak ang Set','spin','heavy'],
 lino:['Baligtad ang Mundo','sweep','heavy'],
 scout:['Tuktok ng Bundok','kick','spin'],
 mina:['Langit ang Dulo','lowjab','kick'],
 nico:['Daluyong','heavy','jab'],
 meme:['Bagyong Banat','jab','spin'],
 tala:['Todo Birada','spin','jab'],
 tobi:['Replay Mo Ito','kick','spin'],
 iron:['Bakal na Kamao','lowjab','heavy'],
 chef:['Liyab ng Kusina','kick','heavy'],
 pixel:['Frame Perfect','lowjab','spin'],
 tanso:['Sold na Sold','heavy','jab'],
 vera:['Buhat sa Ulap','heavy','kick'],
 diva:['Huling Nota','spin','kick'],
 alab:['Apoy ng Sili','heavy','spin'],
 riff:['Bass Drop','heavy','kick'],
 pia:['Padyak sa Entablado','sweep','kick'],
 cue:['Wakas sa Dilim','jab','heavy'],
 gulo:['Kalye Chaos','kick','jab'],
 jay:['Bagsak ang Ilaw','heavy','spin'],
 jas:['Ulan ng Rosas','sweep','jab'],
 laj:['Peryang Kumukulog','sweep','heavy'],
 bill:['Isang Kisap','spin','lowjab'],
 doc:['Hatol ng Panahon','jab','heavy'],
 kev:['Hari ng Kanto','lowjab','heavy'],
 velo:['Boses ng Bayan','kick','lowjab'],
 buro:['Bigat ng Handa','kick','spin'],
 dudut:['Huling Kumpas','jab','heavy'],
 rich:['Director’s Cut','jab','spin'],
 issa:['Sipa ng Araw','spin','jab'],
 beth:['Lakas ng Tahanan','heavy','jab']
};
for(const f of FIGHTERS){
 const [title,open,link]=closers[f.key];
 f.finale={title,clips:[open,link,'ko_'+f.tech]}
}
const canFinish=(a,b)=>!!b&&a.meter>=100&&b.hp>0&&b.hp<=b.data.hp*.25;
const parries=(a,t,m)=>t.move==='counter'&&t.elapsed>=.033&&t.elapsed<=.30&&
 !m.low&&!m.air&&(a.x-t.x)*t.face>=-.08;
const beats={grab:[.51],counter:[.24],finish:[.62,1.08,1.74]};
const lengths={grab:.67,counter:.46,finish:2.57};
const MOVES={
 grab:   {damage:16,reach:1.48,impact:.16,duration:.62,stun:.33,gain:16},
 counter:{damage:21,reach:0,impact:.30,duration:.76,stun:.18,gain:22},
 finish: {reach:2.18,impact:.31,duration:.87,dash:.42,gain:0},
 jab:    {damage:8, reach:1.70,impact:.10,duration:.29,stun:.25,gain:13,push:.17,high:true},
 kick:   {damage:14,reach:2.14,impact:.19,duration:.46,stun:.28,gain:18,push:.40},
 heavy:  {damage:19,reach:1.98,impact:.30,duration:.60,stun:.32,gain:22,push:.62},
 lowjab: {damage:6, reach:1.50,impact:.11,duration:.30,stun:.17,gain:11,push:.17,low:true},
 sweep:  {damage:12,reach:2.12,impact:.21,duration:.53,stun:.38,gain:15,push:.51,low:true},
 airjab: {damage:9, reach:1.75,impact:.08,duration:.32,stun:.19,gain:14,push:.2,air:true},
 airkick:{damage:15,reach:2.00,impact:.11,duration:.45,stun:.27,gain:16,push:.40,air:true},
 burst:  {damage:15,reach:6.8, impact:.23,duration:.67,stun:.28,gain:14,push:.52,title:'KIDLAT'},
 rising: {damage:21,reach:1.97,impact:.16,duration:.71,stun:.46,gain:20,push:.57,dash:.35,title:'SIKLAB'},
 spin:   {damage:18,reach:2.34,impact:.26,duration:.67,stun:.30,gain:17,push:.7,dash:1.25,title:'IPOIPO'},
 ender:  {damage:16,reach:2.22,impact:.16,duration:.56,stun:.35,gain:20,push:1.0,dash:.52,title:'TATLONG TAMA'},
 trash:  {duration:.84,impact:.44,reach:4.8,cooldown:10,gain:20,drain:10},
 special:{damage:28,reach:2.65,duration:.8,impact:.32,stun:.48,gain:0}
};
const direction=(x,z)=>5+x-3*z;
const relative=(n,dir)=>dir>0?n:n+[0,2,0,-2,2,0,-2,2,0,-2][n];
const params=a=>a.move==='special'?a.data.finisher:MOVES[a.move];
const buttons=['grab','counter','jab','kick','heavy','trash','special'];
const ATTACK_BUFFER=.235, JUMP_BUFFER=.12;
function sample(a,n){
 if(a.lastDir===n)return;
 const wasUp=a.lastDir>6;
 a.lastDir=n;
 if(n>6&&!wasUp)a.jump={dir:n-8,life:JUMP_BUFFER};
 else if(n>6&&a.jump)a.jump.dir=n-8;
 if(n===5)return;
 a.motion.push({n,life:.56});if(a.motion.length>7)a.motion.shift()
}
function decide(a,button,low){
 if(a.y>0)return button==='kick'?'airkick':button==='jab'||button==='heavy'?'airjab':null;
 const seq=a.motion.map(v=>relative(v.n,a.face)).join('');
 if(button==='heavy'&&/6[32]*23(6)?$/.test(seq))return 'rising';
 if(button==='jab'&&/2(3)?6$/.test(seq))return 'burst';
 if(button==='kick'&&/2(1)?4$/.test(seq))return 'spin';
 if(low&&button==='kick')return 'sweep';
 if(low&&button==='jab')return 'lowjab';
 if(button==='special'&&a.meter<100||button==='trash'&&a.trashCD>0)return null;
 return button
}
function createActor(data,id,x){
 return {id,data,x,z:0,y:0,vx:0,vy:0,face:id===0?1:-1,crouch:false,lastDir:5,motion:[],buffer:null,jump:null,
  hp:data.hp,meter:0,trashCD:0,move:null,elapsed:0,hit:false,landed:false,stun:0,block:false,combo:0,
  comboTime:0,duo:0,jabs:0,walk:0,flash:0,moveLabel:'',labelTime:0};
}
class Combat {
 reset(entries,positions){
  this.actors=entries.map((data,id)=>createActor(data,id,positions[id][0]));
  this.time=60;this.done=false;this.sequence=null;this.lastFinish=null;this.events=[];this.bolts=[]
 }
 target(a){let t=null,d=Infinity;for(const b of this.actors)if(b!==a&&b.hp>0&&Math.abs(b.x-a.x)<d){t=b;d=Math.abs(b.x-a.x)}return t}
 tickActor(a,cmd,dt){
  if(!a.hp)return;
  const t=this.target(a),x=cmd.x||0,z=cmd.z||0;
  if(t&&!a.move&&Math.abs(t.x-a.x)>.025)a.face=Math.sign(t.x-a.x);
  a.walk=0;
  for(const k of ['stun','flash','comboTime','trashCD','duo','labelTime'])a[k]=Math.max(0,a[k]-dt);
  if(!a.comboTime){a.combo=0;a.jabs=0}
  for(const v of a.motion)v.life-=dt;
  while(a.motion[0]?.life<=0)a.motion.shift();
  if(a.jump&&(a.jump.life-=dt)<=0)a.jump=null;
  for(const n of cmd.path||[])sample(a,n);
  sample(a,direction(x,z));
  if(a.buffer&&(a.buffer.life-=dt)<=0)a.buffer=null;
  if(a.y>0||a.vy){
   a.vy-=19.6*dt;a.y=Math.max(0,a.y+a.vy*dt);a.x+=a.vx*dt;
   if(!a.y){a.vy=a.vx=0;if(params(a)?.air)a.move=null}
  }
  a.block=false;
  if(a.stun||cmd.block||z>0)a.jump=null;
  if(a.stun){a.crouch=false;a.buffer=null;return}
  if(!a.move&&!a.y&&a.jump){
   a.vy=7.5;a.vx=a.jump.dir*a.data.speed*1.16;a.y=.045;a.motion=[];a.duo=a.jabs=0;
   a.jump=a.buffer=null
  }
  a.crouch=!a.y&&(a.move?!!params(a)?.low:z>0);
  if(buttons.includes(cmd.attack)){
   const move=decide(a,cmd.attack,z>0);
   if(move){a.buffer={move,life:ATTACK_BUFFER};if(MOVES[move]?.title)a.motion=[]}
  }
  // Resolve a buffered kick when it can start. The second jab may still be
  // winding up at the moment the button is pressed.
  let follow=a.buffer?.move==='kick'&&a.duo>0?'ender':a.buffer?.move;
  if(follow==='special'){
   if(a.meter<100){a.buffer=null;follow=null}
   else if(canFinish(a,t))follow='finish'
  }
  const cancel=a.landed&&a.move==='jab'&&a.elapsed>=.14&&['jab','kick','heavy','ender','burst','spin','rising'].includes(follow);
  if(follow&&(!a.move||cancel)&&!cmd.block&&!!a.y===!!MOVES[follow].air){
   a.move=follow;a.elapsed=0;a.hit=false;a.landed=false;a.jump=a.buffer=null;a.crouch=!!params(a).low;
   if(follow==='trash')a.trashCD=MOVES.trash.cooldown;
   if(follow==='special'||follow==='finish')a.meter=0;
   if(follow==='grab'||follow==='counter'||follow==='finish'){
    a.moveLabel=follow==='grab'?'GRAB':follow==='counter'?'COUNTER':'PANGWAKAS';a.labelTime=params(a).duration
   }
   if(follow!=='jab'){a.duo=0;a.jabs=0}
   if(params(a).title){a.moveLabel=params(a).title;a.labelTime=.95}
  }
  if(!a.move&&!a.y){
   a.block=!!cmd.block||x===-a.face&&!!t&&((!!t.move&&!['trash','grab','counter'].includes(t.move))||this.bolts.some(b=>b.owner!==a.id));
   if(!a.crouch&&!a.block){a.x+=x*a.data.speed*dt;a.walk=x*a.face}
  }
  if(!a.move)return;
  const m=params(a);
  if(m.dash&&a.elapsed<m.impact&&t&&Math.abs(t.x-a.x)>1.04)a.x+=a.face*m.dash*Math.min(dt,m.impact-a.elapsed)/m.impact;
  a.elapsed+=dt;
  if(a.move==='rising'&&!a.hit&&a.elapsed>=m.impact){a.vy=5.25;a.y=.05;a.vx=a.face*.74}
 }
 // A lock is deterministic and server-owned. Neither side can act or tag
 // during the paired animation. Stage bounds also apply at corners.
 pair(a,t,kind){
  const dir=Math.sign(t.x-a.x)||a.face;
  const center=clamp((a.x+t.x)/2,-5.05,5.05);
  this.sequence={kind,owner:a.id,target:t.id,dir,center,elapsed:0,beat:0,
   duration:lengths[kind],hp:t.hp,fromA:a.x,fromB:t.x};
  this.bolts=[];
  if(t.move==='trash'&&!t.hit)this.events.push({attacker:t.id,target:a.id,damage:0,move:'trash',interrupted:true});
  for(const q of [a,t]){
   Object.assign(q,{move:null,buffer:null,jump:null,motion:[],walk:0,block:false,crouch:false,
    labelTime:0,stun:0,hit:false,landed:false,jabs:0,duo:0,vy:0,vx:0,y:0});
  }
  t.combo=t.comboTime=0;a.face=dir;t.face=-dir;
  if(kind==='finish'){
   a.combo=a.comboTime=0;
   this.events.push({attacker:a.id,target:t.id,move:'finish',cue:'intro'})
  }
 }
 sequenceStep(dt){
  const s=this.sequence,a=this.actors[s.owner],b=this.actors[s.target];
  const {kind,dir,center}=s;
  const time=s.elapsed=Math.min(s.duration,s.elapsed+dt),marks=beats[kind];
  const curve=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
  const approach=curve(time/.15);
  let ax=-.54,bx=.54;
  if(kind==='grab'){
   // Pull into the grip, pivot over the hip, land on the other side.
   const u=clamp((time-.095)/.415,0,1);
   ax+=.93*curve(u);bx-=1.49*curve(u);
   const bounce=clamp((time-.51)/.16,0,1);
   b.y=1.02*4*u*(1-u)+.105*4*bounce*(1-bounce);
  }else if(kind==='counter'){
   ax=-.53-.13*Math.sin(Math.PI*clamp(time/.22,0,1));
   bx=.55+.77*curve((time-.24)/.18);
  }else{
   const launch=clamp((time-1.74)/.54,0,1);
   const recoil=(x,d)=>Math.sin(clamp((time-x)/d,0,1)*Math.PI);
   ax=-.67+.17*recoil(.38,.49)+.21*recoil(.85,.45)+.32*curve((time-1.45)/.29);
   bx=.56+.22*recoil(.62,.39)+.31*recoil(1.08,.5)+.86*curve(launch);
   const bounce=clamp((time-2.28)/.20,0,1);
   b.y=4*launch*(1-launch)*(a.data.tech==='lift'?1.21:a.data.tech==='sweep'?.39:.78)+.085*4*bounce*(1-bounce);
   if(!s.landed&&time>=2.28){
    s.landed=true;
    this.events.push({attacker:a.id,target:b.id,move:kind,cue:'land',contact:center+bx*dir})
   }
  }
  a.x=s.fromA+(center+ax*dir-s.fromA)*approach;
  b.x=s.fromB+(center+bx*dir-s.fromB)*approach;
  for(const q of [a,b]){
   q.flash=Math.max(0,q.flash-dt);
   q.trashCD=Math.max(0,q.trashCD-dt)
  }
  while(s.beat<marks.length&&time>=marks[s.beat]){
   const beat=++s.beat,fin=kind==='finish',m=MOVES[kind];
   const damage=Math.min(b.hp,fin?(beat===3?b.hp:s.hp*(beat===1?.18:.24)):m.damage*a.data.power);
   b.hp=Math.max(0,b.hp-damage);b.flash=.12;
   a.combo++;a.comboTime=1.12;a.landed=true;
   a.meter=Math.min(100,a.meter+m.gain);b.meter=Math.min(100,b.meter+7);
   this.events.push({attacker:a.id,target:b.id,move:kind,beat,block:false,damage,side:kind==='grab'?-dir:dir,
    contact:b.x+(kind==='grab'?.14:-.21)*dir,height:kind==='grab'?.33:
     fin&&['lowjab','sweep','ko_sweep'].includes(a.data.finale.clips[beat-1])?.67:1.35})
  }
  if(time<s.duration)return;
  this.sequence=null;
  b.y=0;b.stun=kind==='grab'?.33:.18;
  if(kind==='finish'){b.fall=1;this.lastFinish=a.data.finale.title}
  a.face=Math.sign(b.x-a.x)||dir;b.face=-a.face;
  this.done=this.time<=0||this.actors.filter(q=>q.hp>0).length<=1
 }
 strike(a,t,move,m,projectile=false){
  if(!projectile&&parries(a,t,m)){this.pair(t,a,'counter');return}
  const blocked=t.block&&move!=='special'&&(!m.low||t.crouch)&&(!m.air||!t.crouch);
  const damage=m.damage*a.data.power*(blocked?.20:1);
  t.hp=Math.max(0,t.hp-damage);t.flash=.14;t.stun=blocked?.09:m.stun;
  if(!blocked){
   if(t.move==='trash'&&!t.hit)this.events.push({attacker:t.id,target:a.id,damage:0,move:'trash',interrupted:true});
   t.move=null;t.jump=t.buffer=null;t.duo=t.jabs=0;t.motion=[];
   a.combo++;a.comboTime=1.12;
   if(!projectile)a.landed=true;
   if(move==='jab'){a.jabs++;if(a.jabs>=2)a.duo=.56}
   if(move==='rising'||move==='special'&&a.data.tech==='lift'){
    t.vy=6.25;t.y=Math.max(.04,t.y);t.vx=1.2*a.face
   }
  }
  const side=Math.sign(t.x-a.x)||a.face,contact=t.x-side*.22;
  t.x+=side*(blocked?.1:m.push||.44);
  a.meter=Math.min(100,a.meter+m.gain);t.meter=Math.min(100,t.meter+7);
  this.events.push({attacker:a.id,target:t.id,damage,block:blocked,move,side,contact,height:t.y+(m.low?.51:m.air?1.76:['kick','ender','spin'].includes(move)?1.05:1.39)})
 }
 impact(a){
  if(this.sequence||!a.move||a.hp<=0)return;
  const m=params(a),t=this.target(a),move=a.move;
  if(!a.hit&&a.elapsed>=m.impact){
   a.hit=true;
   if(!t)return;
   const dx=t.x-a.x,near=Math.abs(dx)<=m.reach&&dx*a.face>=-.08;
   if(move==='counter'){
    a.moveLabel='OPEN';a.labelTime=m.duration-m.impact
   }else if(move==='grab'){
    if(near&&!t.y&&!t.stun){
     if(t.move==='grab'&&!t.hit){
      for(const q of [a,t]){
       q.move=null;q.stun=.19;q.x-=q.face*.31;q.buffer=null;
       q.moveLabel='BREAK';q.labelTime=.58
      }
      this.events.push({attacker:a.id,target:t.id,move,damage:0,cue:'break'})
     }else this.pair(a,t,move)
    }else{a.moveLabel='MISS';a.labelTime=.4}
   }else if(move==='finish'){
    if(near&&!t.y){
     if(parries(a,t,m))this.pair(t,a,'counter');
     else this.pair(a,t,move)
    }else{a.moveLabel='MISS';a.labelTime=.54}
   }else if(move==='burst'){
    this.bolts.push({owner:a.id,x:a.x+a.face*.68,v:a.face*7.6,life:.92,color:a.data.color})
   }else if(move==='trash'){
    const block=near&&t.block;
    const gain=near&&!block?Math.min(m.gain,100-a.meter):0,drain=near&&!block?Math.min(m.drain,t.meter):0;
    a.meter+=gain;t.meter-=drain;
    this.events.push({attacker:a.id,target:t.id,damage:0,move,block,miss:!near,gain,drain})
   }else if(near&&!(m.high&&t.crouch)&&
    (move==='rising'||m.low&&t.y<.35||!m.low&&t.y<=(m.high?1.22:1.0)+a.y)&&
    (!m.air||a.y-t.y<=(t.crouch?.99:1.6))){
     this.strike(a,t,move,m)
   }
   if(move==='jab'&&!a.landed)a.duo=a.jabs=0;
  }
  if(a.elapsed>=m.duration)a.move=null
 }
 step(dt,inputs){
  this.events=[];if(this.done)return;
  if(this.sequence){this.sequenceStep(dt);return}
  this.time=Math.max(0,this.time-dt);
  for(const a of this.actors)this.tickActor(a,inputs[a.id]||{},dt);
  // Simultaneous strike and grab: a strike stuffs the reach on either side.
  for(const a of this.actors)if(a.move!=='grab')this.impact(a);
  for(const a of this.actors)if(a.move==='grab')this.impact(a);
  if(this.sequence)return;
  for(const b of this.bolts){
   b.x+=b.v*dt;b.life-=dt;
   const a=this.actors[b.owner],t=this.target(a);
   if(t&&Math.abs(t.x-b.x)<.54&&t.y<1.23){
    this.strike(a,t,'burst',MOVES.burst,true);b.life=0
   }
  }
  this.bolts=this.bolts.filter(b=>b.life>0&&Math.abs(b.x)<7.1);
  for(const a of this.actors)a.x=clamp(a.x,-6.5,6.5);
  for(let i=0;i<this.actors.length;i++)for(let j=i+1;j<this.actors.length;j++){
   const a=this.actors[i],b=this.actors[j],gap=Math.abs(a.x-b.x);
   if(gap<.86&&Math.max(a.y,b.y)<1.03){
    const l=a.x<=b.x?a:b,r=l===a?b:a;
    l.x=clamp((l.x+r.x-.86)*.5,-6.5,5.64);r.x=l.x+.86
   }
  }
  this.done=this.time<=0||this.actors.filter(a=>a.hp>0).length<=1
 }
 winner(){
  const s=[...this.actors].sort((a,b)=>b.hp/b.data.hp-a.hp/a.data.hp);
  return !s[1]||Math.abs(s[0].hp/s[0].data.hp-s[1].hp/s[1].data.hp)>.00001?s[0].id:-1
 }
}

// Only active actors collide. Reserves keep HP, Viral and their own taunt cooldown.
class TagCombat extends Combat {
 reset(entries,positions,partners){
  if(!partners||new Set([...entries,...partners].map(f=>f.id)).size!==4)throw Error('Pick four different fighters');
  super.reset(entries,positions);
  const spare=new Combat();spare.reset(partners,positions);
  this.reserve=spare.actors;this.tagWait=[0,0];this.swaps=[];this.time=99;
 }
 swap(i,forced=false){
  const a=this.actors[i],b=this.reserve[i];
  if(this.sequence||!b.hp||(!forced&&(this.tagWait[i]>0||a.move||a.stun||a.block||a.y>0)))return false;
  Object.assign(b,{x:a.x,z:0,y:0,vy:0,vx:0,face:a.face,crouch:false,lastDir:5,buffer:null,jump:null,motion:[],jabs:0,duo:0,labelTime:0,block:false,walk:0,move:null,stun:0,
    launch:0,flash:0,elapsed:0,combo:0,comboTime:0,hit:false,entry:.38});
  this.bolts=this.bolts.filter(q=>q.owner!==i);this.actors[i]=b;this.reserve[i]=a;this.tagWait[i]=6;
  if(forced)this.lastFinish=null;
  this.swaps.push({side:i,name:b.data.name,forced});return true
 }
 step(dt,inputs){
  this.swaps=[];if(this.done){this.events=[];return}
  for(const i of [0,1]){
   this.tagWait[i]=Math.max(0,this.tagWait[i]-dt);
   this.reserve[i].trashCD=Math.max(0,this.reserve[i].trashCD-dt);
   const a=this.actors[i];a.entry=Math.max(0,(a.entry||0)-dt);
   if(inputs[i]?.tag)this.swap(i)
  }
  super.step(dt,inputs);
  if(this.sequence)return;
  for(const i of [0,1])if(!this.actors[i].hp)this.swap(i,true);
  this.done=this.time<=0||this.actors.some(a=>a.hp<=0)
 }
 winner(){
  const score=i=>(this.actors[i].hp+this.reserve[i].hp)/(this.actors[i].data.hp+this.reserve[i].data.hp);
  const delta=score(0)-score(1);return Math.abs(delta)<.00001?-1:delta>0?0:1
 }
}

return {CREWS,STYLES,FIGHTERS,MOVES,Combat,TagCombat,canFinish}
})();
if(typeof module==='object')module.exports=ArcadeCombat;
