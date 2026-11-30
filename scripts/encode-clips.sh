#!/usr/bin/env bash
set -euo pipefail

CLIPS=(
  "hero       0.6  8.0  0.6"
  "trazar     1.6  7.2  0.4"
  "oraciones  0.8  7.6  0.6"
  "nicaragua  1.4  7.4  0.6"
  "papas      0.6  7.0  0"
)

WIDTH=720
FPS=30
MAX_VIDEO_BYTES=$((1500 * 1024))

root="$(cd "$(dirname "$0")/.." && pwd)"
out_dir="$root/public/clips"

die() { echo "error: $*" >&2; exit 1; }

[[ $# -ge 1 ]] || die "usage: $0 <raw-dir> [name ...]"
raw_dir="$(cd "$1" && pwd)" || die "no such directory: $1"
shift

for tool in ffmpeg ffprobe cwebp; do
  command -v "$tool" >/dev/null || die "$tool is not installed"
done

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out_dir"

size_of() { stat -f%z "$1" 2>/dev/null || stat -c%s "$1"; }
kb() { echo "$(( $(size_of "$1") / 1024 )) KB"; }

clip_spec() {
  local entry
  for entry in "${CLIPS[@]}"; do
    read -r n s l x <<<"$entry"
    [[ "$n" == "$1" ]] && { echo "$s $l $x"; return; }
  done
  die "unknown clip: $1"
}

make_master() {
  local name=$1 start=$2 length=$3 fade=$4
  local src="$raw_dir/$name.mp4" master="$work/$name.mkv"
  [[ -f "$src" ]] || die "missing raw recording: $src"

  local base="trim=start=$start:duration=$length,setpts=PTS-STARTPTS,fps=$FPS,scale=$WIDTH:-2:flags=lanczos,format=yuv420p"
  local graph
  if [[ "$fade" == "0" ]]; then
    graph="[0:v]$base[v]"
  else
    local body offset
    body=$(echo "$length - $fade" | bc -l)
    offset=$(echo "$body - $fade" | bc -l)
    graph="[0:v]$base,split[a][b];[a]trim=start=$fade,setpts=PTS-STARTPTS[tail];[b]trim=duration=$fade,setpts=PTS-STARTPTS[head];[tail][head]xfade=transition=fade:duration=$fade:offset=$offset[v]"
  fi

  ffmpeg -v error -y -i "$src" -filter_complex "$graph" -map "[v]" -an \
    -c:v ffv1 "$master"
  echo "$master"
}

encode_mp4() {
  local master=$1 dest=$2 crf
  for crf in 20 22 24 26 28 30 32; do
    ffmpeg -v error -y -i "$master" -an -c:v libx264 -preset slow -crf "$crf" \
      -profile:v high -pix_fmt yuv420p -movflags +faststart "$dest"
    (( $(size_of "$dest") <= MAX_VIDEO_BYTES )) && { echo "crf $crf"; return; }
  done
  die "$dest is still over the size limit"
}

encode_webm() {
  local master=$1 dest=$2 crf
  for crf in 30 33 36 39 42 45; do
    ffmpeg -v error -y -i "$master" -an -c:v libvpx-vp9 -crf "$crf" -b:v 0 \
      -row-mt 1 -deadline good -cpu-used 2 -pix_fmt yuv420p "$dest"
    (( $(size_of "$dest") <= MAX_VIDEO_BYTES )) && { echo "crf $crf"; return; }
  done
  die "$dest is still over the size limit"
}

encode_poster() {
  local master=$1 dest=$2 png="$work/poster.png"
  ffmpeg -v error -y -i "$master" -frames:v 1 "$png"
  cwebp -quiet -q 80 "$png" -o "$dest"
}

if [[ $# -gt 0 ]]; then
  names=("$@")
else
  names=()
  for entry in "${CLIPS[@]}"; do names+=("${entry%% *}"); done
fi

for name in "${names[@]}"; do
  read -r start length fade <<<"$(clip_spec "$name")"
  master=$(make_master "$name" "$start" "$length" "$fade")

  mp4_note=$(encode_mp4 "$master" "$out_dir/$name.mp4")
  webm_note=$(encode_webm "$master" "$out_dir/$name.webm")
  encode_poster "$master" "$out_dir/$name.webp"
  duration=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$out_dir/$name.mp4")

  printf '%-10s %5.2fs  mp4 %s (%s)  webm %s (%s)  webp %s\n' "$name" "$duration" \
    "$(kb "$out_dir/$name.mp4")" "$mp4_note" "$(kb "$out_dir/$name.webm")" "$webm_note" \
    "$(kb "$out_dir/$name.webp")"
done
