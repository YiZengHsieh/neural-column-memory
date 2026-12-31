import bpy, sys, math, random
import numpy as np
A=dict(x.split("=") for x in sys.argv[1:]); W,H=int(A["w"]),int(A["h"]); SPP=int(A.get("spp",48))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.use_adaptive_sampling=True; S.cycles.max_bounces=6
S.render.resolution_x=W; S.render.resolution_y=H; S.render.resolution_percentage=int(A.get("pct",100)); S.render.filepath=A["out"]; S.render.image_settings.file_format='PNG'
S.view_settings.view_transform='AgX'
try: S.view_settings.look='AgX - High Contrast'
except Exception as e: print(e)
def mat(n,col,metal,rough,em=None,st=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(*col,1); b.inputs["Metallic"].default_value=metal; b.inputs["Roughness"].default_value=rough
    if em: b.inputs["Emission Color"].default_value=(*em,1); b.inputs["Emission Strength"].default_value=st
    return m
MET=mat("metal",(.32,.34,.38),1,.27); GLOW=mat("glow",(1,.45,.08),0,.4,(1,.40,.05),float(A.get("glow",28))); FLR=mat("floor",(.012,.013,.016),0,.16)
# height field of a brain seen from above: two hemispheres, central fissure, folded surface
rng=np.random.default_rng(3); ax,ay=1.0,1.28
def swift(nx,ny,dx,lam,seed,it=int(A.get('it',70))):                 # Swift-Hohenberg pattern: labyrinth ridges like cortical folds
    r=np.random.default_rng(seed); u=.1*r.normal(size=(ny,nx)); kx=2*np.pi*np.fft.fftfreq(nx,dx); ky=2*np.pi*np.fft.fftfreq(ny,dx); k2=(kx[None]**2+ky[:,None]**2)*(lam/(2*np.pi))**2; Lk=.9-(1-k2)**2; dt=.5
    for _ in range(it): u=np.real(np.fft.ifft2((np.fft.fft2(u)-dt*np.fft.fft2(u**3))/(1-dt*Lk)))
    return u/np.abs(u).max()
G=.01; NX,NY=256,320; lamb=float(A.get("lam",.27)); U=[swift(NX,NY,G,lamb,q) for q in (11,int(A.get("seed",5)))]
def folds(x,y):
    u=U[int(x>0)]; a=u[int((y+1.6)/G)%NY,int((abs(x)+.4)/G)%NX]; v=(a+.80)/.75; v=min(1,max(0,v)); return v*v*(3-2*v)
def height(x,y):
    t=y/ay; r2=(x/(ax*(1+.07*t)))**2+t**2
    if r2>=1: return None
    e=(1-r2); h=1.0*e**.46; h-=.34*math.exp(-(x/.038)**2)*e**.25; h-=float(A.get("deep",.15))*(1-folds(x,y))*min(1,e*4)
    return h if h>.05 else None
p=float(A.get('p',.0225)); hw=p*.40; V=[];Fc=[];Mi=[]; lit=(float(A.get("lx",.34)),float(A.get("ly",-.42))); best=(9,)
C=[]
for i in range(-60,61):
    for j in range(-76,77):
        x,y=(i+.5)*p,(j+.5)*p; h=height(x,y)
        if h: C.append((x,y,h)); d=(x-lit[0])**2+(y-lit[1])**2; best=min(best,(d,len(C)-1))
L=best[1]; lx,ly,lh=C[L]; LR=float(A.get('lr',1.6))*p; LS={k for k,(x,y,h) in enumerate(C) if (x-lx)**2+(y-ly)**2<LR*LR}; lh=max(C[k][2] for k in LS)
for k,(x,y,h) in enumerate(C):
    n=len(V); w=hw; g=k in LS; c=w*.28
    h=lh if g else h+rng.normal(0,.0035)
    V+=[(x-w,y-w,0),(x+w,y-w,0),(x+w,y+w,0),(x-w,y+w,0),(x-w,y-w,h-c),(x+w,y-w,h-c),(x+w,y+w,h-c),(x-w,y+w,h-c),(x-w+c,y-w+c,h),(x+w-c,y-w+c,h),(x+w-c,y+w-c,h),(x-w+c,y+w-c,h)]
    f=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,10,11)]; Fc+=[tuple(n+q for q in t) for t in f]; Mi+=[1 if g else 0]*9
me=bpy.data.meshes.new("brain"); me.from_pydata(V,[],Fc); me.materials.append(MET); me.materials.append(GLOW); me.polygons.foreach_set("material_index",Mi); o=bpy.data.objects.new("brain",me); S.collection.objects.link(o); RC=bpy.data.collections.new('rc'); RC.objects.link(o); print("columns",len(C),"lit",lx,ly,lh)
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(FLR)
def area(loc,tgt,size,pw,col,sy=None):
    l=bpy.data.lights.new("a",'AREA'); l.energy=pw; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    q=bpy.data.objects.new("a",l); q.location=loc; S.collection.objects.link(q); q.light_linking.receiver_collection=RC
    from mathutils import Vector; q.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return q
area((-3.4,2.6,2.3),(0,0,.4),.9,float(A.get('k1',420)),(.55,.72,1),3.2)     # cool rim, back left
area((3.6,2.4,1.7),(0,0,.4),.8,float(A.get('k2',300)),(.75,.84,1),3.0)       # rim, back right
area((0,.6,4.6),(0,0,.3),1.2,float(A.get('k3',70)),(.85,.90,1))              # soft top
area((-1.2,-4.2,1.5),(0,0,.4),1.6,float(A.get('k4',26)),(.6,.74,1),1.2)
pl=bpy.data.lights.new("p",'POINT'); pl.energy=float(A.get("pt",2.6)); pl.color=(1,.45,.10); pl.shadow_soft_size=.02; q=bpy.data.objects.new("p",pl); q.location=(lx,ly,lh+.07); S.collection.objects.link(q); q.light_linking.receiver_collection=RC
wd=bpy.data.worlds.new("w"); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes["Background"].inputs[0].default_value=(0,0,0,1)
cam=bpy.data.cameras.new("c"); cam.lens=float(A.get("lens",70)); co=bpy.data.objects.new("c",cam); S.collection.objects.link(co); S.camera=co
from mathutils import Vector
az=math.radians(float(A.get("az",-62))); el=math.radians(float(A.get("el",34))); D=float(A.get("dist",7.2)); t=Vector((0,0,.36)); co.location=t+Vector((D*math.cos(el)*math.cos(az),D*math.cos(el)*math.sin(az),D*math.sin(el))); co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='HORIZONTAL'; cam.shift_x=float(A.get("sx",0)); cam.shift_y=float(A.get("sy",0))
cam.dof.use_dof=True; cam.dof.focus_distance=(Vector((lx,ly,lh))-co.location).length; cam.dof.aperture_fstop=float(A.get("f",5.6))
bpy.ops.render.render(write_still=True)
