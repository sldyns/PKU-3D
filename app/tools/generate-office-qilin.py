"""Rebuild the original analytic qilin carving using NumPy, SciPy, scikit-image and fast-simplification.

The field below is drawn in metres from visual observations of the campus pair.
It reads no survey meshes, photographs or textures. Local +Z looks towards the
forecourt and Y is height above the top of the pedestal.
"""
from pathlib import Path
import base64
import json
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
from scipy.ndimage import gaussian_filter
from scipy.ndimage import map_coordinates

step = .0065
origin = np.array([-.57, -.04, -.99])
axes = [np.arange(a, b, step, dtype=np.float32)
        for a, b in zip(origin, [.57, 1.84, .96])]
X, Y, Z = np.meshgrid(*axes, indexing='ij', sparse=True)
shape = np.full(tuple(map(len, axes)), 2., dtype=np.float32)


def merge(field, radius=.045):
    global shape
    bend = np.maximum(radius - np.abs(shape - field), 0)
    shape = np.minimum(shape, field) - bend * bend / (4 * radius)


def oval(x, y, z, a, b, c, lean=0., slope=0., scales=0.):
    dx = X-x-lean*(Y-y)
    dy = Y-y-slope*(Z-z)
    dz = Z-z
    f = (np.sqrt((dx/a)**2+(dy/b)**2+(dz/c)**2)-1)*min(a, b, c)
    if scales:
        # Staggered scallops follow the flank downwards. A worn groove catches
        # light at the rim, while each scale remains part of the one carved body.
        theta = np.arctan2(dz/c, dx/a)
        ring=(Y-y)*13
        phase=(7*theta/(2*np.pi)+.50*np.floor(ring))%1*2-1
        lip=ring%1-(.84-.59*np.sqrt(np.maximum(0,1-phase**2)))
        f+=scales*.43*np.exp(-(lip/.145)**2)
    return f


def piece(parameters, **kwargs):
    merge(oval(*parameters, **kwargs))


def stroke(points, radius, blend=.008, subtract=False):
    """Tapered union or incision, evaluated only within its short segment."""
    for i,(a,b) in enumerate(zip(points,points[1:])):
        a,b=np.array(a),np.array(b)
        delta=b-a
        if delta@delta<1.e-12:continue
        pad=max(radius[i:i+2])+blend+.022
        ends=np.ceil((np.maximum(a,b)+pad-origin)/step).astype(int)+1
        starts=np.floor((np.minimum(a,b)-pad-origin)/step).astype(int)
        sl=tuple(slice(max(0,l),min(len(axis),h)) for l,h,axis in zip(starts,ends,axes))
        x,y,z=np.meshgrid(*(axis[cut] for axis,cut in zip(axes,sl)),indexing='ij',sparse=True)
        t=np.clip(((x-a[0])*delta[0]+(y-a[1])*delta[1]+(z-a[2])*delta[2])/(delta@delta),0,1)
        dist=np.sqrt((x-a[0]-delta[0]*t)**2+(y-a[1]-delta[1]*t)**2+
                     (z-a[2]-delta[2]*t)**2)-(radius[i]+t*(radius[i+1]-radius[i]))
        dst=shape[sl]
        if subtract:np.maximum(dst,-dist,out=dst)
        else:
            h=np.maximum(blend-np.abs(dst-dist),0)
            dst[:]=np.minimum(dst,dist)-h*h/(4*blend)

ridge=stroke

def profile(params,x0=0,pattern=0,exponent=2.):
    """Closed, interpolated transverse sections. The listed widths are half-widths."""
    ys,rx,rz,cz=map(np.asarray,zip(*params))
    w=np.interp(Y,ys,rx).astype('float32');d=np.interp(Y,ys,rz).astype('float32')
    centre=np.interp(Y,ys,cz).astype('float32');xx=(X-x0)/w;zz=(Z-centre)/d
    f=((abs(xx)**exponent+abs(zz)**exponent)**(1/exponent)-1)*np.minimum(w,d)
    if pattern:
        course=(Y-.19)*15.8;angle=np.arctan2(zz,xx)
        u=(6*angle/(2*np.pi)+.50*np.floor(course))%1*2-1
        scallop=.82-.54*np.sqrt(np.maximum(0,1-u**2))
        f+=pattern*.40*np.clip((Y-.175)/.023,0,1)*np.exp(-((course%1-scallop)/.135)**2)
    return np.maximum(np.maximum(ys[0]-Y,Y-ys[-1]),f)

