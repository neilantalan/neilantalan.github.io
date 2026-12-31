// Bardagulan Royale engine 0.7.0 — shared rules for both local and private matches.
'use strict';
const ArcadeCombat=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hypot=Math.hypot;
// The roster uses permanent keys so the last pick survives later additions.
// Crew, role, clothes and special technique belong to each individual fighter.
const CREWS=['Team Payaman','The Kooltos','Pencilbox Comedy','Capinpin Family','Kolokoys TV','Solo Stars','Bonus Stars'];
// Original playful lines performed by fictional fighters. These are not real quotes.
const banat={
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
 ['lino','Dyn Altira',2,'Scriptwriter','658bff',101,1.01,4.2,'Reversal','lift','swoop','vest',5,.97,1.08,'specs'],
 ['scout','Ser Geymwin',3,'Hike guide','78ba44',105,.98,4.2,'Trailblazer','sweep','bucket','camp',3,1.01,1.05,'scarf'],
 ['mina','Kap Kickzy',3,'Climbing host','ec6748',94,.97,4.73,'Summit Lift','lift','tail','sport',0,.94,1.03,'goggles'],
 ['nico','Chief All-In',3,'River guide','26b4d4',111,1.08,3.62,'High Tide','burst','waves','utility',1,1.13,.98,'beard'],
 ['meme','Malupiston',4,'Meme host','af6ceb',97,1.02,4.5,'Viral Storm','burst','quiff','hood',4,.92,.99,'shades'],
 ['tala','Happy Frenzy',4,'Challenge host','ec4482',99,.99,4.58,'Bilis Blitz','rush','buns','varsity',5,.92,.97,'mic'],
 ['tobi','Awutch',4,'Prank editor','f7b02b',103,1.02,4.25,'Double Take','counter','cap','track',2,1.02,1.03,'scarf'],
 ['iron','Wil Dashoflex',5,'Fitness coach','ec405d',120,1.2,3.25,'Final Rep','drive','fade','sport',3,1.22,1.09,'band'],
 ['chef','Erwan Heatsup',5,'Food vlogger','ec9132',108,1.05,3.8,'Sizzle Strike','lift','toque','apron',2,1.12,.97,'moustache'],
 ['pixel','Lagodia',5,'Game streamer','4578ec',92,.93,5,'Lag Breaker','rush','rows','tech',1,.89,1.04,'visor'],
 ['tanso','Boss Tuyo',6,'Rare coin dealer','0ba994',103,1.01,4.35,'Huling Tawad','counter','topper','dealer',6,1.01,1.0,'monocle'],
 ['vera','Rendong Bakal',6,'Powerlifter','3878ea',117,1.12,3.52,'Buhat Bagyo','lift','hawk','power',7,1.18,1.06,'wraps'],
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
 ['kev','Kev In',1,'Street comic','252238',98,.98,4.46,'Kanto Sweep','sweep','bucket','polo',1,1.01,1.03,'sun']
];
const palettes=[
 ['#d78c57','#261e2c','#273353','#ffdc6a'],['#bd744a','#171d2a','#34485a','#fff5d9'],
 ['#efac73','#562e2a','#3b3651','#ffeaad'],['#a65f41','#181b26','#27344a','#ffd78c'],
 ['#eaa070','#4a2454','#332947','#fff2c6'],['#c77c58','#322535','#293550','#7cebdc'],
 ['#b36c42','#252139','#2b2456','#ffce4a'],['#985337','#fa517d','#152645','#5ce8ff'],
 ['#d68c5b','#3cecd6','#302363','#ffe15a'],['#edaa70','#58221f','#332738','#ffc340']
];
const FIGHTERS=records.map(([key,name,group,role,col,hp,power,speed,special,tech],id)=>{
 const [style,tip,impact,reach,damage,stun,push,dash]=TECH[tech];
 return {id,key,name,banat:banat[key],group,crew:CREWS[group],role,color:'#'+col,hp,power,speed,special,tech,style,tip,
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
 return {hairdo,fit,build,tall,gear,skin,hair,pants,accent};
});

const MOVES={heavy:{damage:19,reach:1.99,impact:.33,duration:.63,stun:.30,gain:22,push:.71},trash:{duration:.84,impact:.44,reach:4.8,cooldown:10,gain:20,drain:10},jab:{damage:8,reach:1.75,duration:.31,impact:.12,stun:.17,gain:13},kick:{damage:14,reach:2.2,duration:.48,impact:.22,stun:.26,gain:18},special:{damage:28,reach:2.65,duration:.8,impact:.32,stun:.48,gain:0}};
class Combat {
 reset(entries,positions){this.actors=entries.map((data,id)=>({id,data,x:positions[id][0],z:positions[id][1],hp:data.hp,meter:0,trashCD:0,move:null,elapsed:0,hit:false,stun:0,block:false,combo:0,comboTime:0,angle:id===0?Math.PI/2:-Math.PI/2,walk:0,flash:0}));this.time=60;this.done=false;this.events=[];}
 target(a){let t=null,dist=Infinity;for(const b of this.actors){if(a===b||b.hp<=0)continue;let d=hypot(a.x-b.x,a.z-b.z);if(d<dist){dist=d;t=b}}return t}
 step(dt,inputs){this.events=[];if(this.done)return;this.time=Math.max(0,this.time-dt);
 for(const a of this.actors){const cmd=inputs[a.id]||{};a.block=!!cmd.block&&!a.move&&!a.stun&&a.hp>0;}
 for(const a of this.actors){if(a.hp<=0)continue;const t=this.target(a),cmd=inputs[a.id]||{};if(t)a.angle=Math.atan2(t.x-a.x,t.z-a.z);a.trashCD=Math.max(0,a.trashCD-dt);a.stun=Math.max(0,a.stun-dt);a.flash=Math.max(0,a.flash-dt);a.launch=Math.max(0,(a.launch||0)-dt);a.comboTime=Math.max(0,a.comboTime-dt);if(!a.comboTime)a.combo=0;a.block=!!cmd.block&&!a.move&&!a.stun;a.walk=0;if(a.stun)continue;
 if(!a.move&&!a.block){const x=cmd.x||0,z=cmd.z||0,m=Math.max(1,hypot(x,z));a.x+=x/m*a.data.speed*dt;a.z+=z/m*a.data.speed*dt;a.walk=hypot(x,z);if(Object.hasOwn(MOVES,cmd.attack)&&(cmd.attack!=='trash'||!a.trashCD)&&(cmd.attack!=='special'||a.meter>=100)){a.move=cmd.attack;a.elapsed=0;a.hit=false;if(a.move==='trash')a.trashCD=MOVES.trash.cooldown;if(a.move==='special')a.meter=0}}
 if(a.move){const m=a.move==='special'?a.data.finisher:MOVES[a.move];
 if(m.dash&&a.elapsed<m.impact){const ds=m.dash*Math.min(dt,m.impact-a.elapsed)/m.impact;
 if(t&&hypot(t.x-a.x,t.z-a.z)>1.06){a.x+=ds*Math.sin(a.angle);a.z+=ds*Math.cos(a.angle)}}
 a.elapsed+=dt;if(!a.hit&&a.elapsed>=m.impact){a.hit=true;
 const near=t&&t.hp>0&&hypot(t.x-a.x,t.z-a.z)<=m.reach;
 if(a.move==='trash'&&t){
   // A taunt commits the user to the animation. A hit during windup cancels it.
   const block=near&&t.block;
   const gain=near&&!block?Math.min(m.gain,100-a.meter):0;
   const drain=near&&!block?Math.min(m.drain,t.meter):0;
   a.meter+=gain;t.meter-=drain;
   this.events.push({attacker:a.id,target:t.id,damage:0,move:'trash',block,miss:!near,gain,drain})
 }else if(near){const block=t.block&&a.move!=='special',damage=m.damage*a.data.power*(block?.22:1);t.hp=Math.max(0,t.hp-damage);t.stun=block?.08:m.stun;t.flash=.18;if(!block){
 if(t.move==='trash'&&!t.hit)this.events.push({attacker:t.id,target:a.id,damage:0,move:'trash',interrupted:true});
 t.move=null;a.combo++;a.comboTime=1.35}const shove=block?.14:(m.push||.44);
 if(a.move==='special'&&a.data.tech==='lift')t.launch=.5;
 t.x+=Math.sin(a.angle)*shove;t.z+=Math.cos(a.angle)*shove;a.meter=Math.min(100,a.meter+m.gain);t.meter=Math.min(100,t.meter+7);this.events.push({attacker:a.id,target:t.id,damage,block,move:a.move})}}if(a.elapsed>=m.duration)a.move=null}}
 for(let i=0;i<this.actors.length;i++)for(let j=i+1;j<this.actors.length;j++){const a=this.actors[i],b=this.actors[j],dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);if(d<.9){const s=(.9-d)/2,nx=d>1e-5?dx/d:1,nz=d>1e-5?dz/d:0;a.x-=nx*s;a.z-=nz*s;b.x+=nx*s;b.z+=nz*s}}
 for(const a of this.actors){a.x=clamp(a.x,-6.5,6.5);a.z=clamp(a.z,-3.5,3.5)}this.done=this.actors.filter(a=>a.hp>0).length<=1||this.time<=0;}
 winner(){const s=[...this.actors].sort((a,b)=>b.hp/b.data.hp-a.hp/a.data.hp);return !s[1]||Math.abs(s[0].hp/s[0].data.hp-s[1].hp/s[1].data.hp)>.00001?s[0].id:-1}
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
  if(!b.hp||(!forced&&(this.tagWait[i]>0||a.move||a.stun||a.block)))return false;
  Object.assign(b,{x:a.x,z:a.z,angle:a.angle,block:false,walk:0,move:null,stun:0,
    launch:0,flash:0,elapsed:0,combo:0,comboTime:0,hit:false,entry:.38});
  this.actors[i]=b;this.reserve[i]=a;this.tagWait[i]=6;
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
  for(const i of [0,1])if(!this.actors[i].hp)this.swap(i,true);
  this.done=this.time<=0||this.actors.some(a=>a.hp<=0)
 }
 winner(){
  const score=i=>(this.actors[i].hp+this.reserve[i].hp)/(this.actors[i].data.hp+this.reserve[i].data.hp);
  const delta=score(0)-score(1);return Math.abs(delta)<.00001?-1:delta>0?0:1
 }
}

return {CREWS,STYLES,FIGHTERS,MOVES,Combat,TagCombat}
})();
if(typeof module==='object')module.exports=ArcadeCombat;
