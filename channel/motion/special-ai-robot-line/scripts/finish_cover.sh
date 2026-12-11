#!/usr/bin/env bash
# Final master with the owner's cover held 1 s at the end (fit and pad, never crop; slow 4% push-in).
# Usage: bash scripts/finish_cover.sh assets/cover.png   (after renders/raw.mp4 exists)
set -euo pipefail
cd "$(dirname "$0")/.."
COVER=${1:-assets/cover.png}
SLUG=$(python3 -c "import json;print(json.load(open('beats.json'))['slug'])")
BASE=$(python3 -c "import json;print(json.load(open('assets/timeline.json'))['total'])")
TOTAL=$(python3 -c "print($BASE+1.0)")
OUT=renders/$SLUG.mp4
ffmpeg -v error -y -loop 1 -i "$COVER" -filter_complex \
 "[0:v]scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x08172C,scale=2160:3840,zoompan=z='1+0.04*on/30':x='iw/2-iw/zoom/2':y='ih*0.45-ih/zoom*0.45':d=30:s=1080x1920:fps=30,format=yuv420p[c]" \
 -map "[c]" -frames:v 30 -c:v libx264 -crf 16 -r 30 renders/cover.mp4
ffmpeg -v error -y -i renders/raw.mp4 -i renders/cover.mp4 -i assets/audio/vo.mp3 -i assets/audio/sfx.wav \
  -f lavfi -t 1.2 -i "sine=f=220:sample_rate=48000" -f lavfi -t 1.2 -i "sine=f=330:sample_rate=48000" \
  -filter_complex "[0:v]trim=0:$BASE,setpts=PTS-STARTPTS[a0];[1:v]setpts=PTS-STARTPTS[a1];[a0][a1]concat=n=2:v=1:a=0[vv];\
[2:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=$TOTAL[v];[3:a]volume=-6dB,apad=whole_dur=$TOTAL[s];\
[4:a][5:a]amix=inputs=2:normalize=0,volume=0.06,afade=t=in:d=0.25,afade=t=out:st=0.5:d=0.7,aformat=channel_layouts=stereo,adelay=$(python3 -c "print(int(($BASE-0.1)*1000))")|$(python3 -c "print(int(($BASE-0.1)*1000))")[p];\
[v][s][p]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.6:LRA=11,atrim=0:$TOTAL[a]" \
  -map "[vv]" -map "[a]" -c:v libx264 -preset medium -crf 19 -maxrate 18M -bufsize 36M -pix_fmt yuv420p -color_range tv \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -r 30 \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t "$TOTAL" "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
