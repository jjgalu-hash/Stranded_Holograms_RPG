"""Turn generated character art into a game sprite sheet, replacing one character.

  python import_art.py turnaround.png --as Michelle --sheets sheets.js \
      [--walk front=f.png front34=q.png side=s.png back34=r.png back=b.png]

Turnaround: 5 views in a row on flat green: front, front three-quarter, side, back three-quarter, back,
the turned views facing image right. Each walk image: 4 frames in a row (left contact, right passing,
right contact, left passing). Views with no walk image hold still and glide.
"""
import argparse, base64, io, json, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

TW, TH, TALL, FOOT = 240, 416, 366, 400              # tile size, figure height, row the feet stand on
VIEWS = ['front', 'front34', 'side', 'back34', 'back']
# game row -> (view, mirrored). Row = camera angle in 45 degree steps; at rows 5-7 the figure faces image right.
ROWS = [('front', 0), ('front34', 1), ('side', 1), ('back34', 1), ('back', 0), ('back34', 0), ('side', 0), ('front34', 0)]

def cut(path, only_middle=False):
    """Remove the green background, whatever its exact shade, and the green fringe."""
    im = np.asarray((path if isinstance(path, Image.Image) else Image.open(path)).convert('RGB')).astype(np.float32)
    edge = np.concatenate([im[:4].reshape(-1, 3), im[-4:].reshape(-1, 3), im[:, :4].reshape(-1, 3), im[:, -4:].reshape(-1, 3)])
    bg = np.median(edge, 0); spare = bg[1] - max(bg[0], bg[2])
    if spare < 60: sys.exit(f'{path}: the background is not green (it looks like {bg.astype(int).tolist()})')
    over = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    a = 1 - np.clip((over / spare - .12) / .6, 0, 1)
    im[..., 1] = np.minimum(im[..., 1], np.maximum(im[..., 0], im[..., 2]) + 8)
    lab, n = nd.label(a > .3)                         # drop specks
    if n:
        size = nd.sum_labels(np.ones_like(a), lab, np.arange(n + 1)); size[0] = 0
        if only_middle:                               # several figures in shot: keep the tall one nearest the centre
            box = nd.find_objects(lab); ok = [k + 1 for k, b in enumerate(box) if b[0].stop - b[0].start > a.shape[0] * .35]
            k = min(ok, key=lambda k: abs(box[k - 1][1].start + box[k - 1][1].stop - a.shape[1])); size[:] = 0; size[k] = 1
        a = a * nd.binary_dilation((size > size.max() * .004)[lab], iterations=2)
    return np.dstack([im, a * 255]).astype(np.uint8)

def split(im, n, path):
    """Find n figures in a row, using the gaps between them rather than equal spacing."""
    col = (im[..., 3] > 90).sum(0); on = np.flatnonzero(np.diff(np.r_[0, col > 0, 0])).reshape(-1, 2).tolist()
    while len(on) > n:                                # join the closest neighbours (a loose hand or prop)
        k = min(range(len(on) - 1), key=lambda i: on[i + 1][0] - on[i][1]); on[k][1] = on.pop(k + 1)[1]
    while len(on) < n and on:                         # touching figures: cut the widest at its thinnest middle column
        k = max(range(len(on)), key=lambda i: on[i][1] - on[i][0]); l, r = on[k]; w = r - l
        m = l + w // 4 + int(np.argmin(col[l + w // 4:r - w // 4])); on[k:k + 1] = [[l, m], [m, r]]
        print(f'warning: {path}: figures touch, cut at column {m}. Check the result.')
    if len(on) != n: sys.exit(f'{path}: expected {n} figures, found {len(on)}')
    out = []
    for l, r in on:
        f = im[:, l:r]; y = np.flatnonzero((f[..., 3] > 90).any(1)); out.append(f[y[0]:y[-1] + 1])
    return out

def place(f, scale):
    """One figure on a tile, feet on the platform, torso over the centre."""
    a = f[..., 3:4] / 255.; pre = np.dstack([f[..., :3] * a, f[..., 3]]).astype(np.uint8)
    h, w = f.shape[:2]; p = Image.fromarray(pre, 'RGBa').resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    top = np.asarray(p)[:int(p.height * .55), :, 3].sum(0).astype(float); cx = (top * np.arange(p.width)).sum() / max(top.sum(), 1)
    t = Image.new('RGBa', (TW, TH)); t.paste(p, (round(TW / 2 - cx), FOOT - p.height)); return t.convert('RGBA')

def web(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('art'); p.add_argument('--as', dest='name', required=True); p.add_argument('--sheets', required=True)
    p.add_argument('--walk', nargs='*', default=[]); p.add_argument('--preview'); o = p.parse_args()
    still = {}
    for v, f in zip(VIEWS, split(cut(o.art), 5, o.art)): still[v] = place(f, TALL / f.shape[0])
    walk = {}
    for w in o.walk:
        v, path = w.split('=', 1)
        if v not in VIEWS: sys.exit(f'unknown view {v}; use one of {VIEWS}')
        fs = split(cut(path), 4, path); s = TALL / max(f.shape[0] for f in fs); walk[v] = [place(f, s) for f in fs]
    C = Image.new('RGBA', (TW * 16, TH * 8)); flip = Image.Transpose.FLIP_LEFT_RIGHT
    for r, (v, m) in enumerate(ROWS):
        for c in range(16):
            # a mirrored picture swaps left and right legs, so it runs half a cycle later
            t = walk[v][(c // 3 + 2 * m) % 4] if v in walk and c < 12 else still[v]
            C.paste(t.transpose(flip) if m else t, (c * TW, r * TH))
    a = np.asarray(C)[..., 3] / 255.; soft = nd.gaussian_filter(a, 5)  # flat art has no 3D shape: glow from the outline inwards
    R = Image.fromarray((np.clip((1 - soft) * 1.7, 0, 1) * a * 255).astype(np.uint8)).convert('RGB')
    line = f'SHEETS.{o.name}=' + json.dumps({'c': web(C, 86), 'r': web(R, 70)}) + ';'
    s = open(o.sheets).read(); s, n = re.subn(rf'^SHEETS\.{re.escape(o.name)}=.*$', lambda _: line, s, flags=re.M)
    if n != 1: sys.exit(f'{o.sheets} has no character called {o.name}')
    open(o.sheets, 'w').write(s)
    if o.preview: bg = Image.new('RGB', C.size, (30, 60, 66)); bg.paste(C, (0, 0), C); bg.resize((C.width // 3, C.height // 3)).save(o.preview)
    print(f'{o.name} replaced. Walk frames for: {", ".join(walk) or "none (glides)"}')
if __name__ == '__main__': main()
