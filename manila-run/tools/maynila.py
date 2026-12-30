"""Low-poly streetscape and Philippine racing gantry. Shared by Blender and the game."""
import math as m, random,struct
from math import cos,sin,pi
def install(box,verts,ix):
    def poly(v,c,k=10):
        a,b,d=v[:3];u=[b[i]-a[i] for i in range(3)];w=[d[i]-a[i] for i in range(3)]
        n=[u[i-2]*w[i-1]-u[i-1]*w[i-2] for i in range(3)]
        mag=m.sqrt(sum(t*t for t in n)) or 1
        n=[round(127*t/mag) for t in n]
        z=len(verts)
        for q in v:verts.append(struct.pack('<3f4b4B',*q,*n,0,*c,k))
        for j in range(1,len(v)-1):ix.extend([z,z+j,z+j+1])
    cyan=(42,255,191);yellow=(255,163,4);red=(211,3,9);blue=(1,19,161);white=(239,243,248)
    chrome=(153,163,171);black=(3,5,8);glass=(5,13,23);brown=(54,32,18)
    # Each row of the condensed LED typeface is a five-bit mask.
    glyphs=dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-',[
       [14,17,17,31,17,17,17],[30,17,17,30,17,17,30],[15,16,16,16,16,16,15],[30,17,17,17,17,17,30],
       [31,16,16,30,16,16,31],[31,16,16,30,16,16,16],[15,16,16,23,17,17,15],[17,17,17,31,17,17,17],
       [31,4,4,4,4,4,31],[7,2,2,2,2,18,12],[17,18,20,24,20,18,17],[16,16,16,16,16,16,31],
       [17,27,21,21,17,17,17],[17,25,25,21,19,19,17],[14,17,17,17,17,17,14],[30,17,17,30,16,16,16],
       [14,17,17,17,21,18,13],[30,17,17,30,20,18,17],[15,16,16,14,1,1,30],[31,4,4,4,4,4,4],
       [17,17,17,17,17,17,14],[17,17,17,17,17,10,4],[17,17,17,21,21,27,17],[17,17,10,4,10,17,17],
       [17,17,10,4,4,4,4],[31,1,2,4,8,16,31],[14,17,19,21,25,17,14],[4,12,4,4,4,4,14],
       [30,1,1,14,16,16,31],[30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
       [14,16,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,1,14],[0,0,0,31,0,0,0]]))
    def text(x,y,z,h,msg,c=white,k=9,angle=0):
        def pt(u,v):return (x+sin(angle)*u,y-cos(angle)*u,z+v)
        unit=h/7
        for j,ch in enumerate(msg):
            for i,line in enumerate(glyphs.get(ch,[])):
                row=f'{line:05b}0'
                for a,val in enumerate(row):
                    if val=='0' or (a>0 and row[a-1]=='1'):continue
                    b=row.index('0',a)
                    p=(6*j-3*len(msg)+a+.5)*unit*.91;q=p+(b-a+.04)*unit*.91
                    e=(2.5-i)*unit;f=e+unit*1.03
                    poly([pt(p,e),pt(q,e),pt(q,f),pt(p,f)],c,k)
    def flag(x,y,z,h,angle=0):
        def at(u,v,d):return (x+sin(angle)*u*h-cos(angle)*d,y-cos(angle)*u*h-sin(angle)*d,z+v*h)
        for i,c in [(0,red),(.5,blue)]:
            poly([at(0,i,0),at(2,i,0),at(2,i+.5,0),at(0,i+.5,0)],c,15)
        poly([at(0,0,.016),at(.866,.5,.016),at(0,1,.016)],white,15)
        def star(u,v,r,count,ratio):
            for j in range(count*2):
                def edge(q):
                    a=pi*q/count+pi/2;l=r*(ratio if q%2 else 1)
                    return at(u+l*cos(a),v+l*sin(a),.031)
                poly([at(u,v,.031),edge(j),edge(j+1)],yellow,15)
        star(.287,.5,.188,8,.515)
        for u,v in [(.092,.155),(.092,.845),(.695,.5)]:star(u,v,.053,5,.46)
    def palm(x,y,h,seed):
        r=random.Random(seed);d=r.uniform(-.46,.46)
        for j in range(7):
            a=j*pi/3.5;b=a+pi/3.5
            poly([(x+.191*cos(a),y+.191*sin(a),0),(x+.191*cos(b),y+.191*sin(b),0),(x+d+.148*cos(b),y+.148*sin(b),h),(x+d+.148*cos(a),y+.148*sin(a),h)],brown)
        for j in range(12):
            a=j*pi/6+r.random()*.27;w=r.uniform(2.65,4.2)
            def leaf(t,l):
                return (x+d+w*t*cos(a)-l*sin(a),y+w*t*sin(a)+l*cos(a),h+(.63+.57*(j%2))*sin(t*pi)-t*t*(1.44 if j%2==0 else .17)-abs(l)*.5)
            for k in range(6):
                t=k/6
                for s in [-1,1]:
                    v=s*(.065+.42*sin(pi*(t+.06)))
                    poly([leaf(t,0),leaf(t+.18,0),leaf(t+.226,.78*v),leaf(t+.062,v)],r.choice([(8,53,31),(19,59,29),(16,84,39),(9,43,24)]))
    def jeep(x,y,z,paint,route='QUIAPO'):
        # Classic chrome passenger jeep facing -X. Open sides, railings, roof rack and spare tire.
        def block(a,b,c,w,d,h,color,k=10):box(x+a,y+b,z+c,w,d,h,color,k)
        block(.0,0,.46,5.55,1.76,.31,black)
        block(.56,0,.92,4.73,1.99,.86,chrome,4)
        block(.6,0,1.34,4.64,1.978,.53,glass,2)
        block(.62,0,2.09,4.87,2.05,.206,paint,15)
        block(.62,0,2.21,4.89,2.116,.08,chrome,4)
        block(.6,0,2.267,4.86,2.03,.055,paint,15)
        block(-1.79,0,1.646,.06,1.924,.756,glass,2)
        block(-1.842,0,1.66,.065,.041,.713,chrome,4)
        block(-1.927,0,2.106,.16,2.22,.087,paint,15)
        block(-1.85,0,2.36,.234,1.66,.35,black)
        text(x-1.98,y,z+2.36,.246,route,yellow,9)
        block(-2.305,0,1,1.375,1.86,.549,paint,15)
        block(-2.299,0,1.301,1.36,1.373,.091,chrome,4)
        block(-3.005,0,.87,.174,1.06,.842,chrome,4)
        for j in range(-4,5):block(-3.1,j*.104,.898,.037,.064,.603,black)
        block(-3.162,0,.425,.292,2.22,.18,chrome,4)
        block(-3.315,0,.455,.026,.567,.167,yellow,15)
        for j in range(-2,3):block(-1.63,j*.422,2.36,.232,.172,.134,white if j%2 else yellow,9)
        for side in [-1,1]:
            block(.62,side*1.032,1.095,4.7,.105,.28,paint,15)
            block(.742,side*1.032,.883,4.46,.072,.078,yellow,15)
            block(.62,side*1.012,1.88,4.69,.077,.146,yellow,15)
            block(.7,side*1.033,1.346,4.55,.057,.041,chrome,4)
            for j in range(7):block(-1.665+j*.764,side*.973,1.565,.077,.092,.936,chrome,4)
            block(-2.37,side*.931,1.063,1.17,.436,.24,chrome,4)
            block(-3.005,side*.788,.947,.122,.359,.276,black)
            block(-3.078,side*.788,.96,.062,.284,.186,white,9)
            block(-1.633,side*1.235,1.727,.117,.194,.268,chrome,4)
            block(-1.61,side*1.136,1.653,.052,.361,.034,chrome,4)
            block(.44,side*1.07,.53,4.11,.145,.086,chrome,4)
            for ax in [-2.229,1.776]:
                for j in range(14):
                    a=j*pi/7;b=a+pi/7
                    def wheel(t,l,r):return (x+ax+cos(t)*r,y+side*l,z+.405+sin(t)*r)
                    for u,v,l,c,k in [(.235,.413,1.103,black,10),(0,.235,1.112,chrome,4)]:
                        poly([wheel(a,l,v),wheel(b,l,v),wheel(b,l,u),wheel(a,l,u)],c,k)
                    poly([wheel(a,.828,.411),wheel(b,.828,.411),wheel(b,1.101,.411),wheel(a,1.101,.411)],black)
    def wheel(x,y,z,radius):
        def pt(j,r):return (x+r*cos(j*pi/36)*.48,y+r*cos(j*pi/36)*.877,z+r*sin(j*pi/36))
        for j in range(72):
            poly([pt(j,radius),pt(j+1,radius),pt(j+1,radius-.43),pt(j,radius-.43)],yellow,9)
            if j%3==0:
                a,b,c=pt(j,radius)
                box(a,b,c-1,1.92,2.26,2.3,blue if j%2 else red,15)
                poly([pt(j-.13,3),pt(j+.13,3),pt(j+.032,radius),pt(j-.032,radius)],chrome,4)
        for s in (-1,1):poly([(x-.5,y-1,z),(x+.5,y+1,z),(x+7*s+.5,y+10*s,0),(x+7*s-.5,y+10*s,0)],white)
        box(x,y,z,2,5,5,yellow,9)
    return text,flag,palm,jeep,wheel
