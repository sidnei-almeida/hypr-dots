# usage: rend.py outdir shader1 [shader2 ...] -- img...
import sys,os,numpy as np,moderngl
from PIL import Image
out=sys.argv[1];i=sys.argv.index('--');sh=sys.argv[2:i];im=sys.argv[i+1:]
ctx=moderngl.create_standalone_context(backend='egl')
VS='''#version 300 es
in vec2 p; out vec2 v_texcoord; void main(){v_texcoord=p*0.5+0.5;gl_Position=vec4(p,0.,1.);}'''
def lab(a):
    a=a.astype(np.float64)/255;l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
    M=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])
    N=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.0457537437+.7370,-.8086757660]])
    N[2]=[.0259040371,.7827717662,-.8086757660]
    return np.cbrt(l@M.T)@N.T
def stats(a):
    L=lab(a[::3,::3]);C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]))%360
    sh=L[...,0]<.30;r=((h>5)&(h<45))&(C>.03);w=(h>45)&(h<110)&(C>.02);bl=(h>200)&(h<300)
    f=lambda m:C[m].mean() if m.any() else 0
    return f"C={C.mean():.4f} | SOMBRA: tom b={1000*L[...,2][sh].mean():+5.1f} azulada={100*(bl&sh&(C>.010)).sum()/max(sh.sum(),1):4.1f}% | VERMELHO C={f(r):.3f} | quente C={f(w):.3f} | azul C>.04={100*(bl&(C>.04)).mean():4.1f}% | corte R>=250={100*(a[...,0]>=250).mean():.2f}% preto<8={100*(a.max(-1)<8).mean():.1f}%"
vb=ctx.buffer(np.array([-1,-1,3,-1,-1,3],'f4').tobytes())
P={}
for s in sh:
    P[s]=ctx.program(vertex_shader=VS,fragment_shader=open(s).read())
for f in im:
    a=Image.open(f).convert('RGB');a=a.resize((3440,round(a.height*3440/a.width)),Image.LANCZOS)
    n=np.asarray(a);t=ctx.texture(a.size,3,n.tobytes(),alignment=1);t.filter=(moderngl.LINEAR,)*2;t.repeat_x=t.repeat_y=False
    b=os.path.splitext(os.path.basename(f))[0];print(b,'original'.ljust(14),stats(n));a.save(f'{out}/{b}_0original.jpg',quality=93)
    for k,s in enumerate(sh):
        fb=ctx.framebuffer([ctx.texture(a.size,4)]);fb.use();t.use(0)
        if 'tex' in P[s]:P[s]['tex']=0
        ctx.vertex_array(P[s],[(vb,'2f','p')]).render(moderngl.TRIANGLES)
        r=np.frombuffer(fb.read(components=3,alignment=1),np.uint8).reshape(a.height,a.width,3)
        nm=os.path.splitext(os.path.basename(s))[0];print(b,nm.ljust(14),stats(r));Image.fromarray(r).save(f'{out}/{b}_{k+1}{nm}.jpg',quality=93)