# Wide haunch, raised shoulder and an open arch between the fore and back legs.
piece((0,.47,-.24,.35,.35,.56), slope=.18, scales=.012)
piece((0,.72,.17,.34,.425,.30), slope=-.10, scales=.008)
piece((0,1.01,.22,.248,.42,.245), slope=-.12, scales=.011)
# The seated rear body reaches the bearing surface behind the belly arch.
# This rear mass is visible through the two front legs in a head-on view.
merge(profile([(-.008,.247,.224,-.50),(.06,.282,.255,-.494),
 (.20,.294,.251,-.498),(.34,.251,.245,-.495)],pattern=.009),.052)
for side in [-1,1]:
    s=lambda a:side*a
    piece((s(.235),.32,-.49,.205,.32,.32), slope=.13, scales=.011)
    piece((s(.245),.096,-.337,.144,.111,.307), slope=.085)
    piece((s(.245),.066,-.105,.135,.070,.17), slope=-.19)
    # Each forehoof is a single cloven block: flat sole, splayed wall,
    # coronet, then a narrower shin rising back into the broad shoulder.
    profile_x=s(.301)
    fore=[(-.016,.119,.137,.543),(.025,.120,.136,.543),
          (.085,.111,.131,.533),(.148,.103,.121,.515),
          (.171,.104,.117,.505),(.194,.101,.114,.499),
          (.27,.096,.109,.475),(.44,.106,.115,.410),
          (.58,.126,.141,.352),(.73,.135,.147,.303),
          (.84,.112,.128,.274),(.89,.065,.071,.250)]
    merge(profile(fore,profile_x,.013,2.30),.035)
    # Split runs down the forward wall, then through the bottom of the toe.
    stroke([(s(.302),-.013,.671),(s(.300),.018,.674),(s(.297),.054,.665),
            (s(.295),.102,.643),(s(.294),.150,.624),(s(.293),.169,.619)],
           [.011,.014,.014,.012,.009,.005],subtract=True)
    for i in range(15):
        a=i*2*np.pi/15
        pts=[(profile_x+.106*np.cos(a+.023*t),.153+.026*t,
              .514+.121*np.sin(a+.023*t)-.012*t) for t in [0,.5,1]]
        stroke(pts,[.004,.006,.003],subtract=True)
    ridge([(s(.327),.69,.394),(s(.338),.60,.405),(s(.375),.54,.384)],
          [.037,.035,.013])
    # Tails form separate flame-shaped bands around each hind haunch.
    for j in range(3):
        x=.075+j*.085
        pts=[(s(x*.58),.70,-.47),(s(x),.61,-.64),
             (s(x*1.11),.44,-.76+j*.022),(s(x*.80),.29,-.80+j*.03),
             (s(x*.45),.145,-.75+j*.025)]
        ridge(pts,[.051,.063,.057,.045,.014])
# The bent hind limb lies in front of the tail in profile. Outline its knee
# and hock with shallow carved flame folds riding on our own body field.
def flank_ridge(yz, radii, side):
    points=[]
    for (y,z),r in zip(yz,radii):
        iy=int(round((y-origin[1])/step));iz=int(round((z-origin[2])/step))
        occupied=np.flatnonzero(shape[:,iy,iz]<=0)
        if not len(occupied):continue
        x=float(axes[0][occupied[-1 if side>0 else 0]])-side*r*.16
        points.append((x,y,z))
    if len(points)==len(yz):ridge(points,radii,.009)

