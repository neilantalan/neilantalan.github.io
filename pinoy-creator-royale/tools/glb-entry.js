// Build from the game folder with the commands in README.md.
import {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,Box3,Vector3,LoadingManager,Group,SRGBColorSpace} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export async function loadGLB(file,canvas){
 if(file.size>32*1024*1024)throw Error('Use a GLB under 32 MB.');
 const buffer=await file.arrayBuffer(),header=new DataView(buffer);
 if(buffer.byteLength<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==buffer.byteLength)throw Error('Choose a GLB 2.0 export.');
 const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,header.getUint32(12,true))));
 if([...manifest.buffers||[],...manifest.images||[]].some(entry=>entry.uri))throw Error('Embed all textures in one GLB.');
 if(manifest.extensionsUsed?.includes('KHR_draco_mesh_compression'))throw Error('Export GLB without Draco compression.');
 const manager=new LoadingManager();
 manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('External files disabled');return url});
 const gltf=await new GLTFLoader(manager).parseAsync(buffer,'');
 const model=gltf.scene,box=new Box3().setFromObject(model,true),size=box.getSize(new Vector3());
 if(!Number.isFinite(size.length())||size.length()<1e-6)throw Error('Empty model');
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.outputColorSpace=SRGBColorSpace;
 const stage=new Scene(),rig=new Group(),camera=new PerspectiveCamera(32,1,.01,200);
 model.position.sub(box.getCenter(new Vector3()));rig.add(model);rig.scale.setScalar(2/Math.max(size.x,size.y,size.z));stage.add(rig);
 stage.add(new HemisphereLight(0xfff5eb,0xadc2ec,1.65));
 const key=new DirectionalLight(0xffe4c3,2.1);key.position.set(3,5,5);stage.add(key);
 const rim=new DirectionalLight(0x6cdcff,2.6);rim.position.set(-3,2,-2);stage.add(rim);
 let last='';
 return {
  draw(w,h,angle,zoom){
   const id=[w,h,angle,zoom].join('/');if(id===last)return;last=id;
   if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
   rig.rotation.y=angle;camera.aspect=w/h;camera.position.set(0,zoom?.47:0,(zoom?2.65:4.55)/Math.min(1,w/h));camera.updateProjectionMatrix();
   renderer.render(stage,camera)
  },
  dispose(){
   const items=new Set();
   model.traverse(o=>{
    if(o.geometry)items.add(o.geometry);
    for(const m of [].concat(o.material||[])){
     items.add(m);for(const t of Object.values(m))if(t?.isTexture)items.add(t)
    }
   });
   for(const item of items){item.image?.close?.();item.dispose()}
   renderer.dispose();renderer.forceContextLoss?.()
  }
 }
}

