"""Blender 5 · construcción original de Ana, coordenadas X, profundidad, altura."""
import bpy as b, math
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'frontend'/'public'
out.mkdir(exist_ok=True)
skin='C97F57'
hair='331C21'
green='146653'
gold='F5B94B'
mats={}
def color(o,c):
    if c not in mats:
        m=b.data.materials.new(c)
        m.diffuse_color=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        m.roughness=.65
        shader=m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=m.diffuse_color
        shader.inputs['Roughness'].default_value=.65
        mats[c]=m
    o.data.materials.append(mats[c])
def node(name,p,parent=None):
    o=b.data.objects.new(name,None)
    b.context.collection.objects.link(o)
    o.parent=parent
    o.location=p
    return o
def ball(name,p,s,c,parent=None,a=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
    o=b.context.object
    o.name=name
    o.parent=parent
    o.location=p
    o.scale=s
    o.rotation_euler.y=a
    color(o,c)
    b.ops.object.shade_smooth()
    return o
def line(points,c,r,parent):
    d=b.data.curves.new('Trazo','CURVE')
    d.dimensions='3D'
    d.bevel_depth=r
    d.bevel_resolution=3
    s=d.splines.new('BEZIER')
    s.bezier_points.add(len(points)-1)
    for v,p in zip(s.bezier_points,points):
        v.co=p
        v.handle_left_type=v.handle_right_type='AUTO'
    o=b.data.objects.new('Curva',d)
    b.context.collection.objects.link(o)
    o.parent=parent
    color(o,c)
body=node('Torso',(0,0,0))
ball('Blusa',(0,0,.06),(.84,.42,.68),green,body)
ball('Cuello',(0,0,.74),(.25,.24,.42),skin,body)
head=node('Cabeza',(0,0,1.43),body)
ball('Cabello',(0,.12,.05),(.695,.61,.825),hair,head)
ball('Moño',(0,.42,.65),(.39,.4,.36),hair,head)
ball('Rostro',(0,-.07,0),(.628,.564,.735),skin,head)
ball('Nariz',(0,-.627,-.11),(.082,.074,.075),skin,head)
ball('Boca',(0,-.582,-.306),(.135,.021,.019),'6E2732',head)
line([(-.175,-.555,-.262),(0,-.593,-.309),(.175,-.555,-.262)],'862E35',.016,head)
for i in (-1,1):
    ball('Flequillo',(.33*i,-.38,.525),(.426,.22,.198),hair,head,.56*i)
    ball('Oreja',(.61*i,0,-.085),(.097,.102,.15),skin,head)
    ball('Arete',(.626*i,-.075,-.24),(.05,.05,.075),gold,head)
    eye=node('Ojo'+str(i),(.222*i,-.594,0),head)
    eye.rotation_euler.z=.32*i
    ball('Blanco',(0,0,0),(.118,.041,.084),'FFF6EB',eye)
    ball('Iris',(0,-.033,0),(.065,.026,.078),'452421',eye)
    ball('Pupila',(0,-.053,0),(.04,.014,.054),'1B1014',eye)
    ball('Luz',(-.02,-.067,.032),(.016,.008,.017),'FFFFFF',eye)
    line([(-.12,-.01,0),(0,-.037,.082),(.12,-.01,0)],hair,.012,eye)
    brow=node('Ceja'+str(i),(.22*i,-.562,.158),head)
    line([(-.116*i,-.035,0),(0,0,.033),(.125*i,.065,.002)],hair,.023,brow)
    ball('Solapa',(.169*i,-.329,.46),(.11,.055,.29),'FDF2CD',body,.6*i)
    ball('Manga',(.72*i,0,.04),(.23,.3,.48),green,body,-.32*i)
ball('Pin',(0,-.43,.231),(.064,.028,.064),gold,body)
arm=node('Saludo',(.85,-.18,-.09),body)
ball('Antebrazo',(0,0,.34),(.15,.154,.415),green,arm)
ball('Puño',(0,0,.68),(.147,.15,.077),'FDF2CD',arm)
ball('Palma',(0,0,.908),(.147,.075,.187),skin,arm)
for j in range(4):
    ball('Dedo',((j-1.5)*.076,0,1.09),(.038,.046,[.146,.17,.15,.117][j]),skin,arm,(j-1.5)*.08)
ball('Pulgar',(-.146,-.015,.936),(.056,.062,.128),skin,arm,-.55)
if __name__=="__main__":
    b.ops.export_scene.gltf(filepath=str(out/'ana.glb'),export_format='GLB',export_yup=True)

