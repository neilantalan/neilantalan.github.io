// Run against the shipped rig. No canvas, texture decoder or network needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack} from 'three';
import combat from '../combat.js';
import {buildSkill,signatures} from './skills.mjs';
const data=readFileSync(new URL('../kong-tko.glb',import.meta.url)),size=data.readUInt32LE(12);
const glb=JSON.parse(data.subarray(20,20+size));
function read(index){
 const item=glb.accessors[index],view=glb.bufferViews[item.bufferView];
 assert.equal(item.componentType,5126);
 assert(!view.byteStride);
 const length=item.count*({VEC4:4,VEC3:3,SCALAR:1})[item.type];
 return new Float32Array(data.buffer,data.byteOffset+size+28+(view.byteOffset||0)+(item.byteOffset||0),length)
}
const clips=new Map(glb.animations.map(anim=>[anim.name,new AnimationClip(anim.name,-1,anim.channels.map(({target,sampler})=>{
 const q=target.path==='rotation',track=q?QuaternionKeyframeTrack:VectorKeyframeTrack;
 const {input,output}=anim.samplers[sampler];
 return new track(glb.nodes[target.node].name+(q?'.quaternion':'.position'),read(input),read(output))
}))]));
const distinct=new Set(),poses=new Set();
let worst=0,where;
for(const {key} of combat.FIGHTERS){
 assert(Object.hasOwn(signatures,key),key);
 distinct.add(signatures[key].slice(0,3).join('/'));
 const clip=buildSkill(key,clips);
 assert(clip.validate());assert.equal(clip.duration,1);assert.equal(clip.tracks.length,18);
 poses.add(clip.tracks.map(tr=>tr.values[11*tr.getValueSize()]).join('/'));
 for(const tr of clip.tracks){
  const values=tr.values,stride=tr.getValueSize(),base=clips.get('idle').tracks.find(t=>t.name===tr.name).values;
  assert.equal(tr.times.length,61);assert(values.every(Number.isFinite));
  for(let i=0;i<=60;i++){
   const pos=i*stride,row=values.subarray(pos,pos+stride);
   if(stride===4){
    assert(Math.abs(Math.hypot(...row)-1)<.0001);
    const dot=Math.abs(row.reduce((s,x,j)=>s+x*values[(i?pos-stride:0)+j],0));
    const theta=2*Math.acos(Math.min(1,dot))*180/Math.PI;
    if(theta>worst){worst=theta;where=[key,tr.name,i]}
   }
   if(i===0||i===60){
    const sign=stride===4&&row.reduce((s,x,j)=>s+x*base[j],0)<0?-1:1;
    assert(row.every((x,j)=>Math.abs(sign*x-base[j])<.0001),key+' rest '+tr.name)
   }
  }
 }
}
assert.equal(distinct.size,44);assert.equal(poses.size,44);
console.log(poses.size,'unique Viral moves, 61 samples each. Largest joint step',worst.toFixed(1),'degrees',where);
assert(worst<45,"discontinuous turn at "+where);
