"""Supersample the authored botanical cutouts into an immutable GPU lookup atlas."""
from pathlib import Path
import numpy as np
from PIL import Image

SIZE=512
OUT=Path(__file__).resolve().parents[1]/'assets/appearance/canopy-coverage.png'

def silhouette(form,x,t):
    if form==10:
        edge=np.abs(2*x-1)
        u=x*15+.32*np.sin(4.7*t+9*x)+.13*np.sin(t*13-x*6)
        strand=np.floor(u); across=u-strand-.5; b=(strand*.618+.29)%1
        reach=np.abs(across)*2; rows=t*(23+7*b)+b+.47*(across>=0)-.63*reach
        shape=4*reach*(1-reach)
        return (edge<=1-.29*t*t)&(t<=.72+.28*b)&((reach<.036*(1-.46*t))|(np.abs((rows+.5)%1-.5)<.205*shape*(1-.24*t)))
    q=x-.5-(.045*t*(1-t)*4+.017*(2*t-1)); pine=form==4;scale=form==5;willow=form==6;ash=form==9;locust=form==11
    pairs=7 if pine or locust else 6 if scale else 5 if willow else 4 if ash or form==3 else 3
    span=.245 if willow else .355 if pine else .30 if scale else .43 if locust else .49
    u=np.abs(q)/(span*(.56+.44*(1-np.abs(t*1.76-.83))))
    sweep=-.13 if willow else .10 if pine else .115 if scale else .08 if locust else .155
    rows=(t-sweep*u)*pairs-.39-(q>=0)*(.045 if ash else .34)
    row=np.floor(rows+.5);taper=np.maximum(0,4*u*(1-u))
    width=.102 if pine else .245 if scale else .21 if willow else .24 if locust else .35 if form==3 else .45
    if form==8:
        def smooth(a,b,v):
            z=np.clip((v-a)/(b-a),0,1);return z*z*(3-2*z)
        across=np.abs(rows-row)
        tip=.996-.19*(across/.455)**2-.108*(1-smooth(0,.11,across))
        blade=(across<.023*(1-u))|((u<tip)&(across<.455*smooth(.15,.84,u)))
        return ((np.abs(q)<.014*(1.19-.63*t))&(t>.04)&(t<.97))|((u<=1)&(row>=0)&(row<pairs)&blade)
    else:edge=width*taper
    if form==7:edge*=.79+.21*np.cos(u*18)
    return ((np.abs(q)<.014*(1.19-.63*t))&(t>.04)&(t<.97))|((u<=1)&(row>=0)&(row<pairs)&(np.abs(rows-row)<edge))

def bake():
    # Two-pixel gutters provide identical edge samples at tile boundaries.
    pitch=SIZE+4; atlas=np.zeros((3*pitch,4*pitch),dtype='uint8')
    x=np.arange(SIZE)[None,:];y=np.arange(SIZE)[:,None]
    for form in range(1,12):
        mask=np.zeros((SIZE,SIZE),dtype='uint8')
        for i in range(4):
            for j in range(4):mask+=silhouette(form,(x+(i+.5)/4)/SIZE,(y+(j+.5)/4)/SIZE)
        values=np.rint(mask.astype(float)*255/16).astype('uint8')
        ix,iy=(form-1)%4,(form-1)//4
        atlas[iy*pitch:(iy+1)*pitch,ix*pitch:(ix+1)*pitch]=np.pad(values,2,mode='edge')
    Image.fromarray(atlas).save(OUT,optimize=True)
if __name__=='__main__':bake()
