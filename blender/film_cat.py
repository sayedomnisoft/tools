# "Make the robot a cat." The film part is the same. Claude wrote this file, Blender draws it. No plugin, no downloaded model.
#
#   1) test sheet:  blender -b --python film.py -- sheet     15 small pictures in sheet.png. Look at it first!
#   2) whole film:  blender -b --python film.py -- film      film.mp4, 1080 x 1920, 4 seconds
#
# On a Mac "blender" is /Applications/Blender.app/Contents/MacOS/Blender, on Windows the full path of blender.exe.
# Free to use and change. The prompt and three more versions: tools.gantry.work/claude-blender.html
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector

MODE = "film" if sys.argv[-1] == "film" else "sheet"
HERE = os.path.dirname(os.path.abspath(__file__))
FPS, SECONDS = 30, 4.0

# ---------------------------------------------------------------- 1. tools: colours and simple shapes
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def colour(code, rough=0.35, glow=0, shine=0.5):
    m = bpy.data.materials.new(code); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    rgb = [int(code[i:i+2], 16) / 255 for i in (1, 3, 5)]
    rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = shine
    if glow:
        p.inputs["Emission Color"].default_value = (*rgb, 1)
        p.inputs["Emission Strength"].default_value = glow
    return m

def group(at=(0, 0, 0), parent=None):
    g = bpy.data.objects.new("group", None); g.location = at; g.parent = parent
    scene.collection.objects.link(g); return g

def finish(mat, parent, soft=0):
    o = bpy.context.object; o.parent = parent; o.data.materials.append(mat)
    if soft:
        b = o.modifiers.new("soft edges", "BEVEL"); b.width = soft; b.segments = 6
    bpy.ops.object.shade_smooth(); return o

def box(size, at, mat, parent=None, soft=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at); bpy.context.object.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(mat, parent, soft)

def ball(r, at, mat, parent=None, stretch=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=48, ring_count=24)
    bpy.context.object.scale = stretch; return finish(mat, parent)

def stick(r, length, at, mat, parent=None, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=length, location=at, rotation=turn, vertices=40)
    return finish(mat, parent, 0.01)

# ---------------------------------------------------------------- 2. everything you see
yellow, navy, white = colour("#ffc928"), colour("#141b3d", 0.2), colour("#f6f7fb")
light, red, grey    = colour("#7ff3ff", 0.3, 4), colour("#ff4d4d", 0.3, 2), colour("#8b90a5", 0.4)
brown, tape         = colour("#e39a45", 0.6), colour("#f3dca6", 0.5)

ball(60, (0, 0, -60), colour("#63b4ff", 1, 0, 0)).name = "ground"        # a very big ball is a soft floor

carton = group()
box((1.5, 1.2, 0.9), (0, 0, 0.45), brown, carton, 0.03)
box((0.22, 1.215, 0.915), (0, 0, 0.45), tape, carton, 0.03)

orange, cream, pink, black = colour("#ff9a3c", 0.7), colour("#fff1dc", 0.7), colour("#ff8fa8", 0.4), colour("#1c1420", 0.15)
def cone(r, h, at, mat, parent, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=0.02, depth=h, location=at, rotation=turn, vertices=40); return finish(mat, parent, 0.03)
robot = group()                                                       # the cat has the same name, so the film below still works
ball(0.29, (0, 0, 0.31), orange, robot, (1, 0.85, 1.08)); ball(0.20, (0, -0.12, 0.28), cream, robot, (1, 0.7, 1.15))
for side in (-1, 1): ball(0.10, (side * 0.15, -0.10, 0.06), cream, robot, (1, 1.35, 0.6))
for i in range(9): ball(0.055, (0.22 + 0.05 * i, 0.16 + 0.01 * i, 0.16 + 0.012 * i * i), cream if i == 8 else orange, robot)
head = group((0, 0, 0.60), robot); ball(0.37, (0, 0, 0.27), orange, head, (1.12, 0.86, 0.9)); ball(0.16, (0, -0.24, 0.17), cream, head, (1.25, 0.6, 0.8))
for side in (-1, 1): cone(0.15, 0.27, (side * 0.25, 0, 0.60), orange, head, (0, side * 0.35, 0)); cone(0.09, 0.18, (side * 0.245, -0.07, 0.585), pink, head, (0, side * 0.35, 0))
eyes = [ball(0.066, (side * 0.155, -0.285, 0.32), black, head, (0.9, 0.4, 1.2)) for side in (-1, 1)]
for side in (-1, 1): ball(0.018, (side * 0.155 - 0.02, -0.316, 0.35), white, head)
ball(0.032, (0, -0.345, 0.22), pink, head, (1.3, 0.7, 0.9))
for side in (-1, 1):
    for k in (-1, 0, 1): stick(0.006, 0.30, (side * 0.30, -0.27, 0.18 + 0.05 * k), white, head, (0, math.pi / 2 - side * 0.18 * k, side * -0.25))
    for k in (0, 1, 2): box((0.05, 0.03, 0.10), (0.09 * (k - 1), -0.12, 0.585 - 0.015 * abs(k - 1)), brown, head, 0.015)
arms = []
for side in (-1, 1):
    a = group((side * 0.22, -0.03, 0.44), robot); arms.append(a); stick(0.055, 0.24, (side * 0.06, -0.05, -0.10), orange, a, (0.4, side * -0.5, 0)); ball(0.075, (side * 0.115, -0.10, -0.21), cream, a)

random.seed(4)
paper = [box((0.10, 0.012, 0.07), (0, 0, 0), colour(c, 0.5), None, 0.004) for c in ("#ff5fa8", "#1f7bff", "#22c07a", "#ff8a1f") for _ in range(12)]
fly = [(random.uniform(-1.5, 1.5), random.uniform(-0.9, 0.7), random.uniform(1.9, 3.7), random.uniform(3, 9)) for _ in paper]

