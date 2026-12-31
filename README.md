# Upper Body 2027 — Workout Tracker PWA

A standalone, offline-capable workout app for a 6×/week upper-body push/pull
program (~35 min sessions) on a rolling Push/Pull/Push/Pull/Push/Pull/Rest cycle: missing a day shifts the schedule instead of skipping a workout. Plain
HTML/CSS/JS, no build step, no dependencies.

**Features**

- Double-progression overload tracking: hit the top of the rep range on every
  set and the app moves you up 5 lb next session, back to the bottom of the
  range. Small lifts (lateral raises, rear delts, curls) offer extend-reps /
  add-a-band / take-the-jump choices instead.
- Fast set logging with big steppers, check-offs, notes,
  incline/overhead auto-alternation, last-session comparison.
- Rest timers that auto-start on set check-off (after the pair on supersets),
  configurable per exercise, with beep + screen flash. Timestamp-based, so
  locking the phone doesn't drift the clock.
- Animated exercise demos (inline SVG, no external GIFs) with form cues.
- Progress charts, PRs, history with edit/delete, JSON/CSV export, JSON import.
- Gamification (v19; abs finishers removed in v20 — abs trained separately), all derived from logged history so it recomputes if
  history is edited: XP + levels/titles, 20 achievements with a trophy
  shelf, a rotating boss challenge per 6-workout cycle (+300 XP on kill),
  beat-your-ghost pace line during workouts, PR/level-up/boss confetti
  (toggle in Settings; respects prefers-reduced-motion).
- Logs persist in `localStorage` on the device and survive app updates.

## Deploy to GitHub Pages

1. Create a new **public** repository on GitHub (e.g. `upper-body-workout`).
   GitHub Pages on the free plan only publishes from public repos. The code
   will be visible; your workout logs never leave your phone.
2. Upload **all files in this folder** to the repo root (`index.html` must be
   at the root, not inside a subfolder). Drag-and-drop upload on github.com
   works, or use git:
   ```bash
   git init && git add . && git commit -m "Upper Body 2027"
   git branch -M main
   git remote add origin https://github.com/<your-username>/upper-body-workout.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Build and deployment → Source: Deploy
   from a branch → Branch: `main`, folder `/ (root)` → Save.**
4. After a minute, the app is live at
   `https://<your-username>.github.io/upper-body-workout/`
   (all asset paths are relative, so the project subpath works).

## Install on iPhone

1. Open the GitHub Pages URL in **Safari** (must be Safari, not an in-app browser).
2. Tap **Share → Add to Home Screen → Add**.
3. Launch it from the new icon — it opens full-screen like a native app and
   works offline after the first load.

## ⚠️ Data & backups

Logs live **only on your phone** (browser local storage for that site).
Deleting the Home Screen app or clearing Safari website data erases them.
Export a JSON backup from **Settings → Export backup** regularly (monthly is
plenty) and keep it somewhere safe. Restore anytime with **Import backup**.

## Updating the app

Edit files, push to `main`, and **bump all three version markers in sync**
(e.g. v10 → v11):

1. `CACHE_VERSION` in `sw.js` (`ubw-v20`)
2. `APP_VERSION` in `app.js` (`v20`)
3. `version` in `version.json` (`v20`)

The app checks `version.json` (fetched no-store) on open/foreground and via
Settings → Check for update. If the server version is newer but the service
worker update path stalls (iOS can pin an HTTP-cached `sw.js`), the app
self-heals: it unregisters the worker, clears caches, and reloads fresh —
without touching stored logs. It never reloads mid-workout; a deferred
update applies after the workout. The data schema is versioned (`ubw.v1`
key) with a migration stub in `app.js` for future changes.

## Files

| File | Purpose |
|---|---|
| `index.html` | App shell + PWA meta tags |
| `styles.css` | Dark, gym-friendly, big tap targets |
| `app.js` | Program, progression engine, UI, timers, charts |
| `sw.js` | Service worker (offline app shell) |
| `version.json` | Deploy version marker for the self-healing update check |
| `manifest.json` | PWA manifest (name, icons, standalone) |
| `icons/` | 192/512/maskable + Apple touch icon |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |
