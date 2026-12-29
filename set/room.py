from kit import *
def start(w, h, spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s = bpy.context.scene; s.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "METAL"):
        try: p.compute_device_type = kind; break
        except TypeError: pass
    p.get_devices(); [setattr(d, "use", d.type != "CPU") for d in p.devices]; c = s.cycles; c.device = "GPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 6; c.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100; setview(s); s.world = D.worlds.new("w"); s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.02, .02, .022, 1); return s
LAMPS = []
def setview(s, ev=0):
    for v in ("Khronos PBR Neutral", "Standard"):
        try: s.view_settings.view_transform = v; break
        except TypeError: pass
    s.view_settings.exposure = ev; print("view", s.view_settings.view_transform)
def lamp(name, at, to, size, power, color="#ffffff"):
    l = D.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size[0] * S, size[1] * S; l.energy = power; l.color = srgb(color)[:3]; o = D.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = Vector(at) * S; o.rotation_euler = (Vector(to) * S - o.location).to_track_quat("-Z", "Y").to_euler(); LAMPS.append(o); return o
def cove(color, y=95, r=70):
    GROUP[0] = None; prof = [(-400, 0), (y - r, 0)] + [(y - r + r * math.sin(a), r - r * math.cos(a)) for a in [math.pi / 2 * i / 24 for i in range(1, 25)]] + [(y, 420)]; v = []; f = []
    for a, b in prof: v += [(-700, a, b), (700, a, b)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]; put("cove", v, f, mat("cove", color, .62, grain=.05, grain_size=60, edge=0), True)
def light(kind="room"):
    [D.objects.remove(o) for o in LAMPS]; LAMPS.clear()
    if kind == "room":
        lamp("key", (-140, -110, 170), (0, 5, 25), (110, 80), 2600, "#fff6ea"); lamp("rim", (130, 60, 130), (5, 10, 30), (40, 130), 1500, "#e9f0ff"); lamp("fill", (150, -190, 70), (0, 0, 25), (160, 120), 420, "#eef3ff"); f = lamp("front", (-90, -230, 95), (0, 0, 28), (150, 110), 1900, "#fff8ee"); f.visible_glossy = False; lamp("wall", (-30, 10, 260), (0, 100, 70), (200, 60), 1500, "#ffffff")
def camera(at, to, mm=70, w=None):
    c = D.cameras.new("c"); o = D.objects.new("c", c); bpy.context.scene.collection.objects.link(o); c.lens = mm; o.location = Vector(at) * S; o.rotation_euler = (Vector(to) * S - o.location).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o; return o
def shoot(path):
    s = bpy.context.scene; s.render.filepath = os.path.join(HERE, "out", path); s.render.image_settings.file_format = "PNG" if path.endswith("png") else "JPEG"; s.render.image_settings.quality = 92; bpy.ops.render.render(write_still=True)
def where(points):      # where points of the scene land in the picture, 0..1 from the top left
    from bpy_extras.object_utils import world_to_camera_view as wc
    bpy.context.view_layer.update(); s = bpy.context.scene; return [[(lambda p: (round(p.x, 5), round(1 - p.y, 5)))(wc(s, s.camera, Vector(q) * S)) for q in row] for row in points]
