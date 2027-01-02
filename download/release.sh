#!/bin/bash
# Repackage from the live island, test, and only then replace the download. Work folder: /root/w
set -uo pipefail; W=/root/w; P=/mnt/project-files/download; cd $W
rm -rf live run; mkdir live run; tar --exclude=./art/originals --exclude=./art/tools -C /mnt/project-files/island -cf - . | tar -xf - -C live
dl/build.sh $W/live $W/BigBangBuilder.zip && (cd run && unzip -q ../BigBangBuilder.zip) && diff -rq live/js run/BigBangBuilder/game/js && diff -rq live/cartridges run/BigBangBuilder/game/cartridges && diff -rq live/music run/BigBangBuilder/game/music || exit 1
cd test; node t.mjs || exit 1; node cr.mjs || exit 1; rm -rf ../run/BigBangBuilder/pictures web port; cp -r ../run/BigBangBuilder/game web; sed -i '/src="bridge.js"/d' web/index.html
node t.mjs serve > serve.log 2>&1 & S=$!; python3 -m http.server 8123 --bind 127.0.0.1 -d web >/dev/null 2>&1 & H=$!; sleep 1.5
timeout 100 node b.mjs > b.out 2>&1 & B=$!; timeout 100 node m.mjs > m.out 2>&1 & M=$!; wait $B; b=$?; wait $M; m=$?; kill $S $H
grep -qE "^coins .*,70,20$" b.out && grep -q 'outside requests \[\] errors \[\]' b.out && [ "$(grep -c 'stand-in' b.out)" = 5 ] && grep -q 'Testy on the waiting list' b.out && grep -q 'off at first true' b.out && grep -q '^upgrades gemini 2/20/1, grok 2/20/1, gpt 2/20/1, ollama(gemma4:12b) 2/20/1$' b.out && grep -q '^chosen gemini,ollama,claude spoke,spoke,silent,spoke {"id":"claude"}' b.out && grep -q "^after .*Movey.*Test cube" m.out && grep -q "'Movey' \] false \[\]" m.out && [ $b$m = 00 ] || { cat b.out m.out; echo FAILED; exit 1; }
cp ../BigBangBuilder.zip $P/; sleep 10; cmp ../BigBangBuilder.zip $P/BigBangBuilder.zip && [ "$(unzip -p $P/BigBangBuilder.zip BigBangBuilder/keys.env | grep -cE '^[A-Z_]+_KEY=$')" = 4 ] && echo RELEASED || exit 1
# The easy start with Ollama, made from the same zip
cd $W; dl/easy/build-easy.sh $W/BigBangBuilder.zip $W/Easy.zip >/dev/null && (cd run && unzip -q ../Easy.zip) && node test/easy2.mjs $W/run/BigBangBuilder-Easy || { echo EASY FAILED; exit 1; }
cp Easy.zip $P/BigBangBuilder-Easy-Ollama.zip; sleep 10; cmp Easy.zip $P/BigBangBuilder-Easy-Ollama.zip && echo EASY RELEASED
