#!/usr/bin/env bash
set -euo pipefail
export LC_NUMERIC=C

# The test videos of the replay, on the plugged iPhone (dev builds, iOS only):
#   npm run dev:videos                      every video of dev-videos/
#   npm run dev:videos -- dev-videos/demo   every video of that folder
#   npm run dev:videos -- a.mp4 b.mov       these files only
#   npm run dev:videos -- --list            what the phone has
#   npm run dev:videos -- --clear           removes them all from the phone
#   DEVICE="iPhone Tom" npm run dev:videos  the phone to use, when several are plugged
# Copying replaces what the phone had: it only keeps what the last copy sent.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUNDLE_ID="com.tomboullay.lineo"
ACTION="copy"
case "${1:-}" in
  --list) ACTION="list" ;;
  --clear) ACTION="clear" ;;
  -h | --help)
    sed -n '5,12p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
    exit 0
    ;;
esac

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
STAGE="$TMP/dev-videos"
mkdir -p "$STAGE"

# Which phone. DEVICE names it (its name, as "iPhone Tom", or its identifier); a "DEVICE=" pasted
# twice is forgiven. Without it: the only phone in reach, or the only one plugged in by cable.
DEVICE="${DEVICE:-}"
while [ "${DEVICE#DEVICE=}" != "$DEVICE" ]; do DEVICE="${DEVICE#DEVICE=}"; done
if [ -z "$DEVICE" ]; then
  xcrun devicectl list devices --json-output "$TMP/devices.json" >/dev/null
  DEVICE="$(node -e '
    const { devices } = require(process.argv[1]).result;
    const again = process.argv.slice(2).map((a) => (/[^\w./=-]/.test(a) ? JSON.stringify(a) : a)).join(" ");
    const phones = devices.filter((d) =>
      d.hardwareProperties?.reality === "physical" &&
      d.connectionProperties?.tunnelState !== "unavailable");
    const wired = phones.filter((d) => d.connectionProperties?.transportType === "wired");
    const pick = phones.length === 1 ? phones[0] : wired.length === 1 ? wired[0] : undefined;
    // Several phones in reach (one of a teammate too): never pick one at random
    if (!pick && phones.length > 1) {
      const list = phones.map((d) =>
        `  DEVICE="${d.deviceProperties?.name}" npm run dev:videos${again ? " -- " + again : ""}`);
      console.error(["✗ several iPhones in reach and none (or several) plugged in. Run one of:", ...list].join("\n"));
      process.exit(2);
    }
    if (pick) console.log(pick.identifier);
  ' "$TMP/devices.json" "$@")"
fi
if [ -z "$DEVICE" ]; then
  echo "✗ no iPhone available: plug it in and unlock it" >&2
  exit 1
fi

if [ "$ACTION" = "list" ]; then
  xcrun devicectl device info files \
    --device "$DEVICE" \
    --domain-type appDataContainer \
    --domain-identifier "$BUNDLE_ID" \
    --subdirectory Documents/dev-videos
  exit 0
fi

# What to send: the files named, the videos of the folders named, or all of dev-videos/
videos=()
shopt -s nullglob nocaseglob
if [ "$ACTION" = "copy" ]; then
  [ $# -eq 0 ] && set -- "$ROOT/dev-videos"
  for source in "$@"; do
    if [ -d "$source" ]; then
      videos+=("$source"/*.mp4 "$source"/*.mov)
    elif [ -f "$source" ]; then
      videos+=("$source")
    else
      echo "✗ not a video nor a folder: $source" >&2
      exit 1
    fi
  done
  if [ ${#videos[@]} -eq 0 ]; then
    echo "✗ no .mp4 or .mov in: $*" >&2
    exit 1
  fi
fi

entries=()
for video in ${videos[@]+"${videos[@]}"}; do
  name="$(basename "$video")"
  cp "$video" "$STAGE/$name"
  duration="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video" | head -1)"
  rate="$(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of csv=p=0 "$video" | head -1)"
  fps="$(awk -F/ '{ printf "%.3f", ($2 ? $1 / $2 : $1) }' <<<"$rate")"
  entries+=("{\"name\":\"$name\",\"durationS\":$duration,\"fps\":$fps}")
  echo "→ $name · ${duration%.*} s · $fps fps"
done
# An empty list is what --clear sends: the copy below replaces whatever the phone had
(IFS=,; echo "[${entries[*]-}]") >"$STAGE/index.json"

if [ "$ACTION" = "clear" ]; then
  echo "→ removing the test videos from the phone ($DEVICE)"
else
  echo "→ copying to the phone ($DEVICE)"
fi
xcrun devicectl device copy to \
  --device "$DEVICE" \
  --source "$STAGE" \
  --destination Documents/dev-videos \
  --domain-type appDataContainer \
  --domain-identifier "$BUNDLE_ID" \
  --remove-existing-content true || {
  echo "✗ the phone did not answer: plug it in with its cable, unlock it, and run again" >&2
  exit 1
}
if [ "$ACTION" = "clear" ]; then
  echo "✓ done: the phone has no test video left"
else
  echo "✓ done: ${#entries[@]} video(s) on the phone, replay → Vidéos test"
fi