# ---------------------------------------------------------------- 3. light and camera
world = bpy.data.worlds.new("sky"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.20, 0.52, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 1.0

def lamp_at(kind, at, power, size, look=(0, 0, 1)):
    d = bpy.data.lights.new(kind, kind); d.energy = power
    if kind == "AREA": d.size = size
    else: d.angle = size
    o = bpy.data.objects.new(kind, d); o.location = at; scene.collection.objects.link(o)
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
lamp_at("SUN", (-3, -5, 7), 3.0, 0.1); lamp_at("AREA", (4, -4, 3), 90, 3); lamp_at("AREA", (2, 5, 4), 300, 3)

camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); scene.collection.objects.link(camera); scene.camera = camera
camera.data.lens = 60

# ---------------------------------------------------------------- 4. THE FILM: where is everything at the time t (seconds)?
def part(t, a, b): return min(1, max(0, (t - a) / (b - a)))           # 0 before a, 1 after b
def smooth(x): return x * x * (3 - 2 * x)
def bounce(t): return math.exp(-7 * t) * math.cos(24 * t) if t > 0 else 0

LAND, JUMP, TOUCH, HEIGHT = 0.35, 0.80, 1.40, 0.9

def state(t):
    # 0 s: the box falls. When it lands it gets flat for a moment.
    f = part(t, 0, LAND); q = 0.22 * bounce(t - LAND) - 0.10 * bounce(t - TOUCH) * -1
    carton.location = (0, 0, 2.6 * (1 - f * f)); carton.scale = (1 + q / 2, 1 + q / 2, 1 - q)
    # 0.8 s: the robot jumps from the left onto the box.
    j = part(t, JUMP, TOUCH); q = 0.25 * bounce(t - TOUCH)
    robot.location = (-2.6 * (1 - j), 0, HEIGHT * j + 1.5 * math.sin(math.pi * j))
    robot.rotation_euler = (0, 0.5 * math.sin(2 * math.pi * j) * (j < 1), 0.5 * (1 - smooth(j)))
    robot.scale = (1 + q / 2, 1 + q / 2, 1 - q)
    # 1.6 s: he waves and looks around.
    w = smooth(part(t, 1.55, 1.8)); up = math.sin(math.pi * j)
    arms[0].rotation_euler = (0, 2.4 * max(w, up) + 0.45 * w * math.sin(t * 15), 0)
    arms[1].rotation_euler = (0, -2.2 * up - 0.3 * w, 0)
    head.rotation_euler = (-0.10 * w, 0.10 * math.sin(t * 5) * w, 0.25 * math.sin(t * 2.4) * w)
    for e in eyes: e.scale.z = 0.12 if 2.6 < t < 2.7 else 1.2         # one blink
    # 1.4 s: paper rain.
    for p, (x, y, z, s) in zip(paper, fly):
        k = t - TOUCH; p.hide_render = k < 0
        h = 1.4 + z * k - 1.5 * k * k                                 # up, then down
        p.location = (x * (1 - math.exp(-4 * k)), y - 0.2, max(0.02, h))
        p.rotation_euler = (s * t, s * 0.7 * t, s) if h > 0.02 else (math.pi / 2, 0, s)     # on the floor it lies flat
    # the camera comes a little closer
    c = smooth(part(t, 0.2, 3.4)); at = Vector((1.6 - 1.3 * c, -9.6 + 2.0 * c, 2.2)); camera.location = at
    camera.rotation_euler = (Vector((0, 0, 1.35 + 0.15 * c)) - at).to_track_quat("-Z", "Y").to_euler()

# ---------------------------------------------------------------- 5. draw it
r = scene.render; r.fps = FPS
for name in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):                  # the name depends on the Blender version
    try: r.engine = name; break
    except TypeError: pass
scene.view_settings.view_transform = "Standard"

if MODE == "sheet":
    r.resolution_x, r.resolution_y = 216, 384; scene.eevee.taa_render_samples = 8; n = 15
    sheet = np.ones((3 * 384, 5 * 216, 4), np.float32)
    for i in range(n):
        state(i * (SECONDS - 0.05) / (n - 1)); r.filepath = os.path.join(HERE, "_small.png"); bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(r.filepath, check_existing=False); px = np.array(im.pixels[:], np.float32).reshape(384, 216, 4); bpy.data.images.remove(im)
        y, x = 2 - i // 5, i % 5; sheet[y * 384:(y + 1) * 384, x * 216:(x + 1) * 216] = px
    os.remove(r.filepath); out = bpy.data.images.new("sheet", 5 * 216, 3 * 384); out.pixels = sheet.ravel()
    out.filepath_raw = os.path.join(HERE, "sheet.png"); out.file_format = "PNG"; out.save(); print("LOOK AT", out.filepath_raw)
else:
    r.resolution_x, r.resolution_y = 1080, 1920; scene.eevee.taa_render_samples = 24
    if hasattr(r.image_settings, "media_type"): r.image_settings.media_type = "VIDEO"      # Blender 5
    r.image_settings.file_format = "FFMPEG"; r.ffmpeg.format = "MPEG4"; r.ffmpeg.codec = "H264"; r.ffmpeg.constant_rate_factor = "HIGH"
    r.filepath = os.path.join(HERE, "film.mp4"); r.use_file_extension = False
    scene.frame_start, scene.frame_end = 0, int(SECONDS * FPS) - 1
    bpy.app.handlers.frame_change_pre.append(lambda s, *a: state(s.frame_current / FPS))
    bpy.ops.render.render(animation=True); print("DONE", r.filepath)
