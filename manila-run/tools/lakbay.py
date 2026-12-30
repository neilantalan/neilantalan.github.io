"""Connected Philippine road trip. Units are metres. All locations are fictional."""
import base64, math, random, struct
from math import pi, cos, sin, hypot, atan2
from maynila import install
from meshpack import pack

# Each of these points belongs to the original survey. Chart transitions
# change only the coordinate origin. World position and heading stay fixed.
ORIGINS=[[0,0,0],[1500,-142.126,0],[-3000,-84.057,6],[-1500,-222.67,30],[3000,-209.792,54]]
LINKS=[(2,122,3,216,'Batangas Cove','Coral coast'),(3,95,0,0,'Silang','Volcanic foothills'),
       (0,8,1,153,'Bulacan','Rice fields'),(1,59,4,399,'Benguet','Mountain terraces')]
PORTS=[(a,i,s) for a,i,b,j,_,_ in LINKS for a,i,s in [(a,i,1),(b,j,-1)] if a]
def clear_cut(area,x,curve):
    return max([min(90,max(0,side*(x-curve[i][0])-25)*.7) for a,i,side in PORTS if a==area]+[0])
def smooth(t):
    t=min(1,max(0,t));return t*t*(3-2*t)
def pack_mesh():
    return pack(struct.pack('<4sII',b'JRM1',len(verts),len(indices))+b''.join(verts)+struct.pack('<%dI'%len(indices),*indices))
def unpack(s):
    b=base64.b64decode(s);o=bytearray();i=4
    while i<len(b):
        k=b[i];i+=1
        if k<128:o+=b[i:i+k+1];i+=k+1
        else:
            d=b[i]+256*b[i+1];i+=2
            for _ in range(k-125):o.append(o[-d])
    return o
