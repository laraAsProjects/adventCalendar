#!/bin/sh
# Adds the advent calendar to the existing setup in ~/server.
#   cd ~/server && sh setup-advent.sh
# Safe to run again. Never deletes or overwrites anything: it only adds what
# is missing, and backs up the Caddyfile before appending to it.
set -eu
RAW=${RAW:-https://raw.githubusercontent.com/laraAsProjects/adventCalendar/main/deploy}
STAMP=$(date +%Y%m%d-%H%M%S)

if [ ! -f docker-compose.yml ] || [ ! -f Caddyfile ]; then
  echo "STOPP: hier fehlen docker-compose.yml oder Caddyfile. Bitte zuerst: cd ~/server"; exit 1
fi

# 1. folder for passwords + photos
if [ -d advent-data ]; then echo "ok   advent-data/ gibt es schon"; else mkdir advent-data; echo "neu  advent-data/ angelegt"; fi

# 2. docker-compose.override.yml (adds the advent service)
if [ -e docker-compose.override.yml ]; then
  if grep -q "adventCalendar" docker-compose.override.yml; then
    echo "ok   docker-compose.override.yml ist schon da"
  else
    echo "STOPP: docker-compose.override.yml gibt es schon, mit anderem Inhalt. Nichts geaendert."; exit 1
  fi
else
  curl -fsSL "$RAW/docker-compose.override.yml" -o docker-compose.override.yml.tmp
  mv docker-compose.override.yml.tmp docker-compose.override.yml
  echo "neu  docker-compose.override.yml angelegt"
fi

# 3. Caddy block for advent.<domain>
if grep -qF 'advent.{$DOMAIN}' Caddyfile; then
  echo "ok   Caddyfile hat den advent-Block schon"
else
  curl -fsSL "$RAW/Caddyfile.advent" -o Caddyfile.advent.tmp
  cp -p Caddyfile "Caddyfile.backup-$STAMP"
  cat Caddyfile.advent.tmp >> Caddyfile   # append in place (same file, Caddy keeps seeing it)
  rm -f Caddyfile.advent.tmp
  echo "neu  advent-Block an Caddyfile angehaengt (Sicherung: Caddyfile.backup-$STAMP)"
fi

# 4. check that the whole setup is still valid
if docker compose config --quiet; then
  echo "FERTIG: Setup ist gueltig. Dienste: $(docker compose config --services | tr '\n' ' ')"
else
  echo "STOPP: docker compose meldet einen Fehler (oben). Bitte Ausgabe an Claude schicken."; exit 1
fi