// One fixed-side stage camera. The game keeps its 2D attack ranges and hit boxes.
import {Quaternion,OrthographicCamera, AnimationMixer, LoopOnce, SkinnedMesh, MeshBasicMaterial, BackSide} from 'three';
import {softwareStage} from './software.js';
import {wardrobe} from './cast.js';
export async function loadKong(fighters,styles,software=false){
 const response=await fetch('./kong-tko.glb');
 if(!response.ok)throw Error('Kong asset unavailable');
 const file=await response.blob();
 const canvas=document.createElement('canvas');
 const {scene,animations}=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
 const skin=scene.getObjectByName('KongTKO');
 if(!skin?.isSkinnedMesh || animations.length<20)throw Error('Missing combat rig');
 skin.frustumCulled=false;
 // A dark silhouette and matte cloth keep him readable against the lit streets.
 skin.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\nroughnessFactor=max(0.64,roughnessFactor);')
 };
 const contour=new MeshBasicMaterial({color:0x101026,side:BackSide});
 contour.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ntransformed += normalize(normal) * 0.0055;')
 };
 const outfits=await wardrobe(scene,skin,contour,fighters,styles);
 const edge=new SkinnedMesh(skin.geometry,contour);
 edge.bind(skin.skeleton,skin.bindMatrix);edge.frustumCulled=false;
 skin.parent.add(edge);
 const renderer=software?softwareStage(canvas,skin,outfits):new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 const stage=new Scene(),camera=new OrthographicCamera(-1,1,1,0,.05,10);
 const mixer=new AnimationMixer(scene),actions=new Map();
 for(const clip of animations){
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1);
  action.clampWhenFinished=true;
  actions.set(clip.name,action)
 }
 const sun=(color,intensity,x,y,z)=>{
  const light=new DirectionalLight(color,intensity);light.position.set(x,y,z);stage.add(light)
 };
 stage.add(scene,new HemisphereLight(0xfff7eb,0x909cd8,1.5));
 sun(0xffece0,2.52,1.55,2.6,2.5);sun(0xffbd70,3.55,2,1,-2);sun(0x86dfff,3.82,-2,1,-2);
 camera.position.z=3;
 let last='',prior,disposed=false;
 // Both sides share the same GPU context. Keep a bounded cache of common
 // poses so a second actor cannot evict the first actor's idle frame every tick.
 const frames=new Map();
 let pixels=0;
 const signatures={rush:'special',drive:'heavy',sweep:'spin',burst:'burst',lift:'rising',counter:'jab'};
 // Small offsets are applied in parent space and restored after drawing.
 // A full-body pose can never leak into the next fighter or animation.
 const poseBones=['ArmL','ArmR','Head','Chest'].map(name=>scene.getObjectByName(name));
 const saved=poseBones.map(()=>new Quaternion()),delta=new Quaternion();
 const pitch=new Vector3(1,0,0),roll=new Vector3(0,0,1),turn=new Vector3(0,1,0);
 const stances={
  drive:[.39,.22,-.065],lift:[.11,-.17,.075],rush:[-.06,.19,-.046],
  sweep:[.57,.02,.09],counter:[-.09,.46,.08],burst:[.28,.29,-.088]
 };
 const blinkAt=(fighter,t)=>{
  const cycle=3.05+(fighter%6)*.23;
  const d=(t+(fighter*1.351)%cycle)%cycle;
  return Math.max(0,1-Math.abs(d-.92)/.11)
 };
 const render=(fighter,name,t,angle,width,height,cx,cy,span,lids=0,winded=false)=>{
  if(disposed||(!software&&renderer.getContext().isContextLost()))return false;
  const id=[fighter,outfits.look(fighter),name,t,angle,width,height,cx,cy,span,lids,+winded].join(':');
  if(last===id)return true;
  if(!last||canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  outfits.select(fighter);outfits.animate(name,t,lids);
  const action=actions.get(name)||actions.get('idle');
  if(prior!==action){prior?.stop();action.reset().play();prior=action}
  action.paused=true;action.time=Math.min(.99999,t)*action.getClip().duration;
  mixer.update(0);
  scene.rotation.y=angle;
  const x=span*.5*width/height;
  camera.left=cx-x;camera.right=cx+x;camera.top=cy+span*.5;camera.bottom=cy-span*.5;
  camera.updateProjectionMatrix();
  const stance=name==='idle'&&stances[fighters[fighter].tech];
  const breath=Math.sin(t*2*Math.PI);
  for(let i=0;i<4;i++)saved[i].copy(poseBones[i].quaternion);
  if(stance){
   const profile=span!==1.32;
   for(let i=0;i<3;i++){
    const q=poseBones[i].quaternion;
    const adjust=i===2||profile?1:.38;
    const height=i===2?0:(winded?.20:0)+(.049+.018*(fighter%3))*Math.sin(2*Math.PI*t+i*.4);
    q.premultiply(delta.setFromAxisAngle(i===2?roll:pitch,stance[i]*adjust+height))
   }
   poseBones[3].quaternion.premultiply(delta.setFromAxisAngle(pitch,breath*(winded?.052:.021)+(winded?.08:0)));
   poseBones[2].quaternion.multiply(delta.setFromAxisAngle(turn,.048*breath));
  }else if(name==='trash'){
   poseBones[2].quaternion.multiply(delta.setFromAxisAngle(roll,.12*Math.sin(t*2*Math.PI)));
  }else if(name==='hit'){
   poseBones[2].quaternion.multiply(delta.setFromAxisAngle(turn,-.17))
  }
  try{renderer.render(stage,camera)}finally{
   for(let i=0;i<4;i++)poseBones[i].quaternion.copy(saved[i])
  }
  last=id;return true
 };
 return {
  cast:true,software,
  change(fighter,look){outfits.change(fighter,look)},
  look(fighter){return outfits.look(fighter)},
  portrait(ctx,w,h,angle,zoom,t,fighter=0){
   edge.visible=!zoom;
   const factor=Math.min(1,(software?512:880)/Math.max(w,h));
   const tallHat=['toque','topper','bucket','comet'].includes(styles[fighter].hairdo);
   const span=zoom?Math.max(tallHat?.36:.339,.32*h/w):Math.max(1.19,.73*h/w);
   if(!render(fighter,'idle',Math.floor(t*16)%48/48,angle,Math.round(w*factor),Math.round(h*factor),0,zoom?.831+(styles[fighter].tall-1)*.65:.447,span,t?blinkAt(fighter,t):0))return false;
   ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return true
  },
  demo(ctx,w,h,angle,fighter,t,taunt=false){
   edge.visible=true;
   const factor=Math.min(1,(software?480:720)/Math.max(w,h));
   const name=taunt?'trash':signatures[fighters[fighter].tech],sweep=Math.sin(Math.PI*t)**2;
   const facing=taunt?angle-.23*sweep:angle+Math.atan2(Math.sin(1.15-angle),Math.cos(1.15-angle))*sweep;
   const time=Math.min(1,Math.max(0,(t-.07)/.86));
   if(!render(fighter,name,time,facing,Math.round(w*factor),Math.round(h*factor),taunt?0:.085*sweep,taunt?.741+(styles[fighter].tall-1)*.59:.45,taunt?Math.max(.54,.54*h/w):Math.max(1.24,1.14*h/w)))return false;
   ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return true
  },
  fight(ctx,a,X,Y,scale,t,spec,low){
   low=low||software;edge.visible=true;
   const name=a.move||(a.stun>0&&!a.block||a.fall?'hit':a.y>0?'jump':a.crouch?(a.block?'lowguard':'crouch'):a.block?'guard':a.walk?'walk':'idle');
   let time=0;
   if(a.move&&spec){
    const {impact,duration}=spec,dt=a.elapsed-impact;
    time=dt<0?.45*a.elapsed/impact:dt<.04?.45+dt*1.25:.5+.5*(dt-.04)/(duration-impact-.04)
   }else if(name==='walk')time=(t/.56%1)*(a.walk<0?-1:1)+1;
   else if(name==='idle')time=(t/(1.9+(a.data.id%5)*.13)+a.data.id*.075)%1;
   const quantize=a.move?(low?12:24):name==='idle'?(low?6:10):low?9:18;
   time=Math.round((name==='walk'?time%1:time)*quantize)/quantize;
   const height=low?256:Math.min(512,Math.max(320,Math.ceil(scale*3.4/64)*64));
   const clip=name==='special'?signatures[a.data.tech]:name;
   const winded=name==='idle'&&a.hp<a.data.hp*.3;
   const lids=name==='idle'&&blinkAt(a.data.id,t)>.36?1:0;
   const cacheKey=[a.data.id,outfits.look(a.data.id),clip,time,height,lids,+winded].join('/');
   let draw=frames.get(cacheKey);
   if(!draw){
    if(!render(a.data.id,clip,time,1.03,height*1.25,height,.03,.50,1.32,lids,winded))return false;
    draw=canvas;
    if(!a.move&&!lids){
     const area=canvas.width*canvas.height,limit=low?1600000:4800000;
     let recycled;
     while(pixels+area>limit&&frames.size){
      const first=frames.keys().next().value;
      recycled=frames.get(first);frames.delete(first);pixels-=recycled.width*recycled.height
     }
     draw=recycled||document.createElement('canvas');
     draw.width=canvas.width;draw.height=canvas.height;
     draw.getContext('2d').drawImage(canvas,0,0);
     frames.set(cacheKey,draw);pixels+=area
    }
   }else{frames.delete(cacheKey);frames.set(cacheKey,draw)}
   const unit=scale*2.35;
   ctx.save();ctx.translate(X,Y);ctx.scale(a.face,1);
   if(a.fall){ctx.translate(0,-unit*.112*a.fall);ctx.rotate(-1.49*a.fall)}
   if(a.entry>0)ctx.translate(-a.entry*a.entry*scale*1.92,0);
   ctx.drawImage(draw,-.795*unit,-1.16*unit,1.65*unit,1.32*unit);
   ctx.restore();return true
  },
  dispose(){
   if(disposed)return;
   disposed=true;frames.clear();mixer.stopAllAction();mixer.uncacheRoot(scene);
   outfits.dispose();edge.removeFromParent();contour.dispose();
   scene.traverse(o=>{
    o.skeleton?.dispose();o.geometry?.dispose();
    if(o.material){for(const tex of Object.values(o.material))if(tex?.isTexture){tex.image?.close?.();tex.dispose()}o.material.dispose()}
   });
   renderer.dispose();renderer.forceContextLoss?.()
  }
 }
}
