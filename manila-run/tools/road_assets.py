"""Rebuild Manila Run's v0.23 roads, districts and landmarks from source.

Run with Python 3.10 or newer. The default verifies existing assets.
Use --write after editing the Flyovers table in index.html or this generator.
The course geometry and regional slopes come from index.html.
"""
import argparse
import json
import math
import random
import struct
from math import atan2, cos, hypot, pi, sin, sqrt
from pathlib import Path
from tempfile import TemporaryDirectory

from maynila import install
from meshpack import pack
from lakbay import PORTS, clear_cut, assemble


def bake_roads(dst, curves, areas, decks):
    v=[];ix=[];rng=random.Random(220);steel=(27,39,56);cream=(214,200,150);gold=(255,151,8);aqua=(9,234,170);blue=(4,40,104);green=(11,57,29);red=(175,23,12)
    def poly(p,c,k=10):
        i=len(v);a,b,d=p[:3];u=[b[j]-a[j] for j in range(3)];w=[d[j]-a[j] for j in range(3)]
        n=[u[j-2]*w[j-1]-u[j-1]*w[j-2] for j in range(3)]
        length=math.sqrt(sum(t*t for t in n)) or 1
        for pt in p:v.append(struct.pack('<3f4b4B',*pt,*(round(t*127/length) for t in n),0,*c,k))
        for j in range(1,len(p)-1):ix.extend([i,i+j,i+j+1])
    def box(x,y,z,w,d,h,c,k=10):
        for a in range(3):
            for s in (-1,1):
                p=[]
                for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    t=[x,y,z];t[a]+=s*[w,d,h][a]/2
                    for b,q in [((a+1)%3,i),((a+2)%3,j*s)]:t[b]+=[w,d,h][b]*q/2
                    p.append(t)
                poly(p,c,k)
    def cone(x,y,z,r,h,c,k=10,steps=7):
        for j in range(steps):
            poly([(x+r*cos(i*2*pi/steps),y+r*sin(i*2*pi/steps),z) for i in [j,j+1]]+[(x,y,z+h)],c,k)
    def save(name):
        (dst/(name+'.jrm')).write_bytes(struct.pack('<4sII',b'JRM1',len(v),len(ix))+b''.join(v)+struct.pack('<%dI'%len(ix),*ix))
        print(name,len(v),len(ix)//3);v.clear();ix.clear()
    text,flag,palm,jeep,wheel=install(box,v,ix)
    for area,curve in enumerate(curves):
        name,e,n,rise,wave,scale,_=areas[area]
        spans=decks[area]
        D=[0.]
        for a,b in zip(curve,curve[1:]):D.append(D[-1]+hypot(a[0]-b[0],a[1]-b[1]))
        def lift(d):
            for lo,hi,peak in spans:
                if lo<d<hi:
                    t=min(1,min(d-lo,hi-d)/(.41*(hi-lo)))
                    return peak*t*t*(3-2*t)
            return 0.
        def height(x):return rise*(x+66)+wave*scale*sin((x+66)/scale)
        def ribbon(j,d,h=0):
            N=len(curve);j%=N;x,y=curve[j]
            b=curve[(j+1)%N];a=curve[(j-1)%N]
            if not area and j==0:a=curve[0]
            if not area and j==N-1:b=curve[-1]
            theta=atan2(b[1]-a[1],b[0]-a[0])
            X=x-d*sin(theta);Y=y+d*cos(theta)
            return (X,Y,height(X)+h+(lift(D[j]) if abs(d)<15 else 0)+(.011 if not area else 0))
        # Fine asphalt seams, edge paint, poured curbs, slotted drains and concrete retaining walls.
        for j in range(len(curve)-(0 if area else 1)):
            def strip(d1,d2,z1,z2,color,k=10):
                poly([ribbon(j,d1,z1),ribbon(j+1,d1,z1),ribbon(j+1,d2,z2),ribbon(j,d2,z2)],color,k)
            if not area and j in (0,len(curve)-2):continue
            raised=lift(D[j])>.005 or lift(D[(j+1)%len(D)])>.005
            lanes=4 if area>=2 else 1
            for ln in range(lanes):
                strip(-9.5+19*ln/lanes,-9.5+19*(ln+1)/lanes,0,0,(17,23,31) if raised else (13,18,27),24)
            if raised:
                strip(-13,13,-.72,-.72,(40,49,61))
                for side in [-1,1]:
                    strip(13*side,13*side,-1,-.43,(121,129,135))
                    strip(12.955*side,12.955*side,.51,.66,(245,179,33) if j%2 else (32,37,54),15)
                    strip(8.91*side,9.06*side,.036,.036,(249,177,53),15)
                    if j%3==0:
                        xx,yy,h=ribbon(j,side*12.93)
                        box(xx,yy,h+.73,.21,.21,.23,(255,157,40),9)
                    if j%4==0 and lift(D[j])>1:
                        xx,yy,h=ribbon(j,side*7.75)
                        bottom=height(xx)-(2 if area else 7)
                        box(xx,yy,(h+bottom)/2-.26,1.75,1.75,h-bottom,(85,97,113))
                        box(xx,yy,h-1.04,3,3,1.05,(60,72,85))
                    if j%5==2:
                        xx,yy,h=ribbon(j,side*12.6)
                        box(xx,yy,h+3.42,.11,.11,6.84,steel)
                        box(xx,yy,h+6.83,.41,.41,.31,(255,224,162),9)
            strip(-.13,.13,.037,.037,gold,15)
            for ss in (-1,1):
                # Leave the outward shoulder open at the highway junction.
                if any(a==area and ss==-1 and i-3<=j<i+3 for a,i,side in PORTS):
                    strip(ss*9.5,ss*13.03,0,0,(13,18,27),24)
                    continue
                strip(ss*9.5,ss*11.1,0,-.09,(23,35,45))
                strip(ss*11.1,ss*12,-.09,.23,(79,84,89))
                strip(ss*12,ss*13.05,.23,.23,(64,79,82))
                strip(ss*9.30,ss*9.48,.033,.033,cream,15)
                if j%2==0:strip(4.8*ss,4.97*ss,.035,.035,(191,186,151),15)
                if not area and j in (1,len(curve)-3):continue
                strip(13*ss,13*ss,-.48,.88,(63,65,67))
                strip(12.84*ss,13.19*ss,.88,.88,(245,165,29) if (j//2)%2 else (36,42,52),15)
                if j%5==0:
                    xx,yy,h=ribbon(j,ss*13.35)
                    box(xx,yy,h+.96,.19,.19,1.92,steel)
                    box(xx,yy,h+1.91,.23,.23,.32,aqua if not area else cream,9)
                if not area and j%13==5:
                    xx,yy,h=ribbon(j,ss*13.32)
                    box(xx,yy,h+3.2,.16,.16,6.4,steel)
                    box(xx,yy,h+6.48,.51,.51,.59,cream,9)
        if not area:
            save('Bay')
            continue
        # The rolling landscape, road edge plantings, and suburb silhouettes are generated from the actual route.
        turf=[None,(28,81,35),(25,64,44),(33,87,41),(19,56,39)][area]
        for x in range(-560,560,10):
            poly([(X,Y,height(X)-.56-clear_cut(area,X,curve)) for X,Y in [(x,-450),(x+10,-450),(x+10,500),(x,500)]],turf)
        for j in range(42):
            theta=2*pi*j/42;x=cos(theta)*630;y=sin(theta)*660
            if (abs(y)<245 and abs(x)>365) or (area==1 and abs(y+100)<300 and abs(x)>340):continue
            cone(x,y,-70,rng.uniform(105,184),rng.uniform(120,238) if area>1 else rng.uniform(67,110),(25,52,69))
        poly([(-890,-840,-49),(890,-840,-49),(890,840,-49),(-890,840,-49)],(23,71,112),14)
        for j in range(0,len(curve),2):
            d=rng.choice([-1,1])*rng.uniform(21,62);x,y,h=ribbon(j,d)
            if any(a==area and abs(y-curve[i][1])<36 and side*(x-curve[i][0])>-26 for a,i,side in PORTS):continue
            if min(hypot(x-X,y-Y) for X,Y in curve)<20:continue
            if abs(y+200)<55 and -94<x<96:continue
            if area==2 and d<0 and j%4:continue
            if area>2 and j%6:
                size=rng.uniform(8,18)
                box(x,y,h+size*.27,.4,.43,size*.66,(63,33,16))
                for zz,vv in [(.23,.21),(.48,.16),(.65,.121)]:cone(x,y,h+size*zz,size*vv,size*.46,green)
            elif area==2:
                cone(x,y,h-2,rng.uniform(8,17),rng.uniform(16,48),rng.choice([green,(39,68,35),(36,46,37)]))
            elif area==1 and j%6:
                box(x,y,h+1.5,.44,.47,5.4,(62,31,12));cone(x,y,h+2.74,3.15,5.45,(18,97,46))
            else:
                size=rng.uniform(4,15)
                box(x,y,h+size*.5-1,11,9,size+1,rng.choice([cream,(16,45,56),(96,49,27)]),8)
                box(x,y,h+size-.32,12,10,.66,[blue,red,steel][j%3])
        # District welcome board.
        box(-40,-187,height(-40)+3,.42,12,2.65,blue,15)
        for y in (-191,-183):box(-40,y,height(-40)+1,.16,.16,2,steel)
        text(-40.24,-187,height(-40)+3,1.43,name.upper(),cream)
        if area==1:
            for i in range(4):box(-7,-176,height(-7)+.6+i*1.06,15-3*i,10-2*i,1.1,(161,145,113))
            box(-7,-176,height(-7)+10,2.48,2.53,12,cream)
            cone(-7,-176,height(-7)+16,1.79,2,cream,10,4)
            box(-7,-178,height(-7)+5.5,1.04,1.16,3.45,steel)
            for x in [-22,8]:
                box(x,-182,height(x)+6,.11,.13,12,steel)
                flag(x,-182,height(x)+9.8,2.25,.42)
        if area==2:
            # Faceted open-ended tunnel along the sea road with emissive ribs.
            for x in range(-28,31,4):
                for j in range(14):
                    def arch(t,r,u):return u,-200+r*cos(t),height(u)+r*sin(t)-.2
                    a,b=pi*j/14,pi*(j+1)/14
                    poly([arch(a,15.8,x),arch(b,15.8,x),arch(b,15.8,x+4),arch(a,15.8,x+4)],(17,23,31))
                    if x%12==0:poly([arch(a,15.67,x),arch(b,15.67,x),arch(b,15.67,x+.17),arch(a,15.67,x+.17)],gold,9)
                    if x in [-28,28]:
                        xx=x if x<0 else x+4
                        poly([arch(a,15.78,xx),arch(b,15.78,xx),arch(b,20,xx),arch(a,20,xx)],(65,70,69))
            box(-28,-200,height(-28)+17.55,.62,14,2.28,steel)
            text(-28.36,-200,height(-28)+17.6,1.51,'KAYBIANG',cream)
        if area==3:
            wheel(63,-302,32,20)
            cone(170,-405,-29,116,57,(25,61,45))
            for j in range(6):box(43+12*j,-235,height(43+12*j)+4,2,2,8,steel)
        if area==4:
            for j in range(54):
                x=-145+13*(j%23);y=-233-10*(j//23)
                z=height(x)+j//23*4
                box(x,y,z+4,10,9,8,rng.choice([cream,(51,69,96),(134,67,39)]),8)
                cone(x,y,z+8,7.3,3,red,10,4)
        save(name)


def bake_worksites(out):
    v=[];idx=[]
    black=(3,4,7);glass=(4,14,25);steel=(82,94,105);chrome=(184,191,203)
    orange=(224,45,4);gold=(255,155,4);pearl=(229,231,219);blue=(6,34,204);red=(226,5,9);mint=(5,191,117)
    def face(pts,c,k=10):
        a,b,d=pts[:3];p=[b[i]-a[i] for i in range(3)];q=[d[i]-a[i] for i in range(3)]
        n=[p[i-2]*q[i-1]-p[i-1]*q[i-2] for i in range(3)]
        length=sqrt(sum(t*t for t in n)) or 1
        base=len(v)
        for r in pts:v.append(struct.pack('<3f4b4B',*r,*(round(127*t/length) for t in n),0,*c,k))
        for i in range(1,len(pts)-1):idx.extend([base,base+i,base+i+1])
    def box(x,y,z,w,d,h,color,k=10):
        for a in range(3):
            for s in (-1,1):
                pts=[]
                for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    pt=[x,y,z];pt[a]+=s*[w,d,h][a]/2
                    for b,t in [((a+1)%3,i),((a+2)%3,j*s)]:pt[b]+=[w,d,h][b]*t/2
                    pts.append(pt)
                face(pts,color,k)
    def cylinder(x,y,z,r,width,c,k=10,N=12):
        def pt(i,s):return x+r*cos(2*i*pi/N),y+s*width/2,z+r*sin(2*i*pi/N)
        for j in range(N):face([pt(j,-1),pt(j,1),pt(j+1,1),pt(j+1,-1)],c,k)
        for s in [-1,1]:face([pt(j,s) for j in range(N)][::-s],c,k)
    def tire(x,y,r=.339,w=.24):
        cylinder(x,y,r,r,w,black,3,16)
        cylinder(x,y,r,.62*r,w+.017,steel,4)
        cylinder(x,y,r,.39*r,w+.023,black,3)
        cylinder(x,y,r,.21*r,w+.025,chrome,4)
    def dump(name):
        (out/(name+'.jrm')).write_bytes(struct.pack('<4sII',b'JRM1',len(v),len(idx))+b''.join(v)+struct.pack('<%dI'%len(idx),*idx))
        print(name,len(idx)//3);v.clear();idx.clear()
    text,flag,palm,jeep,wheel=install(box,v,idx)
    assets={}
    def emit(name):
        dump(name)
        assets[name]=pack((out/(name+'.jrm')).read_bytes())
    def band(x,y,z,r,end,R,c,k=10,n=10):
        def pt(j,r,h):return x+r*cos(2*pi*j/n),y+r*sin(2*pi*j/n),h
        for j in range(n):face([pt(j,r,z),pt(j+1,r,z),pt(j+1,R,end),pt(j,R,end)],c,k)
        face([pt(j,R,end) for j in range(n)],c,k)
    def stripe(x,y,z,w,h):
        box(x,y,z,.12,w,h,(254,87,4),15)
        for j in range(5):
            u=y+w*(-.49+.197*j)
            face([(x-.064,u,z-h*.5),(x-.064,u+.082*w,z+h*.5),(x-.064,u+.174*w,z+h*.5),(x-.064,u+.092*w,z-h*.5)],pearl,9)
    navy=(4,23,78);hi=(255,79,3)
    for s in (-1,1):
        box(0,1.16*s,.08,1,.32,.16,black)
        box(0,1.16*s,1.61,.112,.114,3.1,steel)
    stripe(-.1,0,.71,3.17,.38)
    box(0,0,2.10,.15,3.4,1.98,pearl,15)
    box(-.085,0,2.48,.038,3.29,1.11,navy,15)
    box(-.085,0,1.54,.038,3.29,.71,hi,15)
    text(-.12,0,2.49,.81,'DPWH',(241,248,255),9)
    text(-.12,0,1.55,.393,'ROAD WORK',black,15)
    for s in (-1,1):box(0,1.35*s,3.16,.2,.21,.15,black)
    # Both approaches read the same message.
    box(.085,0,2.48,.038,3.29,1.11,navy,15)
    box(.085,0,1.54,.038,3.29,.71,hi,15)
    text(.12,0,2.49,.81,'DPWH',(241,248,255),9,pi)
    text(.12,0,1.55,.393,'ROAD WORK',black,15,pi)
    emit('WorksSign')
    for s in (-1,1):band(0,1.35*s,3.24,.13,3.46,.118,(255,164,15),9)
    emit('WorksBeacon')
    box(0,0,.049,.55,.55,.098,(19,22,30))
    for i,(z,h,c,k) in enumerate([(.095,.32,hi,15),(.32,.421,pearl,9),(.421,.555,hi,15),(.555,.654,pearl,9),(.654,.804,hi,15)]):
        band(0,0,z,.231-.233*z,h,.231-.233*h,c,k,8)
    emit('WorksCone')
    # Compact asphalt roller, dual drums and rollover frame.
    yellow=(248,145,5)
    for s in [-1,1]:
        cylinder(s*1.05,0,.54,.54,1.78,(53,63,72),4,16)
        cylinder(s*1.05,0,.54,.42,1.81,(22,25,32))
        cylinder(s*1.05,0,.54,.257,1.93,steel)
        cylinder(s*1.05,0,.54,.14,2,yellow)
        box(0,s*.904,.91,2.72,.125,.33,yellow)
        box(-.72,s*.72,1.93,.1,.108,1.65,black)
        box(.16,s*.72,1.93,.1,.108,1.65,black)
        box(1.5,.65*s,1.27,.16,.235,.16,pearl,9)
        box(-1.5,.65*s,1.27,.16,.235,.16,red,9)
    box(0,0,1.2,3.05,1.75,.29,yellow)
    box(.98,0,1.56,1.07,1.48,.51,yellow)
    for j in range(4):box(1.52,0,1.415+j*.094,.04,1.04,.05,black)
    box(-.47,0,1.57,.56,.75,.42,black)
    box(-.73,0,1.96,.12,.75,.56,black)
    box(-.29,0,2.8,1.82,1.92,.135,yellow)
    box(-.91,.63,2.99,.17,.17,.28,hi,9)
    emit('RoadRoller')
    # Worker holding a tamper. The knees and handle are separate from the animated body angle.
    skin=(128,65,31)
    for s in [-1,1]:
        box(.04,s*.162,.084,.35,.194,.168,black)
        box(0,s*.16,.474,.205,.184,.668,navy)
        box(0,s*.16,.36,.214,.192,.065,(231,236,124),15)
        box(.01,s*.295,1.245,.16,.139,.25,hi)
        box(.15,s*.293,1.095,.407,.137,.137,navy)
        box(.364,s*.293,1.1,.13,.14,.16,skin)
    box(0,0,.813,.272,.48,.24,navy)
    box(0,0,1.143,.292,.48,.558,hi,15)
    box(0,0,1.02,.304,.493,.063,(241,255,88),9)
    for s in [-1,1]:box(0,s*.14,1.241,.303,.064,.365,(241,255,88),9)
    band(0,0,1.39,.104,1.484,.101,skin)
    band(.025,0,1.47,.131,1.721,.155,skin)
    box(.14,0,1.612,.088,.281,.064,black)
    band(.027,0,1.68,.199,1.72,.195,gold,15)
    band(.015,0,1.72,.166,1.863,.105,gold,15)
    box(.4,0,1.115,.066,.796,.068,steel)
    box(.411,0,.744,.071,.075,.74,steel)
    box(.411,0,.397,.301,.355,.363,red)
    box(.411,0,.156,.171,.192,.269,black)
    box(.411,0,.056,.495,.521,.089,steel)
    emit('RoadCrew')
    box(0,0,.034,2.15,3.05,.015,(6,8,13))
    for side in [-1,1]:
        box(0,side*1.482,.045,2.15,.07,.012,(45,45,48))
    emit('FreshTar')
    # Irregular spalled asphalt with a chipped lip, concentric shadow, gravel and fractured edges.
    for k in range(3):
        rng=random.Random(708+k)
        radius=[.77,1.015,1.27][k]
        ring=[]
        for i in range(18):
            a=2*pi*i/18
            r=radius*rng.uniform(.84,1.16)
            ring.append((r*cos(a),r*sin(a)))
        def pt(i,f,h):
            x,y=ring[i%len(ring)];return x*f,y*f,h
        for i in range(len(ring)):
            for outer,z,inner,Z,palette in [(1.1,.038,.94,.09,[(60,52,46),(42,44,48),(63,65,68),(33,37,45)]),(.94,.09,.66,.049,[(32,20,12),(25,27,29),(9,8,7),(14,13,9)])]:
                face([pt(i,outer,z),pt(i+1,outer,z),pt(i+1,inner,Z),pt(i,inner,Z)],rng.choice(palette))
            face([pt(i,.66,.049),pt(i+1,.66,.049),(0,0,.04)],(2,2,4))
            if i%3==1:
                face([pt(i,1.04,.056),pt(i,1.55,.048),pt(i+1,1.06,.05)],(4,4,5))
                x,y,z=pt(i+1,1.21,.057);box(x,y,z,.109,.084,.075,(49,42,36))
        emit('Pothole'+str(k))
        face([pt(i,.672,.055) for i in range(len(ring))],(24,60,81),4)
        for i in [0,1,2]:box(-.14+i*.12,.14-.14*i,.058,radius*(.35+i*.04),.027,.005,(134,162,177),15)
        emit('Puddle'+str(k))
    return assets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='update embedded models')
    args = parser.parse_args()
    page = Path(__file__).resolve().parent.parent / 'index.html'
    html = page.read_text(encoding='utf8')
    def read_data(name):
        marker = 'const ' + name + '='
        start = html.index(marker)+len(marker)
        data, end = json.JSONDecoder().raw_decode(html, start)
        return data, start, end
    meshes, start, end = read_data('models')
    areas = read_data('pasa')[0]['areas']
    curves = read_data('Roads')[0]
    decks = read_data('Flyovers')[0]
    with TemporaryDirectory() as name:
        work = Path(name)
        bake_roads(work, curves, areas, decks)
        assets = {p.stem: pack(p.read_bytes()) for p in work.glob('*.jrm')}
        assets.update(bake_worksites(work))
        new_world=assemble(assets,meshes,areas,curves)
        current,lo,hi=read_data('Lakbay')
        if current!=new_world:
            if not args.write:raise SystemExit('World data needs rebuilding')
            html=html[:lo]+json.dumps(new_world,separators=(',',':'))+html[hi:]
            meshes,start,end=read_data('models')
            page.write_text(html,encoding='utf8')
    different = [k for k,v in assets.items() if meshes.get(k)!=v]
    if not different:
        print('PASS', len(assets), 'road and maintenance meshes verified')
        return
    if not args.write:
        raise SystemExit('Meshes need rebuilding: '+', '.join(different))
    meshes.update(assets)
    new = html[:start] + json.dumps(meshes, separators=(',', ':')) + html[end:]
    page.write_text(new, encoding='utf8')
    print('Updated', ', '.join(different))


if __name__ == '__main__':
    main()
