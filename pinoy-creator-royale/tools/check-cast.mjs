// From the game directory, install the viewer build dependencies, then run
// node tools/check-cast.mjs. Geometry and UV checks need no GPU or network.
import assert from 'node:assert/strict';
import combat from '../combat.js';
import {makeHead,faces} from './cast.js';

const {FIGHTERS,STYLES}=combat;
const tiles=new Set();
let maxTriangles=0;
for(const f of FIGHTERS){
 const [tile,center,width,eye,nose,mouth,chin]=faces[f.key];
 assert(tile>=0&&tile<48&&!tiles.has(tile),f.key);
 assert(center>width&&center+width<256,f.key);
 assert(eye<nose&&nose<mouth&&mouth<chin&&chin<256,f.key);
 tiles.add(tile);
 const head=makeHead(f,STYLES[f.id],null),g=head.geometry;
 for(const {array,count} of Object.values(g.attributes)){
  assert.equal(count,g.attributes.position.count);
  assert(array.every(Number.isFinite),f.key)
 }
 const {position,uv,color}=g.attributes;
 assert(g.index.array.every(i=>i<position.count),f.key);
 assert.equal(g.index.count%3,0);
 maxTriangles=Math.max(maxTriangles,g.index.count/3);
 let faceArea=0;
 for(let i=0;i<color.count;i++)if(color.getW(i)>0){
  const seat=Math.floor(uv.getX(i)*4)+4*Math.floor(uv.getY(i)*6);
  assert.equal(seat,tile%24,f.key);faceArea++
 }
 assert(faceArea>180,f.key);
 g.dispose()
}
assert.equal(tiles.size,Object.keys(faces).length);
console.log(tiles.size,'unique head maps, maximum',maxTriangles,'triangles per head');