for side in [-1,1]:
    flank_ridge([(.18,-.51),(.30,-.46),(.416,-.49),(.505,-.46),
                 (.526,-.37),(.488,-.28),(.411,-.252),(.374,-.29),
                 (.389,-.38),(.417,-.424),(.408,-.456)],
                [.012,.022,.025,.028,.031,.032,.029,.024,.020,.014,.007],side)
    flank_ridge([(.21,-.37),(.285,-.329),(.326,-.30),(.362,-.275)],
                [.008,.016,.017,.006],side)
    for j in range(3):
        flank_ridge([(.79-j*.082,-.36),(.716-j*.065,-.48),(.681-j*.069,-.595),
                     (.60-j*.069,-.702),(.485-j*.050,-.772),(.373-j*.031,-.786)],
                    [.010,.026,.033,.039,.032,.010],side)
    shape=np.maximum(shape,-oval(side*.245,.044,.056,.014,.032,.044))
# One low-crowned dragon mask. Separately shaped lips, tongue and teeth
# occupy the mouth rather than a line punched into a ball-shaped head.
merge(profile([(.91,.103,.151,.39),(1.02,.183,.206,.372),
 (1.18,.234,.216,.306),(1.32,.248,.257,.304),(1.427,.223,.237,.294),
 (1.50,.165,.19,.269),(1.53,.075,.124,.25)],exponent=2.18),.036)
merge(oval(0,1.347,.415,.231,.13,.183),.031)
# Upper and lower profiles were drawn separately from the opposite three-quarter
# views. The middle of the lip bows up; its two side lobes droop.
for side in [-1,1]:
    s=lambda a:side*a
    merge(oval(s(.096),1.158,.598,.139,.069,.155),.025)
    merge(oval(s(.099),1.106,.672,.128,.066,.123),.022)
    merge(oval(s(.083),1.007,.610,.132,.076,.158),.023)
    merge(oval(s(.084),1.026,.679,.124,.042,.096),.019)
    # Broad, slanted cheek beds support the collar of flat leaf-like locks.
    merge(oval(s(.178),1.129,.376,.111,.149,.167),.033)
    for j in range(4):
        y=1.201-j*.062
        stroke([(s(.190),y,.377),(s(.250),y-.010,.320),
                (s(.279),y+.005,.266),(s(.264),y+.033,.205)],
               [.032,.047,.042,.009],.009)
        stroke([(s(.240),y-.018,.328),(s(.269),y-.004,.267),
                (s(.263),y+.019,.227)],[.008,.009,.004],subtract=True)
# Shallow central nose bridge ending above the broad upper lip.
merge(oval(0,1.211,.593,.109,.083,.107),.026)
for side in [-1,1]:
    s=lambda a:side*a
    merge(oval(s(.082),1.188,.663,.079,.053,.060),.018)
    shape=np.maximum(shape,-oval(s(.084),1.200,.716,.030,.024,.033))
    # Recess beneath the large scrolled brows and articulate the stone iris.
    # Almond eye, deepest near the inner corner. The low iris is enclosed
    # by both eyelids; the large, convex form above it is a curled brow.
    merge(oval(s(.137),1.263,.544,.107,.072,.084),.021)
    shape=np.maximum(shape,-oval(s(.143),1.267,.603,.083,.043,.057))
    merge(oval(s(.143),1.266,.581,.054,.028,.042),.008)
    merge(oval(s(.146),1.263,.616,.023,.021,.012),.005)
    arc=[(s(.059),1.262,.596),(s(.086),1.310,.618),
         (s(.152),1.326,.614),(s(.197),1.315,.581),(s(.216),1.285,.521)]
    stroke(arc,[.015,.018,.024,.020,.011])
    stroke([(s(.060),1.301,.604),(s(.078),1.338,.622),(s(.115),1.351,.629),
            (s(.165),1.337,.617),(s(.203),1.324,.590),(s(.218),1.296,.546)],
           [.015,.027,.032,.032,.028,.012],.009)
    stroke([(s(.070),1.260,.610),(s(.103),1.245,.628),(s(.146),1.237,.629),
            (s(.176),1.243,.615),(s(.200),1.259,.586)], [.006,.010,.011,.009,.005])
    stroke([(s(.072),1.264,.613),(s(.106),1.283,.636),(s(.151),1.290,.637),
            (s(.181),1.284,.617),(s(.204),1.267,.582)], [.005,.010,.012,.010,.004])
    # Cup of long upright ear, cut from both the outer shell and its root.
    merge(oval(s(.227),1.316,.219,.050,.106,.087,slope=-.50),.012)
    shape=np.maximum(shape,-oval(s(.267),1.326,.220,.036,.078,.060,slope=-.51))
    # A moustache grows below each nostril. It traverses the cut lip, follows
    # the cheek then curls forwards to terminate near the back of the jaw.
    stroke([(s(.165),1.137,.700),(s(.197),1.123,.674),(s(.211),1.069,.653),
            (s(.234),1.040,.616),(s(.259),1.036,.538),(s(.267),1.013,.469),
            (s(.257),.989,.426),(s(.235),.996,.408),(s(.223),1.019,.436)],
           [.016,.023,.020,.019,.023,.027,.024,.017,.007],.007)
    stroke([(s(.10),.963,.604),(s(.093),.912,.575),(s(.123),.859,.525),
            (s(.169),.821,.482),(s(.173),.774,.460),(s(.146),.744,.455)],
           [.035,.043,.048,.044,.032,.009],.009)
