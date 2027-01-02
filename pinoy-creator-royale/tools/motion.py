"""Bake the v0.13 paired actions onto the 17-joint rig.
Usage: python tools/motion.py <v0.12.1.glb> <new.glb>
Requires NumPy and SciPy. Existing mesh, animation tracks and textures stay intact.
"""
from pathlib import Path
from math import sin, pi, sqrt
import json, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation

src, dst = map(Path, sys.argv[1:])
if src.resolve() == dst.resolve():
    raise SystemExit("Choose a separate output file")
data = src.read_bytes()
size = struct.unpack_from('<I', data, 12)[0]
g = json.loads(data[20:20+size])
buf = bytearray(data[28+size:])
assert len(g['animations']) == 20 and len(g['skins'][0]['joints']) == 17
nodes = g['nodes']
base, parent, index = {}, {}, {}
for i in g['skins'][0]['joints']:
    n = nodes[i]['name']
    p = next((x['name'] for x in nodes if i in x.get('children', [])), None)
    base[n] = np.array(nodes[i]['translation']) + base.get(p, 0)
    parent[n], index[n] = p, i

def attr(values, typ):
    b = np.array(values, dtype='<f4').tobytes()
    assert np.isfinite(values).all()
    view = dict(buffer=0, byteOffset=len(buf), byteLength=len(b))
    a = dict(bufferView=len(g['bufferViews']), componentType=5126, count=len(values), type=typ)
    if typ == 'SCALAR':
        a.update(min=[0.], max=[1.])
    g['bufferViews'].append(view)
    buf.extend(b)
    g['accessors'].append(a)
    return len(g['accessors'])-1

def vec(*v): return np.array(v)
def unit(v): return v/max(np.linalg.norm(v), 1e-8)
def sx(a): return Rotation.from_euler('x', a)
def sy(a): return Rotation.from_euler('y', a)
def sz(a): return Rotation.from_euler('z', a)
def ease(n):
    n = min(1., max(0., n))
    return n*n*(3-2*n)

def aim(a, b):
    a, b = unit(a), unit(b)
    return Rotation.from_quat(np.r_[np.cross(a,b), 1.+np.dot(a,b)])

def solve(origin, target, pole, j1, j2, j3):
    # Two-bone IK, preserving limb lengths at the extremes of a pose.
    a, b = base[j2]-base[j1], base[j3]-base[j2]
    la, lb = np.linalg.norm(a), np.linalg.norm(b)
    delta = target-origin
    n = unit(delta)
    d = np.clip(np.linalg.norm(delta), abs(la-lb)+.001, la+lb-.0003)
    along = (la*la-lb*lb+d*d)/(2*d)
    elbow = along*n+unit(pole-n*np.dot(pole,n))*sqrt(max(0,la*la-along*along))
    return aim(a,elbow), aim(b,d*n-elbow)

