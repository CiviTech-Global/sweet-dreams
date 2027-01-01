"""The shop wall, packaging and globe lamps, as photographed-looking stills.
blender -b --factory-startup -P studio/packaging.py -- <labels folder> <output folder> [scale%] [samples] [only,these]"""
import bpy, sys, math, random
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; LAB, OUT, PCT, SPP = a[0], a[1], int(a[2]) if len(a) > 2 else 100, int(a[3]) if len(a) > 3 else 160
ONLY = a[4].split(',') if len(a) > 4 else None
D, C = bpy.data, bpy.context
def rgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def link(o): C.scene.collection.objects.link(o); return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = C.scene; s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 10
    p = C.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.render.resolution_percentage = PCT; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .25
    w = D.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .9, .83, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
def mat(base, rough=.5, metal=0, img=None, sss=0, coat=0, emit=0, glass=False, veins=None, plaster=0, sheen=0):
    m = D.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = rgb(base); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.05, .03, .02); i['Coat Weight'].default_value = coat; i['Sheen Weight'].default_value = sheen
    if emit: i['Emission Color'].default_value = rgb(base); i['Emission Strength'].default_value = emit
    if glass: i['Transmission Weight'].default_value = 1; i['IOR'].default_value = 1.45
    if img:
        t = n.new('ShaderNodeTexImage'); t.image = D.images.load(f'{LAB}/{img}.png', check_existing=True); l.new(t.outputs[0], i['Base Color']); l.new(t.outputs[1], i['Alpha'])
    if veins or plaster:
        tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value = 8; l.new(tc.outputs['Object'], t.inputs['Vector'])
        if veins:
            t.inputs['Scale'].default_value = .8; t.inputs['Distortion'].default_value = 1.1; r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .475, .525; e[0].color = e[1].color = rgb(base); k = e.new(.5); k.color = rgb(veins); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], i['Base Color'])
        else:
            t.inputs['Scale'].default_value = 3; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = plaster; bp.inputs['Distance'].default_value = .02; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], i['Normal'])
    return m
def smooth(o, on=True):
    for f in o.data.polygons: f.use_smooth = on
    return o
def mesh(v, f, m, uv=None):
    me = D.meshes.new('x'); me.from_pydata(v, [], f); me.materials.append(m)
    if uv:
        u = me.uv_layers.new()
        for lp in me.loops: u.data[lp.index].uv = uv[lp.index]
    return link(D.objects.new('x', me))
def box(m, w, d, h, loc, bev=.02, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(loc[0], loc[1], loc[2] + h / 2)); o = C.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, scale=True); o.rotation_euler.z = rot
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; smooth(o)
    o.data.materials.append(m); return o