# Hollow mouth cut takes the centre only. Incisors frame a tongue behind the gap.
shape=np.maximum(shape,-oval(0,1.067,.683,.219,.029,.155))
merge(oval(0,1.062,.654,.165,.021,.111),.009)
# Scalloped, continuous lips make the central wave and the root of the
# incisors read as a carved mouth in profile and from the plaza.
for sy,z0 in [(1.109,.780),(1.035,.768)]:
    lip=[(x,sy-.015*np.exp(-((abs(x)-.075)/.048)**2),
          z0-.40*abs(x)**1.40) for x in np.linspace(-.188,.188,21)]
    stroke(lip,[.010+.004*(1-abs(a[0])/.19) for a in lip],.006)
for sign in [-1,1]:
    for j in range(4):
        x=sign*(.025+j*.043);z=.755-.42*abs(x)**1.40
        merge(oval(x,1.086,z+.005,.022,.018,.031),.005)
        merge(oval(x,1.054,z+.002,.020,.014,.028),.004)
    merge(oval(sign*.177,1.071,.618,.022,.031,.027),.005)
# Distinct cranial mass with swept, fluted locks and two blunt tapering horns
# lying on the temples. They sit ahead of the mane and above the cupped ears.
merge(oval(0,1.515,.222,.192,.170,.224),.032)
for side in [-1,1]:
    s=lambda a:side*a
    for j in range(4):
        x=.025+j*.048;zf=.427-j*.030+side*.006*np.sin(j*2.1)
        pts=[(s(x*.92),1.405,zf),(s(x),1.473,zf+.017),
             (s(x+.033),1.526+(.010 if j%2 else 0),zf+.016),(s(x+.038),1.569,zf+.045),
             (s(x*.91),1.621+j*.002,zf+.043),(s(x*.53),1.665+j*.006,zf+.023),
             (s(x*.32),1.693+j*.005,zf-.015)]
        stroke(pts,[.035,.045,.052,.053,.050,.041,.020],.016)
        cut=[(xx+s(.019),yy,zz+.035) for xx,yy,zz in pts[1:-1]]
        stroke(cut,[.006,.006,.008,.007,.005],subtract=True)
    for j in range(4):
        x=.060+j*.041;z=.06+j*.007
        pts=[(s(x),1.193,z),(s(x+.023),1.312,z-.010),
             (s(x+.040),1.418,z+.014),(s(x+.027),1.499,z-.009),
             (s(x+.008),1.577,z+.017),(s(x*.70),1.655,z+.093)]
        stroke(pts,[.020,.050,.055,.056,.048,.013],.009)
    horn=[(s(.203),1.463,.431),(s(.222),1.467,.371),
          (s(.228),1.486,.311),(s(.211),1.520,.257),(s(.189),1.559,.243)]
    stroke(horn,[.047,.055,.053,.044,.015],.008)
v,f,_,_=marching_cubes(shape,level=0,spacing=(step,)*3,allow_degenerate=False)
v += origin
v,f=fast_simplification.simplify(v.astype(np.float64),f.astype(np.int32),target_count=37000,agg=3)
# The source's outward orientation is checked before serialising.
if np.sum(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])))<0:
    f=f[:,[0,2,1]]
