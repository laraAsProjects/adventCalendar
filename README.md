# Advent calendar

A password-protected online advent calendar: a snowy winter scene with 24
numbers hidden in windows, doors, trees, stars and presents. From December 1
one more number opens each day (Swiss time); tapping an open number shows
its photo large. After December 24 everything stays open.

- **Both locks are enforced by the server.** Without the shared password
  nothing is shown, and the photo of day N cannot be fetched before
  December N, even by typing its address.
- **Several calendars** can run side by side, each with its own path
  (`/<id>/`), password and photo folder.
- **No dependencies:** plain Node.js (>= 18). Photos and passwords are never
  part of this repo; they live only in `data/` (gitignored) on the server.
- No text on the page: just numbers, a photo viewer and a close button.

## Files

| Path | What |
|---|---|
| `server.js` | the whole server: login, date lock, serving photos |
| `public/` | the page: scene (`calendar.html`), numbers and viewer (`calendar.js`), snow, styles |
| `data/calendars.json` | config with passwords (see `calendars.example.json`), **not committed** |
| `data/<id>/01.jpg … 24.jpg` | the photos of calendar `<id>`, **not committed** |
| `scripts/prepare-photos.sh` | shrinks photos to max 2000 px and removes metadata (GPS location!) |
| `scripts/make-placeholders.py` | 24 generated test pictures |

## Run locally

```sh
cp calendars.example.json data/calendars.json   # then edit: secret, id, password
python3 scripts/make-placeholders.py test       # needs Pillow; folder name = calendar id
npm run dev                                     # http://localhost:3000/test/
```

`npm run dev` sets `DEV=1`, which allows pretending another day:
`http://localhost:3000/test/?testDate=2026-12-07`. Never set `DEV` on the server.

## Preview any day (admin)

`calendars.json` can hold an `adminPassword` (server-wide, different from the
calendars' passwords). Logging in with it instead of the shared password
shows a small date bar at the bottom: ‹ › step through 1–24 December, "Live"
goes back to today. Only the admin may pretend another date; for guests the
server ignores it, so nobody can peek ahead. Useful to check all real photos
on the live server before December.

## Photos

Name them by day (`01.jpg` … `24.jpg`, HEIC also works), put them in a
folder, then:

```sh
sh scripts/prepare-photos.sh <raw-folder> data/<id>
```

Phone photos contain the GPS location where they were taken; the script
removes it. Delete the raw folder afterwards.

## Docker

The image contains the server and ImageMagick (for the photo script). Mount
the data folder at `/data`:

```sh
docker build -t advent .
docker run -d -p 3000:3000 -v "$PWD/data:/data" advent
# prepare photos inside the container:
docker run --rm -v "$PWD/data:/data" advent sh scripts/prepare-photos.sh /data/raw /data/fotos
```

Behind an HTTPS proxy (e.g. Caddy) the login cookie is marked `Secure`
automatically (via `X-Forwarded-Proto`).

## On the server (next to cogni, behind the same Caddy)

Planned setup for `_public/2026-11_website/server/` (not added there yet):

```yaml
# docker-compose.yml, under services:
  advent:
    build: ${ADVENT_SRC:-https://github.com/laraAsProjects/adventCalendar.git#main}
    restart: unless-stopped
    volumes:
      - ./advent-data:/data      # calendars.json + one photo folder per calendar
```

```
# Caddyfile: one subdomain, one path per calendar (advent.<domain>/<id>/)
advent.{$DOMAIN} {
	reverse_proxy advent:3000
}
```

Then on the server: create `advent-data/calendars.json` (password set there,
never sent anywhere else), copy the photos from the laptop into
`advent-data/raw/` (e.g. with `scp`), run
`docker compose run --rm advent sh scripts/prepare-photos.sh /data/raw /data/<id>`,
delete `advent-data/raw/`, and start with `docker compose up -d --build`.
DNS: one more A record `advent` pointing to the server's IP.
