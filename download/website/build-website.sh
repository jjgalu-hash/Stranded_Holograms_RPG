#!/bin/bash
# Makes the zip for an ordinary website: single player, written lines, no keys, nothing to run on the server.
# Usage: build-website.sh <copy of the island folder> <output zip>. Needs node, npm and zip. Uses ../build.sh for the packing.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); w=$(mktemp -d); bash "$here/../build.sh" "$1" "$w/pc.zip" >/dev/null; (cd "$w" && unzip -q pc.zip)
o=$w/BigBangBuilder-Website; mkdir "$o"; mv "$w/BigBangBuilder/game" "$w/island"; rm "$w/island/bridge.js"; cp "$here/site.js" "$w/island/"; cp "$here/htaccess.txt" "$w/island/.htaccess"
node - "$w/island" <<'JS'
const fs = require('fs'), d = process.argv[2] + '/', edit = (f, l) => { let s = fs.readFileSync(d + f, 'utf8'); for (const [a, b] of l) { if (s.split(a).length !== 2) throw new Error(f + ' changed: ' + a.slice(0, 80)); s = s.replace(a, () => b); } fs.writeFileSync(d + f, s); };
const csp = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'";
let h = fs.readFileSync(d + 'index.html', 'utf8'); const m = h.match(/<meta name="claude:search" content="[^"]*">/g); if (m?.length !== 1) throw new Error('index.html changed: search text');
fs.writeFileSync(d + 'index.html', h.replace(m[0], `<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="description" content="A 3D building and adventure game on a small island, played in the browser.">`));
edit('index.html', [['<script src="bridge.js"></script>', '<script src="site.js"></script>'], ['Checking whether Claude is available…', 'On this website everybody speaks with their written lines.']]);
edit('js/main.js', [["wakeUp.hidden = !!l ||", "wakeUp.hidden = true || !!l ||"], ["note.hidden = tiny ||", "note.hidden = !l || tiny ||"],
  ["'Waking people up needs a signed-in Claude account, and Claude isn’t available here. People keep to their written lines, and everything else works. After signing in, reload the page. It can still be unavailable then, depending on the account and how the page was opened.'", "'On this website everybody speaks with their written lines. The game asks for no account and no keys, and your island is saved only in this browser.'"]]);
JS
(cd "$w" && zip -qr -X "$o/island.zip" island); cp "$here/READ ME FIRST.txt" "$o/"
rm -f "$2"; (cd "$w" && zip -qr -X -0 "$2" BigBangBuilder-Website); ls -l "$2"; rm -rf "$w"