# Integrate visibility of the sky from each point of this original carving.
# Longer rays catch the under-jaw and inner-leg shadow without painting it.
norm=np.zeros_like(v)
tri=v[f];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
for j in range(3):np.add.at(norm,f[:,j],fn)
norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1.e-10)
# Sample the gradient on the high-detail original surface. A few millimetres
# of smoothing suppress the grid itself but preserve the incisions around
# the eyelids, mouth, hooves and overlapping scales.
coord=((v-origin)/step).T
grad=[]
for axis in range(3):
    order=[0,0,0];order[axis]=1
    layer=gaussian_filter(shape,sigma=.75,order=order,mode='nearest')
    grad.append(map_coordinates(layer,coord,order=1,prefilter=False))
grad=np.stack(grad,axis=1)
length=np.linalg.norm(grad,axis=1,keepdims=True)
grad=np.where(length>.0001,grad/np.maximum(length,1.e-10),norm)
norm=grad
vis=np.zeros(len(v));weights=np.zeros(len(v));seeds=v+norm*.009
for i in range(38):
    elev=(i+.5)/38;angle=i*2.399963
    ray=np.array([np.sqrt(1-elev**2)*np.cos(angle),elev,np.sqrt(1-elev**2)*np.sin(angle)])
    w=np.maximum(norm@ray,0)
    open_ray=np.ones(len(v))
    for dist in [.012,.023,.041,.072,.12,.196,.32,.5]:
        coords=((seeds+dist*ray-origin)/step).T
        depth=map_coordinates(shape,coords,order=1,mode='constant',cval=1,prefilter=False)
        open_ray=np.minimum(open_ray,np.clip((depth+.006)/.014,0,1))
    vis+=w*open_ray;weights+=w
