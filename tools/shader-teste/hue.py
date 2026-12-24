# how each shader version treats a sweep of hues at three brightness levels: output chroma / input chroma
import sys,numpy as np,moderngl
ctx=moderngl.create_standalone_context(backend='egl')
VS='#version 300 es\nin vec2 p; out vec2 v_texcoord; void main(){v_texcoord=p*0.5+0.5;gl_Position=vec4(p,0.,1.);}'
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]]);M2=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.7827717662,-.8086757660]])
def lab(a):
    a=a/255.;l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return np.cbrt(l@M1.T)@M2.T
def rgb(o):
    l=((o@np.linalg.inv(M2).T)**3)@np.linalg.inv(M1).T;l=np.clip(l,0,1);return np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)*255
vb=ctx.buffer(np.array([-1,-1,3,-1,-1,3],'f4').tobytes())
hs=[25,50,80,110,140,165,180,195,215,240,265,300,340]
print('matiz'.ljust(22),*[f'{h:5d}' for h in hs])
for s in sys.argv[1:]:
    p=ctx.program(vertex_shader=VS,fragment_shader=open(s).read())
    for L,C in((.22,.03),(.35,.04),(.55,.06)):
        r=[]
        for h in hs:
            o=np.array([L,C*np.cos(np.radians(h)),C*np.sin(np.radians(h))]);px=np.round(rgb(o)).astype('u1')
            im=np.tile(px,(64,64,1));t=ctx.texture((64,64),3,im.tobytes(),alignment=1);fb=ctx.framebuffer([ctx.texture((64,64),4)]);fb.use();t.use(0);p['tex']=0
            ctx.vertex_array(p,[(vb,'2f','p')]).render(moderngl.TRIANGLES)
            q=np.frombuffer(fb.read(components=3,alignment=1),'u1').reshape(64,64,3)[24:40,24:40].astype(float).mean((0,1));a=lab(px.astype(float));b=lab(q);r.append(np.hypot(b[1],b[2])/np.hypot(a[1],a[2]))
        print((s.split('/')[-1][:-5]+f' L={L}').ljust(22),*[f'{x:5.2f}' for x in r])
