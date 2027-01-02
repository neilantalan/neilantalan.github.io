// Orthographic fallback for browsers without WebGL 2. It consumes the very same
// indexed meshes, joint matrices, face UVs and clip times. No additional downloads.
export function softwareStage(canvas,skin,outfits){
 const ctx=canvas.getContext('2d',{alpha:true});
 const textures=new WeakMap(),attributes=new WeakMap();
 let zBuffer,output,projected=new Float32Array(0);
 const max=Math.max,min=Math.min,abs=Math.abs;
 function pixels(map){
  if(textures.has(map))return textures.get(map);
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  c.width=map.image.width;c.height=map.image.height;g.drawImage(map.image,0,0);
  const src=g.getImageData(0,0,c.width,c.height);
  c.width=c.height=1;textures.set(map,src);return src
 }
 // Bilinear filtering only on the visible paint. Keep the cheaper sampling
 // path for clothes and ornaments, where a face texture is never visible.
 function filter(src,i,W,x,y){
  return (src[i]*(1-x)+src[i+4]*x)*(1-y)+(src[i+W*4]*(1-x)+src[i+W*4+4]*x)*y
 }
 const sd=v=>min(255,Math.sqrt(max(0,v))*267);
 function colors(geo){
  const old=attributes.get(geo);
  if(old?.version===geo.attributes.color.version)return old;
  const c=geo.attributes.color.array,a=old||new Float32Array(c.length);
  for(let i=0;i<a.length;i++)a[i]=i%4===3?c[i]:sd(c[i]);
  a.version=geo.attributes.color.version;attributes.set(geo,a);return a
 }
 function project(mesh,camera,head){
  const attr=mesh.geometry.attributes,p=attr.position.array;
  if(projected.length<p.length)projected=new Float32Array(p.length);
  const X=canvas.width/(camera.right-camera.left),Y=canvas.height/(camera.top-camera.bottom);
  const mat=head?mesh.matrixWorld.elements:mesh.skeleton.boneMatrices;
  const bones=attr.skinIndex?.array,weights=attr.skinWeight?.array;
  const wide=outfits.uniforms.shape.value.x-1,woman=outfits.uniforms.shape.value.y,mass=outfits.uniforms.shape.value.z;
  for(let i=0,j=0;i<p.length;i+=3,j+=4){
   let x=p[i],y=p[i+1],z=p[i+2],px=0,py=0,pz=0;
   if(!head){
    const arm=min(1,max(0,(abs(x)-.108)*12))*min(1,max(0,(y-.66)*15));
    const torso=min(1,max(0,(y-.4)*7)),waist=max(0,1-abs(y-.55)*7);
    const upper=arm*min(1,max(0,(.365-abs(x))/.125));
    const girth=(.03+.15*mass)*upper;
    const thigh=min(1,max(0,(y-.08)/.13))*min(1,max(0,(.48-y)/.14));
    const shoulder=min(1,max(0,(y-.64)/.115))*(1-arm);
    const size=wide+.05*mass*shoulder+.095*mass*waist+torso*((.065+.36*waist)*wide-woman*(.025+.116*waist));
    x+=(1-arm)*size*x+arm*wide*min(.115,max(-.115,x))*min(1,max(0,(.39-abs(x))/.155));
    x+=thigh*(x-Math.sign(x)*(.129-.138*y))*(.075+.15*mass);z+=((.06+.19*mass)*thigh+girth)*(z+.027);y+=girth*(y-.753);
    y+=arm*(y-.753)*wide;z+=(z+.021)*(size*(1-arm)+arm*wide)
   }
   for(let k=j;k<(head?j+1:j+4);k++){
    const w=head?1:weights[k];if(!w)break;
    const b=head?0:bones[k]*16;
    px+=(mat[b]*x+mat[b+4]*y+mat[b+8]*z+mat[b+12])*w;
    py+=(mat[b+1]*x+mat[b+5]*y+mat[b+9]*z+mat[b+13])*w;
    pz+=(mat[b+2]*x+mat[b+6]*y+mat[b+10]*z+mat[b+14])*w
   }
   projected[i]=(px-camera.left)*X;
   projected[i+1]=(camera.top-py)*Y;projected[i+2]=pz
  }
 }
 function raster(mesh,camera,head){
  const geo=mesh.geometry,idx=geo.index.array,uv=geo.attributes.uv.array;
  const tex=pixels(mesh.material.map),src=tex.data,W=tex.width,H=tex.height;
  const tint=head?colors(geo):null,dst=output.data,w=canvas.width,h=canvas.height;
  const uni=outfits.uniforms,coat=uni.coat.value,trim=uni.trim.value,pants=uni.denim.value;
  const cr=sd(coat.r),cg=sd(coat.g),cb=sd(coat.b),dr=sd(pants.r),dg=sd(pants.g),db=sd(pants.b);
  const ar=sd(trim.r),ag=sd(trim.g),ab=sd(trim.b),style=uni.cloth.value.x;
  const p=projected,rest=geo.attributes.position.array;
  for(let offset=0;offset<idx.length;offset+=3){
   const a=idx[offset],b=idx[offset+1],c=idx[offset+2],i=a*3,j=b*3,k=c*3;
   const ax=p[i],ay=p[i+1],bx=p[j],by=p[j+1],cx=p[k],cy=p[k+1];
   const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
   if(head?abs(area)<.002:area>-.002)continue;
   const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(w-1,Math.floor(max(ax,bx,cx)));
   const y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(h-1,Math.floor(max(ay,by,cy)));
   if(x0>x1||y0>y1)continue;
   const inv=1/area,du=ey*inv,dv=-dy*inv,az=p[i+2],bz=p[j+2]-az,cz=p[k+2]-az;
   const u0=uv[a*2]*W,v0=uv[a*2+1]*H,ux=uv[b*2]*W-u0,uy=uv[c*2]*W-u0;
   const vx=uv[b*2+1]*H-v0,vy=uv[c*2+1]*H-v0;
   const vA=4*a,vB=4*b,vC=4*c;
   // Terrain-like depth gradients approximate soft frontal lighting.
   const nx=(bz*du+cz*dv)*h/(camera.top-camera.bottom);
   const ny=(cz*dx-bz*ex)*inv*h/(camera.top-camera.bottom);
   const diff=(.83-.29*nx+.45*ny)/Math.sqrt(1+nx*nx+ny*ny);
   const light=head?.80+.28*diff:.82+.27*diff;
   for(let y=y0;y<=y1;y++){
    let u=(x0-ax)*du-(y-ay)*ex*inv,v=(x0-ax)*dv+(y-ay)*dx*inv;
    for(let x=x0;x<=x1;x++,u+=du,v+=dv){
     const l=1-u-v;if(u<-.0001||v<-.0001||l<-.0001)continue;
     const pixel=y*w+x,z=az+u*bz+v*cz;
     if(zBuffer[pixel]>=z)continue;
     zBuffer[pixel]=z;
     const tx=min(W-1,max(0,(u0+ux*u+uy*v)|0)),ty=min(H-1,max(0,(v0+vx*u+vy*v)|0));
     const index=(W*ty+tx)*4;
     let r=src[index],g=src[index+1],blue=src[index+2];
     if(head){
      const alpha=tint[vA+3]*l+tint[vB+3]*u+tint[vC+3]*v,rest=1-alpha;
      if(alpha>0){
       const s=max(0,min(W-1.001,u0+ux*u+uy*v-.5)),t=max(0,min(H-1.001,v0+vx*u+vy*v-.5));
       const i=4*((t|0)*W+(s|0)),fx=s-(s|0),fy=t-(t|0);
       r=filter(src,i,W,fx,fy);g=filter(src,i+1,W,fx,fy);blue=filter(src,i+2,W,fx,fy)
      }
      r=r*alpha+rest*(tint[vA]*l+tint[vB]*u+tint[vC]*v);
      g=g*alpha+rest*(tint[vA+1]*l+tint[vB+1]*u+tint[vC+1]*v);
      blue=blue*alpha+rest*(tint[vA+2]*l+tint[vB+2]*u+tint[vC+2]*v)
     }else{
      const ry=l*rest[i+1]+u*rest[j+1]+v*rest[k+1],rx=abs(l*rest[i]+u*rest[j]+v*rest[k]);
      let main=r>g*1.26&&r>blue*1.32,accent=false,dark=false,shade=.33+r/313;
      if(ry>.443&&rx<.38){
       accent=g-blue>52&&ry>.635&&rx<.12;
       if(style>0&&(style>=7||r+g+blue>165)){
        main=true;
        if(style===1||style===6)accent||=abs(ry-.62-rx*.73)<.01||abs(rx-.23)<.013;
        if(style===2){dark=rx>.16;accent||=abs(rx-.052)<.004}
        if(style===3){accent||=abs(rx-.05-.38*(ry-.68))<.007;if(rx<.043)main=false}
        if(style===4)accent||=abs(rx-.044)<.004||abs(ry-.53)<.011;
        if(style===7){
         const diag=abs(ry-.517-rx*.84);
         accent||=rx<.145?diag<.021||abs(diag-.038)<.004:abs(rx-.224)<.013||abs(rx-.32)<.019
        }
        if(style===8){
         const motif=abs(rx*31%1-.5)+abs(ry*31%1-.5);
         const panel=rx>.145?abs(rx-.19)<.033||abs(rx-.341)<.045:rx<.048||abs(ry-.492)<.024;
         accent||=panel&&abs(motif-.35)<.086||abs(rx-.051)<.002;
         shade=.46+r/399;
        }
        if(style===5){dark=rx<.09&&ry<.735;accent||=abs(ry-.716)<.005&&rx<.09}
       }
      }else if(ry>.112&&ry<.432){
       main=abs(rx-.163+.13*ry)<.005;dark=!main;shade=main?.94:.31+(r+g+blue)/230
      }
      if(accent){r=ar;g=ag;blue=ab}
      else if(dark){r=dr*shade;g=dg*shade;blue=db*shade}
      else if(main){r=cr*shade;g=cg*shade;blue=cb*shade}
     }
     const o=pixel*4;
     dst[o]=r*light;dst[o+1]=g*light;dst[o+2]=blue*light;dst[o+3]=255
    }
   }
  }
 }
 return {
  setSize(w,h){
   canvas.width=w;canvas.height=h;zBuffer=new Float32Array(w*h);output=ctx.createImageData(w,h)
  },
  render(stage,camera){
   stage.updateMatrixWorld(true);skin.skeleton.update();
   zBuffer.fill(-Infinity);output.data.fill(0);
   project(skin,camera,false);raster(skin,camera,false);
   for(const part of outfits.parts){project(part,camera,true);raster(part,camera,true)}
   ctx.putImageData(output,0,0)
  },
  dispose(){canvas.width=canvas.height=1;zBuffer=output=projected=null}
 }
}
