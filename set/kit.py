# Tools for building things out of parts. 1 unit = 10 cm; x right, y away from the camera, z up. Sizes are given in cm.
import bpy, math, random, json, os
from mathutils import Vector
D = bpy.data; HERE = os.path.dirname(os.path.abspath(__file__)); S = .1
def srgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
MATS = {}
def mat(name, color="#808080", rough=.5, metal=0, grain=0, grain_size=900, spot=.0, edge=.05, coat=0, emit=0, image=None, spec=.5, dim=None):
    if name in MATS: return MATS[name]
    m = D.materials.new(name); MATS[name] = m; m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n["Principled BSDF"]
    p.inputs["Base Color"].default_value = srgb(color); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal; p.inputs["Specular IOR Level"].default_value = spec
    if coat: p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .08
    if emit: p.inputs["Emission Color"].default_value = srgb(color); p.inputs["Emission Strength"].default_value = emit; p.inputs["Base Color"].default_value = srgb(dim or color)      # dim: how a lamp looks when it is off
    co = n.new("ShaderNodeTexCoord"); col = None
    if image:
        t = n.new("ShaderNodeTexImage"); t.image = D.images.load(os.path.join(HERE, image)); t.interpolation = "Cubic"; l.new(co.outputs["UV"], t.inputs[0]); col = t.outputs[0]; l.new(col, p.inputs["Base Color"])
    if spot:      # age: large soft patches, a little darker and yellower
        a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 1.7; a.inputs["Detail"].default_value = 6; l.new(co.outputs["Object"], a.inputs[0])
        r = n.new("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .75; l.new(a.outputs[0], r.inputs[0])
        x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[7].default_value = (.86, .76, .55, 1)
        s = n.new("ShaderNodeMath"); s.operation = "MULTIPLY"; s.inputs[1].default_value = spot; l.new(r.outputs[0], s.inputs[0]); l.new(s.outputs[0], x.inputs[0])
        if col: l.new(col, x.inputs[6])
        else: x.inputs[6].default_value = srgb(color)
        l.new(x.outputs[2], p.inputs["Base Color"])
    b = n.new("ShaderNodeBevel"); b.samples = 6; b.inputs[0].default_value = edge * S; last = b.outputs[0]
    if grain:
        g = n.new("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = grain_size * S; g.inputs["Detail"].default_value = 2; l.new(co.outputs["Object"], g.inputs[0])
        u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = grain; u.inputs["Distance"].default_value = .002; l.new(g.outputs[0], u.inputs["Height"]); l.new(last, u.inputs["Normal"]); last = u.outputs[0]
    l.new(last, p.inputs["Normal"]); return m
def fix(me):
    import bmesh
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
GROUP = [None]
def group(name):
    e = D.objects.new(name, None); bpy.context.scene.collection.objects.link(e); GROUP[0] = e; return e
def put(name, verts, faces, m, smooth=False, uv=None):
    me = D.meshes.new(name); me.from_pydata([tuple(c * S for c in v) for v in verts], [], faces); me.validate(); fix(me); o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if uv:
        u = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices: u.data[li].uv = uv(p.index, me.loops[li].vertex_index)
    o.parent = GROUP[0]; return o
def box(name, size, at, m, r=0, seg=3, base=True):
    # at: middle of the bottom (base) or the middle
    w, d, h = (s / 2 for s in size); x, y, z = at; z += h if base else 0
    v = [(x + a * w, y + b * d, z + c * h) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = put(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    if r: b = o.modifiers.new("b", "BEVEL"); b.width = r * S; b.segments = seg; b.limit_method = "ANGLE"; o.data.polygons.foreach_set("use_smooth", [True] * 6); w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True
    return o
def rrect(w, h, r, n=8):
    p = []; r = min(r, w / 2 - .001, h / 2 - .001)
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); p.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return p
def loft(name, rings, m, at=(0, 0, 0), axis="y", close=(True, True), n=8, smooth=True):
    # rings: (width, height, corner radius, where along the axis, shift x, shift z)
    v = []; f = []; k = 4 * (n + 1)
    for w, h, r, t, *o in rings:
        ox, oz = (o + [0, 0])[:2]
        for a, b in rrect(w, h, r, n): v.append((at[0] + a + ox, at[1] + t, at[2] + b + oz) if axis == "y" else (at[0] + a + ox, at[1] + b + oz, at[2] + t))
    for i in range(len(rings) - 1):
        for j in range(k): a, b = i * k + j, i * k + (j + 1) % k; f.append((a, b, b + k, a + k))
    if close[0]: f.append(tuple(range(k))[::-1])
    if close[1]: f.append(tuple((len(rings) - 1) * k + j for j in range(k)))
    o = put(name, v, f, m, smooth); e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(28); return o
def round_edge(w, h, r, t0, t1, c, *o):
    # the rings of a block whose front edge (at t0) is rounded with radius c
    return [(w - 2 * c * (1 - math.sin(a)), h - 2 * c * (1 - math.sin(a)), max(.05, r - c * (1 - math.sin(a))), t0 + (c if t1 > t0 else -c) * (1 - math.cos(a)), *o) for a in (0, .4, .8, 1.2, math.pi / 2)] + [(w, h, r, t1, *o)]
def cut(o, parts):
    # parts: list of (size, at) or (size, at, radius); all in one go
    v = []; f = []
    for size, at, *r in parts:
        w, d, h = size; ring = rrect(w, h, r[0] if r else .02, 4 if r else 1); k = len(ring); b = len(v)
        for y in (-d / 2, d / 2): v += [(at[0] + a, at[1] + y, at[2] + c) for a, c in ring]
        f += [(b + j, b + (j + 1) % k, b + k + (j + 1) % k, b + k + j) for j in range(k)] + [tuple(b + j for j in range(k))[::-1], tuple(b + k + j for j in range(k))]
    g = GROUP[0]; c = put(o.name + "-cut", v, f, None); c.hide_render = True; c.display_type = "WIRE"; b = o.modifiers.new("cut", "BOOLEAN"); b.object = c; b.solver = "EXACT"; b.use_self = True; b.operation = "DIFFERENCE"
    o.modifiers.move(len(o.modifiers) - 1, 0)
    return c
def cyl(name, r, h, at, m, axis="z", n=40, r2=None, cap=.06):
    r2 = r if r2 is None else r2; rings = [(max(r - cap, .01), 0), (r, cap), (r2, h - cap), (max(r2 - cap, .01), h)]; v = []
    for rr, t in rings:
        for i in range(n):
            a = 2 * math.pi * i / n; p = (rr * math.cos(a), rr * math.sin(a)); v.append({"z": (at[0] + p[0], at[1] + p[1], at[2] + t), "y": (at[0] + p[0], at[1] + t, at[2] + p[1]), "x": (at[0] + t, at[1] + p[0], at[2] + p[1])}[axis])
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(n))[::-1], tuple(3 * n + j for j in range(n))]
    o = put(name, v, f, m, True); e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(35); return o
def wire(name, pts, r, m, n=6):
    c = D.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = r * S; c.bevel_resolution = n; c.use_fill_caps = True; s = c.splines.new("BEZIER"); s.bezier_points.add(len(pts) - 1)
    for b, p in zip(s.bezier_points, pts): b.co = Vector(p) * S; b.handle_left_type = b.handle_right_type = "AUTO"
    o = D.objects.new(name, c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.parent = GROUP[0]; return o
def text(name, s, size, at, m, deep=.02, font=None, align="CENTER", rot=(90, 0, 0), space=1):
    c = D.curves.new(name, "FONT"); c.body = s; c.size = size * S; c.extrude = deep * S / 2; c.align_x = align; c.align_y = "CENTER"; c.space_character = space
    if font: c.font = D.fonts.load(font)
    o = D.objects.new(name, c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.location = Vector(at) * S; o.rotation_euler = [math.radians(a) for a in rot]; o.parent = GROUP[0]; return o
