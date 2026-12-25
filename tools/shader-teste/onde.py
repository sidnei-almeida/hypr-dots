# uso: onde.py pasta_do_rend nome [nome ...]
import sys,glob,numpy as np
from PIL import Image
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]]);M2=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.7827717662,-.8086757660]])
def lab(f):
    a=np.asarray(Image.open(f).convert('RGB').resize((860,360),Image.BOX)).astype(float)/255
    l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return np.cbrt(l@M1.T)@M2.T
# por faixa de claridade do ORIGINAL: % da tela fria, croma original, e croma/claridade em cada versao
D=sys.argv[1]
for n in sys.argv[2:]:
    o=lab(f'{D}/{n}_0original.jpg');v=[lab(f) for f in sorted(glob.glob(f'{D}/{n}_[1-9]*.jpg'))]
    h=np.degrees(np.arctan2(o[...,2],o[...,1]))%360;C=np.hypot(o[...,1],o[...,2])
    print(n)
    for nome,m0 in(('verde',(h>100)&(h<200)),('azul',(h>=200)&(h<310))):
        for a,b in((0,.12),(.12,.18),(.18,.24),(.24,.30),(.30,.40),(.40,.6)):
            m=m0&(C>.004)&(o[...,0]>=a)&(o[...,0]<b)
            if m.mean()<.004: continue
            print(f'  {nome:5s} L {a:.2f}-{b:.2f} {100*m.mean():5.1f}%  C orig {C[m].mean():.4f} | '+' | '.join(f'C {np.hypot(x[...,1],x[...,2])[m].mean():.4f} L {x[...,0][m].mean():.2f}' for x in v))
