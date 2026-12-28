#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
cp ../proof.json ../transcript.txt public/
cp ../K.svg ../DepartureMono-Regular.woff2 ../DepartureMono-LICENSE.txt public/
cp ../AgentCity.mp4 public/AgentCity.mp4
ffmpeg -v error -y -ss 2.8 -i ../AgentCity.mp4 -frames:v 1 -q:v 2 public/poster-color.jpg
cp public/poster-color.jpg public/poster.jpg
ffmpeg -v error -y -i ../captions.srt public/captions.vtt
npx --yes wrangler@4.177.0 deploy
