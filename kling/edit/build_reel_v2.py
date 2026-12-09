"""Cherry Snaps event reel v2: rough cut assembled from the Kling clips.

python3 build_reel.py <scratch_dir>   -> writes reel_v2.mp4 next to this script
"""
import os, sys, subprocess, numpy as np, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
KL = os.path.dirname(HERE)
S = sys.argv[1]
FONTS = os.path.join(S, 'fonts')
W, H, FPS = 1080, 1920, 30
CREAM = (247, 241, 232); BLUSH = (245, 218, 223); CHERRY = (154, 58, 82)
GREEN = (31, 61, 49); ACC = (245, 205, 214)

def font(name, size): return ImageFont.truetype(os.path.join(FONTS, name), size)

def read_clip(path, start, dur):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', path,
           '-vf', f'fps={FPS},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(raw) // (W * H * 3)
    return [np.frombuffer(raw[i*W*H*3:(i+1)*W*H*3], np.uint8).reshape(H, W, 3) for i in range(n)]

def ease(t): t = min(max(t, 0), 1); return 1 - (1 - t) ** 3

# bottom gradient for legibility (no text shadows)
grad = np.zeros((H, W, 1), np.float32)
g0 = 1050
grad[g0:] = (np.linspace(0, 1, H - g0) ** 1.4)[:, None, None] * 0.62

