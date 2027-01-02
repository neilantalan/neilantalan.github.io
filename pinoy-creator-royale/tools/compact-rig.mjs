// Offline build step for the shared fighter rig. No browser decoder required.
// node tools/compact-rig.mjs full.glb kong-tko.glb  (three@0.188.0)
import {MeshoptSimplifier as meshopt} from 'three/addons/libs/meshopt_simplifier.module.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [src,dst]=process.argv.slice(2);
assert(src && dst && resolve(src)!==resolve(dst));
const data=readFileSync(src),n=data.readUInt32LE(12);
const g=JSON.parse(data.subarray(20,20+n)),bin=data.subarray(n+28);
const parts=g.bufferViews.map(({byteOffset=0,byteLength})=>bin.subarray(byteOffset,byteOffset+byteLength));
const {attributes,indices}=g.meshes[0].primitives[0];
const acc=i=>g.accessors[i],bytes=i=>parts[acc(i).bufferView];
const old=acc(attributes.POSITION).count;
assert.equal(old,18342);
assert.equal(acc(indices).componentType,5123);
const p=new Float32Array(bytes(attributes.POSITION).buffer,bytes(attributes.POSITION).byteOffset,old*3);
const keep=[];
const idx=bytes(indices);
for(let i=0;i<idx.length;i+=6){
 const a=idx.readUInt16LE(i),b=idx.readUInt16LE(i+2),c=idx.readUInt16LE(i+4);
 // Same test as wardrobe() in cast.js. The game supplies heads and gloves.
 if(Math.abs(p[a*3]+p[b*3]+p[c*3])/3<=.395&&(p[a*3+1]+p[b*3+1]+p[c*3+1])/3<.827)keep.push(a,b,c)
}
await meshopt.ready;
const faces=new Uint16Array(keep);
const [map,count]=meshopt.compactMesh(faces);
assert(count>0&&count<old);
const originals=new Int32Array(count).fill(-1);
for(let i=0;i<map.length;i++)if(map[i]<count)originals[map[i]]=i;
assert(!originals.includes(-1));
for(let i=0;i<faces.length;i++)assert.equal(originals[faces[i]],keep[i]);
for(const key of Object.values(attributes)){
 const a=acc(key),raw=bytes(key),stride=raw.length/old;
 assert(a.count===old&&!a.byteOffset&&Number.isInteger(stride));
 const next=Buffer.alloc(count*stride);
 originals.forEach((from,i)=>raw.copy(next,i*stride,from*stride,(from+1)*stride));
 parts[a.bufferView]=next;a.count=count;
 if(key===attributes.POSITION)for(const [field,op] of [['max',Math.max],['min',Math.min]])
  a[field]=[0,1,2].map(k=>op(...Array.from(originals,i=>p[i*3+k])))
}
parts[acc(indices).bufferView]=Buffer.from(faces.buffer);
acc(indices).count=faces.length;
const chunks=[];let offset=0;
for(const [i,part] of parts.entries()){
 const pad=(4-part.length%4)%4;
 Object.assign(g.bufferViews[i],{byteOffset:offset,byteLength:part.length});
 chunks.push(part,Buffer.alloc(pad));offset+=part.length+pad
}
g.buffers[0].byteLength=offset;
let doc=Buffer.from(JSON.stringify(g));
doc=Buffer.concat([doc,Buffer.alloc((4-doc.length%4)%4,32)]);
const header=Buffer.from(data.subarray(0,20)),chunk=Buffer.from(data.subarray(n+20,n+28));
header.writeUInt32LE(28+doc.length+offset,8);header.writeUInt32LE(doc.length,12);chunk.writeUInt32LE(offset,0);
writeFileSync(dst,Buffer.concat([header,doc,chunk,...chunks]));
console.log({vertices:count,triangles:faces.length/3,bytes:header.readUInt32LE(8)})