sky=np.clip(np.divide(vis,weights,out=np.full_like(vis,.35),where=weights>.001),0,1)
pack=lambda data:base64.b64encode(data.tobytes()).decode('ascii')
data=dict(normals=pack(np.rint(norm*127).astype('int8')),points=pack(np.rint(v*10000).astype('<i2')),faces=pack(f.astype('<u2')),sky=pack(np.rint(sky*255).astype('uint8')))
def scroll_carving(north):
    """Original cylindrical relief. Control points are azimuth and height;
    neither the survey vertices nor the photographic texture enter this model."""
    from scipy.interpolate import CubicSpline
    # North has two ascending strands in front; the south has a broad hanging
    # lobe with two short flanking leaves. Rear curls converge into the foot.
    if north:
        fronts=[
            [(-1.75,.004),(-1.63,.063),(-1.38,.079),(-.95,.055),(-.58,.050),
             (-.44,.065),(-.36,.094),(-.23,.116),(.12,.149),(-.05,.118),
             (-.16,.086),(-.18,.059),(-.06,.033),(.05,.014),(-.18,.006),
             (-.43,.016),(-.51,.033),(-.67,.029),(-1.07,.020)],
            [(-.42,.001),(-.26,.011),(-.05,.014),(.15,.022),(.19,.049),
             (.32,.065),(.54,.069),(.72,.089),(.93,.100),(.81,.080),
             (.69,.059),(.48,.051),(.39,.035),(.37,.018),(.56,.007),(.80,.001)],
            [(.52,.003),(.63,.024),(.81,.036),(.96,.053),(1.05,.078),
             (1.24,.086),(1.19,.067),(1.17,.046),(.99,.030),(.86,.014),(1.25,.002)]]
    else:
        fronts=[
            [(-1.74,.005),(-1.56,.069),(-1.32,.091),(-1.21,.073),(-.98,.053),
             (-.76,.048),(-.70,.073),(-.55,.095),(-.39,.101),(-.43,.076),
             (-.45,.056),(-.29,.045),(-.26,.025),(-.39,.009),(-.68,.002),
             (-.57,.019),(-.59,.034),(-.82,.029),(-1.14,.039),(-1.27,.021)],
            [(-.37,.003),(-.16,.018),(-.13,.048),(-.17,.078),(-.11,.116),
             (.01,.134),(.01,.100),(.11,.080),(.33,.060),(.49,.058),(.71,.075),
             (.85,.077),(.94,.062),(.85,.051),(.74,.056),(.55,.042),
             (.36,.035),(.20,.043),(.13,.025),(.14,.009),(.33,.002)],
            [(.30,.002),(.46,.022),(.69,.031),(.89,.045),(1.02,.061),(1.21,.065),
             (1.36,.042),(1.37,.024),(1.16,.043),(.99,.039),(.84,.024),(.73,.011),(1.06,.002)]]
    behind=[[(1.33,.002),(1.48,.029),(1.66,.047),(1.86,.060),(2.03,.080),
             (2.12,.099),(2.18,.088),(2.15,.054),(1.97,.031),(1.76,.015),(2.18,.002)],
            [(-3.04,.002),(-2.97,.033),(-2.85,.061),(-2.61,.073),(-2.41,.107),
             (-2.37,.094),(-2.41,.062),(-2.57,.040),(-2.72,.019),(-2.43,.002)],
            [(-2.42,.001),(-2.24,.031),(-1.99,.043),(-1.86,.063),(-1.83,.099),
             (-1.73,.072),(-1.77,.041),(-1.95,.026),(-2.08,.012),(-1.84,.001)]]
    nt,ny=100,40
    theta=np.linspace(-np.pi,np.pi,nt,endpoint=False)[:,None]
    y=np.linspace(-.013,.172,ny)[None,:]
    relief=np.zeros((nt,ny))
    for polygon in fronts+behind:
        vertices=np.array(polygon+[polygon[0]])*np.array([.099,1.])
        curve=CubicSpline(np.arange(len(vertices)),vertices,bc_type='periodic')(
            np.linspace(0,len(vertices)-1,len(vertices)*3))
        d=np.full((nt,ny),1.);inside=np.zeros_like(d,dtype=bool)
        for a,b in zip(curve,curve[1:]):
            dx,dy=b-a;px=theta*.099-a[0];py=y-a[1]
            k=np.clip((px*dx+py*dy)/(dx*dx+dy*dy),0,1)
            d=np.minimum(d,np.hypot(px-k*dx,py-k*dy))
            if abs(dy)>1.e-9:inside^=((a[1]>y)!=(b[1]>y)) & (theta*.099 < a[0]+py*dx/dy)
        sd=np.where(inside,d,-d)
        # Broad concave field, bevelled edge and a narrow cut at the base.
        facet=np.where(sd>0,.008+.013*np.exp(-((sd-.004)/.007)**2),
                            .008*np.exp(-(sd/.0038)**2)-.007*np.exp(-((sd+.005)/.0035)**2))
        relief+=facet
    profile_y=[-.013, .000,.011,.031,.060,.090,.118,.143,.157,.168,.172]
    radii=[.129,.129,.111,.098,.095,.088,.077,.061,.047,.026,.005]
    r=np.broadcast_to(np.interp(y,profile_y,radii),(nt,ny)).copy()
    r+=relief+.014*np.exp(-((y-.000)/.012)**2)*(np.cos(4*theta+.65)+1)/2
    r+=(.0025 if north else .003)*np.cos(3*theta+.2)*np.maximum(0,1-((y-.08)/.09)**2)
    p=np.stack([r*np.sin(theta),np.broadcast_to(y,r.shape),.757+r*np.cos(theta)],axis=-1)
    dtheta=np.roll(p,-1,axis=0)-np.roll(p,1,axis=0);dy=np.gradient(p,axis=1)
    normal=np.cross(dtheta,dy);normal/=np.maximum(np.linalg.norm(normal,axis=2,keepdims=True),1.e-10)
    faces=[]
    for i in range(nt):
        for j in range(ny-1):
            a=i*ny+j;b=((i+1)%nt)*ny+j
            faces.extend(((a,b,b+1),(a,b+1,a+1)))
    for i in range(1,nt-1):faces.append((ny-1,(i+1)*ny-1,(i+2)*ny-1))
    pp=p.reshape(-1,3);nn=normal.reshape(-1,3)
    sky=np.zeros(len(pp));ws=np.zeros(len(pp));seed=pp+.002*nn
    for i in range(32):
        ey=(i+.5)/32;a=i*2.399963
        ray=np.array([np.sqrt(1-ey*ey)*np.cos(a),ey,np.sqrt(1-ey*ey)*np.sin(a)])
        w=np.maximum(nn@ray,0);opn=np.ones(len(pp))
        for distance in [.006,.012,.023,.04,.07,.13,.24]:
            q=seed+ray*distance
            ta=np.arctan2(q[:,0],q[:,2]-.757)
            crd=np.array([((ta+np.pi)/(2*np.pi)*nt)%nt,
                          np.clip((q[:,1]-y[0,0])/(y[0,-1]-y[0,0])*(ny-1),0,ny-1)])
            rad=map_coordinates(r,crd,order=1,mode='grid-wrap',prefilter=False)
            gap=np.hypot(q[:,0],q[:,2]-.757)-rad
            gap=np.maximum(gap,q[:,1]-y[0,-1])
            opn=np.minimum(opn,np.clip((gap+.002)/.005,0,1))
        sky+=w*opn;ws+=w
    sky=np.divide(sky,ws,out=np.ones_like(sky),where=ws>.001)
    return dict(points=pack(np.rint(pp*10000).astype('<i2')),faces=pack(np.array(faces,'<u2')),
                normals=pack(np.rint(nn*127).astype('int8')),sky=pack(np.rint(sky*255).astype('uint8')))

