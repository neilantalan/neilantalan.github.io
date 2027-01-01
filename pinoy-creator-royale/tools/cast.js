// Facial landmarks on two 4 x 6 diffuse atlases. Columns are in local texels.
// key : tile, centre, temple radius, brow-line eye centre, nose, mouth, chin, complexion
import {Color,Vector3,BufferGeometry,Float32BufferAttribute,Mesh,MeshLambertMaterial,DoubleSide,TextureLoader,SRGBColorSpace} from 'three';
export const faces={
 kiko:[0,130,69,112,151,176,229,0xb67453],
 barya:[1,129,79,102,136,162,240,0x975b41],
 jet:[2,128,66,112,160,186,228,0x97583b],
 pao:[3,128,66,117,162,182,231,0xb6734f],
 punch:[4,129,73,119,162,188,241,0xac6845],
 luz:[5,133,85,98,126,157,221,0xb87555],
 ben:[6,130,86,94,124,162,230,0xbe8061],
 bim:[7,130,68,115,159,184,239,0x99593c],
 suki:[8,129,74,105,146,175,225,0xa36950],
 sketch:[9,130,69,123,169,188,231,0xbb7752],
 ding:[10,129,69,112,151,183,232,0xa9694d],
 scout:[11,129,69,105,144,171,225,0xb97a5d],
 mina:[12,129,69,106,141,168,218,0xb67255],
 nico:[13,129,74,98,134,161,228,0xa46448],
 meme:[14,130,70,123,159,182,231,0xaa6549],
 tala:[15,129,71,107,146,174,220,0xaa7056],
 tobi:[16,129,70,127,171,190,237,0x9c6246],
 iron:[17,128,70,102,143,177,220,0xa8674b],
 chef:[18,129,70,113,154,180,229,0xb77656],
 tanso:[19,129,76,107,145,170,225,0xac6f52],
 vera:[20,129,77,112,152,184,236,0x90563e],
 alab:[21,131,80,100,139,165,242,0xa36547],
 riff:[22,129,72,105,140,171,228,0xad6c4e],
 cue:[23,130,71,116,157,187,233,0xa76c52],
 aya:[24,130,77,126,178,205,247,0xbb8264],
 nina:[25,129,75,134,181,204,250,0xc28a6a],
 bea:[26,130,80,118,167,197,241,0xc89277],
 lino:[27,131,79,115,160,190,237,0xbe886d],
 pixel:[28,132,78,125,175,201,246,0xb57e61],
 diva:[29,132,82,108,149,179,237,0xcb9174],
 pia:[30,130,79,124,168,194,246,0xc58b6d],
 velo:[31,131,79,122,163,193,246,0xb57550],
 issa:[32,131,73,127,176,203,247,0xb37a5d],
 beth:[33,131,86,113,156,186,235,0xbf8769],
 jay:[36,130,82,105,147,177,237,0xa96a50],
 jas:[37,130,79,102,140,168,225,0xb77d60],
 laj:[38,131,84,101,140,163,244,0xa66f56],
 bill:[39,130,76,106,151,186,230,0xaf7356],
 doc:[40,130,83,96,135,170,220,0xb4795c],
 kev:[41,131,72,113,152,178,248,0xa9694c],
 gulo:[42,130,79,89,126,157,224,0xbd7858],
 buro:[43,129,87,99,134,162,249,0xab694e],
 dudut:[44,129,77,105,143,171,227,0xb77b61],
 rich:[45,130,77,115,158,190,231,0xa9654c]
};
const {sin,cos,PI,pow,abs,exp,sqrt}=Math, tau=PI*2;
const clamp=n=>Math.max(0,Math.min(n,1)),smooth=n=>clamp(n)**2*(3-2*clamp(n));
const mix=(a,b,f)=>a+(b-a)*f;
const V=(...p)=>new Vector3(...p);
const tint=(color,amount)=>new Color(color).multiplyScalar(amount);
const gold=0xffbe44,night=0x171526,steel=0x536181;
const gauss=(x,s)=>exp(-(x*x)/(s*s));

