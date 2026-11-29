# Roadmap

Status: Claude-Notizen / Recherche, von Lara ungeprüft

## Decided (Lara, 2026-11-28)

- Four photo calendars (each its own 24 photos): two with theme `nordic`, one `classic`, one `lineart` (gold lines on white). Their path names live only in the server config, not in this public repo.
- Videos instead of photos (section below) stay an idea; not in 2026 (Lara, 29.11.).

## Next

- Put online on the server (once it is ready), under a URL that fits several calendars.
- Real photos for the first calendar (Lara copies them straight to the server).

## Idea: a calendar with videos (Lara, 2026-11-28)

- Instead of photos, each day shows a video, mostly ones seen on Instagram.
- Idea: Instagram's official embed (works without an account for public
  posts, but sometimes asks to log in), YouTube embed as the fallback
  (works for everyone; use youtube-nocookie.com). Check each video when we
  get there.
- Needed in the code: per calendar a type (photos / videos) and a list of
  24 links that the server only hands out from the right day on.
