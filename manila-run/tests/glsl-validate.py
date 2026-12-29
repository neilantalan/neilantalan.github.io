import ctypes as c,re,sys
from pathlib import Path
E=c.CDLL('libEGL.so.1');G=c.CDLL('libGLESv2.so.2')
P=c.c_void_p;I=c.c_int;U=c.c_uint;S=c.c_char_p
# Surfaceless EGL/Mesa OpenGL ES 3.0, no desktop or browser needed.
def fun(lib,name,restype,argtypes):
 f=getattr(lib,name);f.restype=restype;f.argtypes=argtypes;return f
getproc=fun(E,'eglGetProcAddress',P,[S]);getplatform=c.CFUNCTYPE(P,U,P,c.POINTER(I))(getproc(b'eglGetPlatformDisplayEXT'))
d=getplatform(0x31DD,None,None);major=I();minor=I();assert fun(E,'eglInitialize',U,[P,c.POINTER(I),c.POINTER(I)])(d,c.byref(major),c.byref(minor))
assert fun(E,'eglBindAPI',U,[U])(0x30A0)
config=P();num=I();attrs=(I*7)(0x3033,1,0x3040,0x40,0x3024,8,0x3038)
assert fun(E,'eglChooseConfig',U,[P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I)])(d,attrs,c.byref(config),1,c.byref(num)) and num.value
ctx=fun(E,'eglCreateContext',P,[P,P,P,c.POINTER(I)])(d,config,None,(I*3)(0x3098,3,0x3038));assert ctx
surf=fun(E,'eglCreatePbufferSurface',P,[P,P,c.POINTER(I)])(d,config,(I*5)(0x3057,1,0x3056,1,0x3038));assert surf
assert fun(E,'eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
source=Path(sys.argv[1]).read_text();codes=[re.search(r'const '+name+r'=`(.*?)`;',source,re.S).group(1).encode() for name in ('vert','frag')]
create=fun(G,'glCreateShader',U,[U]);ss=fun(G,'glShaderSource',None,[U,I,c.POINTER(S),c.POINTER(I)]);compile=fun(G,'glCompileShader',None,[U]);get=fun(G,'glGetShaderiv',None,[U,U,c.POINTER(I)]);log=fun(G,'glGetShaderInfoLog',None,[U,I,c.POINTER(I),P]);sh=[]
for name,code,type in zip(('vertex','fragment'),codes,(0x8B31,0x8B30)):
 shader=create(type);txt=S(code);ss(shader,1,c.byref(txt),None);compile(shader);status=I();get(shader,0x8B81,c.byref(status));buff=c.create_string_buffer(8192);log(shader,8192,None,buff);print(name, 'PASS' if status.value else 'FAIL',buff.value.decode());assert status.value;sh.append(shader)
program=fun(G,'glCreateProgram',U,[])();attach=fun(G,'glAttachShader',None,[U,U]);[attach(program,x) for x in sh];fun(G,'glLinkProgram',None,[U])(program);status=I();fun(G,'glGetProgramiv',None,[U,U,c.POINTER(I)])(program,0x8B82,c.byref(status));assert status.value;print('PASS GLES 3 shader link (surfaceless Mesa)')
