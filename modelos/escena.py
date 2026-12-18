"""Ejecutar en Blender con -b -P modelos/escena.py. No cambia el GLB."""
from pathlib import Path
import bpy as b
import math,runpy
from mathutils import Vector
root=Path(__file__).resolve().parent
runpy.run_path(str(root/'personaje.py'))
s=b.context.scene
s.name="Ana · NutriAndes"
s.render.engine="CYCLES"
s.cycles.samples=8
s.cycles.use_denoising=True
s.render.resolution_x=900
s.render.resolution_y=800
s.render.resolution_percentage=100
s.render.fps=24
s.frame_start=1
s.frame_end=120
s.render.filepath="//Ana.png"
s.world=b.data.worlds.new("Marfil")
s.world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.83,.94,.81,1)
s.world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.85
studio=b.data.collections.new("Estudio · cámara y luces")
s.collection.children.link(studio)
character=b.data.collections.new("Ana · personaje editable")
s.collection.children.link(character)
for obj in list(s.objects):
    character.objects.link(obj)
    s.collection.objects.unlink(obj)
def point(name,data,xyz):
    o=b.data.objects.new(name,data)
    studio.objects.link(o)
    o.location=xyz
    o.rotation_euler=(Vector((.14,0,1.18))-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    return o
cam=point("Retrato",b.data.cameras.new("Retrato"),(.14,-7,1.18))
cam.data.type='ORTHO'
cam.data.ortho_scale=3.05
s.camera=cam
for name,xyz,energy,size,col in [
    ('Principal',(-3,-4,5),380,4,(1,.87,.75)),
    ('Relleno',(3,-3,2),145,3,(.84,.94,1)),
    ('Contorno',(1,2,4),380,2,(1,.84,.64))]:
    l=b.data.lights.new(name,'AREA')
    l.energy=energy
    l.shape='DISK'
    l.size=size
    l.color=col
    point(name,l,xyz)
def key(name,prop,axis,seq):
    o=b.data.objects[name]
    for frame,value in seq:
        getattr(o,prop)[axis]=value
        o.keyframe_insert(data_path=prop,index=axis,frame=frame)
key('Saludo','rotation_euler',1,[(1,.38),(9,.13),(18,.62),(27,.13),(36,.6),(45,.18),(54,.51),(63,.35),(78,2.86),(99,2.86),(115,.49),(120,.38)])
key('Torso','scale',2,[(1,1),(31,1.016),(61,1),(91,1.016),(120,1)])
key('Cabeza','rotation_euler',1,[(1,0),(24,.085),(52,0),(85,-.09),(120,0)])
key('Cabeza','rotation_euler',0,[(1,0),(31,.09),(47,0),(70,.07),(82,0),(120,0)])
for side in ['-1','1']:
    key('Ojo'+side,'scale',2,[(1,1),(22,1),(24,.04),(26,1),(82,1),(84,.04),(86,1),(120,1)])
    key('Ceja'+side,'location',2,[(1,.158),(12,.19),(35,.158),(72,.18),(98,.158),(120,.158)])
key('Boca','scale',2,[(1,.019),(6,.019),(10,.044),(15,.019),(20,.058),(24,.019),(29,.045),(35,.019),(42,.053),(47,.019),(54,.039),(60,.019),(120,.019)])
for frame,text in [(1,'Saludo'),(22,'Parpadeo'),(63,'Reposo'),(100,'Nuevo saludo')]:
    s.timeline_markers.new(text,frame=frame)
s.frame_set(1)
b.ops.object.select_all(action='DESELECT')
b.context.view_layer.objects.active=b.data.objects['Cabeza']
for screen in b.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.region_3d.view_camera_zoom=10
            v.overlay.show_overlays=False
            v.shading.type='SOLID'
            v.shading.color_type='MATERIAL'
            v.shading.show_cavity=True
b.data.texts.new('Leer primero').write('Ana · NutriAndes\nEspacio reproduce la muestra de 5 segundos. F12 renderiza. En el panel superior derecho despliegue Ana y Torso para seleccionar cada pieza. Los movimientos interactivos de voz se controlan en Avatar.tsx. El saludo de esta escena es independiente y sin audio.')
b.ops.wm.save_as_mainfile(filepath=str(root/'Ana-NutriAndes.blend'),compress=True)
