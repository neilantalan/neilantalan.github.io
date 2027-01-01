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
