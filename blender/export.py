"""Blender: model the bevelled column and the brain made of columns, bake ambient occlusion in Cycles, write brain.json and brain.blend."""
import bpy, json, base64, math, numpy as np, os
H=os.path.dirname(os.path.abspath(__file__)); src=open(H+"/scene.py").read(); A={"lam":".215","seed":"21","it":"110","p":".0225"}
rng=np.random.default_rng(3); ax,ay=1.0,1.28
exec(src[src.index("def swift"):src.index("L=best[1]")],globals())
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=64
# one column: a bar with a real bevel, height 1, top face at z=0
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.5)); c=bpy.context.object; c.name="column"; c.scale=(2*hw,2*hw,1); bpy.ops.object.transform_apply(location=True,scale=True)
b=c.modifiers.new("bevel","BEVEL"); b.width=hw*.42; b.segments=2; b.limit_method='ANGLE'; bpy.ops.object.modifier_apply(modifier="bevel")
m=c.data; m.calc_loop_triangles(); P=[];N=[]
for t in m.loop_triangles:
    if all(m.vertices[i].co.z<-.98 for i in t.vertices): continue            # the hidden foot
    for i,n in zip(t.vertices,t.split_normals): P+=[round(v,5) for v in m.vertices[i].co]; N+=[round(v,3) for v in n]
C=np.array(C); C[:,2]+=rng.normal(0,.0035,len(C))
# all columns as one mesh for the occlusion bake
V=[];F=[]
for x,y,h in C:
    n=len(V); w=hw; V+=[(x-w,y-w,0),(x+w,y-w,0),(x+w,y+w,0),(x-w,y+w,0),(x-w,y-w,h),(x+w,y-w,h),(x+w,y+w,h),(x-w,y+w,h)]
    F+=[tuple(n+q for q in f) for f in ((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7))]
me=bpy.data.meshes.new("brain"); me.from_pydata(V,[],F); o=bpy.data.objects.new("brain",me); S.collection.objects.link(o); me.color_attributes.new("ao","FLOAT_COLOR","CORNER"); mt=bpy.data.materials.new("metal"); mt.use_nodes=True; me.materials.append(mt)
S.world=bpy.data.worlds.new("w"); S.world.light_settings.distance=.35; c.hide_render=True
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
S.render.bake.target='VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
a=np.empty(len(me.loops)*4); me.color_attributes["ao"].data.foreach_get("color",a); a=a.reshape(-1,20,4)[:,16:20,0].mean(1); print("columns",len(C),"ao",a.min(),a.mean(),a.max())
q=np.concatenate([np.round((C[:,0]/p-.5)+60).astype('u1')[:,None],np.round((C[:,1]/p-.5)+76).astype('u1')[:,None],np.clip(np.round(C[:,2]*200),0,255).astype('u1')[:,None],np.clip(a*255,0,255).astype('u1')[:,None]],1)
json.dump(dict(pitch=p,n=len(C),columns=base64.b64encode(q.tobytes()).decode(),position=P,normal=N),open(H+"/../brain.json","w")); bpy.ops.wm.save_as_mainfile(filepath=H+"/brain.blend",compress=True); print("tris",len(P)//9)
