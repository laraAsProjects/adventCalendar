#!/bin/sh
# Shrinks phone photos for the web and removes all metadata (incl. GPS location).
# Input: a folder with files named by day: 01.jpg ... 24.jpg (.jpeg/.png/.heic also OK).
# Output: 01.jpg ... 24.jpg, max 2000 px, without metadata.
#   sh scripts/prepare-photos.sh <input-folder> <output-folder>
# On the server it runs inside the container (ImageMagick is installed there), see README.
# Never deletes: if a day already has a photo, the old one is moved to
# <output-folder>/backup-<date>/ first. The input folder stays untouched.
set -eu
IN="$1"; OUT="$2"
[ -d "$IN" ] || { echo "STOPP: Ordner $IN gibt es nicht"; exit 1; }
mkdir -p "$OUT"
BACKUP="$OUT/backup-$(date +%Y%m%d-%H%M%S)"
IM=$(command -v magick || command -v convert)
count=0
for day in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24; do
  src=""
  for ext in jpg jpeg JPG JPEG png PNG heic HEIC webp; do
    [ -f "$IN/$day.$ext" ] && src="$IN/$day.$ext" && break
  done
  if [ -z "$src" ]; then echo "fehlt: $day"; continue; fi
  if [ -f "$OUT/$day.jpg" ]; then mkdir -p "$BACKUP"; mv "$OUT/$day.jpg" "$BACKUP/"; fi
  "$IM" "$src" -auto-orient -resize '2000x2000>' -strip -quality 82 "$OUT/$day.jpg"
  count=$((count + 1))
done
echo "FERTIG: $count Fotos bereit in $OUT"; [ -d "$BACKUP" ] && echo "alte Fotos gesichert in $BACKUP"; true