def lathe(pr, m, loc, seg=96, close=True):
    v = [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for r, z in pr for i in range(seg)]
    f = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(len(pr) - 1) for i in range(seg)]
    uv = []; z0, z1 = pr[0][1], pr[-1][1]
    for j in range(len(pr) - 1):
        for i in range(seg):
            a0, a1 = i / seg, (i + 1) / seg; b0, b1 = [(pr[k][1] - z0) / ((z1 - z0) or 1) for k in (j, j + 1)]; uv += [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
    o = smooth(mesh(v, f, m, uv)); o.location = loc; return o
def decal(img, w, h, loc, rot=(math.pi / 2, 0, 0), rough=.55):
    o = mesh([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], mat('ffffff', rough, img=img), [(0, 0), (1, 0), (1, 1), (0, 1)]); o.location = loc; o.rotation_euler = rot; return o
def strip(pts, width, m, loc=(0, 0, 0), rot=0, thick=.006):
    """Ribbon: a path in XZ swept along Y."""
    v, f = [], []
    for k, (x, z) in enumerate(pts): v += [(x, -width / 2, z), (x, width / 2, z)]
    for k in range(len(pts) - 1): f.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    o = smooth(mesh(v, f, m)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; u = o.modifiers.new('u', 'SUBSURF'); u.levels = u.render_levels = 2; o.location = loc; o.rotation_euler.z = rot; return o
def bow(m, loc, s=1, rot=0):
    for sg in (1, -1):
        loop = [(sg * s * x, s * z) for x, z in ((0, .03), (.12, .12), (.27, .2), (.38, .19), (.41, .12), (.34, .05), (.2, .015), (.06, .015), (0, .03))]; strip(loop, .13 * s, m, loc, rot + sg * .18)
        strip([(sg * s * x, s * z) for x, z in ((0, .02), (.13, .04), (.25, .012), (.4, .02), (.5, .008))], .11 * s, m, loc, rot - sg * .55)
    strip([(s * .065 * math.cos(t), s * (.055 + .055 * math.sin(t))) for t in [i * math.pi / 5 for i in range(11)]], .1 * s, m, (loc[0], loc[1], loc[2] + .008), rot)
def giftbox(loc, w=.9, h=.34, body='edbfb6', rib='a81c31', rot=0, front=None, lid='lid', k=1):
    r = mat(rib, .32, sheen=.4); paper = mat(body, .55); box(paper, w, w, h * .62, loc, .012, rot); L = h * .46; z = loc[2] + h * .6; box(paper, w + .03, w + .03, L, (loc[0], loc[1], z), .014, rot); top = z + L
    if lid: decal(lid, w, w, (loc[0], loc[1], top + .002), (0, 0, rot))
    for q in (0, math.pi / 2): o = box(r, w + .042, .12 * k, top - loc[2] + .004, loc, .004, rot + q)
    bow(r, (loc[0], loc[1], top + .004), k * .95, rot + .35); return top
def cakebox(loc, w=1, h=1, rot=0):
    box(mat('fbf1e2', .55), w, w, h, loc, .01, rot); c, s = math.cos(rot), math.sin(rot); d = w / 2 + .004; decal('front', w * .98, h * .98, (loc[0] + s * d, loc[1] - c * d, loc[2] + h / 2), (math.pi / 2, 0, rot))
    box(mat('edbfb6', .55), w + .03, w + .03, .12, (loc[0], loc[1], loc[2] + h), .012, rot); r = mat('a81c31', .32, sheen=.4)
    bow(r, (loc[0], loc[1], loc[2] + h + .122), 1.05, rot + .2)
    for q in (0, math.pi / 2): box(r, w + .042, .11, .128, (loc[0], loc[1], loc[2] + h), .004, rot + q)
def tub(loc, s=1, img='tub', lid='f7ecd9', rot=0):
    o = lathe([(.27 * s, 0), (.34 * s, .5 * s)], mat('ffffff', .42, img=img, coat=.2), loc); o.rotation_euler.z = rot; lathe([(0, .01), (.268 * s, .0)], mat('eeeeee'), loc)
    m = mat(lid, .4, coat=.3); lathe([(.345 * s, .47 * s), (.37 * s, .47 * s), (.372 * s, .56 * s), (.36 * s, .575 * s), (.345 * s, .575 * s), (.34 * s, .56 * s), (0, .56 * s)], m, loc)
def jar(loc, s=1, cols=('c22036', 'f0a9ae', 'f2c14e', 'fbf3e6', 'b79bd0', '9db878'), label=True, seed=3, fill=.86):
    g = mat('ffffff', .02, glass=True); H = 1.0 * s; R = .36 * s
    lathe([(0, 0), (R * .9, 0), (R, .05 * s), (R, H * .84), (R * .86, H * .95), (R * .78, H), (R * .74, H), (R * .82, H * .94), (R * .95, H * .83), (R * .95, .07 * s), (R * .86, .035 * s), (0, .035 * s)], g, loc)
    lathe([(0, H + .005), (R * .84, H + .005), (R * .86, H + .03 * s), (R * .7, H + .1 * s), (R * .25, H + .15 * s), (R * .13, H + .18 * s)], g, loc); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.075 * s, location=(loc[0], loc[1], loc[2] + H + .24 * s)); smooth(C.object).data.materials.append(g)
    rnd = random.Random(seed); ms = [mat(c, .18, sss=.25, coat=.8) for c in cols]; r = .064 * s; bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r); base = smooth(C.object); meshes = []
    for m in ms: q = base.data.copy(); q.materials.append(m); meshes.append(q)
    D.objects.remove(base); z = .05 * s + r; lay = 0
    while z < H * fill:
        n = 0
        for ring, cnt in ((0, 1), (2.04, 6), (4.06, 12)):
            for i in range(cnt):
                t = 2 * math.pi * i / cnt + lay * .5 + ring; q = min(ring * r, R * .94 - r)
                o = link(D.objects.new('c', rnd.choice(meshes))); o.location = (loc[0] + q * math.cos(t) + rnd.uniform(-.006, .006), loc[1] + q * math.sin(t) + rnd.uniform(-.006, .006), loc[2] + z + rnd.uniform(-.012, .012) * s); o.scale = (1, 1, rnd.uniform(.9, 1))
        z += r * 1.72; lay += 1
    if label:
        seg, W, hh, zz, R2 = 30, 1.5, .36 * s, .5 * s, R + .004; v, f, uv = [], [], []
        for i in range(seg + 1): t = -math.pi / 2 + (i / seg - .5) * W; v += [(R2 * math.cos(t), R2 * math.sin(t), zz - hh / 2), (R2 * math.cos(t), R2 * math.sin(t), zz + hh / 2)]
        for i in range(seg): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)); uv += [(i / seg, 0), ((i + 1) / seg, 0), ((i + 1) / seg, 1), (i / seg, 1)]
        smooth(mesh(v, f, mat('ffffff', .5, img='jar'), uv)).location = loc
