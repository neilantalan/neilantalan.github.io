// Each sequence has an individual anticipation, strike, recovery and weight shift.
// All times are normalized. Combat owns the hit time and remains independent.
import {AnimationClip,Quaternion,Vector3} from 'three';

//                         preparation   strike       exit        load   pitch    roll
export const signatures={
 kiko:  ['jab',      'special',   'counter', .24, -.10,  .13], // Take Two
 aya:   ['counter',  'jab',       'guard',   .29, -.12, -.09],
 barya: ['heavy',    'ko_drive',  'guard',   .31, -.18,  .11],
 jet:   ['guard',    'ko_lift',   'jab',     .22,  .11, -.09],
 nina:  ['kick',     'spin',      'guard',   .29, -.15,  .12],
 pao:   ['guard',    'ko_burst',  'counter', .24,  .11, -.15],
 punch: ['trash',    'heavy',     'guard',   .32,  .19,  .16], // Mic Drop
 luz:   ['guard',    'ko_counter','jab',     .22, -.21,  .03],
 ben:   ['trash',    'burst',     'guard',   .30, -.12,  .08],
 bim:   ['counter',  'rising',    'jab',     .32, -.11,  .14],
 suki:  ['trash',    'ko_sweep',  'guard',   .24, -.02,  .11],
 sketch:['grab',     'riposte',   'counter', .26,  .06, -.14],
 bea:   ['counter',  'ko_rush',   'guard',   .22,  .12, -.14],
 ding:  ['guard',    'riposte',   'heavy',   .22,  .14, -.14],
 lino:  ['counter',  'ko_lift',   'guard',   .31, -.06,  .11],
 scout: ['guard',    'ender',     'counter', .22,  .13, -.10],
 mina:  ['jab',      'rising',    'guard',   .27, -.12, -.10],
 nico:  ['counter',  'ko_burst',  'jab',     .31, -.16,  .09],
 meme:  ['jab',      'ko_burst',  'trash',   .26, -.11,  .10],
 tala:  ['guard',    'special',   'jab',     .19,  .14,  .12],
 tobi:  ['jab',      'ko_counter','guard',   .23,  .08, -.17],
 iron:  ['grab',     'ko_drive',  'heavy',   .35, -.09, -.10], // Final Rep
 chef:  ['heavy',    'rising',    'counter', .31, -.05,  .20],
 pixel: ['jab',      'ko_rush',   'jab',     .24, -.09,  .16],
 tanso: ['trash',    'ko_counter','guard',   .30, -.19, -.12],
 vera:  ['grab',     'ko_lift',   'heavy',   .34,  .09,  .22],
 diva:  ['trash',    'ko_burst',  'trash',   .32, -.22, -.09],
 alab:  ['counter',  'spin',      'kick',    .23,  .07,  .12],
 riff:  ['trash',    'special',   'guard',   .30, -.11, -.20],
 pia:   ['guard',    'ko_sweep',  'counter', .21, -.15, -.12],
 cue:   ['counter',  'burst',     'guard',   .31,  .16,  .17],
 gulo:  ['counter',  'heavy',     'jab',     .27, -.13,  .11],
 jay:   ['jab',      'ko_drive',  'counter', .27, -.23,  .17],
 jas:   ['trash',    'ko_rush',   'counter', .28, -.08, -.11],
 laj:   ['heavy',    'ko_burst',  'guard',   .30,  .06, -.13],
 bill:  ['counter',  'riposte',   'jab',     .21, -.12, -.11],
 doc:   ['guard',    'rising',    'counter', .24,  .16, -.14],
 kev:   ['counter',  'sweep',     'guard',   .26,  .17, -.08],
 velo:  ['grab',     'burst',     'trash',   .28, -.16,  .13],
 buro:  ['heavy',    'finish',    'jab',     .34,  .16, -.12],
 dudut: ['heavy',    'ko_rush',   'guard',   .27,  .11,  .09],
 rich:  ['heavy',    'jab',       'counter', .31,  .16,  .12],
 issa:  ['jab',      'kick',      'guard',   .23, -.16, -.16],
 beth:  ['heavy',    'ko_lift',   'counter', .33,  .11, -.22]
};
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const pitchAxis=new Vector3(1,0,0),rollAxis=new Vector3(0,0,1),yawAxis=new Vector3(0,1,0);
const sampleCount=61;

