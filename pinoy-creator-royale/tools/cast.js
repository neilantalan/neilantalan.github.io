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

function parts(){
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

 function finish(material,name){
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new Float32BufferAttribute(color,4));
 geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const head=new Mesh(geo,material);head.scale.setScalar(.001);head.frustumCulled=false;

  head.name=name;return head
 }
 return {pos,rings,oval,tube,loop,finish}
}
// The outfit is local to a roster key. It never changes combat data.
export function costumeFor(f,s,look=0){
 const primary=new Color(f.color),trim=new Color(s.accent);
 const base={look,primary,trim,cloth:primary.clone(),pants:new Color(s.pants),pattern:costume[s.fit]??0};
 if(look===1){
  base.cloth=new Color(0x141d36).lerp(primary,.064);
  base.trim=primary.clone().lerp(new Color(0xffffff),.11);
  base.pants=new Color(0x171829);base.pattern=7
 }else if(look===2){
  base.cloth=new Color(f.gender==='woman'?0xffe9cd:0xf4e0b6);
  base.trim=new Color(0xb87426);base.pants=new Color(0x231a31).lerp(primary,.067);
  base.pattern=8
 }
 return base
}

// Authored in millimetres in each wrist's local coordinates. Four fingers
// curling from the metacarpals, a separate tucked thumb and laced wrist guard.
export function makeGlove(f,s,material,look,side){
 const {rings,oval,tube,finish}=parts();
 const kit=costumeFor(f,s,look),ink=0x111320,leather=0x262937;
 const pad=look===2?0x783520:kit.primary,thread=look===2?gold:kit.trim;
 function cuff(x,width,ry,rz,tone){
  rings(16,5,(a,t,i)=>{
   const radius=[.02,.89,1,1,.89,.02][i];
   return [side*(x+width*[0,0,.13,.87,1,1][i]),radius*ry*sin(a),radius*rz*cos(a),tint(tone,i===1||i===4?.53:1)]
  })
 }
 cuff(-25,31,26,30,ink);
 cuff(-23,4,26.5,30.5,thread);
 cuff(-16,15,27,31,pad);
 cuff(-4,4,27.4,31.5,thread);
 oval(side*21,0,0,33,23,32,leather,16,9);
 oval(side*23,13,-1,28,13,32,pad,16,8);
 for(let k=0;k<4;k++){
  const z=-23.5+k*15.2,x=45+[0,4,7,5][k],skew=(k-1.5)*.5;
  const joint=tint(leather,1.28+k*.12);
  oval(side*x,4,z,13,17,8.4,joint,12,7);
  oval(side*(x-2),14,z,13,10,8.2,pad,12,7);
  oval(side*(x-1),-10,z,12,13,8,joint,10,6,-.48*side);
  oval(side*(x-14),-18,z,13,8,7.5,tint(leather,.82),10,6,.19*side);
  // Piping between the palm and the finger pads is visible from the guard.
  tube([[side*(x+7),-17,z-5.5],[side*(x+9),-16,z],[side*(x+7),-17,z+5.5]],1,tint(thread,.79),1,5);
  tube([[side*(x+9),13,z-5],[side*(x+10),12,z+skew],[side*(x+9),13,z+5]],.83,thread,1,5);
  tube([[side*10,24,z*.69],[side*23,26,z*.75],[side*(x-10),22,z]],1.3,ink,1,6)
 }
 // Right and left hands mirror across the body's sagittal plane.
 oval(side*18,-10,25,21,13,14,pad,13,8,-.57*side);
 oval(side*35,-22,18,16,10,11,leather,12,7,-.2*side);
 tube([[side*6,-8,36],[side*18,-12,38],[side*27,-21,29]],1.1,thread);
 oval(side*24,25,1,10,2,10,ink,12,5);
 oval(side*24,27,1,5,1,5,thread,10,4);
 const glove=finish(material,f.key+'-glove');
 const scale=.001*(f.gender==='woman'?.90:.97)*(.77+.23*s.build);
 glove.scale.setScalar(scale);glove.position.x=side*(s.build-1.05)*.015;
 return glove
}

