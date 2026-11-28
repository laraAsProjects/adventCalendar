#!/bin/sh
# Shrinks phone photos for the web and removes all metadata (incl. GPS location).
# Input: a folder with files named by day: 01.jpg ... 24.jpg (.jpeg/.png/.heic also OK).
# Output: 01.jpg ... 24.jpg, max 2000 px, without metadata.
#   sh scripts/prepare-photos.sh <input-folder> <output-folder>
# On the server it runs inside the container (ImageMagick is installed there), see README.
set -eu
IN="$1"; OUT="$2"
mkdir -p "$OUT"
IM=$(command -v magick || command -v convert)
count=0
for day in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24; do
  src=""
  for ext in jpg jpeg JPG JPEG png PNG heic HEIC webp; do
    [ -f "$IN/$day.$ext" ] && src="$IN/$day.$ext" && break
  done
  if [ -z "$src" ]; then echo "missing: $day"; continue; fi
  "$IM" "$src" -auto-orient -resize '2000x2000>' -strip -quality 82 "$OUT/$day.jpg"
  count=$((count + 1))
done
echo "$count photos ready in $OUT"
