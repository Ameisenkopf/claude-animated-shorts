#!/bin/bash
# renders the whole short in chunks (each a separate process) then concatenates them
set -eo pipefail
cd "$(dirname "$0")/.."
export CHROME=$(ls -d /opt/pw-browsers/chromium_headless_shell-1243/*/chrome-headless-shell)
SCALE=${SCALE:-1}; TAG=${TAG:-1080}
mkdir -p out/final
for r in 0-529 530-1059 1060-1589 1590-2105; do
  [ -f out/final/${TAG}_$r.mp4 ] || node scripts/render.mjs out/final/${TAG}_$r.mp4 $SCALE $r 2 2>&1 | grep -E "frames|done|Error|rror" 
done
ls out/final/${TAG}_*.mp4 | sort -t_ -k2 -n | sed "s/^/file '/; s/$/'/; s#file 'out/final/#file '#" > out/final/list_${TAG}.txt
(cd out/final && ffmpeg -v error -y -f concat -safe 0 -i list_${TAG}.txt -c copy video_${TAG}.mp4)
echo ALLDONE
