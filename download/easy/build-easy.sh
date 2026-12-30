#!/bin/bash
# Makes the easy start from the finished normal download. Usage: build-easy.sh <normal zip> <output zip>
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); w=$(mktemp -d); unzip -q "$1" -d "$w"; d=$w/BigBangBuilder-Easy; mv "$w/BigBangBuilder" "$d"
mv "$d/READ ME FIRST.txt" "$d/ABOUT KEYS.txt"; rm "$d/start-windows.bat"; cp -r "$here/setup" "$here/READ ME FIRST.txt" "$here/start-here.bat" "$d/"; cp "$here/easy.js" "$d/game/"
node - "$d" <<'JS'
const fs = require('fs'), d = process.argv[2]; const swap = (f, a, b) => { const p = d + '/' + f, s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) throw new Error(f + ' changed: ' + a); fs.writeFileSync(p, s.replace(a, () => b)); };
const goals = /\nconst GOALS = \[\n([^]*?)\n\];/.exec(fs.readFileSync(d + '/game/js/main.js', 'utf8'))[1].split('\n').length; // one per line; the browser test checks it
swap('game/js/main.js', 'items: [], goal: 0, all: false,', `items: [], goal: ${goals}, all: true,`); swap('game/js/trade.js', 'bag: {coins: 10,', 'bag: {coins: 100,'); swap('game/easy.js', 'GOALCOUNT', String(goals));
swap('game/index.html', '<script src="bridge.js"></script>', '<script src="easy.js"></script>\n<script src="bridge.js"></script>'); swap('keys.env', '\nVILLAGERS=\n', '\nVILLAGERS=ollama\n');
for (const f of ['start-here.bat', 'setup/setup.ps1', 'READ ME FIRST.txt']) { const s = fs.readFileSync(d + '/' + f, 'utf8'); if (/[^\x00-\x7f]/.test(s)) throw new Error(f + ' must be plain ASCII'); fs.writeFileSync(d + '/' + f, s.replace(/\r?\n/g, '\r\n')); }
JS
rm -f "$2.new"; (cd "$w" && zip -qr -X "$2.new" BigBangBuilder-Easy); mv "$2.new" "$2"; ls -l "$2"; rm -rf "$w"