def city_exits(mesh):
    # Trim the existing eastern and western seawalls at their ends. Clear
    # only distant decoration in the approach lanes. Idempotent on rebuild.
    raw=unpack(mesh);n=struct.unpack_from('<I',raw,4)[0]
    remove=set()
    for i in range(12,12+20*n,20):
        x,y,z=struct.unpack_from('<3f',raw,i)
        if 412.55<abs(x)<413.43 and -214<y<-210 and z<1.3:
            struct.pack_into('<f',raw,i+4,-186.5)
        if abs(x)>415 and y<72:
            remove.add((i-12)//20)
    # Remove each backdrop block as a whole so no sliced facade remains.
    # The backdrop generator emits 24 vertices per box and 2 boxes per tower.
    first=next((i for i in range(n-1)
                if raw[12+i*20+19]==8 and abs(struct.unpack_from('<f',raw,12+i*20)[0])>500),None)
    if first is not None:
        while abs(struct.unpack_from('<f',raw,12+first*20)[0])>500 and first>0:
            first-=1
        first+=1
        for i in range(first,n-47,48):
            x,y,z=struct.unpack_from('<3f',raw,12+i*20)
            if raw[12+i*20+19]!=8 or abs(x)<415 and abs(y-100)<400:break
            if any(k in remove for k in range(i,i+48)):remove.update(range(i,i+48))
    start=12+20*n
    faces=[tri for tri in struct.iter_unpack('<III',raw[start:]) if remove.isdisjoint(tri)]
    if len(faces)*12!=len(raw)-start:
        raw[start:]=b''.join(struct.pack('<III',*tri) for tri in faces)
        struct.pack_into('<I',raw,8,3*len(faces))
    return pack(bytes(raw))
verts=[];indices=[]
def flush(assets,key):
    assets[key]=pack_mesh();verts.clear();indices.clear()
def face(pts,color,k=10):
    a,b,d=pts[:3];v=[b[i]-a[i] for i in range(3)];u=[d[i]-a[i] for i in range(3)]
    normal=[v[i-2]*u[i-1]-v[i-1]*u[i-2] for i in range(3)]
    n=math.sqrt(sum(t*t for t in normal)) or 1
    start=len(verts)
    for pt in pts:verts.append(struct.pack('<3f4b4B',*pt,*(round(t*127/n) for t in normal),0,*color,k))
    for i in range(1,len(pts)-1):indices.extend((start,start+i,start+i+1))
def box(x,y,z,w,d,h,c,k=10):
    for a in range(3):
        for s in (-1,1):
            pts=[]
            for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                v=[x,y,z];v[a]+=s*[w,d,h][a]*.5
                for b,f in [((a+1)%3,i),((a+2)%3,j*s)]:v[b]+=[w,d,h][b]*f*.5
                pts.append(v)
            face(pts,c,k)
def pillar(x,y,z,r,R,h,c,k=10,n=9):
    def pt(j,t):
        a=2*pi*j/n;w=R if t else r
        return (x+w*cos(a),y+w*sin(a),z+t*h)
    for j in range(n):face([pt(j,0),pt(j+1,0),pt(j+1,1),pt(j,1)],c,k)
    if R:face([pt(j,1) for j in range(n)],c,k)
def disk(x,y,z,r,c,k=10):
    face([(x,y+r*cos(i*pi/10),z+r*sin(i*pi/10)) for i in range(20)],c,k)
text,flag,palm,jeep,wheel=install(box,verts,indices)
cream=(249,222,154);ivory=(241,232,199);glass=(9,30,49);navy=(6,14,35);gold=(255,155,9);mint=(32,220,172);wood=(92,40,18)
# Separate original palettes and symbols for each roadside business.
brands=[
 ('MekDito','BURGERS',(0,89,98),(255,91,35),'burger'),
 ('JolliBiyahe','CHICKEN',(90,21,151),(255,151,13),'chicken'),
 ('Kare Kanto','CARINDERIA',(5,84,67),(252,139,13),'diner'),
 ('Silog Sa Silang','CARINDERIA',(160,48,9),(255,196,49),'diner'),
 ('Mami Mia','CARINDERIA',(2,74,117),(246,82,48),'diner'),
 ('Goto Know','CARINDERIA',(108,14,38),(250,154,15),'diner'),
 ('Inn Ka Na','BAY HOTEL',(7,64,100),(0,223,201),'hotel'),
 ('Higa Na Inn','HOTEL',(42,23,76),(255,135,83),'hotel'),
 ('Check Inn Mo','HOTEL',(16,50,60),(205,218,83),'hotel'),
 ('Sana All Suites','HOTEL',(98,18,60),(255,169,72),'hotel')]
def brand_sign(i,city=False):
    name,tag,base,accent,kind=brands[i]
    z=6.1 if city else 7.6
    # Projecting road sign with a two-sided badge, category and business name.
    box(0,0,z*.49,.21,.21,z,navy)
    w=7 if city else 8.5
    box(0,0,z,.36,w,2.83,base,15)
    box(0,0,z-1.08,.39,w,.57,accent,15)
    box(0,0,z+1.37,.39,w,.1,ivory,9)
    for s in (-1,1):
        angle=0 if s<0 else pi
        text(s*.205,0,z+.27,min(1.24,w*1.13/len(name)),name.upper(),ivory,9,angle)
        text(s*.22,0,z-1.08,.425,tag,navy,15,angle)
        disk(s*.193,0,z+2.22,1.26,base,15)
        disk(s*.213,0,z+2.22,1.09,accent,15)
        if kind=='burger':
            disk(s*.235,0,z+2.42,.73,gold,15)
            for j,c in enumerate([cream,wood,mint,gold]):box(s*.252,0,z+1.73+.196*j,.033,1.51,.18,c,15)
            for j in (-1,0,1):box(s*.28,j*.32,z+2.71-.11*abs(j),.033,.145,.052,ivory,9)
        elif kind=='chicken':
            disk(s*.227,0,z+2.36,.73,cream,15)
            disk(s*.24,.22,z+2.49,.47,(204,46,18),15)
            text(s*.26,0,z+2.11,.84,'JB',base,15,angle)
        elif kind=='hotel':text(s*.24,0,z+2.23,1.39,'H',base,15,angle)
        else:
            for j in range(3):box(s*.256,0,z+1.82+j*.187,.04,.72+j*.37,.18,ivory,9)
            for j in [-.38,0,.38]:box(s*.26,j,z+2.55,.046,.08,.43,base,15)
def place(i):
    name,tag,base,accent,kind=brands[i]
    height=5.3 if kind!='hotel' else 19.5
    stone=(86,86,80)
    box(0,0,-1.32,25,18,2.57,stone)
    box(0,0,.08,24,17.68,.16,(151,137,108))
    # Local front is +Y. Vertical signs face the length of the lane.
    if kind=='diner':
        for x in [-8.8,-4.4,0,4.4,8.8]:
            for y in [-4,4.7]:box(x,y,2.23,.22,.22,4.4,wood)
        box(0,-3.63,1.95,18,.23,3.72,base)
        for s in [-1,1]:
            face([(-10,0,5.87),(10,0,5.87),(10,s*6,4),(-10,s*6,4)],base if s==1 else accent)
            box(0,6*s,3.98,20,.29,.27,accent,15)
        for i0 in range(-9,10):
            face([(i0-.39,6.04,3.92),(i0+.4,6.04,3.92),(i0,6.04,3.22)],[gold,mint,ivory,accent][i0%4],15)
        box(0,.34,.74,14,1.2,1.3,(146,83,40))
        box(0,.34,1.48,14.55,1.39,.17,cream)
        for x in (-6,-4,-2,0,2,4,6):
            pillar(x,.32,1.57,.42,.55,.38,(94,111,113),4);pillar(x,.32,1.95,.56,.14,.14,ivory,4)
        for x in [-6,0,6]:
            box(x,4.36,.65,2.46,1.4,.19,cream)
            box(x,4.36,.37,.3,.3,.58,wood)
            for s in [-1,1]:pillar(x+1.8*s,4.38,.15,.32,.27,.53,accent)
        box(0,4.8,4.93,14,.4,1.36,base,15)
        text(0,5.06,4.93,1.05,name.upper(),ivory,9,-pi/2)
    else:
        hotel=kind=='hotel'
        box(0,-.75,height*.5,19,12.5,height,(160,137,105) if hotel else base)
        box(0,-.75,height+.15,19.9,13.1,.42,base)
        for x in (-7.35,-3.68,0,3.68,7.35):
            box(x,5.62,1.98,3.41,.28,3.25,glass,2)
            box(x,5.81,2.75,3.28,.08,.16,cream,9)
            for u in [-1,1]:box(x+u*1.51,5.83,1.97,.112,.15,3.45,ivory)
            for z in ([6.0,9.63,13.26,16.89] if hotel else []):
                box(x,5.61,z,2.61,.35,2.57,glass,2)
                box(x,6.06,z-1.29,3.53,1.49,.24,base)
                for j in (-1,1):box(x+j*1.4,6.73,z-.72,.081,.119,.99,navy)
                box(x,6.73,z-.32,3.52,.12,.117,accent,15)
                box(x-.48,5.84,z+.6,.94,.11,.44,cream,9)
        box(0,6.24,3.83,20,3.3,.39,accent,15)
        box(0,7.87,3.61,19.95,.094,.098,cream,9)
        box(0,5.86,height-.26,18,.62,1.92,base,15)
        text(0,6.23,height-.23,1.49,name.upper(),ivory,9,-pi/2)
        if not hotel:
            for x in (-7.25,6.75):
                box(x,7.44,.67,2.58,.83,.14,ivory)
                box(x,7.44,1.6,.052,.052,2.9,wood)
                pillar(x,7.44,2.79,1.52,.19,.56,accent)
            box(-8.7,.43,3.5,2,12,7,accent)
            box(-8.7,.43,7.1,2.11,12.16,.21,ivory,9)
        else:
            box(0,-1,height+1.38,6,7,2.85,stone)
            for s in (-1,1):box(9.54*s,0,height*.51,.15,.77,height,accent,9)
def decorations(assets):
    for i in range(len(brands)):
        place(i);flush(assets,'StopShop'+str(i))
        brand_sign(i);flush(assets,'StopSign'+str(i))
    for i in [0,1,2,7]:
        brand_sign(i,True);flush(assets,'CitySign'+str(i))
    # Banderitas beside the storefront. The canopy is clear of both lanes.
    for x in (-11.5,11.5):
        box(x,0,2.04,.13,.15,5.3,wood)
    for n in range(24):
        u=n/24;v=(n+1)/24
        x=23*u-11.5;y=23*v-11.5;h=4.62-.84*sin(pi*u);k=4.62-.84*sin(pi*v)
        face([(x,0,h),(y,0,k),((x+y)/2,0,(h+k)*.5-.78)],(mint,gold,(215,28,38),ivory,(15,105,224))[n%5],15)
        face([(x,0,h),(y,0,k),(y,0,k+.04),(x,0,h+.04)],navy)
    flush(assets,'Fiesta')
    # Layered pine, coconut, and banana trees are shared instances.
    for i in range(3):
        if i==0:
            pillar(0,0,-.5,.35,.13,8,(83,49,25))
            for j in range(5):pillar(0,0,1.2+j*1.43,2.77-.36*j,.04,4.32,(12+j*3,60+j*6,38))
        else:
            h=7.5 if i==1 else 3.6
            pillar(0,0,-.65,.39,.17,h+.65,(101,67,33))
            for j in range(9):
                a=j*pi*2/9;r=4.42 if i==1 else 2.65
                c,s=cos(a),sin(a);b=h+1.14+(j%3)*.41
                mid=(c*r*.51,s*r*.51,b)
                for t in (-1,1):
                    edge=(mid[0]+s*t*.66,mid[1]-c*t*.66,b-.52)
                    face([(0,0,h),mid,edge],(13,81,29))
                    face([edge,mid,(c*r,s*r,h-1.61+(j%2)*.57)],(39,121,28))
                if j%3==1:pillar(c*.26,s*.26,h-.62,.24,.29,.57,(110,74,3))
        flush(assets,'IslandTree'+str(i))
    # An outrigger banca.
    for s in [-1,1]:
        box(0,2.7*s,.06,8,.22,.21,ivory)
        box(s*2.5,0,.49,.16,5.7,.12,cream)
        face([(-5,0,0),(5,0,0),(6,0,1.31),(4,1.19*s,.95),(-4,1.19*s,.95),(-6,0,1.31)],(6,94,147))
        box(0,.98*s,.92,8.8,.21,.21,gold,15)
        for x in [-2,2]:box(x,.68*s,1.87,.09,.095,2.18,wood)
    box(0,0,3.06,5.4,2.51,.22,(193,36,5))
    flush(assets,'Banca')

def assemble(assets,meshes,areas,curves):
    assets['District']=city_exits(meshes['District'])
    decorations(assets)
    rng=random.Random(932322)
    result={'origins':ORIGINS,'roads':[],'brands':[[x[0],x[1],x[-1]] for x in brands]}
    business=[[0,2,6],[1,3,7],[0,4,8],[1,5,9]]
    def end(a,i):
        x,y=curves[a][i] if a else (400 if i==8 else -400,-200)
        return x+ORIGINS[a][0],y+ORIGINS[a][1]
    def surface(a,x):
        _,_,_,rise,wave,scale,_=areas[a];u=x-ORIGINS[a][0]+66
        return ORIGINS[a][2]+rise*u+wave*scale*sin(u/scale)
    for j,(a,i,b,k,name,terrain) in enumerate(LINKS):
        x0,y0=end(a,i);x1,y1=end(b,k)
        assert abs(y1-y0)<.002
        y0=round(y0,3);span=x1-x0;N=160;step=span/N
        z0=surface(a,x0);z1=surface(b,x1)
        def pos(t):
            x=x0+t*span
            # Flat junctions, then an undulating main road and a second scenic route.
            u=min(1,max(0,(t-.08)/.84));w=sin(pi*u)**2
            y=y0+w*([44,-43,24,-54][j]*sin(2*pi*u)+[21,5,-11,21][j])
            v=min(1,max(0,(t-.15)/.7))
            other=y+sin(pi*v)**2*[-143,137,126,164][j]
            z=z0+(z1-z0)*smooth((t-.04)/.92)+w*[-4.5,12,3,13][j]+w*sin(2*pi*t)*[1,4,2,-9][j]
            z+= (surface(a,x)-z0)*(1-smooth((x-x0-24)/85))
            z+= (surface(b,x)-z1)*(1-smooth((x1-x-24)/85))
            return x,y,other,z
        rows=[]
        for n in range(N+1):
            t=n/N;values=list(pos(t));r=pos(t+.0002);l=pos(t-.0002)
            values.extend([(r[c]-l[c])/(.0004*span) for c in [1,2]])
            rows.append([round(v,5) for v in values])
        road={'name':name,'land':terrain,'a':a,'b':b,'from':i,'to':k,'rows':rows,'sites':[],'trees':[]}
        result['roads'].append(road)
        # The main route has a burger/chicken house and a carinderia.
        # The alternate route has a hotel on its outer shoulder.
        side=1 if j==0 else -1
        for n,branch,direction,brand in [(51,0,side,business[j][0]),(103,0,side,business[j][1]),(83,1,-side,business[j][2])]:
            road['sites'].append([n,branch,direction,brand])
        def point(n,branch,side,z):
            x,y,o,h,p,q=rows[n];s=q if branch else p
            return x,(o if branch else y)+side*hypot(1,s),h+z
        for n in range(N):
            # Continuous terrain underneath each road, with field levees and individual terraces.
            def turf(l,r,za,zb,col,mat=10):
                face([(x,y0+u,z+h) for (x,_,_,z,*__),u,h in [(rows[n],l,za),(rows[n+1],l,za),(rows[n+1],r,zb),(rows[n],r,zb)]],col,mat)
            ground=[(176,134,72),(39,88,34),(99,122,27),(33,77,32)][j]
            turf(-370,368,-1.1,-1.1,ground)
            for branch in range(2):
                if branch and not (24<=n<136):continue
                def strip(d1,d2,h1,h2,color,mat=10):
                    face([point(n,branch,d1,h1),point(n+1,branch,d1,h1),point(n+1,branch,d2,h2),point(n,branch,d2,h2)],color,mat)
                gap=abs(rows[n][1]-rows[n][2]);end_gap=min(n,N-1-n)
                if end_gap<1:continue
                # At the split, one apron joins both paths without a painted wall or collision seam.
                z=.065 if end_gap<4 else (.038 if not branch else .055)
                strip(-10.5,10.5,z,z,(13,18,28) if not branch else (24,26,26),24)
                if (not branch or gap>24) and end_gap>=4:
                    strip(-.126,.126,z+.028,z+.028,gold,15)
                for sign in (-1,1):
                    inner=sign*(1 if j==0 else -1)*(1 if branch else -1)>0
                    if inner and gap<32 and 22<=n<=137:continue
                    strip(9.35*sign,9.56*sign,z+.023,z+.023,ivory,15)
                    strip(10.5*sign,12.9*sign,z,-.08,(60,57,49))
                    strip(12.9*sign,13.1*sign,-.08,-1.37,(70,57,44))
                    if n%2==0 and end_gap>=4:strip(4.9*sign,5.04*sign,z+.031,z+.031,(189,180,139),15)
                    if n%5==0 and end_gap>=5:
                        x,y,h=point(n,branch,sign*13.03,0)
                        box(x,y,h+.39,.18,.18,.92,navy)
                        box(x,y,h+.845,.193,.2,.17,gold,9)
            if j==0:
                # Turquoise shallows and a band of foam beside the southern beach.
                turf(-465,-221,-.82,-.82,(7,85,122),14);turf(-221,-186,-.81,-.81,(6,143,147))
                turf(-186,-183,-.78,-.78,(142,215,198))
                turf(-183,-173,-.76,-.76,(218,182,93))
                if n%10==4 and 30<n<132:
                    x,_,_,h,*_=rows[n]
                    for uid in range(3):
                        xx=x+uid*5.6;yy=y0-167-(uid%2)*5.2
                        box(xx,yy,h+.2,.12,.12,3.5,wood)
                        pillar(xx,yy,h+1.85,2.48,.14,.9,[gold,(0,90,139),(185,34,26)][uid])
                        box(xx+1.22,yy,h-.48,.83,2.85,.3,ivory)
            if j in (2,3):
                for m in range(8):
                    start=(-1 if m<4 else 1);row=m%4
                    y=start*(((52 if j==2 else 63) if start<0 else (154 if j==2 else 220))+row*36)
                    col=[(118,148,29),(159,166,43),(43,101,44),(78,138,25),(19,91,90)][(row+int(n//14)+j)%5]
                    height=(row*6.7 if j==3 else .04)-.71
                    turf(y,y+start*35.5,height,height,col)
                    turf(y+start*35.5,y+start*36,height,height+(6.7 if j==3 else .01),(88,66,30))
                    if n%14==0:turf(y,y+start*35.5,height+.05,height+.05,(69,86,18))
            if n%13==6 and n>20 and n<140:
                x,y,other,h,_,_=rows[n];side=1 if j==0 else rng.choice([-1,1])
                y=y0+side*(269+rng.uniform(0,101))
                pillar(x,y,h-37,rng.uniform(76,122),rng.uniform(10,28),rng.uniform(49,143) if j!=2 else rng.uniform(41,59),(19,57+j*4,43),10,8)
            # Maintain short roadside groves in the wide parts of the forks.
            if n%3==0 and gap>73:
                x,y,other,h,_,_=rows[n]
                road['trees'].append([n,round((y+other)*.5+9*sin(n*.59),3),0 if j==3 else (1+n%2)])
            if j==2 and 21<n<144 and n%22==0:
                x,y,_,h,_,_=rows[n]
                y=y0-58
                box(x,y,h+2,.25,.25,6.4,wood)
                for s in [-1,1]:
                    box(x+s,y,h+3.46,1.35,.36,.3,wood)
                    box(x+s*1.59,y,h+3.73,.22,.21,.5,ivory)
                # Small thatched shelters at the field edge.
                for xx in [-2,2]:
                    for yy in [-2,2]:box(x-6+xx,y+yy,h+.7,.19,.2,3.8,wood)
                box(x-6,y,h+.21,5,5,.27,(126,77,35))
                for side in [-1,1]:
                    face([(x-9,y,h+3.91),(x-3,y,h+3.91),(x-3,y+side*3.2,h+2.29),(x-9,y+side*3.2,h+2.29)],(157,91,23))
            if 14<n<146:
                for sign in (-1,1):
                    x,y,alt,z,_,_=rows[n]
                    Y=(max(y,alt) if sign==1 else min(y,alt))+sign*rng.uniform(24,62)
                    if any(abs(n-spot[0])<5 and sign==spot[2] for spot in road['sites']):continue
                    if j==0 and Y<y0-171:continue
                    if j==2 and n%3:continue
                    if n%2 or j==3:road['trees'].append([n,round(Y,3),0 if j==3 else rng.choice([1,1,2])])
        if j==1:
            x,y,_,z,*_=rows[78]
            pillar(x+117,y0-183,z-42,135,27,141,(36,60,54),10,16)
            pillar(x+117,y0-183,z+98,28,23,7,(60,46,37),10,16)
            pillar(x+117,y0-183,z+104,22,18,1.3,(12,90,104),10,16)
        if j==2:
            for n in range(18,145,29):
                x,y,_,z,*_=rows[n]
                for u in [-1,1]:
                    box(x,y0-94+u*5,z+1,7,.32,4,wood)
                box(x,y0-94,z+1.31,7.55,9,4,(169,120,63))
                for sign in (-1,1):face([(x-4.7,y0-94,z+5.4),(x+4.7,y0-94,z+5.4),(x+4.7,y0-94+sign*6,z+3.3),(x-4.7,y0-94+sign*6,z+3.3)],(132,35,17))
        flush(assets,'Island'+str(j))
        # Roadside direction boards along both approaches.
        for direction,name0,n0 in [(1,areas[b][0],11),(-1,areas[a][0],149)]:
            x,y,_,z,*_=rows[n0];y-=direction*14.7
            ang=0 if direction==1 else pi
            box(x,y,z+2,.25,.25,5,navy)
            box(x,y,z+5.08,.29,14.1,3.61,(2,52,47),15)
            box(x,y,z+6.84,.34,14.15,.125,mint,9)
            text(x-.16*direction,y,z+5.72,1.1,name.upper(),ivory,9,ang)
            text(x-.16*direction,y,z+4.2,.92,'TO '+name0.upper(),mint,9,ang)
        flush(assets,'HighwaySigns'+str(j))
    return result