// Compile on first selection. The renderer can seek any frame, including a
// remote replay, without inheriting state from the fighter drawn before it.
export function buildSkill(key,sources){
 const [prep,hit,exit,hold,pitch,roll]=signatures[key];
 const names=['idle',prep,hit,exit],clips=names.map(n=>sources.get(n));
 if(clips.some(c=>!c))throw Error('Incomplete animation rig for '+key);
 const result=[],times=Float32Array.from({length:sampleCount},(_,i)=>i/(sampleCount-1));
 const delta=new Quaternion(),other=new Quaternion(),q=new Quaternion();
 const vector=new Vector3(),extra=new Vector3();
 const spin=hit==='spin'||hit==='ko_sweep';
 for(const rest of clips[0].tracks){
  const tracks=clips.map(c=>c.tracks.find(a=>a.name===rest.name));
  const readers=tracks.map(tr=>tr.createInterpolant());
  const at=(i,t)=>readers[i].evaluate(t*clips[i].duration);
  const stride=rest.getValueSize(),values=new Float32Array(times.length*stride);
  const joint=rest.name.split('.')[0];
  const pose=stride===4?q:vector,secondary=stride===4?other:extra;
  for(let i=0;i<times.length;i++){
   const t=times[i],rise=smooth(t/hold),follow=smooth((t-.51)/.49);
   const anticipate=rise*(1-smooth((t-hold)/(.45-hold)));
   const recoil=smooth((t-.52)/.21)*(1-smooth((t-.73)/.27));
   const peak=smooth((t-.16)/.29)*(1-follow);
   // Start turning early on a spinning technique so the hips travel the full arc.
   const progress=spin?t:t<.45?.45*(.21*t/.45+.79*smooth((t-.11)/.34)):t;
   pose.fromArray(at(2,progress));
   const blend=(index,time,amount)=>{
    if(!amount)return;
    secondary.fromArray(at(index,time));
    if(stride===4)pose.slerp(secondary,amount);else pose.lerp(secondary,amount)
   };
   const upper=/^(Chest|Arm|Hand|Head|Fore|Knuckle)/.test(joint);
   blend(1,.16+.23*rise,anticipate*(upper?.84:spin?.055:.42));
   blend(3,.37-.18*follow,recoil*(upper?.53:spin?.03:.23));
   if(stride===4){
    if(joint==='Chest'){
     q.premultiply(delta.setFromAxisAngle(pitchAxis,pitch*(peak-.67*anticipate)));
     q.premultiply(delta.setFromAxisAngle(rollAxis,roll*(anticipate-peak+.65*recoil)))
    }else if(joint==='Head'){
     q.multiply(delta.setFromAxisAngle(yawAxis,roll*(1.5*anticipate-.7*recoil)));
     q.multiply(delta.setFromAxisAngle(pitchAxis,-pitch*peak*.7))
    }else if(joint==='ArmL'||joint==='ArmR'){
     const side=joint==='ArmL'?1:-1;
     q.premultiply(delta.setFromAxisAngle(rollAxis,side*(.24*anticipate-.2*recoil)));
     q.premultiply(delta.setFromAxisAngle(pitchAxis,pitch*peak*.60))
    }
   }
   blend(0,0,1-smooth(t/.16)*(1-smooth((t-.78)/.22)));
   pose.toArray(values,i*stride)
  }
  if(stride===4)roundTurns(values);
  result.push(new rest.constructor(rest.name,times,values))
 }
 return new AnimationClip('viral_'+key,1,result)
}

// A shortest-path blend can switch arcs as two moving targets pass through
// 180 degrees. Bridge these discontinuities, then ease the baked joint curves.
// The two guard endpoints and actual contact at sample 27 stay exact.
function roundTurns(v){
 const l=new Quaternion(),r=new Quaternion(),q=new Quaternion();
 const read=(a,i)=>a.fromArray(v,4*i);
 for(const [a,b] of [[0,27],[27,60]]){
  for(let i=a+1;i<=b;i++){
   if(Math.abs(read(l,i-1).dot(read(r,i)))>.81)continue;
   const start=Math.max(a,i-4),end=Math.min(b,i+3);
   read(l,start);read(r,end);
   for(let j=start+1;j<end;j++)q.slerpQuaternions(l,r,(j-start)/(end-start)).toArray(v,j*4)
  }
 }
 const out=v.slice();
 for(let pass=0;pass<3;pass++){
  for(let i=1;i<60;i++){
   if(i===27)continue;
   read(l,i-1).slerp(read(r,i+1),.5);
   read(q,i).slerp(l,.56).toArray(out,4*i)
  }
  v.set(out)
 }
}
