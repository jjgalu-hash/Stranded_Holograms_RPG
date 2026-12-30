#!/bin/bash
# Unpacks the easy start into a new folder (first argument), starts it through PowerShell with a real Ollama that isn't running yet, and plays
export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 BBB_TEST=1 OLLAMA_HOST=127.0.0.1:11434 OLLAMA_MODELS=/root/w/oll/models USERNAME=steve USERPROFILE=/root
mkdir "$1" || exit 1
cd "$1" || exit 1
unzip -q /root/w/Easy.zip
cd BigBangBuilder-Easy || exit 1
export PATH=/root/w/oll/root/usr/bin:$PATH
setsid /root/w/pw/x/pwsh -NoProfile -File setup/setup.ps1 </dev/null >../window.txt 2>&1 &
P=$!
for i in $(seq 60); do
  curl -s --noproxy 127.0.0.1 -o /dev/null http://127.0.0.1:4747/ && break
  sleep 1
done
(cd /root/w/test && timeout 400 node easy.mjs)
sleep 1
kill -- "-$P"
cat ../window.txt
echo "--- log"
cat run-log.txt
echo "secret words in log: $(grep -c SECRETWORDS run-log.txt)"