def bag(loc, w=.62, d=.34, h=.95, rot=0):
    m = mat('fbf1e2', .7); o = box(m, w, d, h, loc, .006, rot); c, s = math.cos(rot), math.sin(rot); q = d / 2 + .003; decal('bag', w * .995, h * .995, (loc[0] + s * q, loc[1] - c * q, loc[2] + h / 2), (math.pi / 2, 0, rot), .7)
    cu = D.curves.new('h', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .011; sp = cu.splines.new('NURBS'); pts = [(-.14, 0, -.02), (-.14, 0, .12), (-.08, 0, .24), (.08, 0, .24), (.14, 0, .12), (.14, 0, -.02)]; sp.points.add(5); sp.use_endpoint_u = True
    for x, y in zip(sp.points, pts): x.co = (*y, 1)
    cu.materials.append(mat('a81c31', .6)); k = link(D.objects.new('h', cu)); k.location = (loc[0] + s * q, loc[1] - c * q, loc[2] + h); k.rotation_euler.z = rot
def lamp(x, y, z, r, top=6, power=2.1):
    brass = mat('d3a768', .22, 1); bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=r, location=(x, y, z)); smooth(C.object).data.materials.append(mat('fff1dc', .12, emit=power, coat=1))
    lathe([(r * .1, r * 1.16), (r * .3, r * 1.1), (r * .36, r * .97), (r * .33, r * .93)], brass, (x, y, z)); lathe([(r * .045, r * 1.1), (r * .045, top - z)], brass, (x, y, z), 20)
def archcut(w, h, d, x, z0, y):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z0 + (h - w / 2) / 2)); b = C.object; b.scale = (w, d, h - w / 2); bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=w / 2, depth=d, location=(x, y, z0 + h - w / 2), rotation=(math.pi / 2, 0, 0)); c = C.object; return [b, c]
def wall(arches, W=9, H=5.5, col='e3a79b'):
    m = mat(col, .85, plaster=.25); w = box(m, W, .8, H, (0, 1.4, -.2), 0)
    for x, aw, ah in arches:
        for c in archcut(aw, ah, .9, x, -.25, .98): q = w.modifiers.new('b', 'BOOLEAN'); q.object = c; q.operation = 'DIFFERENCE'; c.hide_render = True; c.display_type = 'WIRE'
        for g, t in ((.1, .016), (.2, .007)):
            cu = D.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = t; cu.bevel_resolution = 4; sp = cu.splines.new('POLY'); R = aw / 2 + g; pts = [(x - R, -.2)] + [(x - R * math.cos(k * math.pi / 64), ah - .25 - aw / 2 + R * math.sin(k * math.pi / 64)) for k in range(65)] + [(x + R, -.2)]; sp.points.add(len(pts) - 1)
            for s, (px, pz) in zip(sp.points, pts): s.co = (px, .995, pz, 1)
            cu.materials.append(mat('d3a768', .25, 1)); link(D.objects.new('t', cu))