// The head is one indexed mesh including hair, facial features, ornaments and neck.
// Paint only the front of the curved skin with the atlas, feathering into the ears.
export function makeHead(f,style,material){
 const [tile,middle,radius,eye,nose,mouth,jaw,tan]=faces[f.key];
 const {hairdo:cut,gear,build}=style,female=f.gender==='woman';
 const pos=[],uv=[],color=[],idx=[];
 function rings(n,steps,fn){
  let j=pos.length/3;
  for(let i=0;i<=steps;i++)for(let k=0;k<n;k++,j++){
   let [x,y,z,c,u=.5,v=.5,a=0]=fn(k*tau/n,i/steps,i,k);
   pos.push(x,y,z);uv.push(u,v);if(!c.isColor)c=new Color(c);
   color.push(c.r,c.g,c.b,a);
   if(i){let q=j+(k===n-1?1-n:1);idx.push(j-n,q-n,j,q-n,q,j)}
  }
 }
 function oval(x,y,z,w,h,d,c,n=12,m=8,tilt=0){
  rings(n,m,(a,t)=>{
   const b=(t-.5)*PI,xx=sin(a)*cos(b)*w,yy=sin(b)*h;
   return [x+xx*cos(tilt)-yy*sin(tilt),y+yy*cos(tilt)+xx*sin(tilt),z+cos(a)*cos(b)*d,c]
  })
 }
 // Elliptical swept tubes give hair clumps, stitched rims and earpieces real depth.
 function tube(points,r,c,flat=1,n=7){
  const pp=points.map(p=>V(...p));
  let side;
  rings(n,pp.length-1,(a,t,i,k)=>{
   const axis=pp[Math.min(pp.length-1,i+1)].clone().sub(pp[Math.max(0,i-1)]).normalize();
   if(k===0){
    if(!side)side=abs(axis.z)>.91?V(1,0,0):V(0,0,1);
    side.addScaledVector(axis,-axis.dot(side)).normalize()
   }
   const width=Array.isArray(r)?r[i]:r;
   const out=pp[i].clone().addScaledVector(side,cos(a)*width*flat)
    .addScaledVector(axis.clone().cross(side),sin(a)*width);
   return [out.x,out.y,out.z,c]
  })
 }
 function loop(x,y,z,w,h,thickness,c,tilt=0,box=1){
  const p=[],sq=v=>Math.sign(v)*pow(abs(v),box);
  for(let i=0;i<=28;i++){let a=i*tau/28,xx=w*sq(sin(a));p.push([x+xx,y+h*sq(cos(a)),z+tilt*xx])}
  tube(p,thickness,c)
 }
 const croppedHair=cut==='shave'||cut==='bald';
 const full=build>1.10||['laj','luz','beth','alab'].includes(f.key);
 const w=(female?.948:1)*(.973+(build-1)*.46+(full?.046:0)),j=(female?.96:1)+(full?.092:0);
 const chin=19+(female?3:0);
 const chinTone=[1,7,13,21,43].includes(tile)?0x2c1f21:tan;
 // y, temple radius, forward depth, back depth and atlas scanline.
 const rows=[
  [chin-2,2,36,-29,jaw-1],[chin,15*j,45,-18,jaw-3],[29,29*j,51,5,jaw-11],
  [38,38*j,51,24,mix(jaw,mouth,.64)],[46,42*j,55,38,mouth+4],
  [49,44*j,55,41,mouth],[54,46*j,54,48,mouth-6],[60,47*j,52,51,mix(nose,mouth,.38)],
  [66,49,52,54,nose],[69,50,52,56,nose-4],[73,51,52,57,nose-10],
  [78,52,51,59,mix(nose,eye,.42)],[86,53,49,60,mix(nose,eye,.72)],
  [93,53,48,62,eye],[99,52,50,63,eye-8],[106,53,53,64,eye-17],
  [112,54,53,64,eye-25],[120,54,51,63,eye-36],[128,53,48,60,eye-48],
  [136,51,44,57,eye-61],[145,47,38,51,eye-75],[154,39,30,43,eye-88],
  [162,27,19,30,9],[166,15,10,18,7],[168,.2,-3,4,4]
 ];
 rings(64,rows.length-1,(a,t,i)=>{
  const [y,rx,front,back,scan]=rows[i],q=cos(a),sn=sin(a);
  const x=rx*w*sn,ax=abs(x);
  const center=mix(30,-5,smooth((y-chin+2)/36));
  let z=q>0?pow(q,.77)*(front-center)+center:q*(Math.max(2,back+center))+center;
  // Profile: nasal bridge, tip, nostrils, orbital recess, cheek and upper lip.
  const form=gauss(x,8.9)*gauss(y-79,19)*12+gauss(x,10)*gauss(y-70,6)*9
   +gauss(ax-10,5)*gauss(y-68,4)*6-4.4*gauss(ax-22,11)*gauss(y-94,8)
   +3.1*gauss(ax-29,13)*gauss(y-79,9)+2*gauss(x,19)*gauss(y-51,5);
  z+=form*smooth(q*2)*(female?.83:1);
  const u=middle+radius*(x/(53*w))*(.965+.045*q);
  const feather=smooth((q-.21)/.49)*smooth((y-chin+2)/10)*smooth(((croppedHair?124:144)-y)/23);
  const base=new Color(chinTone).lerp(new Color(tan),smooth((y-36)/33));
  return [x,y,z,tint(base,.76+.22*clamp((y-35)/50)),(tile%4*256+u)/1024,(Math.floor(tile%24/4)*256+scan)/1536,feather]
 });
 oval(0,21,-6,34*w,42,35,tint(tan,.72),24,10);
 // A ribbed stand collar covers the join with the skinned jacket.
 rings(32,5,(a,t,i)=>{
  const r=[31,71,63,61,56,32][i];
  return [r*sin(a),[-47,-30,-10,-6,1,-2][i]-6*cos(a),r*1.06*cos(a)-10,i===3?tint(style.accent,.65):i===2?tint(f.color,.26):night]
 });
 const hair=new Color(style.hair).lerp(new Color(0x16111a),cut==='bun'?.25:cut==='comet'?.37:.68);
 const dye=f.key==='diva'?0x27dccc:cut==='flame'?0xff632d:cut==='comet'?0xfa5baf:hair;
 const col=new Color(f.color),light=style.accent;
 for(const s of [-1,1]){
  const x=s*53*w;
  oval(x,84,0,8,18,9,tan,14,10,-.15*s);
  oval(x+4*s,84,6,4.5,11,3,tint(tan,.56),10,6);
  if(gear==='hoops'||gear==='halo'||gear==='bow')loop(x+4*s,59,5,9,13,1.7,gold);
  else if(female||['pao','kiko','tanso','meme'].includes(f.key))oval(x+s*2,71,8,2.8,2.9,3,gold,8,5);
 }
 const thick=['swoop','quiff','waves','comet','fringe','curls','flame','part'].includes(cut);
 if(!croppedHair){
  const height=thick?10:cut==='fade'?4:8;
  rings(42,12,(a,t)=>{
   const q=cos(a),temple=smooth((q-.38)*2.7);
   const y0=46+65*smooth((q+.67)/1.25)+temple*(25+5*sin(a*3+.6)-(cut==='widow'?13*gauss(sin(a),.22):0));
   const y=mix(y0,168+height,t);
   const rad=sqrt(Math.max(0,1-pow((y-108)/(60+height),2)));
   return [sin(a)*(58*w+height*.18)*rad,y,-6+(q<0?67:66)*rad*q,tint(hair,.6+.45*t)]
  });
  for(const s of [-1,1])tube([[s*47*w,126,23],[s*52*w,110,15],[s*52*w,89,14]],[7,6,.6],hair);
  if(thick||cut==='slick'||cut==='rows'||cut==='widow'){
   let lean=cut==='part'?-1:1;
   for(let i=-5;i<=5;i++){
    const p=i/5,x=p*44*w,r=Math.sqrt(1-.9*p*p),z=51*r-4,d=lean*(1-p*p);
    const h=height+(cut==='quiff'||cut==='flame'?10:0)+(cut==='rows'?-5:0);
    const hue=tint(i%3===0?dye:hair,1.02+((i+6)%3)*.28);
    const points=[[x,135-9*p*p,z-10],[x-3*d,144-14*p*p,z-4],
     [x+6*d,157+h-23*p*p,z-15],[x+11*d,164+h-21*p*p,-6],[x+7*d,150-14*p*p,-43*r],[x*.94,112,-68*r]];
    if(cut==='rows')for(const p of points)p[0]=x;
    if(cut==='flame')points.splice(3,3,[x+15*d,193-30*p*p,-14]);
    tube(points,cut==='rows'?[3,4,5,5,5,2]:points.length===4?[6,12,11,.2]:[7,12,13,12,11,2],hue,.9,9);
    if(cut==='rows'||i%2===0)tube(points.map(([x,y,z],j)=>[x+1,y+(j===2||j===3?10:0),z+(j<3?6:0)]),1.2,cut==='rows'?tint(hair,3.8):tint(hue,2.1))
   }
   if(['swoop','part','fringe','comet','quiff','waves'].includes(cut)){
    for(let i=0;i<6;i++){
     const flip=cut==='part'?-1:1,x=flip*(24-i*7);
     tube([[x,163+i*1.5,14],[x-13*flip,159+i,38],[x-24*flip,145+i*2,51-i*2],[-flip*(28+i*5),127+i*4,48-i*3],[-flip*(31+i*7),111+i*7,41-i*2]],
      [8,13,10,6,.15],tint(i===1?dye:hair,1.1+i*.19),.65,8)
    }
   }
  }
  if(cut==='curls')for(let j=0;j<3;j++)for(let k=0;k<16;k++){
   const a=k*PI/8+j/4,r=50-j*14;
   oval(sin(a)*r,143+j*14+3*cos(3*a),cos(a)*r-4,14,15,14,tint(hair,1+.48*cos(a*7)),9,6)
  }
  if(['tail','comet','bun','buns'].includes(cut)){
   for(const s of cut==='buns'?[-1,1]:[0]){
    const x=s*46,y=cut==='bun'?131:158,z=s?-24:-56;
    oval(x,y,z,26,27,27,dye,18,12);
    for(let k=0;k<5;k++)oval(x+sin(k*1.257)*9,y+cos(k*1.257)*10,z-7,19,18,21,tint(dye,1+.22*k),10,8);
    if(cut==='tail'||cut==='comet'){
     for(let i=-2;i<=2;i++)tube([[0,y,z],[i*6,142,-83],[i*10,109,-102],[i*10+12,66,-111],[i*6+25,19,-109],[i*5+38,-9,-107]],
      [12,18,18,14,8,.1],i%2?tint(dye,1.42):hair,.84,8)
    }
    loop(x,y,z+17,20,21,2.7,gold)
   }
  }
  if(cut==='bob')for(const s of [-1,1])for(let i=0;i<10;i++){
   let a=1+i*.22,x=sin(a)*60*s,z=cos(a)*56;
   tube([[x*.6,154,z*.6],[x,124,z],[x*1.06,82,z],[x,48,z+6],[x*.85,39+7*cos(i),z+9]],[7,10,12,9,.3],tint(hair,1+.22*(i%4)),.81)
  }
 }else{
  // A rounded crown covers the hairline in the diffuse scan for close shaves.
  rings(40,15,(a,t)=>{
   const y=mix(78+49*cos(a),172,t),r=sqrt(Math.max(0,1-((y-108)/64)**2));
   return [60*w*r*sin(a),y,-5+(cos(a)>0?65:67)*r*cos(a),cut==='bald'?tint(tan,.86):new Color(tan).lerp(new Color(0x271d22),.92)]
  })
 }
 // Distinct silhouettes: cloth hats, cook's toque, stage tiara and headsets.
 function brim(y,w,d,h,rim,c,front=0){
  rings(32,6,(a,t,i)=>{
   const radius=[.02,1,1,.99,.97,.93,.02][i];
   return [w*radius*sin(a),y+h*[0,0,.06,.17,.87,1,1][i],front+d*radius*cos(a)-5,i===2?rim:c]
  })
 }
 if(['cap','flatcap','bucket','beret','topper','toque'].includes(cut)){
  const cloth=cut==='toque'?0xfff2d7:cut==='flatcap'?0x544236:cut==='topper'?night:col;
  if(cut==='bucket'||cut==='topper'){
   brim(128,82,89,6,gold,cloth);brim(134,61,68,cut==='bucket'?50:65,light,cloth)
  }else if(cut==='toque'){
   brim(129,61,70,41,light,cloth);
   for(let i=0;i<8;i++)oval(40*sin(i*PI/4),175+5*cos(i),44*cos(i*PI/4),36,37,36,cloth);
   oval(0,184,0,52,30,48,cloth)
  }else{
   oval(cut==='beret'?-11:0,146,-3,cut==='beret'?74:63,37,69,cloth,26,11,cut==='beret'?.24:0);
   if(cut!=='beret')brim(126,55,45,6,light,cloth,53);
   brim(126,61,68,8,light,night)
  }
  oval(0,146,63,10,10,3,gold);
  for(let i=0;i<8;i++){const a=i*PI/4;tube([[11*sin(a),146+11*cos(a),64],[15*sin(a),146+15*cos(a),64]],[2,.2],gold)}
 }
 if(gear==='halo'){
  for(let k=-3;k<=3;k++)tube([[k*14,142-k*k,45-2*k*k],[k*20,197-4*k*k,25]],[8,.2],gold,.45);
  oval(0,150,49,9,13,6,0x25efee)
 }
 if(gear==='band'||gear==='knot'){
  brim(113,58*w,64,15,light,col);
  for(const s of [-1,1])tube([[0,120,-62],[s*24,124,-87],[s*43,95,-106],[s*50,90,-119]],[4,10,7,.2],col,.4)
 }
 if(gear==='bow'){
  for(const s of [-1,1])oval(-44+13*s,149,30,16,12,9,light,12,8,s*.4);
  oval(-44,149,36,8,8,9,col)
 }
 if(['cans','mic','visor'].includes(gear)){
  const arc=[];
  for(let i=0;i<=20;i++)arc.push([64*w*cos(i*PI/20),87+104*sin(i*PI/20),-4]);
  tube(arc,6,night,2.1);tube(arc.map(([x,y,z])=>[x*1.05,y+4,z]),2.7,col,1.9);
  for(const s of [-1,1]){
   oval(s*59*w,87,-3,12,26,23,night);oval(s*68*w,87,-3,9,22,21,col);
   oval(s*74*w,87,-3,5,15,15,night);oval(s*78*w,87,-3,2,7,7,light)
  }
  if(gear!=='cans'){
   tube([[-67,82,0],[-65,59,29],[-48,49,54],[-29,49,63]],2,steel);
   oval(-26,49,64,8,5,5,night)
  }
 }
 if(['specs','shades','visor','goggles','monocle'].includes(gear)){
  const glasses=gear==='specs',mono=gear==='monocle',c=mono||f.key==='jet'?gold:night;
  for(const s of mono?[1]:[-1,1]){
   const gx=s*25,z=58;
   tube([[s*46,96,50],[s*55,96,30],[s*56,91,3]],2.1,c);
   loop(gx,93,z,mono?17:21,mono?17:14,glasses?1.9:2.4,c,-s*.27,mono?1:.56);
   if(!glasses&&!mono){
    rings(28,3,(a,t)=>{
     let x=21*Math.sign(sin(a))*pow(abs(sin(a)),.56)*t;
     return [gx+x,93+14*Math.sign(cos(a))*pow(abs(cos(a)),.56)*t,z-x*s*.27+1-t,gear==='visor'?new Color(0x3eebfd):tint(0x192139,1+2.8*t*clamp(cos(a)))]
    });
    tube([[gx-11,98,z+11*s*.27+2],[gx+9,102,z-9*s*.27+2]],1.2,0x89caff)
   }
   if(mono)tube([[40,89,55],[50,54,42],[55,28,18],[48,13,-3]],1.2,gold)
  }
  if(!mono)tube([[-6,94,63],[0,96,64],[6,94,63]],2.1,c);
 }
 if(gear==='scarf'){
  oval(0,10,-3,68,30,67,col);oval(0,22,-3,64,17,66,tint(col,1.14));
  tube([[-42,22,-20],[-72,35,-68],[-60,16,-116],[-56,21,-169]],[8,17,13,0],col,.6)
 }
 if(gear==='cam')for(const s of [-1,1])tube([[s*37,82,38],[s*47,87,24]],3,0xffe2c3);
 if(gear==='hoops'&&cut==='buns')for(const s of [-1,1])oval(s*31,79,46,3,3,2,gold);
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new Float32BufferAttribute(color,4));
 geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const head=new Mesh(geo,material);head.scale.setScalar(.001);head.frustumCulled=false;
 head.name=f.key+'-head';return head
}

