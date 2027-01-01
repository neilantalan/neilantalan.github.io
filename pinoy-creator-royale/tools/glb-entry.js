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
   renderer.dispose();renderer.forceContextLoss()
  }
 }
}

// One fixed-side stage camera. The game keeps its 2D attack ranges and hit boxes.
import {OrthographicCamera, AnimationMixer, LoopOnce, SkinnedMesh, MeshBasicMaterial, BackSide} from 'three';
export async function loadKong(){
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
 const edge=new SkinnedMesh(skin.geometry,contour);
 edge.bind(skin.skeleton,skin.bindMatrix);edge.frustumCulled=false;
 skin.parent.add(edge);
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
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
 sun(0xffece0,2.57,1.8,3,2);sun(0xffbd70,2.55,2,1,-2);sun(0x86dfff,2.12,-2,2,-1);
 camera.position.z=3;
 let last='',prior,disposed=false;
 const render=(name,t,angle,width,height,cx,cy,span)=>{
  if(disposed||renderer.getContext().isContextLost())return false;
  const id=[name,t,angle,width,height,cx,cy].join(':');
  if(last===id)return true;
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  const action=actions.get(name)||actions.get('idle');
  if(prior!==action){prior?.stop();action.reset().play();prior=action}
  action.paused=true;action.time=Math.min(.99999,t)*action.getClip().duration;
  mixer.update(0);
  scene.rotation.y=angle;
  const x=span*.5*width/height;
  camera.left=cx-x;camera.right=cx+x;camera.top=cy+span*.5;camera.bottom=cy-span*.5;
  camera.updateProjectionMatrix();renderer.render(stage,camera);last=id;return true
 };
 return {
  portrait(ctx,w,h,angle,zoom,t){
   edge.visible=!zoom;
   const factor=Math.min(1,880/Math.max(w,h));
   const span=zoom?Math.max(.35,.34*h/w):Math.max(1.19,.73*h/w);
   if(!render('idle',Math.floor(t*24)%40/40,angle,Math.round(w*factor),Math.round(h*factor),0,zoom?.808:.425,span))return false;
   ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return true
  },
  fight(ctx,a,X,Y,scale,t,spec,low){
   edge.visible=true;
   const name=a.move||(a.stun>0&&!a.block||a.fall?'hit':a.y>0?'jump':a.crouch?(a.block?'lowguard':'crouch'):a.block?'guard':a.walk?'walk':'idle');
   let time=0;
   if(a.move&&spec){
    const {impact,duration}=spec,dt=a.elapsed-impact;
    time=dt<0?.45*a.elapsed/impact:dt<.04?.45+dt*1.25:.5+.5*(dt-.04)/(duration-impact-.04)
   }else if(name==='walk')time=(t/.56%1)*(a.walk<0?-1:1)+1;
   else if(name==='idle')time=t/1.63%1;
   const quantize=a.move?25:low?10:20;
   time=Math.round((name==='walk'?time%1:time)*quantize)/quantize;
   const height=low?256:Math.min(640,Math.max(320,Math.ceil(scale*3.6/64)*64));
   if(!render(name,time,1.24,height*1.25,height,.03,.50,1.32))return false;
   const unit=scale*2.35;
   ctx.save();ctx.translate(X,Y);ctx.scale(a.face,1);
   if(a.fall){ctx.translate(0,-unit*.112*a.fall);ctx.rotate(-1.49*a.fall)}
   if(a.entry>0)ctx.translate(-a.entry*a.entry*scale*1.92,0);
   ctx.drawImage(canvas,-.795*unit,-1.16*unit,1.65*unit,1.32*unit);
   ctx.restore();return true
  },
  dispose(){
   if(disposed)return;
   disposed=true;mixer.stopAllAction();mixer.uncacheRoot(scene);
   edge.removeFromParent();contour.dispose();
   scene.traverse(o=>{
    o.skeleton?.dispose();o.geometry?.dispose();
    if(o.material){for(const tex of Object.values(o.material))if(tex?.isTexture){tex.image?.close?.();tex.dispose()}o.material.dispose()}
   });
   renderer.dispose();renderer.forceContextLoss()
  }
 }
}