def engraved_edges():
    """Narrow stone lips on the two outer edges of incisions. Each strip
    is registered to triangles of our reduced mesh, so its bottom follows
    the original body and its shading reflects its shallow bevel."""
    from scipy.spatial import cKDTree
    from scipy.interpolate import CubicSpline
    tree=cKDTree(tri.mean(axis=1))
    ep=[];en=[];es=[];ef=[]
    def line(guess,direction,width=.0034,height=.0028):
        guess=np.asarray(guess);direction=np.broadcast_to(direction,guess.shape)
        _,idx=tree.query(guess,k=28)
        a=tri[idx,0];e1=tri[idx,1]-a;e2=tri[idx,2]-a
        d=direction[:,None];r=guess[:,None]-a
        h=np.cross(d,e2);den=np.sum(e1*h,axis=2);valid=abs(den)>1.e-12
        inv=np.divide(1,den,out=np.zeros_like(den),where=valid)
        u=np.sum(r*h,axis=2)*inv;q=np.cross(r,e1)
        w=np.sum(d*q,axis=2)*inv;t=np.sum(e2*q,axis=2)*inv
        ok=valid&(u>=-.0001)&(w>=-.0001)&(u+w<=1.0001)&(abs(t)<.12)
        distance=np.where(ok,abs(t),2);sel=np.argmin(distance,axis=1);ii=np.arange(len(sel))
        mask=distance[ii,sel]<1;face=f[idx[ii,sel]]
        bw=np.stack([1-u[ii,sel]-w[ii,sel],u[ii,sel],w[ii,sel]],axis=1)
        pp=np.sum(v[face]*bw[:,:,None],axis=1);nn=np.sum(norm[face]*bw[:,:,None],axis=1)
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1.e-9)
        tangent=np.gradient(pp,axis=0);lat=np.cross(nn,tangent)
        lat/=np.maximum(np.linalg.norm(lat,axis=1,keepdims=True),1.e-9)
        ambient=np.sum(sky[face]*bw,axis=1)
        for j in range(len(sel)-1):
            if not(mask[j] and mask[j+1]) or np.linalg.norm(pp[j+1]-pp[j])>.065:continue
            # One higher edge and one much softer opposite edge. The bare
            # stone between them is the bottom of the shallow incision.
            slope=height/(width*1.3);section=[(-1,.08,-.15),(-.42,1,.14),
                                                (.13,.07,-.75),(.88,.06,.08)]
            start=len(ep)
            for k in [j,j+1]:
                for offset,rise,tilt in section:
                    ep.append(pp[k]+lat[k]*(offset*width)+nn[k]*(.0008+rise*height))
                    vec=nn[k]+lat[k]*tilt*slope;en.append(vec/np.linalg.norm(vec))
                    es.append(np.clip(ambient[k]-.035*(tilt<-.2),0,1))
            for h in range(3):
                ef.extend([(start+h,start+h+4,start+h+1),(start+h+1,start+h+4,start+h+5)])
    # The forehead and cheek are striated along the locks. Front and temple
    # relief follow separate observed directions.
    for sign in [-1,1]:
        for col in range(5):
            for sub in [-1,1]:
                z=.32+.025*col;x=.026+.040*col+sub*.005
                pts=[(sign*(x-.008),1.466,z+.085),(sign*(x+.013),1.515,z+.083),
                     (sign*(x+.017),1.564,z+.073),(sign*(x-.006),1.613,z+.061),
                     (sign*(x-.030),1.652,z+.052)]
                curve=CubicSpline(np.arange(5),pts)(np.linspace(0,4,15))
                line(curve,[0,0,1],.0028,.0017)
        for offset in [0,.010,.021]:
            pts=[(sign*.270,1.147+offset,.625),(sign*.262,1.131+offset,.583),
                 (sign*.271,1.127+offset,.527),(sign*.278,1.123+offset,.477),
                 (sign*.269,1.113+offset,.434),(sign*.265,1.134+offset,.414)]
            line(CubicSpline(np.arange(6),pts)(np.linspace(0,5,16)),[sign,0,0],.0035,.0025)
        for h in [0,.009]:
            pts=[(sign*.061,1.318+h,.610),(sign*.093,1.340+h,.626),
                 (sign*.145,1.341+h,.635),(sign*.184,1.328+h,.603),
                 (sign*.202,1.308+h,.579)]
            line(CubicSpline(np.arange(5),pts)(np.linspace(0,4,13)),[0,0,1],.0028,.0017)
        for h in [0,.010]:
            pts=[(sign*.025,1.108+h,.773),(sign*.071,1.099+h,.771),
                 (sign*.112,1.110+h,.760),(sign*.171,1.128+h,.741),
                 (sign*.197,1.134+h,.702)]
            line(CubicSpline(np.arange(5),pts)(np.linspace(0,4,14)),[0,0,1],.0027,.0018)
        # Transverse crescent cuts beneath the front edge of the coronet;
        # each smooth cloven hoof below this line stays free of scales.
        for k in range(14):
            a=k*2*np.pi/14;x=sign*.301
            pts=[(x+.105*np.cos(a+.018*t),.150+.025*t,
                  .515-.009*t+.121*np.sin(a+.018*t)) for t in np.linspace(0,1,4)]
            line(pts,[np.cos(a),0,np.sin(a)],.002,.0017)
        # The shins have staggered rows of broad scallops, not freestanding
        # plaques. Follow each original shaft's local slant and taper.
        for row in range(7):
            for k in range(6):
                u=np.linspace(-1,1,10);a=(k+(row%2)*.5+u*.5)*2*np.pi/6
                level=.215+row*.062-.031*np.sqrt(np.maximum(0,1-u*u))
                _,rx,rz,center=map(np.asarray,zip(*fore))
                ys=np.array([q[0] for q in fore])
                x=sign*.301+np.interp(level,ys,rx)*np.cos(a)
                z=np.interp(level,ys,center)+np.interp(level,ys,rz)*np.sin(a)
                line(np.stack([x,level,z],axis=1),np.stack([np.cos(a),0*a,np.sin(a)],axis=1),.0025,.0023)
    return dict(points=pack(np.rint(np.array(ep)*10000).astype('<i2')),
                faces=pack(np.array(ef,'<u2')),normals=pack(np.rint(np.array(en)*127).astype('int8')),
                sky=pack(np.rint(np.array(es)*255).astype('uint8')))

data['incisions']=engraved_edges()
data['ornaments']={side:scroll_carving(side=='north') for side in ('north','south')}

out=Path(__file__).resolve().parents[1]/'src'/'office-qilin-carving.js'
out.write_text('/* Original metric carving, regenerated by app/tools/generate-office-qilin.py. */\nYY.OfficeQilinCarving='+json.dumps(data,separators=(',',':'))+';\n')
