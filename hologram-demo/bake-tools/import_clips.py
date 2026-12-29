"""Add a character from a still turnaround plus walk loops cut from green-screen video.

  python import_clips.py turnaround.jpg --name Kira --sheets sheets.js --faces left \
      --clip front=a.mp4:39-67 side=b.mp4:200-241 back=a.mp4:117-160

Each clip range is searched for the best full walk cycle, which becomes 12 frames. Side clips must face image right.
Add :lo-hi for that clip's own cycle length, and :half when the clip only holds one good step (front or back; the other step is its mirror).
A three-quarter view with no clip borrows the nearest walk (front or back) while moving.
"""
import argparse, json, re, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from import_art import TW, TH, TALL, FOOT, VIEWS, ROWS, cut, split, place, web

def frames(path, a, b):
    w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', path], text=True).split()[0].split('x')[:2])
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'select=between(n\\,{a - 1}\\,{b - 1})', '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return [Image.fromarray(f) for f in np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)]

def loop(path, a, b, cyc, half=False, drift=1):
    F = [cut(f, True) for f in frames(path, a, b)]; n = len(F); t = np.arange(n); top, bot, cx = [], [], []
    for f in F:
        m = f[..., 3] > 90; y = np.flatnonzero(m.any(1)); top.append(y[0]); bot.append(y[-1] + 1)
        band = m[y[0] + int(len(y) * .2):y[0] + int(len(y) * .5)].sum(0); cx.append((band * np.arange(len(band))).sum() / band.sum())
    line = lambda v, k=1: np.polyval(np.polyfit(t, v, k), t) # the walk across and towards the camera, without the bob and sway
    H, X = line(np.subtract(bot, top)), line(cx, drift); T = []
    for f, h, x, b0 in zip(F, H, X, bot):
        s = TALL / h; al = f[..., 3:4] / 255.; pre = Image.fromarray(np.dstack([f[..., :3] * al, f[..., 3]]).astype(np.uint8), 'RGBa')
        # tile pixel -> frame pixel, shrinking in one step
        l, u = x - TW / 2 / s, b0 - FOOT / s; box = (round(l), round(u), round(l + TW / s), round(u + TH / s))
        T.append(pre.crop(box).resize((TW, TH), Image.LANCZOS).convert('RGBA'))
    G = [nd.gaussian_filter(np.asarray(k.convert('RGBa')).astype(np.float32), (3, 3, 0)) for k in T]; best = None
    H = [g[:, ::-1] for g in G] if half else G              # half: match a single step to its own mirror image
    for L in range(cyc[0], cyc[1] + 1):
        for s in range(0, n - L):
            d = np.abs(H[s] - G[s + L]).mean()
            if best is None or d < best[0]: best = (d, s, L)
    d, s, L = best; print(f'{path}: loop of {L} frames from {a + s}, mismatch {d:.2f} (typical neighbour {np.mean([np.abs(G[i] - G[i + 1]).mean() for i in range(n - 1)]):.2f})')
    if half: one = [T[s + round(k * L / 6)] for k in range(6)]; return one + [t.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for t in one]
    return [T[s + round(k * L / 12)] for k in range(12)]

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('art'); p.add_argument('--name', required=True); p.add_argument('--sheets', required=True); p.add_argument('--faces', default='right', choices=['left', 'right'])
    p.add_argument('--clip', nargs='+', required=True); p.add_argument('--cycle', default='26-32'); p.add_argument('--drift', type=int, default=1, help='try 5 if the walker speeds up and slows down across the shot'); p.add_argument('--tile', type=int, default=TW, help='tile width to save at; smaller loads faster'); p.add_argument('--preview'); o = p.parse_args()
    flip = Image.Transpose.FLIP_LEFT_RIGHT; still = {}
    for v, f in zip(VIEWS, split(cut(o.art), 5, o.art)): still[v] = place(f, TALL / f.shape[0]); still[v] = still[v].transpose(flip) if o.faces == 'left' and v not in ('front', 'back') else still[v]
    cyc = tuple(map(int, o.cycle.split('-'))); walk = {}
    for c in o.clip:
        v, path, a, b, c0, c1, half = re.fullmatch(r'(\w+)=(.+?):(\d+)-(\d+)(?::(\d+)-(\d+))?(:half)?', c).groups()
        walk[v] = loop(path, int(a), int(b), (int(c0), int(c1)) if c0 else cyc, bool(half), o.drift)
    C = Image.new('RGBA', (TW * 16, TH * 8))
    for r, (v, m) in enumerate(ROWS):
        src = v if v in walk else v.replace('34', ''); own = src == v
        for c in range(16):
            t = walk[src][(c + 6 * (m and own)) % 12] if c < 12 and src in walk else still[v]
            C.paste(t.transpose(flip) if m and (own or c >= 12) else t, (c * TW, r * TH))
    a = np.asarray(C)[..., 3] / 255.; soft = nd.gaussian_filter(a, 5); R = Image.fromarray((np.clip((1 - soft) * 1.7, 0, 1) * a * 255).astype(np.uint8)).convert('RGB')
    if o.tile != TW:                                         # shrink tile by tile, so neighbours never bleed together
        w, h = o.tile, round(o.tile * TH / TW)
        def small(im):
            z = Image.new(im.mode, (w * 16, h * 8)); pre = im.convert('RGBa') if im.mode == 'RGBA' else im
            for r in range(8):
                for c in range(16): z.paste(pre.crop((c * TW, r * TH, c * TW + TW, r * TH + TH)).resize((w, h), Image.LANCZOS).convert(im.mode), (c * w, r * h))
            return z
        big, C, R = C, small(C), small(R)
    line = f'SHEETS.{o.name}=' + json.dumps({'c': web(C, 88), 'r': web(R, 70)}) + ';'
    import os
    if not os.path.exists(o.sheets): open(o.sheets, 'w').write('window.SHEETS = window.SHEETS || {};\n')
    s = open(o.sheets).read(); s, n = re.subn(rf'^SHEETS\.{re.escape(o.name)}=.*$', lambda _: line, s, flags=re.M)
    open(o.sheets, 'w').write(s if n else s.rstrip('\n') + '\n' + line + '\n')
    if o.preview: bg = Image.new('RGB', C.size, (120, 60, 90)); bg.paste(C, (0, 0), C); bg.resize((C.width // 2, C.height // 2)).save(o.preview, quality=88)
if __name__ == '__main__': main()