// A collar and woven trim rest on the chest. All lengths are relative to the
// Chest joint, allowing the fighter to look around without turning the jacket.
export function makeJacket(f,s,material,look){
 const {rings,oval,tube,finish}=parts(),kit=costumeFor(f,s,look);
 const cloth=kit.cloth,ink=new Color(0x19192c),thread=kit.trim;
 const heritage=look===2,street=look===1;
 const wide=s.build/(f.gender==='woman'?1.025:1.055);
 const ceremonial=heritage||s.fit==='barong'&&!street;
 const dark=ink.clone().lerp(cloth,ceremonial?.42:.12);
 const lining=ceremonial?new Color(0xffeed5):street?ink:cloth;
 const collar=ceremonial?47:street?74:57;
 // Standing fold, coloured facing, inner lining and a split at the throat.
 rings(48,8,(a,t,i)=>{
  const face=cos(a),seam=gauss(sin(a),.31)*Math.max(0,face);
  const r=[34,collar+9,collar+6,collar+4,collar,collar-3,collar-7,35,26][i];
  const y=[198,212,235,241,257,262,264,251,223][i];
  const edge=i===3;
  return [sin(a)*r*(.72+.28*wide),y-(ceremonial?10:street?49:33)*seam+(street?17:6)*(1-face),
   4+face*r*(ceremonial?1.37:1.13),edge?tint(thread,.56):i<4?dark:i>6?ink:lining]
 });
 if(street){
  // Folded hood behind the head, contrast piping and metal-tipped cords.
  for(let j=0;j<2;j++){
   const points=[];
   for(let i=0;i<=22;i++){
    const a=-2.1+4.2*i/22;
    points.push([84*sin(a),242+21*cos(a)-j*12,-66*cos(a)])
   }
   tube(points,j?17:21,j?dark:cloth,.85,10)
  }
  for(const k of [-1,1]){
   const x=k*37;
   tube([[x,240,82],[x,225,95],[x*1.17,185,95],[x*1.06,151+k*8,95]],2.7,thread);
   tube([[x*1.06,151+k*8,95],[x*1.05,138+k*8,95]],3.3,0xdbdfed)
  }
 }else if(ceremonial){
  // Barong-inspired placket with twin embroidered diamond panels and sun pin.
  for(const k of [-1,1]){
   for(const offset of [12,30])tube([[k*offset,234,69],[k*offset,208,77],[k*offset,163,83],[k*offset,98,87],[k*offset,49,90]],1.3,thread);
   for(let i=0;i<7;i++){
    const y=197-20*i,z=81+i*1.6;
    tube([[k*21,y+9,z-1],[k*28,y,z],[k*21,y-9,z+1],[k*14,y,z],[k*21,y+9,z-1]],1.45,thread,.82,5);
    oval(k*21,y,z,2.7,3,1.9,kit.primary,7,4)
   }
  }
  for(let i=0;i<5;i++)oval(0,192-26*i,82+i*1.55,3.5,3.5,2.5,thread,8,5);
  const x=53,y=170,z=79;
  oval(x,y,z,12,12,4,0xd69732);
  for(let k=0;k<8;k++){
   const a=k*PI/4;
   tube([[x+cos(a)*12,y+sin(a)*12,z],[x+cos(a)*22,y+sin(a)*22,z]],[3,.2],gold)
  }
 }else{
  // Crew colour piping follows both sides of the zipper.
  for(const k of [-1,1])tube([[k*45,243,52],[k*33,230,68],[k*12,205,76],[k*9,175,79],[k*9,122,83]],2.4,thread);
  tube([[0,204,77],[0,186,81]],3.3,0xe3e6ef);
  if(['tanso','diva','barya','luz','ben','meme','punch','laj','jas','kev'].includes(f.key)){
   const chain=[];
   for(let i=-12;i<=12;i++)chain.push([i*4,139+85*Math.pow(Math.abs(i/12),1.48),91-27*(i/12)**2]);
   tube(chain,2.45,gold);
   oval(0,128,92,12,14,4,gold);
   oval(0,128,96,7,9,3,kit.primary)
  }
 }
 if(!ceremonial){
  // Raised enamel pins: play, microphone, pencil, peaks, lightning, star and crown.
  // Model in the tangent plane of the chest so the mark reads at three quarters.
  const pin=[
   [[-5,8],[8,0],[-5,-8],[-5,8]],
   [[0,8],[0,-1],[-6,3],[-5,-2],[0,-5],[5,-2],[6,3]],
   [[-7,-8],[-5,-2],[4,8],[8,4],[-2,-6],[-7,-8]],
   [[-10,-5],[-4,6],[0,-1],[4,4],[10,-5],[-10,-5]],
   [[2,10],[-6,0],[5,1],[-3,-10]],
   Array.from({length:11},(_,i)=>[sin(i*PI/5)*(i%2?5:10),cos(i*PI/5)*(i%2?5:10)]),
   [[-9,5],[-5,-5],[5,-5],[9,5],[4,1],[0,7],[-4,1],[-9,5]]
  ][f.group];
  const x=67,z=77,y=173;
  oval(x,y,z,16,16,5,thread,16,6);
  oval(x,y,z+3,13.7,13.7,4,dark,16,6);
  tube(pin.map(([u,v])=>[x+u,y+v,z+7-.08*u]),1.85,0xffdf90,.84,6)
 }
 const jacket=finish(material,f.key+'-jacket');
 jacket.scale.set(.001*(.65+.35*wide),.001,.001*(wide+(f.gender==='woman'?.026:0)));
 return jacket
}

