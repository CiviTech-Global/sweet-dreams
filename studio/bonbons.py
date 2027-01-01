"""Renders the twelve bonbons used by the gift box builder (top view, transparent, with soft contact shadow).
blender -b --factory-startup -P studio/bonbons.py -- <output folder> [size] [samples] [only,these]"""
import bpy, sys, math, random
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
OUT, SIZE, SPP = a[0], int(a[1]) if len(a) > 1 else 480, int(a[2]) if len(a) > 2 else 96
ONLY = a[3].split(',') if len(a) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; D = bpy.data
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.render.film_transparent = True
S.render.resolution_x = S.render.resolution_y = SIZE
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'

def rgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def link(o): S.collection.objects.link(o); return o

def mat(name, base, rough=.22, second=None, kind=None, scale=9, cut=(.52, .56), sss=.12, coat=.35, bump=0, bscale=60):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(base); b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.06, .03, .02)
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    tc = n.new('ShaderNodeTexCoord')
    if second:
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = cut
        r.color_ramp.elements[0].color = rgb(base); r.color_ramp.elements[1].color = rgb(second)
        if kind == 'speckle':
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 1; f = t.outputs[0]
        elif kind == 'marble':
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 5; t.inputs['Distortion'].default_value = 2.4; f = t.outputs[0]
        else:
            t = n.new('ShaderNodeTexGradient'); mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, 0, 0); mp.inputs['Rotation'].default_value = (0, 0, .8); mp.inputs['Scale'].default_value = (.55,) * 3
            l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0]); f = t.outputs[1]
        if kind != 'blend': l.new(tc.outputs['Object'], t.inputs['Vector'])
        l.new(f, r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 6; l.new(tc.outputs['Object'], t.inputs['Vector'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .05; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    return m

def smooth(o, sub=2):
    for f in o.data.polygons: f.use_smooth = True
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o

def lathe(profile, m, seg=72, flute=0, nf=14):
    """Turns a (radius, height) profile; flute pinches it into petals."""
    v, f = [], []
    for r, z in profile:
        for i in range(seg):
            t = 2 * math.pi * i / seg; k = 1 + flute * math.cos(nf * t) * min(1, r * 1.4); v.append((r * k * math.cos(t), r * k * math.sin(t), z))
    for j in range(len(profile) - 1):
        for i in range(seg): f.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
    f.append(tuple(range((len(profile) - 1) * seg, len(profile) * seg)))
    me = D.meshes.new('l'); me.from_pydata(v, [], f); me.materials.append(m); return smooth(link(D.objects.new('l', me)), 1)

def dome(m, r=1, h=.86): return lathe([(r * 1.0, 0), (r * 1.03, .04), (r * 1.03, .1), (r * .98, .16)] + [(r * .98 * math.cos(t), .16 + (h - .16) * math.sin(t)) for t in [i * math.pi / 2 / 14 for i in range(1, 14)]] + [(.02, h)], m)
def block(m, w=.92, h=.62, taper=.84):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, h / 2)); o = bpy.context.object; o.scale = (w, w, h / 2); bpy.ops.object.transform_apply(scale=True)
    for v in o.data.vertices:
        if v.co.z > 0: v.co.x *= taper; v.co.y *= taper
    b = o.modifiers.new('b', 'BEVEL'); b.width = .12; b.segments = 5; o.data.materials.append(m); return smooth(o, 1)
def heart(m, s=.062, h=.66):
    """Scaled heart outlines stacked into a rounded, moulded shape."""
    N = 140; out = []
    for i in range(N):
        t = 2 * math.pi * i / N; out.append((16 * math.sin(t) ** 3 * s, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 1.5) * s))
    rings = [(1, 0), (1.02, .05), (1.02, .14)] + [(.74 + .28 * math.cos(u), .14 + (h - .14) * math.sin(u) ** .9) for u in [i * math.pi / 2 / 10 for i in range(1, 11)]] + [(k, h + (.74 - k) * .09) for k in (.6, .45, .3)]
    v = [(x * k, y * k, z) for k, z in rings for x, y in out]; f = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(rings) - 1) for i in range(N)]
    f.append(tuple(range((len(rings) - 1) * N, len(rings) * N)))
    me = D.meshes.new('h'); me.from_pydata(v, [], f); me.materials.append(m); o = smooth(link(D.objects.new('h', me)), 1)
    l = o.modifiers.new('l', 'SMOOTH'); l.factor = .5; l.iterations = 9; return o
