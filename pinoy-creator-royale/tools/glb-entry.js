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
import {buildSkill} from './skills.mjs';
import {wardrobe} from './cast.js';
export async function loadKong(fighters,styles,software=false){
 const response=await fetch('./kong-tko.glb');
 if(!response.ok)throw Error('Kong asset unavailable');
 const file=await response.blob();
 const canvas=document.createElement('canvas');
 const {scene,animations}=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
 const skin=scene.getObjectByName('KongTKO');
 if(!skin?.isSkinnedMesh || animations.length<33)throw Error('Missing combat rig');
 skin.frustumCulled=false;
 // A dark silhouette and matte cloth keep him readable against the lit streets.
 skin.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\nroughnessFactor=max(0.64,roughnessFactor);')
   .replace('#include <opaque_fragment>',`
    float edgeLight=pow(1.-clamp(abs(normal.z),0.,1.),3.);
    outgoingLight+=mix(vec3(.025,.20,.29),vec3(.35,.14,.045),smoothstep(-.5,.5,normal.x))*edgeLight;
    #include <opaque_fragment>
   `)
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
 const sources=new Map(animations.map(c=>[c.name,c]));
 function viralClip(id){
  const key=fighters[id].key,name='viral_'+key;
  if(!actions.has(name)){
   const action=mixer.clipAction(buildSkill(key,sources)).setLoop(LoopOnce,1);
   action.clampWhenFinished=true;actions.set(name,action)
  }
  return name
 }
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
 const feet=['FootL','FootR'].map(n=>scene.getObjectByName(n));
 const hands=['KnuckleL','KnuckleR'].map(n=>scene.getObjectByName(n));
 const strokes=[[],[]];
 // Sample projected joints after skinning. The rendered canvas is already
 // available for wet-street highlights, with no new render pass or texture.
 const footAnchors=()=>feet.map(f=>[f.matrixWorld.elements[12],f.matrixWorld.elements[13]]);
 function trail(ctx,a,time,unit,t){
  const history=strokes[a.id];if(!history)return;
  const old=history.at(-1);
  if(old&&(time<old.time||t-old.t>.105||a.data!==old.data||a.face!==old.face))history.length=0;
  const pair=a.data.tech==='sweep'?feet:hands;
  if(history.at(-1)?.time!==time){
   const tips=pair.map(b=>[b.matrixWorld.elements[12],-b.matrixWorld.elements[13]]);
   history.push({tips,time,t,face:a.face,data:a.data});
   if(history.length>6)history.shift()
  }
  ctx.save();ctx.scale(unit,unit);ctx.lineCap='round';
  for(let j=0;j<2;j++)for(let i=1;i<history.length;i++){
   const start=history[i-1].tips[j],end=history[i].tips[j];
   const age=(t-history[i].t)/.10,k=Math.max(0,1-age)*Math.min(1,Math.hypot(end[0]-start[0],end[1]-start[1])*18);
   if(k<.05)continue;
   ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);
   ctx.globalAlpha=k*.67;ctx.strokeStyle=styles[a.data.id].accent;ctx.lineWidth=.041*k;ctx.stroke();
   ctx.strokeStyle='#fffbd6';ctx.lineWidth=.013*k;ctx.stroke()
  }
  ctx.restore()
 }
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
   if(!render(fighter,'idle',t/3%1,angle,Math.round(w*factor),Math.round(h*factor),0,zoom?.831+(styles[fighter].tall-1)*.65:.447,span,t?blinkAt(fighter,t):0))return false;
   ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return true
  },
  demo(ctx,w,h,angle,fighter,t,taunt=false){
   edge.visible=true;
   const factor=Math.min(1,(software?480:720)/Math.max(w,h));
   const name=taunt?'trash':viralClip(fighter),sweep=Math.sin(Math.PI*t)**2;
   const facing=taunt?angle-.23*sweep:angle+Math.atan2(Math.sin(1.15-angle),Math.cos(1.15-angle))*sweep;
   const time=Math.min(1,Math.max(0,(t-.07)/.86));
   if(!render(fighter,name,time,facing,Math.round(w*factor),Math.round(h*factor),taunt?0:.085*sweep,taunt?.741+(styles[fighter].tall-1)*.59:.45,taunt?Math.max(.54,.54*h/w):Math.max(1.24,1.14*h/w)))return false;
   ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return true
  },
  fight(ctx,a,X,Y,scale,t,spec,low,motion,wet){
   low=low||software;edge.visible=true;
   const name=a.move||(a.stun>0&&!a.block||a.fall?'hit':a.y>0?'jump':a.crouch?(a.block?'lowguard':'crouch'):a.block?'guard':a.walk?'walk':'idle');
   let time=0;
   if(a.move&&spec){
    const {impact,duration}=spec,dt=a.elapsed-impact;
    time=dt<0?.45*a.elapsed/impact:dt<.04?.45+dt*1.25:.5+.5*(dt-.04)/(duration-impact-.04)
   }else if(name==='walk')time=(t/.56%1)*(a.walk<0?-1:1)+1;
   else if(name==='idle')time=(t/(1.9+(a.data.id%5)*.13)+a.data.id*.075)%1;
   // Sample attacks directly from the combat clock. Only cache cyclic poses.
   if(a.pose!==undefined)time=a.pose;
   if(!a.move){
    const rate=name==='idle'?(low?8:14):(low?14:28);
    time=Math.round((name==='walk'?time%1:time)*rate)/rate
   }
   time=Math.min(1,Math.max(0,time));
   const height=low?256:Math.min(512,Math.max(320,Math.ceil(scale*3.4/64)*64));
   const clip=name==='special'?viralClip(a.data.id):name;
   const winded=name==='idle'&&a.hp<a.data.hp*.3;
   const lids=name==='idle'?Math.round(4*blinkAt(a.data.id,t))*.25:0;
   const cacheKey=[a.data.id,outfits.look(a.data.id),clip,time,height,lids,+winded].join('/');
   let draw=frames.get(cacheKey),anchors=draw?.anchors;
   if(!draw){
    if(!render(a.data.id,clip,time,1.03,height*1.25,height,.03,.50,1.32,lids,winded))return false;
    draw=canvas;anchors=footAnchors();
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
     draw.anchors=anchors;frames.set(cacheKey,draw);pixels+=area
    }
   }else{frames.delete(cacheKey);frames.set(cacheKey,draw)}
   const unit=scale*2.35;
   ctx.save();ctx.translate(X,Y);ctx.scale(a.face,1);
   if(a.fall){ctx.translate(0,-unit*.112*a.fall);ctx.rotate(-1.49*a.fall)}
   if(a.entry>0)ctx.translate(-a.entry*a.entry*scale*1.92,0);
   const x=-.795*unit,w=1.65*unit;
   if(wet&&!low&&a.y<.35){
    // The street only reflects near the floor. Split highlights on paving joints.
    ctx.save();ctx.translate(0,.007*unit);ctx.scale(1,-.72);
    let offset=0;
    for(let k=0;k<5;k++){
     const h=.047+.023*k,sy=1.16-offset-h;
     ctx.globalAlpha=(.225-k*.044)*(1-a.y/.35);
     const shift=motion?.007*Math.sin(t*3+k*7):0;
     ctx.drawImage(draw,0,sy/1.32*draw.height,draw.width,h/1.32*draw.height,x+shift*unit,(-offset-h)*unit,w,h*unit);
     offset+=h+.012
    }
    ctx.restore()
   }
   if(a.y<.22&&name!=='fall'&&name!=='caught'){
    ctx.save();ctx.scale(unit,unit*.18);
    for(const [x,y] of anchors){
     if(y>.18)continue;
     ctx.globalAlpha=.64*(1-a.y/.22)*Math.min(1,(.18-y)/.11);
     const shadow=ctx.createRadialGradient(x,0,.01,x,0,.147);
     shadow.addColorStop(0,'#020010');shadow.addColorStop(1,'#03011200');
     ctx.fillStyle=shadow;ctx.fillRect(x-.15,-.15,.3,.3)
    }
    ctx.restore()
   }
   if(!low&&motion&&name==='special'&&time>.15&&time<.76)trail(ctx,a,time,unit,t);
   else if(strokes[a.id])strokes[a.id].length=0;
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