def words_layer(lines, t, start=0.25, step=0.22):
    """lines: list of (list of (word, fontobj, color), y). Word-by-word rise + fade."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    k = 0
    for words, y in lines:
        widths = [d.textlength(w + ' ', font=f) for w, f, c in words]
        x = (W - (sum(widths) - d.textlength(' ', font=words[-1][1]))) / 2
        for (w, f, c), ww in zip(words, widths):
            p = ease((t - start - k * step) / 0.45)
            if p > 0:
                a = int(255 * p); dy = int(18 * (1 - p))
                d.text((x, y + dy), w, font=f, fill=c + (a,))
            x += ww; k += 1
    return im

def comp(frame, overlay, gradient=True, zoom=1.0):
    f = frame.astype(np.float32)
    if zoom != 1.0:
        im = Image.fromarray(frame); zw, zh = int(W * zoom), int(H * zoom)
        im = im.resize((zw, zh), Image.LANCZOS).crop(((zw - W)//2, (zh - H)//2, (zw - W)//2 + W, (zh - H)//2 + H))
        f = np.asarray(im).astype(np.float32)
    if gradient: f = f * (1 - grad)
    if overlay is not None:
        o = np.asarray(overlay).astype(np.float32); a = o[..., 3:4] / 255
        f = f * (1 - a) + o[..., :3] * a
    return f

def flash(f, amt):
    return f * (1 - amt) + np.array([255, 253, 242], np.float32) * amt

class _F(list):
    def append(self, f): super().append(np.clip(f, 0, 255).astype(np.uint8))
frames = _F()
CG, CGi, J = 'CG-500.ttf', 'CG-500i.ttf', 'Jost-500.ttf'
h1 = font(CG, 96); h1i = font(CGi, 100)
small = font(J, 34)

# T: terrace opener, 2.3 s
T = read_clip(os.path.join(KL, 'terrace_v1.mp4'), 0, 2.3)
lab = font(J, 48)
for i, fr in enumerate(T):
    t = i / FPS
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); p = ease((t - 0.25) / 0.6)
    if p > 0:
        s_ = 'SUMMER  OF  TENNIS   \u00b7   MELBOURNE'
        d.text(((W - d.textlength(s_, font=lab)) / 2, 300 + int(14 * (1 - p))), s_, font=lab, fill=CREAM + (int(240 * p),))
    f = comp(fr, ov, gradient=False)
    f = f * (1 - np.clip(0.5 - np.arange(H)[:, None, None] / 900, 0, 0.5))  # soft top darken for label
    frames.append(f)
T_LEN = len(frames) / FPS

# U: toast, 2.0 s
U = read_clip(os.path.join(KL, 'toast_v1.mp4'), 3.1, 1.9)
for i, fr in enumerate(U):
    frames.append(comp(fr, None, gradient=False, zoom=1.0))
INTRO = len(frames) / FPS

# A: hero eject/develop (faceless print), 3.2 s
A = read_clip(os.path.join(KL, 'hero_v2_blur.mp4'), 0, 3.0)
for i, fr in enumerate(A):
    t = i / FPS
    f = comp(fr, None, gradient=False, zoom=1.0 + 0.03 * t / 3.2)
    if t < 0.25: f = flash(f, 1 - t / 0.25)
    frames.append(f)

# B: hand-off, 4.6 s
B = read_clip(os.path.join(KL, 'handoff_v1.mp4'), 0, 4.4)
for i, fr in enumerate(B):
    t = i / FPS
    ov = words_layer([([('Instant', h1, CREAM), ('memories.', h1i, ACC)], 1250),
                      ([('Real', h1, CREAM), ('connections.', h1i, ACC)], 1360)], t, start=0.5, step=0.42)
    f = comp(fr, ov, zoom=1.06)  # crop the edge camera slightly
    if t < 0.18: f = flash(f, 0.85 * (1 - t / 0.18))
    frames.append(f)

# C: reaction, 4.0 s
C = read_clip(os.path.join(KL, 'reaction_v1.mp4'), 0.6, 3.8)
for i, fr in enumerate(C):
    t = i / FPS
    ov = words_layer([([('Your', h1, CREAM), ('brand.', h1, CREAM)], 1250),
                      ([('Their', h1, CREAM), ('moment.', h1i, ACC)], 1360)], t, start=0.3, step=0.2)
    d = ImageDraw.Draw(ov); p = ease((t - 1.9) / 0.5)
    if p > 0:
        s = 'A  MEMORY  THAT  LASTS'
        d.text(((W - d.textlength(s, font=small)) / 2, 1500), s, font=small, fill=CREAM + (int(230 * p),))
    f = comp(fr, ov)
    frames.append(f)

# D: end card, 2.6 s
def cherries(size):
    S2 = size * 4; im = Image.new('RGBA', (S2, S2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = int(S2 * 0.17)
    c1 = (int(S2 * 0.30), int(S2 * 0.74)); c2 = (int(S2 * 0.66), int(S2 * 0.78))
    top = (int(S2 * 0.56), int(S2 * 0.12))
    for c in (c1, c2):
        d.line([c, top], fill=GREEN, width=int(S2 * 0.035))
    d.ellipse([top[0] - 2, top[1] - int(S2*0.05), top[0] + int(S2*0.22), top[1] + int(S2*0.06)], fill=(157, 195, 172))
    for c in (c1, c2):
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=CHERRY)
        d.ellipse([c[0] - r*0.55, c[1] - r*0.6, c[0] - r*0.2, c[1] - r*0.25], fill=(190, 100, 120))
    return im.resize((size, size), Image.LANCZOS)

card = Image.new('RGB', (W, H), BLUSH); d = ImageDraw.Draw(card)
ch = cherries(210); card.paste(ch, ((W - 210) // 2, 560), ch)
t1 = 'CHERRY  SNAPS'; f1 = font(J, 86)
d.text(((W - d.textlength(t1, font=f1)) / 2, 815), t1, font=f1, fill=GREEN)
fa, fb = font(CG, 112), font(CGi, 122)
l1 = 'Make your event'; d.text(((W - d.textlength(l1, font=fa)) / 2, 975), l1, font=fa, fill=GREEN)
l2 = 'unforgettable.'; d.text(((W - d.textlength(l2, font=fb)) / 2, 1100), l2, font=fb, fill=CHERRY)
l3 = 'INSTANT MEMORIES  ·  REAL CONNECTIONS'; f3 = font('Jost-400.ttf', 38)
d.text(((W - d.textlength(l3, font=f3)) / 2, 1290), l3, font=f3, fill=GREEN)
cardf = np.asarray(card).astype(np.float32)
last = frames[-1].astype(np.float32)
for i in range(int(2.6 * FPS)):
    t = i / FPS
    if t < 0.12: f = flash(last, t / 0.12)
    elif t < 0.4: f = flash(cardf, 1 - (t - 0.12) / 0.28)
    else: f = cardf
    frames.append(f)

# soft grain + write video
rng = np.random.default_rng(7)
tmpv = os.path.join(S, 'reel_v2_noaudio.mp4')
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                      '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
                      '-preset', 'medium', tmpv], stdin=subprocess.PIPE)
for f in frames:
    g = rng.normal(0, 3.0, (H // 2, W // 2, 1)).repeat(2, 0).repeat(2, 1)
    p.stdin.write(np.clip(f.astype(np.float32) + g, 0, 255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait()

# SFX: shutter click + eject whir at 0s, flash pop at each cut (synthesised, royalty-free)
SR = 48000; total = len(frames) / FPS
a = np.zeros(int(SR * total) + SR, np.float32)
def add(sig, at): i = int(at * SR); a[i:i + len(sig)] += sig[:len(a) - i]
def click():
    n = int(0.06 * SR); t = np.arange(n) / SR
    return (rng.normal(0, 1, n) * np.exp(-t * 90) * 0.5 + np.sin(2*np.pi*1800*t) * np.exp(-t*120) * 0.3).astype(np.float32)
def whir(d=0.9):
    n = int(d * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.12)
    s = np.sin(2*np.pi*(180 + 30*np.sin(2*np.pi*7*t))*t) * 0.12 + rng.normal(0, 1, n) * 0.04
    s = s * (0.6 + 0.4 * np.sign(np.sin(2*np.pi*38*t)))
    return (s * env).astype(np.float32)
def pop():
    n = int(0.35 * SR); t = np.arange(n) / SR
    return (rng.normal(0, 1, n) * np.exp(-t * 18) * 0.12).astype(np.float32)
add(pop() * 0.5, T_LEN)
add(click(), INTRO); add(whir(), INTRO + 0.12)
add(click() * 0.7, INTRO + 3.0); add(pop(), INTRO + 3.0)
add(pop() * 0.8, INTRO + 3.0 + 4.4 + 3.8)
a = np.clip(a, -1, 1)
wav = os.path.join(S, 'sfx.wav')
with wave.open(wav, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes())
out = os.path.join(HERE, 'reel_v2.mp4')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmpv, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                '-shortest', '-movflags', '+faststart', out], check=True)
print(out, len(frames) / FPS)
