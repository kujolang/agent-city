#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p frames
ffmpeg -v error -y -i archive.mp4 -vf 'fps=12' -start_number 0 frames/%d.png
ffmpeg -v error -y -i ../../evidence/reviewed-release-tool/repaired/release-notes-live.mp4 -vf "fps=12,scale=512:480:flags=neighbor" -start_number 0 frames/city%d.png
if [[ ${1:-} == preview ]]; then node film.mjs preview; exit; fi
cp script.json voice.json
ffmpeg -v error -y -i score.flac -af 'loudnorm=I=-20:TP=-3:LRA=7,aresample=48000' -ac 2 -c:a pcm_s24le bed.wav
node narrate.mjs --mix
node film.mjs | ffmpeg -v error -y -f rawvideo -pixel_format rgba -s 1920x1080 -r 24 -i - -i mix.wav -i captions.srt -map 0:v -map 1:a -map 2:s -vf "hue=s=0:enable='between(n,192,287)+between(n,576,671)+gte(n,768)'" -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p -af 'loudnorm=I=-16:TP=-2:LRA=8,aresample=48000' -c:a aac -b:a 256k -c:s mov_text -metadata:s:s:0 language=eng -metadata:s:a:0 language=eng -disposition:s:0 0 -movflags +faststart AgentCity.mp4
