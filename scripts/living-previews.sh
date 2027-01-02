#!/usr/bin/env bash
set -eu
AT=5 W=480 H=320 N=10 node tests/render.mjs {9..15}
for i in {9..15};do for s in 0 1;do
 n=$i
 if [ "$s" = 1 ];then n=$i-b;fi
 base=.test-results/worlds/$i-$s-
 cp "${base}0.jpg" "public/$n.jpg"
 ffmpeg -loglevel error -y -framerate 6 -i "${base}%d.jpg" -vf scale=280:-2 -c:v libwebp_anim -loop 0 -quality 72 "public/$n.webp"
done;done
