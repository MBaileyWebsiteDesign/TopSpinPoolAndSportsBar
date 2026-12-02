#!/bin/sh
# Runs when the Fly machine starts (nginx's /docker-entrypoint.d). Makes sure
# every photo listed in the manifest is on the Fly volume (/data/media), copying
# any that are missing from the old Wix media library, then writes
# /data/media-status.json (served at /media-status.json) with file counts and
# disk usage, used by the weekly disk check workflow.
# Runs in the background so nginx starts straight away.
MANIFEST=/usr/share/nginx/media-manifest.txt
DIR=/data/media
STATUS=/data/media-status.json

status() {
  total=$(grep -c . "$MANIFEST")
  have=0; missing=0
  while read -r name url; do
    if [ -s "$DIR/$name" ]; then have=$((have + 1)); else missing=$((missing + 1)); fi
  done < "$MANIFEST"
  state=syncing; [ "$missing" -eq 0 ] && state=complete
  used_media=$(du -sk "$DIR" | awk '{print $1}')
  set -- $(df -kP /data | awk 'NR==2 {print $2, $3, $4, $5}')
  printf '{"checked":"%s","state":"%s","files_expected":%s,"files_present":%s,"files_missing":%s,"media_kb":%s,"disk_kb":%s,"disk_used_kb":%s,"disk_free_kb":%s,"disk_used_percent":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$state" "$total" "$have" "$missing" "$used_media" "$1" "$2" "$3" "${4%\%}" > "$STATUS.tmp"
  mv "$STATUS.tmp" "$STATUS"
}

sync() {
  if [ ! -w /data ]; then
    echo "media-sync: /data volume not mounted" >&2; return
  fi
  mkdir -p "$DIR"
  status
  # Copy missing files, 6 at a time. A file is only kept if it downloaded in full.
  while read -r name url; do
    [ -s "$DIR/$name" ] || echo "$name $url"
  done < "$MANIFEST" | xargs -P 6 -n 2 sh -c '
    curl -fsSL --retry 3 --max-time 120 -o "'"$DIR"'/$0.part" "$1" && mv "'"$DIR"'/$0.part" "'"$DIR"'/$0" || { rm -f "'"$DIR"'/$0.part"; echo "media-sync: failed $1" >&2; }'
  status
  echo "media-sync: $(cat "$STATUS")"
}

sync &