const uniformsGLSL=`
uniform vec3 coat,trim,denim,shape,cloth,skinTone;
varying vec3 rest;
`;
const proportions=`
 vec3 v=position;
 float arm=smoothstep(0.112,0.183,abs(v.x))*smoothstep(.672,.72,v.y);
 float female=shape.y;
 float waist=1.-smoothstep(0.,.148,abs(v.y-.549));
 float torso=smoothstep(.39,.55,v.y);
 float broad=shape.x-1.;
 float diff=broad+torso*((.065+.36*waist)*broad-female*(.025+.116*waist));
 float extent=clamp(v.x,-.124,.124);
 transformed.x+=(1.-arm)*diff*v.x+arm*broad*extent;
 transformed.z+=(v.z+.021)*(diff+.12*torso*waist*max(broad,0.)+female*.088*smoothstep(.6,.695,v.y))*(1.-arm);
 transformed.y+=arm*(v.y-.753)*broad;
 transformed.z+=arm*(v.z+.021)*broad;
`;
// Fabric masks are in rest coordinates, so the seam lines stay on the clothing
// as the elbows, knees and torso bend. Keep the original texture's wrinkles.
const clothGLSL=`
vec3 rgb=diffuseColor.rgb;
float x=abs(rest.x+.004),y=rest.y,z=rest.z;
float red=smoothstep(.025,.15,rgb.r-max(rgb.g,rgb.b));
float luma=dot(rgb,vec3(.36,.52,.12));
float pattern=cloth.x;
float leg=1.-smoothstep(.419,.466,y);
float shoe=1.-smoothstep(.06,.125,y);
float arm=step(.145,x)*step(.68,y);
float crest=smoothstep(.08,.28,rgb.g-rgb.b)*step(.63,y)*step(.025,x)*step(x,.112)*step(.0,rest.x);
float fabric=clamp(.33+max(rgb.r,luma)*1.1,.34,1.54);
float band=step(abs(x-.224),.013)+step(abs(x-.251),.004);
float piping=step(abs(x-(.056+.018*sin(y*6.))),.0035);

vec3 jacket=coat*fabric;
vec3 tape=trim*min(1.14,fabric);
vec3 top=mix(rgb,jacket,red);
if (y>.44 && y<.836 && x<.385) {
 if(pattern>.5){
  float mainPanel=smoothstep(.012,.056,luma);
  vec3 sleeve=mix(jacket,denim*fabric*1.7,step(.28,x));
  vec3 fabricCol=mix(jacket,sleeve,arm);
  float detail=0.;
  if(pattern<1.5){ // athletic stripes
   detail=arm*band+(1.-arm)*step(abs(y-.62-x*.73),.012);
   if(y<.608+x*.73&&arm<.5)fabricCol*=.64;
  }else if(pattern<2.5){ // utility vest
   if(x>.158)fabricCol=denim*fabric*2.1;
   detail=piping*(1.-arm)+arm*band;
   if(y>.51&&y<.63&&arm<.5&&x>.034&&x<.104){
    fabricCol*=.53;
    detail+=step(abs(y-.61),.003);
   }
  }else if(pattern<3.5){ // evening lapels
   if(x<.032+.32*(y-.64)&&z>0.)fabricCol=vec3(.9,.84,.72)*fabric;
   detail=step(abs(x-.05-.38*(y-.68)),.006)*(1.-arm);
   if(arm>.5)detail+=band*.47;
  }else if(pattern<4.5){ // embroidered collar and diamond bands
   float tile=abs(fract(27.*rest.x)-.5)+abs(fract(27.*y)-.5);
   detail=step(abs(tile-.31),.078)*max(step(x,.047),step(abs(y-.531),.038));
   detail=max(detail,step(abs(x-.052),.003));
   if(arm>.5)detail=band;
  }else if(pattern<5.5){ // apron
   if(arm<.5&&y<.757&&x<.105-max(0.,y-.635)*.39)fabricCol=denim*fabric*1.4;
   detail=step(abs(y-.723),.006)*step(x,.072)+piping*step(.72,y);
  }else{ // cut sleeve
   if(x>.202&&x<.36)fabricCol=skinTone*(.71+.4*fabric);
   detail=band+step(abs(x-.18),.01);
   if(arm<.5&&y<.64)fabricCol*=.78;
  }
  top=mix(rgb,fabricCol,mainPanel);
  top=mix(top,tape,clamp(detail,0.,1.));
 }
 top=mix(top,tape,crest);
 if(y<.477&&pattern>.5)top*=.62;
}
vec3 pants=denim*clamp(1.+(luma-.034)*10.,.4,2.35);
if(leg>.0&&shoe<1.){
 float side=abs(x-(.163-.13*y));
 pants=mix(pants,coat*1.14,step(side,.0045)*.76);
 pants=mix(pants,trim,step(abs(y-.15),.005)*.78);
}
diffuseColor.rgb=mix(top,mix(pants,mix(rgb,jacket,red),shoe),leg);
`;
const costume={varsity:0,track:1,sport:1,neon:1,tech:1,hood:1,jacket:1,
 utility:2,camp:2,vest:2,denim:2,rock:2,comic:3,stage:3,dealer:3,polo:3,
 barong:4,apron:5,grill:5,bib:5,power:6,tee:6};