// The head is one indexed mesh including hair, facial features, ornaments and neck.
// Paint only the front of the curved skin with the atlas, feathering into the ears.
export function makeHead(f,style,material){
 const [tile,middle,radius,eye,nose,mouth,jaw,tan]=faces[f.key];
 const {hairdo:cut,gear,build}=style,female=f.gender==='woman';
 const {pos,rings,oval,tube,loop,finish}=parts();
 const loose=[];
 const croppedHair=cut==='shave'||cut==='bald';
 const full=build>1.10||['laj','luz','beth','alab'].includes(f.key);
 // Per-fighter profile parameters in addition to the measured atlas landmarks.
 const arch=(radius-75)/14,depth=(eye/Math.max(1,mouth)-.62)*1.4;
 const w=(female?.955:1)*(.974+(build-1)*.45+(full?.054:0)+arch*.022);
 const j=(female?.92:1)+(full?.098:0)+.039*arch;
 const bridge=(female?.79:.97)+depth*.64,tip=(nose-eye)/44;
 const chin=19+(female?3:0);
 const chinTone=[1,7,13,21,43].includes(tile)?0x2c1f21:tan;
 // y, temple radius, forward depth, back depth and atlas scanline.
 const rows=[
  [chin-2,2,36,-29,jaw-1],[chin,15*j,45,-18,jaw-3],[29,29*j,51,5,jaw-11],
  [38,38*j,51,24,mix(jaw,mouth,.64)],[46,42*j,55,38,mouth+4],
  [49,44*j,55,41,mouth],[54,46*j,54,48,mouth-6],[60,47*j,52,51,mix(nose,mouth,.38)],
  [66,49,52,54,nose],[69,50,52,56,nose-4],[73,51,52,57,nose-10],
  [78,52,51,59,mix(nose,eye,.42)],[83,52.7,50.4,60,mix(nose,eye,.62)],
  [86,53,49,60,mix(nose,eye,.72)],[89,53,48.4,61,eye+7],
  [91,53,48.1,61.5,eye+3],[92,53,48,61.7,eye+1.5],
  [93,53,48,62,eye],[95,52.8,48.5,62.4,eye-2.8],[97,52.4,49,62.7,eye-5],
  [99,52,50,63,eye-8],[102,52.4,52,63.7,eye-12],[106,53,53,64,eye-17],
  [112,54,53,64,eye-25],[120,54,51,63,eye-36],[128,53,48,60,eye-48],
  [136,51,44,57,eye-61],[145,47,38,51,eye-75],[154,39,30,43,eye-88],
  [162,27,19,30,9],[166,15,10,18,7],[168,.2,-3,4,4]
 ];
 // Subdivide wide gaps at cheek, jaw and brow without shifting atlas anchors.
 for(let k=rows.length-3;k>=2;k--){
  const a=rows[k],b=rows[k+1];
  if(b[0]-a[0]<5||b[0]>145)continue;
  const mid=a.map((v,j)=>(v+b[j])*.5);
  for(let j=1;j<=3;j++){
   const p=rows[k-1],n=rows[k+2],h=b[0]-a[0];
   mid[j]+=h*((b[j]-p[j])/(b[0]-p[0])-(n[j]-a[j])/(n[0]-a[0]))*.125
  }
  rows.splice(k+1,0,mid)
 }
 const columns=88;
 rings(columns,rows.length-1,(a,t,i)=>{
  const [y,rx,front,back,scan]=rows[i],q=cos(a),sn=sin(a);
  const x=rx*w*sn,ax=abs(x);
  const center=mix(30,-5,smooth((y-chin+2)/36));
  let z=q>0?pow(q,.77)*(front-center)+center:q*(Math.max(2,back+center))+center;
  // Profile: nasal bridge, tip, nostrils, orbital recess, cheek and upper lip.
  const form=gauss(x,8.1+arch)*gauss(y-79,19)*11*bridge+gauss(x,9.5)*gauss(y-70,6)*8.1*tip
   +gauss(ax-10,5)*gauss(y-68,4)*6-4.4*gauss(ax-22,11)*gauss(y-94,8)
   +(3.2+arch+(full?.8:0))*gauss(ax-29,14)*gauss(y-79,10)+2.2*gauss(x,19)*gauss(y-51,4)
   +1.8*gauss(ax-19,12)*gauss(y-105,4)+1.2*gauss(x,15)*gauss(y-45,3)
   +1.8*gauss(ax-21,10)*gauss(y-93,4.8)
   -1.35*gauss(ax-17,4.6)*gauss(y-57,8)+1.6*j*gauss(x,13)*gauss(y-36,6);
  z+=form*smooth(q*2)*(female?.83:1);
  const u=middle+radius*(x/(53*w))*(.965+.045*q);
  const feather=smooth((q-.21)/.49)*smooth((y-chin+2)/10)*smooth(((croppedHair?130:144)-y)/20);
  const base=new Color(chinTone).lerp(new Color(tan),smooth((y-36)/33));
  return [x,y,z,tint(base,.76+.22*clamp((y-35)/50)),(tile%4*256+u)/1024,(Math.floor(tile%24/4)*256+scan)/1536,feather]
 });
 // Taper the neck from the jaw into the collar.
 rings(28,5,(a,t,i)=>{
  const r=[44,40,35,31,31,35][i]*(female?.93:1);
  return [r*w*sin(a),[-58,-38,-16,8,32,51][i],r*cos(a)-9,
   tint(tan,[.35,.54,.67,.52,.42,.45][i]*(.89+.15*cos(a+.22)+.17*cos(3*a+.45)))]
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
  // Fine swept ridges break up highlights on the temples and crown.
  if(!['bucket','beret','toque','cap','flatcap','topper'].includes(cut)){
   for(const s of [-1,1])for(let i=0;i<8;i++){
    const a=(.72+.135*i)*s,q=cos(a);
    const y0=46+65*smooth((q+.67)/1.25)+smooth((q-.38)*2.7)*(25+5*sin(a*3+.6));
    let strand=[];
    for(let n=0;n<7;n++){
     const t=n/6,b=a+s*t*(cut==='tail'||cut==='bun'?.99:.35);
     const y=mix(y0+2,159,t),r=sqrt(Math.max(0,1-pow((y-108)/(60+height),2)));
     strand.push([sin(b)*(58.7*w+height*.18)*r,y,-6+(cos(b)<0?67.6:66.6)*r*cos(b)])
    }
    tube(strand,[.1,.58,.9,1.2,1,.64,.08],tint(hair,1.6+(.53*cos(i*5))),.86,5)
   }
  }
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
     const start=pos.length/3;
     for(let i=-2;i<=2;i++)tube([[0,y,z],[i*6,142,-83],[i*10,109,-102],[i*10+12,66,-111],[i*6+25,19,-109],[i*5+38,-9,-107]],
      [12,18,18,14,8,.1],i%2?tint(dye,1.42):hair,.84,8)
     loose.push([start,pos.length/3,false])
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
   const q=cos(a),y=mix(77+51*q,171,t);
   const r=sqrt(Math.max(0,1-((y-108)/63)**2));
   const fade=smooth((t-.03)/.54);
   const shadow=cut==='bald'?.085:mix(.14,.7+.055*sin(a*7)*sin(t*27),fade);
   const color=tint(tan,.87+.08*q).lerp(new Color(0x251b1d),shadow);
   return [(57.8+1.5*fade)*w*r*sin(a),y,-5+(q>0?63.5:66)*r*q,color]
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
  const start=pos.length/3;
  tube([[-42,22,-20],[-72,35,-68],[-60,16,-116],[-56,21,-169]],[8,17,13,0],col,.6);
  loose.push([start,pos.length/3,true])
 }
 if(gear==='cam')for(const s of [-1,1])tube([[s*37,82,38],[s*47,87,24]],3,0xffe2c3);
 if(gear==='hoops'&&cut==='buns')for(const s of [-1,1])oval(s*31,79,46,3,3,2,gold);
 // Sideburns and tapered bristles follow the contours of the painted beard.
 if([1,4,5,7,8,13,21,22,38,41,43].includes(tile)){
  const beard=new Color(0x231820);
  const long=[1,7,13,21,43].includes(tile);
  for(let i=-10;i<=10;i++){
   const a=i/10,dx=a*(long?32:17),k=abs(a);
   const top=29+k*k*(long?7:2),z=50-k*k*(long?9:4);
   tube([[dx,top,z-2],[dx*.92,top-6,z-1],[dx*.81,top-(long?15:10)+2*cos(i*7),z-6]],
    [1.6,1.75,.05],tint(beard,.74+cos(i*9)*.3),.64,5)
  }
 }
 const head=finish(material,f.key+'-head');head.position.y=-.004;
 installExpressions(head,columns*rows.length,w,tan);
 // Delay the tip behind the root, then settle. Calculate against rest data,
 // never the previous frame, since two fighters share the renderer.
 if(loose.length){
  const position=head.geometry.attributes.position,face=head.userData.pose;
  head.userData.pose=(clip,t,lids)=>{
   face(clip,t,lids);
   const power=clip.startsWith('viral_')||clip.startsWith('ko_')?1:
    ['kick','heavy','toss','riposte','rising','spin','airkick'].includes(clip)?.69:0;
   const sway=power*Math.sin(PI*t)**2;
   for(const [start,end,scarf] of loose)for(let i=start;i<end;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
    const tip=smooth(scarf?(-z-40)/128:(150-y)/155);
    const u=(t-tip*.115)*PI*3.2,amount=tip*sway;
    position.setXYZ(i,x+16*amount*sin(u),y+(scarf?27:13)*amount*cos(u),z+23*amount*sin(u-.65))
   }
   position.needsUpdate=true
  }
 }
 return head
}

// Weights are evaluated once in the rest pose. Only the inner facial surface
// moves. Facial expressions never pull on hair, glasses or headwear.
function installExpressions(head,count,w,tan){
 const {position,color}=head.geometry.attributes;
 const controllable=[];
 for(let i=0;i<count;i++){
  const x=position.getX(i),ax=abs(x),y=position.getY(i),z=position.getZ(i);
  if(z<17||y<16||y>122)continue;
  const socket=gauss(ax/w-21.5,13.6),line=92+(ax/w-21)*.11;
  const blink=smooth((16-abs(ax/w-21.5))/5)*smooth((8.3-abs(y-line))/3.4);
  const brow=gauss(y-106,6)*socket,cheek=gauss(y-74,10)*gauss(ax-25,15);
  const jaw=smooth((58-y)/17)*smooth((z-18)/20);
  const lid=new Color(tan).multiplyScalar(.91-.68*gauss(y-line,1.6));
  controllable.push({i,x,y,z,brow,cheek,jaw,blink,line,alpha:color.getW(i),lid})
 }
 let prior='';
 head.userData.pose=(clip,t,closed)=>{
  const hit=clip==='hit',taunt=clip==='trash',viral=clip.startsWith('viral_');
  const effort=hit?1:taunt?Math.sin(t*PI):['idle','walk','guard','lowguard','crouch','jump'].includes(clip)?0:gauss(t-.46,viral?.24:.19)*smooth(t/.14)*smooth((1-t)/.22);
  const lids=hit?1:closed;
  const token=[lids,effort,+taunt,+hit,+viral].join('/');
  if(prior===token)return;
  prior=token;
  for(const p of controllable){
   const {i,x,y,z,brow,cheek,jaw,blink,line,alpha,lid}=p;
   const shut=blink*lids;
   const drop=effort*jaw*(taunt?6.2:hit?4:viral?3.7:1.9);
   const lift=effort*(taunt?3.3:viral?-3.5:-2.8)*brow;
   position.setXYZ(i,x*(1+.017*cheek*effort),y+lift-drop+cheek*effort*1.8+(line-y)*.19*shut,z+shut*1.5+effort*(cheek*1.6+brow*.8)-drop*.39);
   if(blink)color.setXYZW(i,lid.r,lid.g,lid.b,alpha*(1-shut))
  }
  position.needsUpdate=true;color.needsUpdate=true
 }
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
 float shoulder=smoothstep(.64,.755,v.y)*(1.-arm);
 float mass=shape.z;
 // Local volume follows the limbs, preserving the original foot and wrist anchors.
 float thigh=smoothstep(.08,.21,v.y)*(1.-smoothstep(.34,.48,v.y));
 float upper=arm*(1.-smoothstep(.24,.365,abs(v.x)));
 float girth=(.03+.15*mass)*upper;
 transformed.y+=girth*(v.y-.753);
 transformed.z+=girth*(v.z+.027);
 transformed.z+=thigh*(v.z+.027)*(.06+.19*mass);
 transformed.x+=thigh*(v.x-sign(v.x)*(.129-.138*v.y))*(.075+.15*mass);
 diff+=.05*mass*shoulder+.095*mass*waist;
 float extent=clamp(v.x,-.115,.115)*(1.-smoothstep(.235,.39,abs(v.x)));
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
float aa=clamp(.55*fwidth(rest.x),.0004,.006);
float band=2.-smoothstep(.013-aa,.013+aa,abs(x-.224))-smoothstep(.004-aa,.004+aa,abs(x-.251));
float piping=1.-smoothstep(.0035-aa,.0035+aa,abs(x-(.056+.018*sin(y*6.))));

vec3 jacket=coat*fabric;
vec3 tape=trim*min(1.14,fabric);
vec3 top=mix(rgb,jacket,red);
if (y>.44 && y<.836 && x<.385) {
 if(pattern>.5){
  float mainPanel=pattern>6.5?1.:smoothstep(.012,.056,luma);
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
  }else if(pattern<6.5){ // cut sleeve
   if(x>.202&&x<.36)fabricCol=skinTone*(.71+.4*fabric);
   detail=band+step(abs(x-.18),.01);
   if(arm<.5&&y<.64)fabricCol*=.78;
  }else if(pattern<7.5){
   float slash=abs(y-.517-x*.84);
   detail=max(step(slash,.021),step(abs(slash-.038),.004));
   if(arm>.5)detail=max(band,step(abs(x-.32),.019));
   fabricCol*=.8+smoothstep(.51,.74,y)*.36;
  }else{
   float diamond=abs(fract(31.*rest.x)-.5)+abs(fract(31.*y)-.5);
   float embroider=step(abs(diamond-.35),.086);
   float panel=max(step(x,.048),step(abs(y-.492),.024));
   if(arm>.5)panel=max(step(abs(x-.19),.033),step(abs(x-.341),.045));
   detail=max(panel*embroider,step(abs(x-.051),.002));
   fabricCol=coat*fabric*vec3(1.,.98,.95);
   if(arm>.5&&x>.36)fabricCol=denim;
  }
  top=mix(rgb,fabricCol,mainPanel);
  top=mix(top,tape,clamp(detail,0.,1.));
 }
 if(pattern>6.5){
  // Fine dobby weave on the formal shirt and a dark rib knit on the hoodie.
  float weave=.03*sin(y*860.)*sin(rest.x*750.);
  top*=1.+weave;
 }
 top=mix(top,tape,crest);
 if(y<.477&&pattern>.5)top*=.62;
}
vec3 pants=denim*clamp(1.+(luma-.034)*10.,.4,2.35);
if(leg>.0&&shoe<1.){
 float side=abs(x-(.163-.13*y));
 pants=mix(pants,coat*1.14,(1.-smoothstep(.0045-aa,.0045+aa,side))*.76);
 pants=mix(pants,trim,step(abs(y-.15),.005)*.78);
}
diffuseColor.rgb=mix(top,mix(pants,mix(rgb,jacket,red),shoe),leg);
`;
const costume={varsity:0,track:1,sport:1,neon:1,tech:1,hood:1,jacket:1,
 utility:2,camp:2,vest:2,denim:2,rock:2,comic:3,stage:3,dealer:3,polo:3,
 barong:4,apron:5,grill:5,bib:5,power:6,tee:6};
export async function wardrobe(scene,skin,contour,fighters,styles){

 const loader=new TextureLoader();
 const mats=await Promise.all(['faces-a.webp','faces-b.webp'].map(async name=>{
  const texture=await loader.loadAsync('./'+name);
  texture.colorSpace=SRGBColorSpace;texture.flipY=false;texture.anisotropy=4;
  const m=new MeshLambertMaterial({map:texture,side:DoubleSide,vertexColors:true});
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 tone=texture2D(map,vMapUv,-.35).rgb;
    diffuseColor.rgb=mix(vColor.rgb,tone*1.16,vColor.a);
   `).replace('#include <color_fragment>','')
  };
  return m
 }));
 // Replace the original head and hands once, preserving sleeve seams.
 const geo=skin.geometry,index=geo.index.array,verts=geo.attributes.position,lower=[];
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  const hand=abs(verts.getX(a)+verts.getX(b)+verts.getX(c))/3>.395;
  if(!hand&&(verts.getY(a)+verts.getY(b)+verts.getY(c))/3<.827)lower.push(a,b,c)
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
 const looks=new Uint8Array(fighters.length),models=new Map();
 const sockets=['Head','Chest','HandL','HandR'].map(name=>scene.getObjectByName(name));
 let current;
 function remove(model){
  for(const part of model.parts){part.removeFromParent();part.geometry.dispose()}
 }
 return {
  uniforms,get parts(){return current.parts},
  look(id){return looks[id]},
  change(id,value){
   if(fighters[id]&&Number.isInteger(value)&&value>=0&&value<=2)looks[id]=value
  },
  select(id){
   const f=fighters[id],s=styles[id],look=looks[id],key=id*3+look;
   if(current?.key===key)return;
   if(current)for(const part of current.parts)part.removeFromParent();
   current=models.get(key);
   if(!current){
    if(models.size>=6){
     const oldest=models.keys().next().value;
     remove(models.get(oldest));models.delete(oldest)
    }
    const m=mats[faces[f.key][0]>=24?1:0];
    current={key,kit:costumeFor(f,s,look),parts:[makeHead(f,s,m),makeJacket(f,s,m,look),makeGlove(f,s,m,look,1),makeGlove(f,s,m,look,-1)]}
   }
   models.delete(key);models.set(key,current);
   current.parts.forEach((mesh,i)=>sockets[i].add(mesh));
   const female=f.gender==='woman',kit=current.kit;
   const mass=f.key==='vera'||f.key==='iron'?1:clamp((s.build-.99)*3.5);
   uniforms.shape.value.set(s.build/(female?1.025:1.055),+female,mass);
   uniforms.cloth.value.set(kit.pattern,look,0);
   uniforms.coat.value.copy(kit.cloth);uniforms.trim.value.copy(kit.trim);
   uniforms.denim.value.copy(kit.pants).multiplyScalar(f.key==='iron'?.66:1);
   uniforms.skinTone.value.set(faces[f.key][7]);
   scene.scale.y=1+(s.tall-1)*.80;
  },
  animate(name,t,blink){current.parts[0].userData.pose(name,t,blink)},
  dispose(){
   for(const m of models.values())remove(m);
   models.clear();for(const m of mats){m.map.dispose();m.dispose()}
  }
 }
}
