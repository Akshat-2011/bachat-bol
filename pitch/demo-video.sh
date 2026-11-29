#!/usr/bin/env bash
# Record and finish the Bachat Bol demo video.
#
#   pitch/demo-video.sh record   # pick a region with the mouse, perform the demo, press Ctrl+C to stop
#   pitch/demo-video.sh finish [START] [END]   # trim (e.g. 3.5 175), add end card, write the upload file
#
# Capture uses gpu-screen-recorder (ffmpeg-based, works on Wayland; plain ffmpeg x11grab can't
# see Wayland windows). Audio = system output (the app's spoken read-back) + default mic, mixed.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$HOME/Videos/bachat-bol-demo"
RAW="$OUT/raw.mkv"
FINAL="$OUT/bachat-bol-demo.mp4"
BG="f7f3ec"
mkdir -p "$OUT"

record() {
  if ! curl -s -o /dev/null http://localhost:3000/; then
    echo "Starting the app server on :3000"
    (cd "$REPO" && nohup npm start >"$OUT/server.log" 2>&1 &)
    sleep 1.5
  fi
  echo "Open http://localhost:3000 in Google Chrome, click Reset demo, then select the Chrome area to record."
  geom=$(slurp -f "%wx%h+%x+%y")
  echo "Recording $geom with system audio + mic to $RAW. Press Ctrl+C to stop."
  [ -f "$RAW" ] && mv "$RAW" "$OUT/raw-$(date +%H%M%S).mkv"
  gpu-screen-recorder -w region -region "$geom" -f 30 -k h264 -q very_high \
    -a "default_output|default_input" -ac aac -cursor yes -o "$RAW" || true
  echo "Saved $RAW ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$RAW" | cut -d. -f1)s)"
}

endcard() {
  cat >"$OUT/endcard.html" <<EOF
<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:1920px;height:1080px;background:#$BG;color:#23201c;font-family:system-ui,sans-serif;
display:flex;flex-direction:column;justify-content:center;align-items:center;gap:28px}
h1{font-size:120px;margin:0;font-weight:800}h1 span{color:#b4531f}
p{font-size:44px;margin:0}.l{font-size:38px;color:#5b544b}</style>
<h1>Bachat Bol <span>बचत बोल</span></h1>
<p>The AI only hears. Every rupee is counted by plain, tested code.</p>
<p class="l">github.com/Akshat-2011/bachat-bol</p>
<p class="l">akshat-2011.github.io/bachat-bol</p>
EOF
  google-chrome-stable --headless=new --hide-scrollbars --window-size=1920,1080 \
    --screenshot="$OUT/endcard.png" "file://$OUT/endcard.html" >/dev/null 2>&1
}

finish() {
  local ss="${1:-0}" to="${2:-}"
  [ -f "$RAW" ] || { echo "No $RAW yet; run: $0 record"; exit 1; }
  endcard
  local trim=(-ss "$ss"); [ -n "$to" ] && trim+=(-to "$to")
  # Recording fitted into 1080p on the deck background, then a 5 s end card; audio loudness-normalised.
  ffmpeg -hide_banner -y "${trim[@]}" -i "$RAW" -loop 1 -t 5 -i "$OUT/endcard.png" \
    -f lavfi -t 5 -i anullsrc=r=48000:cl=stereo -filter_complex "
      [0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x$BG,fps=30,format=yuv420p,setsar=1[v0];
      [1:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1,fade=in:st=0:d=0.5[v1];
      [0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11[a0];
      [v0][a0][v1][2:a]concat=n=2:v=1:a=1[v][a]" \
    -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 20 -c:a aac -b:a 160k \
    -movflags +faststart -t 180 "$FINAL"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$FINAL")
  echo "Wrote $FINAL (${d%.*}s, capped at 180s)"
}

case "${1:-}" in
  record) record ;;
  finish) shift; finish "$@" ;;
  *) sed -n 2,8p "$0"; exit 1 ;;
esac