def counter(W=9): box(mat('f6eee4', .16, veins='d9bfb2', coat=.5), W, 2.6, .16, (0, -.3, -.16), .03); box(mat('fbf1e6', .5), W, 2.4, 2, (0, -.25, -2.2), 0)
def light(loc, size, e, col=(1, .93, .85), at=(0, 0, .4)):
    L = D.lights.new('a', 'AREA'); L.size = size; L.energy = e; L.color = col; o = link(D.objects.new('a', L)); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def cam(loc, at, lens=60, fstop=None, res=(1600, 1200)):
    c = D.cameras.new('c'); c.lens = lens; o = link(D.objects.new('c', c)); o.location = loc; o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler(); C.scene.camera = o; C.scene.render.resolution_x, C.scene.render.resolution_y = res
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(at) - o.location).length; c.dof.aperture_fstop = fstop
def day(): light((-4, -4, 4.5), 2.6, 420); light((4.5, -3, 2.5), 4, 90, (1, .86, .82))
def shelf(): wall([(0, 2.7, 3.3)]); counter(); day()

def family():
    wall([(-2.55, 1.9, 2.9), (0, 2.3, 3.35), (2.55, 1.9, 2.9)], 12); counter(12); day(); cakebox((-.02, .1, 0), 1.02, 1.0, .3); giftbox((-1.32, -.1, 0), .95, .34, '5a1a2c', 'e8b9ae', -.2, lid=None); giftbox((-1.28, -.08, .385), .68, .3, 'edbfb6', 'a81c31', .25, k=.8)
    jar((1.05, .02, 0), 1.12); tub((1.72, -.35, 0), .95, 'tub', rot=-.25); tub((2.35, .1, 0), 1.1, 'tub2', 'f6c9c4', rot=.3); bag((-2.3, .2, 0), .72, .36, 1.12, .28)
    for x, y, z, r in ((-2.6, .1, 2.35, .25), (-1.6, -.2, 2.85, .34), (1.5, -.1, 2.65, .3), (2.55, .3, 2.2, .22)): lamp(x, y, z, r)
    cam((0, -7.6, 1.55), (0, 0, 1.0), 50, 5.6, (2000, 1180))
def moonbox(): shelf(); giftbox((0, -.1, 0), 1.25, .46, rot=.45, k=1.2); cam((0, -4.6, 2.1), (0, 0, .3), 78, 4, (1400, 1400))
def plumbox(): shelf(); giftbox((-.02, -.1, 0), 1.25, .36, '5a1a2c', 'e8b9ae', .3, lid=None, k=1.15); giftbox((-.02, -.1, .405), .84, .32, 'edbfb6', 'a81c31', .6, k=.9); cam((0, -4.8, 1.75), (0, 0, .42), 76, 4, (1400, 1400))
def jars(): shelf(); jar((-.42, 0, 0), 1.15); jar((.5, -.28, 0), .86, ('c22036', 'd8445a', 'f0a9ae', 'fbf3e6'), seed=8); cam((0, -4.8, 1.3), (0, 0, .62), 72, 4, (1400, 1400))
def tubs(): wall([(0, 2.7, 3.3)], col='c9d6b4'); counter(); day(); tub((-.42, .08, 0), 1.35, 'tub', rot=-.1); tub((.5, -.3, 0), 1.0, 'tub2', 'f6c9c4', rot=-.35); cam((0, -4.6, 1.35), (0, 0, .4), 80, 4, (1400, 1400))
def cake(): shelf(); cakebox((0, 0, 0), 1.15, 1.1, .4); cam((0, -5, 1.9), (0, 0, .68), 68, 4, (1400, 1400))
def bags(): shelf(); bag((-.3, .15, 0), .9, .44, 1.4, .25); giftbox((.62, -.35, 0), .66, .28, '5a1a2c', 'e8b9ae', -.3, lid=None, k=.75); cam((0, -5, 1.5), (.1, 0, .78), 64, 4, (1400, 1400))
def globe(): C.scene.render.film_transparent = True; C.scene.render.resolution_percentage = 100; lamp(0, 0, 0, 1, 7, 1.5); light((-4, -4, 3), 2, 160); light((4, -3, -1), 3, 40, (1, .7, .62)); cam((0, -20, 1.9), (0, 0, 1.9), 92, None, (500, 1300))
ALL = dict(family=family, moonbox=moonbox, plumbox=plumbox, jars=jars, tubs=tubs, cake=cake, bags=bags, globe=globe)
for n, fn in ALL.items():
    if ONLY and n not in ONLY: continue
    reset(); fn(); r = C.scene.render; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('RENDERED', n)
