#!/bin/bash
# Makes the download from the island's current files. Usage: build.sh <island folder> <output zip>. Needs node, npm and zip.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); island=$1; out=$2; w=$(mktemp -d); d=$w/BigBangBuilder; mkdir -p "$d/game"
tar --exclude=./art/originals --exclude=./art/tools -C "$island" -cf - ./index.html ./js ./art ./music | tar -xf - -C "$d/game"
node "$here/hook.mjs" "$d/game"
(cd "$w" && npm pack --silent three@0.180.0 @fontsource/saira@6.0.1 >/dev/null && for t in *.tgz; do mkdir "x-$t"; tar xzf "$t" -C "x-$t"; done)
t=$w/x-three-0.180.0.tgz/package; f=$w/x-fontsource-saira-6.0.1.tgz/package; l=$d/game/lib; mkdir -p "$l/three/addons" "$l/saira"
cp "$t/build/three.module.js" "$t/build/three.core.js" "$t/LICENSE" "$l/three/"; cp -r "$t/examples/jsm/postprocessing" "$t/examples/jsm/shaders" "$t/examples/jsm/utils" "$t/examples/jsm/math" "$l/three/addons/"
cp "$f"/files/saira-latin-{400,500,600}-normal.woff2 "$f/LICENSE" "$l/saira/"
for n in 400 500 600; do echo "@font-face{font-family:Saira;font-weight:$n;font-display:swap;src:url(saira-latin-$n-normal.woff2) format('woff2')}"; done > "$l/saira/saira.css"
cp "$here/bridge.js" "$d/game/bridge.js"; cp "$here/start.mjs" "$d/"; cp "$here/files/"* "$here/files/.gitignore" "$d/"
node - "$d/game/index.html" <<'JS'
const fs = require('fs'), p = process.argv[2]; let s = fs.readFileSync(p, 'utf8');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('index.html changed: ' + a.slice(0, 80)); s = s.replace(a, () => b); };
swap('https://fonts.googleapis.com/css2?family=Saira:wght@400;500;600&display=swap', 'lib/saira/saira.css');
swap('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', './lib/three/three.module.js'); swap('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/', './lib/three/addons/');
swap('<script type="importmap">', '<script src="bridge.js"></script>\n<script type="importmap">');
if (!s.includes('#cdraws:not')) swap('</head>', '<style>#cdraws:not([hidden]){display:grid;gap:8px}</style>\n</head>');
if (/(?:src|href)="https?:|url\(["']?https?:/.test(s)) throw new Error('index.html still loads something from outside'); fs.writeFileSync(p, s);
JS
grep -qE '^[A-Z_]+_(KEY|MODEL)=.+' "$d/keys.env" && { echo "keys.env is not blank"; exit 1; }
rm -f "$out.new"; (cd "$w" && zip -qr -X "$out.new" BigBangBuilder); mv "$out.new" "$out"; ls -l "$out"; rm -rf "$w"
