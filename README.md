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

## On the server (added to an existing ~/server setup)

`deploy/` holds everything for the server; it is loaded with short commands,
nothing has to be pasted. All scripts are safe to run twice, back up before
changing anything and never delete.

| File | What |
|---|---|
| `deploy/setup-advent.sh` | adds `advent-data/`, `docker-compose.override.yml` and the Caddy block for `advent.<domain>` to `~/server` (backs up the Caddyfile first) |
| `deploy/docker-compose.override.yml` | the `advent` service, built from this repo; data in `./advent-data` |
| `deploy/Caddyfile.advent` | Caddy block that gets appended |
| `scripts/set-passwords.js` | creates/updates `calendars.json` (asks for the passwords, backs up the old file) |

```sh
cd ~/server
curl -fsSLO https://raw.githubusercontent.com/laraAsProjects/adventCalendar/main/deploy/setup-advent.sh
sh setup-advent.sh
docker compose build advent
docker compose run --rm advent node scripts/set-passwords.js <id>:nordic <id2>:classic
docker compose up -d advent
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Photos: copy a folder `01.jpg … 24.jpg` from the laptop to `~/server/advent-data/raw-<id>/`
(`scp -r`), then
`docker compose run --rm advent sh scripts/prepare-photos.sh /data/raw-<id> /data/<id>`.

**Update after a code change:** `docker compose build advent && docker compose up -d advent`
(photos and passwords in `advent-data/` are never touched).