def strand(pts, m, w=.035):
    c = D.curves.new('d', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = w; c.bevel_resolution = 4; sp = c.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True
    for q, v in zip(sp.points, pts): q.co = (*v, 1)
    c.materials.append(m); return link(D.objects.new('d', c))
def drizzle(m, z, half=.5, n=7, ang=.6, w=.034):
    pts = []
    for i in range(n + 1): x = -half + 2 * half * i / n; y = half * (1 if i % 2 else -1); pts += [(x - .03, y * .96, z), (x, y, z), (x + .03, y * .96, z)]
    o = strand(pts, m, w); o.rotation_euler.z = ang
def nugget(m, loc, r, sq=(1, 1, 1), seed=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=loc); o = bpy.context.object; R = random.Random(seed)
    for v in o.data.vertices: v.co *= R.uniform(.78, 1.15)
    o.scale = sq; o.rotation_euler = [R.uniform(0, 3) for _ in range(3)]; o.data.materials.append(m); return o
def crumbs(m, n, rad, zf, r=(.04, .09), seed=1):
    R = random.Random(seed)
    for i in range(n):
        q = rad * math.sqrt(R.random()); t = R.uniform(0, 6.283); nugget(m, (q * math.cos(t), q * math.sin(t), zf(q)), R.uniform(*r), (1, R.uniform(.6, 1), .7), i + seed * 99)

MILK, DARK, WHITE = '7a4426', '35190f', 'f3e3c4'
domez = lambda q: .16 + .70 * math.sqrt(max(0, 1 - (q / .98) ** 2)) - .01
def salted():
    dome(mat('m', MILK)); s = mat('s', 'ffffff', .25, sss=.5); crumbs(s, 16, .42, domez, (.03, .065), 3)
def raspberry(): dome(mat('m', 'b01535', .12, 'f2a3b4', 'marble', 1.5, (.5, .6), coat=1))
def pistachio(): block(mat('m', MILK)); crumbs(mat('g', '8fa650', .6, '5f7a35', 'speckle', 12, sss=.3), 42, .62, lambda q: .64, (.05, .11), 5)
def truffle():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=.9, location=(0, 0, .78)); o = bpy.context.object; o.scale.z = .9; t = D.textures.new('t', 'CLOUDS'); t.noise_scale = .5; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .13
    o.data.materials.append(mat('m', '4a2616', .95, '6b3b22', 'speckle', 7, (.35, .7), sss=0, coat=0, bump=.9, bscale=26)); smooth(o, 0)
def passion(): dome(mat('m', 'f0a818', .12, 'd24a12', 'blend', cut=(.35, .8), coat=1)); crumbs(mat('k', '1d100a', .3), 7, .55, domez, (.03, .045), 8)
def hazelnut():
    lathe([(.98, 0), (1, .08), (.95, .3), (.84, .5), (.62, .6), (.3, .62), (.02, .62)], mat('m', MILK), flute=.055, nf=16)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=.36, location=(0, 0, .78)); o = bpy.context.object; o.scale.z = .95; o.data.materials.append(mat('n', 'b87338', .45, 'dfae73', 'marble', 2.2, (.4, .7), coat=.1, bump=.25)); smooth(o, 0)
def lavender():
    dome(mat('m', 'b79bd0', .14, 'efe4f4', 'speckle', 6, (.56, .6), coat=1))
def vanilla(): block(mat('m', WHITE, .25, sss=.4)); drizzle(mat('d', DARK, .2), .64)
def coffee():
    o = dome(mat('m', DARK, .18, coat=.8), .98, .72); o.scale = (1, .8, 1)
    k = mat('k', '4a2815', .35)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=.3, location=(s * -.06, s * .15, .74)); b = bpy.context.object; b.scale = (1.15, .42, .5); b.rotation_euler.z = .5 + s * .12; b.data.materials.append(k); smooth(b, 0)
def strawberry(): heart(mat('m', 'c8202f', .1, 'e8485a', 'blend', cut=(.2, .9), coat=1))
def mint(): dome(mat('m', 'a9cfae', .15, '3a2015', 'speckle', 11, (.66, .68), coat=1))
def coconut():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=28, radius=.82, location=(0, 0, .76)); o = bpy.context.object; o.data.materials.append(mat('m', WHITE, .5, sss=.4)); smooth(o, 0); R = random.Random(4); f = mat('f', 'fffaf0', .6, sss=.6, coat=0)
    bpy.ops.mesh.primitive_cube_add(size=1); base = bpy.context.object; me = base.data; me.materials.append(f); D.objects.remove(base)
    for i in range(900):
        z = R.uniform(-.1, 1); t = R.uniform(0, 6.283); q = math.sqrt(1 - z * z); v = Vector((q * math.cos(t), q * math.sin(t), z)); c = link(D.objects.new('c', me)); c.location = v * .84 + Vector((0, 0, .76)); c.scale = (R.uniform(.1, .2), .035, .012); c.rotation_euler = (v.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ __import__('mathutils').Euler((R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, 6))).to_matrix().to_4x4()).to_euler()

ALL = dict(salted=salted, raspberry=raspberry, pistachio=pistachio, truffle=truffle, passion=passion, hazelnut=hazelnut, lavender=lavender, vanilla=vanilla, coffee=coffee, strawberry=strawberry, mint=mint, coconut=coconut)
def stage():
    c = D.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.9; o = link(D.objects.new('c', c)); o.location = (0, -2.4, 9); o.rotation_euler = (Vector((0, 0, .3)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    for loc, size, e, col in (((-2.3, 2.2, 6), 2.6, 420, (1, .95, .88)), ((4, -1.5, 5), 3, 70, (1, .88, .86)), ((0, -5, 3), 3, 45, (1, 1, 1))):
        L = D.lights.new('a', 'AREA'); L.size = size; L.energy = e; L.color = col; q = link(D.objects.new('a', L)); q.location = loc; q.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    w = D.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .93, .88, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3
    bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.is_shadow_catcher = True; bpy.context.object.data.materials.append(mat("floor", "3a1c18", .9, sss=0, coat=0))
for name, fn in ALL.items():
    if ONLY and name not in ONLY: continue
    for o in list(D.objects): D.objects.remove(o, do_unlink=True)
    stage(); fn(); S.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
print('BONBONS DONE')