export async function wardrobe(scene,skin,contour,fighters,styles){
 const headBone=scene.getObjectByName('Head');
 const loader=new TextureLoader();
 const mats=await Promise.all(['faces-a.webp','faces-b.webp'].map(async name=>{
  const texture=await loader.loadAsync('./'+name);
  texture.colorSpace=SRGBColorSpace;texture.flipY=false;
  const m=new MeshLambertMaterial({map:texture,side:DoubleSide,vertexColors:true});
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 tone=texture2D(map,vMapUv).rgb;
    diffuseColor.rgb=mix(vColor.rgb,tone*1.08,vColor.a);
   `).replace('#include <color_fragment>','')
  };
  return m
 }));
 // Remove the original integrated head triangles once. The sewn collar stays.
 const geo=skin.geometry,index=geo.index.array,verts=geo.attributes.position,lower=[];
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  if((verts.getY(a)+verts.getY(b)+verts.getY(c))/3<.827)lower.push(a,b,c)
 }
 // Draw the original neckline inwards under the new collar. This avoids
 // remnants of the old headset clipping through when fighters turn to guard.
 for(let i=0;i<verts.count;i++){
  const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
  const t=smooth((y-.765)/.052)*(1-smooth((abs(x)-.055)/.04));
  if(t>0)verts.setXYZ(i,x*(1-.32*t),y-.02*t,z*(1-.44*t))
 }
 geo.setIndex(lower);
 const uniforms={};
 for(const key of ['coat','trim','denim','skinTone'])uniforms[key]={value:new Color()};
 for(const key of ['shape','cloth'])uniforms[key]={value:new Vector3()};
 for(const material of [skin.material,contour]){
  const base=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
   base.call(material,shader);
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=uniformsGLSL+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;\n'+proportions);
   if(material===skin.material)shader.fragmentShader=uniformsGLSL+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+clothGLSL)
  }
 }
 let active;
 const models=new Map();
 return {
  uniforms, get active(){return active},
  select(id){
   const f=fighters[id],s=styles[id];
   if(active?.userData.id===id)return;
   if(active)headBone.remove(active);
   active=models.get(id);
   if(!active){
    if(models.size>=6){
     const oldest=models.keys().next().value;
     models.get(oldest).geometry.dispose();models.delete(oldest)
    }
    active=makeHead(f,s,mats[faces[f.key][0]>=24?1:0]);active.userData.id=id
   }
   models.delete(id);models.set(id,active);headBone.add(active);
   const female=f.gender==='woman';
   uniforms.shape.value.set(s.build/(female?1.025:1.055),+female,0);
   uniforms.cloth.value.set(costume[s.fit]??0,0,0);
   uniforms.coat.value.set(f.color);uniforms.trim.value.set(s.accent);
   uniforms.denim.value.set(s.pants).multiplyScalar(f.key==='iron'?.66:1);
   uniforms.skinTone.value.set(faces[f.key][7]);
   scene.scale.y=.997+(s.tall-1)*.59;
  },
  dispose(){
   active?.removeFromParent();
   for(const m of models.values())m.geometry.dispose();
   models.clear();for(const m of mats){m.map.dispose();m.dispose()}
  }
 }
}
