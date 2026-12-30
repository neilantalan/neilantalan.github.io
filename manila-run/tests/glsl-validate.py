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
surf=fun(E,'eglCreatePbufferSurface',P,[P,P,c.POINTER(I)])(d,config,(I*5)(0x3057,96,0x3056,64,0x3038));assert surf
assert fun(E,'eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
source=Path(sys.argv[1]).read_text();codes=[re.search(r'const '+name+r'=`(.*?)`;',source,re.S).group(1).encode() for name in ('vert','frag')]
create=fun(G,'glCreateShader',U,[U]);ss=fun(G,'glShaderSource',None,[U,I,c.POINTER(S),c.POINTER(I)]);compile=fun(G,'glCompileShader',None,[U]);get=fun(G,'glGetShaderiv',None,[U,U,c.POINTER(I)]);log=fun(G,'glGetShaderInfoLog',None,[U,I,c.POINTER(I),P]);sh=[]
for name,code,type in zip(('vertex','fragment'),codes,(0x8B31,0x8B30)):
 shader=create(type);txt=S(code);ss(shader,1,c.byref(txt),None);compile(shader);status=I();get(shader,0x8B81,c.byref(status));buff=c.create_string_buffer(8192);log(shader,8192,None,buff);print(name, 'PASS' if status.value else 'FAIL',buff.value.decode());assert status.value;sh.append(shader)
program=fun(G,'glCreateProgram',U,[])();attach=fun(G,'glAttachShader',None,[U,U]);[attach(program,x) for x in sh];fun(G,'glLinkProgram',None,[U])(program);status=I();fun(G,'glGetProgramiv',None,[U,U,c.POINTER(I)])(program,0x8B82,c.byref(status));assert status.value;print('PASS GLES 3 shader link (surfaceless Mesa)')
# Draw the actual sky material using the original shader pair; no browser required.
F=c.c_float
fun(G,'glUseProgram',None,[U])(program)
loc=fun(G,'glGetUniformLocation',I,[U,S]);u1=fun(G,'glUniform1f',None,[I,F]);u2=fun(G,'glUniform2f',None,[I,F,F]);u3=fun(G,'glUniform3f',None,[I,F,F,F]);um=fun(G,'glUniformMatrix3fv',None,[I,I,U,c.POINTER(F)])
def l(name):return loc(program,name.encode())
u3(l('eye'),0,0,0);u3(l('look'),1,0,0);u3(l('rightV'),0,1,0);u3(l('upV'),0,0,1);u3(l('translation'),0,0,0)
u2(l('zoom'),1,1);u2(l('sizePx'),96,64);um(l('rotation'),1,0,(F*9)(1,0,0,0,1,0,0,0,1));u1(l('JRDetail'),1)
vao=U();fun(G,'glGenVertexArrays',None,[I,c.POINTER(U)])(1,c.byref(vao));fun(G,'glBindVertexArray',None,[U])(vao)
buffer=U();fun(G,'glGenBuffers',None,[I,c.POINTER(U)])(1,c.byref(buffer));fun(G,'glBindBuffer',None,[U,U])(0x8892,buffer)
vertices=(F*18)(10,-10,-10,10,10,-10,10,-10,10,10,-10,10,10,10,-10,10,10,10)
fun(G,'glBufferData',None,[U,c.c_ssize_t,P,U])(0x8892,c.sizeof(vertices),vertices,0x88E4)
fun(G,'glVertexAttribPointer',None,[U,I,U,U,I,P])(0,3,0x1406,0,0,None);fun(G,'glEnableVertexAttribArray',None,[U])(0)
a4=fun(G,'glVertexAttrib4f',None,[U,F,F,F,F]);a4(1,0,0,1,0);a4(2,1,1,1,11/255)
fun(G,'glViewport',None,[I,I,I,I])(0,0,96,64)
def sky(day,night,rain,t):
 u3(l('JRClimate'),day,night,rain);u1(l('JRCloudTime'),t)
 fun(G,'glClear',None,[U])(0x4000);fun(G,'glDrawArrays',None,[U,I,I])(4,0,6)
 out=(c.c_ubyte*(96*64*4))();fun(G,'glReadPixels',None,[I,I,I,I,U,U,P])(0,0,96,64,0x1908,0x1401,out)
 assert fun(G,'glGetError',U,[])()==0
 return bytes(out)
a=sky(1,0,0,0);b=sky(1,0,0,7);r=sky(1,0,1,0);n=sky(0,1,0,0)
assert sum(a[0::4])>sum(n[0::4])*2 and a!=b and a!=r
assert all(x==255 for x in a[3::4]);print('PASS sky shader rendered day, rain, drift and night pixels')
