# Upper Body 2027 — Workout Tracker PWA

A standalone, offline-capable workout app for a 6×/week upper-body push/pull
program (Push Mon/Wed/Fri, Pull Tue/Thu/Sat, ~35 min sessions). Plain
HTML/CSS/JS, no build step, no dependencies.

**Features**

- Double-progression overload tracking: hit the top of the rep range on every
  set and the app moves you up 5 lb next session, back to the bottom of the
  range. Small lifts (lateral raises, rear delts, curls) offer extend-reps /
  add-a-band / take-the-jump choices instead.
- Fast set logging with big steppers, check-offs, RIR quick-pick, notes,
  incline/overhead auto-alternation, last-session comparison.
- Rest timers that auto-start on set check-off (after the pair on supersets),
  configurable per exercise, with beep + screen flash. Timestamp-based, so
  locking the phone doesn't drift the clock.
- Animated exercise demos (inline SVG, no external GIFs) with form cues.
- Progress charts, PRs, history with edit/delete, JSON/CSV export, JSON import.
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

Edit files, push to `main`, and **bump `CACHE_VERSION` in `sw.js`**
(e.g. `ubw-v1` → `ubw-v2`) so phones pick up the new version. Updates never
touch stored logs. The data schema is versioned (`ubw.v1` key) with a
migration stub in `app.js` for future changes.

## Files

| File | Purpose |
|---|---|
| `index.html` | App shell + PWA meta tags |
| `styles.css` | Dark, gym-friendly, big tap targets |
| `app.js` | Program, progression engine, UI, timers, charts |
| `sw.js` | Service worker (offline app shell) |
| `manifest.json` | PWA manifest (name, icons, standalone) |
| `icons/` | 192/512/maskable + Apple touch icon |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |
