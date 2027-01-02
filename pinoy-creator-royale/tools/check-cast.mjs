// From the game directory, install the viewer build dependencies, then run
// node tools/check-cast.mjs. Geometry and UV checks need no GPU or network.
import assert from 'node:assert/strict';
import combat from '../combat.js';
import {makeHead,makeJacket,makeGlove,costumeFor,faces} from './cast.js';

const {FIGHTERS,STYLES}=combat;
const tiles=new Set();
let maxTriangles=0,outfits=0;
function verify(mesh){
 const g=mesh.geometry;
 for(const {array,count} of Object.values(g.attributes)){
  assert.equal(count,g.attributes.position.count);
  assert(array.every(Number.isFinite),mesh.name)
 }
 assert(g.index.array.every(i=>i<g.attributes.position.count),mesh.name);
 assert.equal(g.index.count%3,0);
 g.computeBoundingBox();
 assert(!g.boundingBox.isEmpty(),mesh.name);
 return g.index.count/3
}
for(const f of FIGHTERS){
 const [tile,center,width,eye,nose,mouth,chin]=faces[f.key],s=STYLES[f.id];
 assert(tile>=0&&tile<48&&!tiles.has(tile),f.key);
 assert(center>width&&center+width<256,f.key);
 assert(eye<nose&&nose<mouth&&mouth<chin&&chin<256,f.key);
 tiles.add(tile);
 const head=makeHead(f,s,null),g=head.geometry;
 const triangles=verify(head),{position,uv,color}=g.attributes;
 let faceArea=0;
 for(let i=0;i<color.count;i++)if(color.getW(i)>0){
  const seat=Math.floor(uv.getX(i)*4)+4*Math.floor(uv.getY(i)*6);
  assert.equal(seat,tile%24,f.key);faceArea++
 }
 assert(faceArea>180,f.key);
 const pose=head.userData.pose,rest=position.array.slice();
 pose('idle',0,0);
 const opened=color.array.slice();
 pose('idle',0,1);
 assert(color.array.some((x,i)=>i%4===3&&opened[i]-x>.8),f.key+' lids');
 for(const clip of ['trash','hit','special','viral_'+f.key]){
  pose(clip,.48,0);
  assert(position.array.some((x,i)=>Math.abs(x-rest[i])>1),f.key+' '+clip);
  assert(position.array.every(Number.isFinite))
 }
 pose('idle',0,0);
 assert.deepEqual(position.array,rest);assert.deepEqual(color.array,opened);
 const pattern=new Set();
 for(let look=0;look<3;look++){
  const kit=costumeFor(f,s,look);
  pattern.add(kit.pattern);
  const jacket=makeJacket(f,s,null,look),left=makeGlove(f,s,null,look,1),right=makeGlove(f,s,null,look,-1);
  const parts=[jacket,left,right];
  maxTriangles=Math.max(maxTriangles,triangles+parts.map(verify).reduce((a,b)=>a+b,0));
  assert.equal(left.geometry.boundingBox.max.x,-right.geometry.boundingBox.min.x);
  assert(left.geometry.boundingBox.min.x<0&&right.geometry.boundingBox.max.x>0);
  for(const part of parts)part.geometry.dispose();
  outfits++
 }
 assert.equal(pattern.size,3,f.key);
 g.dispose()
}
assert.equal(tiles.size,Object.keys(faces).length);
console.log(tiles.size,'unique face maps,',outfits,'outfits, maximum',maxTriangles,'triangles for head, gloves and collar');