def pose(name, u):
    peak = ease(u/.45) if u<.5 else ease((1-u)/.5)
    load = sin(pi*u/.45)**2 if u<.45 else 0.
    pivot = tilt = kick = 0.
    lean, twist, drop, advance = .09, -.51, 0., 0.
    if name=='grab':
        lean += .31*peak
        advance, drop, twist = .062*peak, .055*peak, twist+.52*peak
    elif name=='toss':
        pivot = -pi*ease((u-.09)/.69)
        peak = 1-ease((u-.62)/.38)
        lean, twist = .32+.6*sin(pi*u)**2, -.27+.69*sin(pi*u)
        drop = .048+.064*sin(pi*u)**2-.048*ease((u-.65)/.35)
    elif name=='caught':
        tilt = 1.62*ease((u-.08)/.6)
        drop = .312*ease((u-.56)/.22)
        lean, twist = .21, -.18
    elif name=='fall':
        tilt = -1.54*ease(u/.84)
        drop = .31*ease((u-.45)/.4)
        lean, twist = -.11, -.17
    elif name=='counter':
        peak = ease(u/.12)*(1-ease((u-.5)/.47))
        drop, lean, twist = .065*peak, .09-.28*peak, -.51-.59*peak
    elif name=='riposte':
        twist, advance = -.93+1.86*peak, .13*peak
        lean = -.09+.59*peak
    elif name=='finish':
        twist, lean, drop = -.51+1.34*peak, .1+.34*peak, .083*load
        advance = .11*peak
    elif name=='ko_sweep':
        kick, pivot = peak, 2*pi*ease((u-.02)/.43)
        lean, drop, twist = .1-.72*peak,.11*load,-.4+.56*peak
    else:
        twist = -.51+1.06*peak-.57*load
        advance = .102*peak-.048*load
        drop = .097*load
        lean = .1+.42*peak
        if name=='ko_drive':
            twist += .45*peak
            lean += .3*peak
        if name=='ko_lift':
            drop += .084*load-.055*peak
            lean -= .58*peak
        if name=='ko_counter':
            twist -= 1.03*peak
            lean += .32*peak
        if name=='ko_burst':
            twist -= .51*peak
            lean += .21*peak
        if name=='ko_rush':
            drop -= .084*peak
            advance += .045*peak
    root = vec(-.008,.418-drop,advance)
    R = {'Pelvis':sy(-.22+.22*kick),'Chest':sx(lean)*sy(twist),'Head':sy(.18)*sx(.09-.35*lean)}
    chest = root+R['Pelvis'].apply(base['Chest']-base['Pelvis'])
    for sign,side in [(1,'L'),(-1,'R')]:
        leg, shin, foot, arm, fore, hand = [x+side for x in ('Thigh','Shin','Foot','Arm','Fore','Hand')]
        hip = root+R['Pelvis'].apply(base[leg]-base['Pelvis'])
        ankle = vec(.106*sign-.006,.057,.154*sign-.023)
        footRot = sy(.11*sign-(.52 if sign<0 else .06))
        if name=='ko_sweep' and sign>0:
            ankle += kick*vec(-.04,.604,.366)+load*vec(0,.15,-.14)
            footRot = sx(-.67*kick)
        if name=='ko_rush':
            ankle += peak*(vec(0,.245,.13) if sign>0 else vec(0,.108,-.09))
        if name in ('caught','fall'):
            ankle[1] -= .31*ease((u-.45)/.4)
            ankle[2] *= .47
        if name=='toss':
            ankle[2] *= 1-.64*sin(pi*u)**2
        R[leg],R[shin] = solve(hip,ankle,vec(sign*.24,0,1),leg,shin,foot)
        R[foot] = footRot
        shoulder = chest+R['Chest'].apply(base[arm]-base['Chest'])
        start = vec(-sign*.032,.012,.207 if sign>0 else .164)
        reach = vec(-sign*.033,.066,.323)
        if name in ('grab','toss'):
            rise = .17*sin(pi*u)**2 if name=='toss' else 0.
            reach = vec(-sign*.05,.016+rise,.274-.11*(name=='toss'))
        elif name in ('caught','fall'):
            start = reach = vec(.143*sign,-.15,.098)
        elif name=='counter':
            reach = vec(-sign*.16,.075,.16)
        elif name=='ko_sweep' or (name!='ko_burst' and sign==( -1 if name=='ko_counter' else 1 )):
            reach = vec(sign*.107,-.08,-.148) if name!='finish' else vec(.04,.046,.13)
        elif name=='ko_lift':
            reach = vec(.03,.252,.151)
        elif name=='ko_drive':
            reach = vec(.055,-.06,.29)
        elif name=='ko_rush':
            reach = vec(.04,.125,.29)
        elif name=='riposte':
            reach = vec(.083,.051,.275)
        target = shoulder+(1-peak)*start+peak*reach+load*vec(sign*.088,-.071,-.097)
        R[arm],R[fore] = solve(shoulder,target,vec(sign*.53,-1,-.12),arm,fore,hand)
        R[hand] = R[fore]*sz(-sign*.19)
        R['Knuckle'+side] = R[hand]*sz(-sign*2.22)
    R['Pelvis'] = sy(pivot)*sx(tilt)*R['Pelvis']
    # Convert absolute joint targets back to the bind hierarchy.
    local = {n:(R[parent[n]].inv()*R[n] if parent[n] else R[n]) for n in base}
    # Preserve the pivot on all children, not just the pelvis.
    for n in nodes[index['Pelvis']]['children']:
        local[nodes[n]['name']] = sy(.22-.22*kick)*R[nodes[n]['name']]
    return {n:r.as_quat() for n,r in local.items()},root

times = np.linspace(0,1,21)
clock = attr(times,'SCALAR')
for clip in ['grab','counter','finish','toss','caught','riposte','fall']+[
        'ko_'+key for key in ('rush','drive','lift','sweep','counter','burst')]:
    poses = [pose(clip,t) for t in times]
    samplers,channels = [],[]
    for name in [*base,'position']:
        pos = name=='position'
        values = np.stack([v if pos else rotations[name] for rotations,v in poses])
        if not pos:
            for i in range(1,len(values)):
                if np.dot(values[i-1],values[i])<0: values[i]*=-1
        target = dict(node=1 if pos else index[name],path='translation' if pos else 'rotation')
        channels.append(dict(sampler=len(samplers),target=target))
        samplers.append(dict(input=clock,output=attr(values,'VEC3' if pos else 'VEC4')))
    g['animations'].append(dict(name=clip,channels=channels,samplers=samplers))
g['scenes'][0]['extras']['rigVersion']=2
g['buffers'][0]['byteLength']=len(buf)
doc=json.dumps(g,separators=(',',':')).encode()
doc+=b' '*(-len(doc)%4)
dst.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(doc)+len(buf),len(doc),b'JSON')+
                doc+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
