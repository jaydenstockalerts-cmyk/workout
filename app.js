'use strict';
/* Upper Body 2027 — standalone PWA workout tracker.
   Plain JS, no dependencies. Logs live in localStorage on-device.
   Note: iOS Safari does not support navigator.vibrate; the beep + screen
   flash are the reliable timer alerts on iPhone. Vibration calls are kept
   for Android/other browsers and fail silently on iOS. */

const APP_VERSION = 'v20'; /* shown in Settings; keep in sync with sw.js CACHE_VERSION and version.json */

/* ================= Exercise catalog ================= */
const BAND_LEVELS = ['Light', 'Medium', 'Heavy', 'Extra Heavy'];
const PUSHUP_VARIATIONS = ['Board — chest grip', 'Board — triceps grip', 'Board — shoulder grip',
  'Deficit push-ups', 'Feet-elevated push-ups', 'Deficit + feet-elevated'];

const EXERCISES = [
  { id:'bench', name:'DB Bench Press', day:'push', sets:4, repLow:6, repHigh:10, startWeight:35,
    unit:'lb ea', rest:90, demo:'bench', muscles:'Chest · front delts · triceps',
    cues:['Feet planted, shoulder blades pinched into the bench.','Lower the dumbbells to chest level with a deep stretch, elbows ~45–75°.','Press up and slightly together; control the way down.'] },
  { id:'incline', name:'Incline DB Press', day:'push', alt:'overhead', sets:3, repLow:8, repHigh:12, startWeight:30,
    unit:'lb ea', rest:60, demo:'incline', muscles:'Upper chest · front delts · triceps',
    cues:['Bench at ~30°, not steeper.','Deep stretch at the bottom, wrists stacked over elbows.','Stop a rep or two shy of failure.'] },
  { id:'overhead', name:'Seated DB Overhead Press', day:'push', alt:'incline', sets:3, repLow:8, repHigh:12, startWeight:25,
    unit:'lb ea', rest:60, demo:'overhead', muscles:'Shoulders · triceps',
    cues:['Sit tall, ribs down, glutes squeezed.','Start at ear height, press to lockout overhead.','No leaning back to turn it into an incline press.'] },
  { id:'chestfly', name:'Band Chest Fly', day:'push', sets:2, repLow:12, repHigh:20, startWeight:0,
    unit:'band', rest:45, band:true, demo:'chestfly', muscles:'Chest (stretch)',
    cues:['One band: loop its middle around a chest-height anchor behind you, one end in each hand.','Step forward into a staggered stance until the band has tension, arms wide, slight elbow bend locked in.','Hug your hands together in front of your chest and squeeze; open back up slowly to a deep stretch. Step farther from the anchor for more tension.'] },
  { id:'lateral', name:'DB Lateral Raises', day:'push', sets:3, repLow:12, repHigh:20, startWeight:10,
    unit:'lb ea', rest:60, small:true, superset:'push-super', demo:'lateral', muscles:'Side delts',
    cues:['Slight bend in the elbows, lead with the elbows.','Raise to shoulder height, pinkies slightly up.','Slow 2–3s lowering; no swinging.'] },
  { id:'tricep', name:'DB Overhead Tricep Extension', day:'push', sets:3, repLow:10, repHigh:15, startWeight:25,
    unit:'one DB', rest:60, superset:'push-super', demo:'tricep', muscles:'Triceps (long head)',
    cues:['One dumbbell, both hands, elbows pointing forward.','Lower behind your head for a full stretch.','Keep upper arms still; only forearms move.'] },
  { id:'pushup', name:'Push-Ups', day:'push', sets:2, repLow:1, repHigh:20, startWeight:0,
    unit:'BW', rest:45, bodyweight:true, demo:'pushup', muscles:'Chest · triceps · shoulders',
    cues:['Stop 1 rep shy of failure on each set.','Full range: chest to board/floor, lock out at top.','Rotate board grips between sessions.'] },
  { id:'row', name:'Chest-Supported DB Row', day:'pull', sets:4, repLow:8, repHigh:12, startWeight:35,
    unit:'lb ea', rest:90, demo:'row', muscles:'Mid-back · lats · rear delts · biceps',
    cues:['Chest glued to the incline bench, feet braced.','Pull elbows back and slightly out, squeeze shoulder blades.','Full stretch at the bottom every rep.'] },
  { id:'pullover', name:'DB Pullover', day:'pull', sets:3, repLow:10, repHigh:15, startWeight:25,
    unit:'one DB', rest:60, demo:'pullover', muscles:'Lats · chest (stretch)',
    cues:['Lie on the bench holding one dumbbell over your chest with both hands, slight elbow bend.','Lower it in an arc behind your head until you feel a deep lat stretch, ribs down.','Pull it back over your chest with your lats — elbows stay softly bent, do not turn it into a press.'] },
  { id:'onearmrow', name:'Single-Arm DB Row', day:'pull', sets:2, repLow:8, repHigh:12, startWeight:30,
    unit:'one DB', rest:45, demo:'onearmrow', muscles:'Lats · mid-back · biceps',
    cues:['One knee and same-side hand on the bench, back flat, dumbbell hanging below your shoulder.','Row the dumbbell to your hip, elbow tracking back; full stretch at the bottom.','Do both arms, then check the set off — log the weaker arm\'s reps.'] },
  { id:'rearfly', name:'Chest-Supported Rear Delt Fly', day:'pull', sets:3, repLow:12, repHigh:20, startWeight:10,
    unit:'lb ea', rest:60, small:true, superset:'pull-super', demo:'rearfly', muscles:'Rear delts · upper back',
    cues:['Chest on incline bench, slight elbow bend.','Open arms wide like a reverse hug.','Light weight, slow lowering, no shrugging.'] },
  { id:'inclinecurl', name:'Incline DB Curl', day:'pull', sets:3, repLow:8, repHigh:12, startWeight:15,
    unit:'lb ea', rest:60, small:true, superset:'pull-super', demo:'curl', muscles:'Biceps (long head)',
    cues:['Bench ~45–60°, arms hang behind your torso.','Curl without swinging or drifting elbows forward.','Full stretch at the bottom every rep.'] },
  { id:'hammer', name:'Hammer Curls', day:'pull', sets:3, repLow:10, repHigh:15, startWeight:20,
    unit:'lb ea', rest:45, small:true, demo:'hammer', muscles:'Biceps · brachialis · forearms',
    cues:['Neutral grip, elbows pinned to your sides.','Curl across slightly toward the opposite shoulder.','Control the lowering; no body English.'] }];
const EX = {};
EXERCISES.forEach((e) => { EX[e.id] = e; });
/* Retired Tue/Sat core exercise: kept only so old History/CSV entries with
   exId 'core' still render. Not in EXERCISES, so it never appears in the
   program, Progress, or Settings. */
/* Retired exercises (v15 anchor swaps; dbfly restored to band in v16): kept
   only so old History/CSV entries still render. Not in EXERCISES. */
EX.weightedcrunch = { id:'weightedcrunch', name:'Weighted Crunch', day:'push', sets:2, repLow:10, repHigh:15,
  startWeight:10, unit:'one DB', rest:30, demo:'weightedcrunch', muscles:'Abs (loaded spinal flexion)',
  cues:['Retired in v20 — abs are trained separately now. Kept so old history renders.'] };
EX.reversecrunch = { id:'reversecrunch', name:'Reverse Crunch', day:'pull', sets:2, repLow:12, repHigh:20,
  startWeight:0, unit:'BW', rest:30, repsOnly:true, demo:'reversecrunch', muscles:'Abs (posterior pelvic tilt)',
  cues:['Retired in v20 — abs are trained separately now. Kept so old history renders.'] };
EX.dbfly = { id:'dbfly', name:'Lying DB Fly (retired)', day:'push', sets:2, repLow:10, repHigh:15,
  startWeight:10, unit:'lb ea', rest:45, small:true, demo:'dbfly', muscles:'Chest (stretch)',
  cues:['Briefly in v15 — replaced by Band Chest Fly in v16.'] };
EX.bandcrunch = { id:'bandcrunch', name:'Band Kneeling Crunch (retired)', day:'push', sets:2, repLow:10, repHigh:15,
  startWeight:0, unit:'band', rest:30, band:true, demo:'bandcrunch', muscles:'Abs (loaded spinal flexion)',
  cues:['Retired in v15 — replaced by Weighted Crunch.'] };
EX.pulldown = { id:'pulldown', name:'Kneeling Band Lat Pulldown (retired)', day:'pull', sets:3, repLow:10, repHigh:15,
  startWeight:0, unit:'band', rest:60, band:true, demo:'pulldown', muscles:'Lats · biceps',
  cues:['Retired in v15 — replaced by DB Pullover.'] };
EX.straightarm = { id:'straightarm', name:'Straight-Arm Band Pulldown (retired)', day:'pull', sets:2, repLow:12, repHigh:20,
  startWeight:0, unit:'band', rest:45, band:true, demo:'straightarm', muscles:'Lats (stretch)',
  cues:['Retired in v15 — replaced by Single-Arm DB Row.'] };
EX.core = { id:'core', name:'Core — Band Crunch / Dead Bug', day:'pull', sets:2, repLow:8, repHigh:20,
  startWeight:0, unit:'reps/sec', rest:30, core:true, demo:'crunch', muscles:'Abs · core stability',
  cues:['Band crunch: curl ribs toward pelvis, exhale hard.','Dead bug: low back pressed to floor, move slow.'] };
const PUSH_ORDER = ['bench', 'ALT', 'chestfly', 'lateral', 'tricep', 'pushup'];
const PULL_ORDER = ['row', 'pullover', 'onearmrow', 'rearfly', 'inclinecurl', 'hammer'];

/* ================= Progression engine (pure, testable) ================= */
function extendedTop(ex) { return ex.repHigh >= 20 ? 25 : 20; }

function lastEntryFor(sessions, exId) {
  const list = sortedSessions(sessions);
  for (let i = list.length - 1; i >= 0; i--) {
    const entry = (list[i].entries || []).find((en) => en.exId === exId);
    if (entry && entry.sets && entry.sets.some((s) => s.done)) return { session: list[i], entry };
  }
  return null;
}
function doneSets(entry) { return (entry.sets || []).filter((s) => s.done); }
/* Move-up requires the full prescribed set count done at the top of the
   range — a partial exercise (e.g. 2 of 4 sets) never triggers ready/
   move-up/band-up, and unchecked sets never count anywhere. */
function allSetsAtTop(entry, top, minSets) {
  const sets = doneSets(entry);
  return sets.length >= (minSets || 1) && sets.every((s) => (s.reps || 0) >= top);
}
function effectiveTop(ex, choice) {
  if (choice && choice.mode === 'extend') return extendedTop(ex);
  return ex.repHigh;
}
/* Returns pre-fill + guidance for an exercise given history and settings. */
function computePrefill(ex, sessions, settings, choice) {
  const startW = (settings.startWeights && settings.startWeights[ex.id] != null)
    ? settings.startWeights[ex.id] : ex.startWeight;
  const base = { weight: startW, repTarget: ex.repLow, ready: false, movedUp: false,
    promptChoice: false, suggestion: null, last: null, band: settings.bandLevel || 'Medium',
    variation: settings.pushupVariation || PUSHUP_VARIATIONS[0], bandAdded: false };
  const found = lastEntryFor(sessions, ex.id);
  if (!found) return base;
  const sets = doneSets(found.entry);
  const lastWeight = sets[0].weight != null ? sets[0].weight : startW;
  base.weight = lastWeight;
  base.last = { weight: lastWeight, reps: sets.map((s) => s.reps || 0),
    band: sets[0].band || base.band, variation: sets[0].variation || base.variation,
    date: found.session.date };
  if (ex.band) base.band = base.last.band;
  if (ex.bodyweight) base.variation = base.last.variation;
  const top = effectiveTop(ex, choice);
  base.top = top;
  const hitTop = allSetsAtTop(found.entry, top, ex.sets);
  if (ex.bodyweight) {
    const reps = sets[0].reps || 0;
    base.repTarget = reps;
    if (reps >= 20 && sets.length >= ex.sets) { base.ready = true; base.suggestion = 'Past 20 reps — try a harder variation (deficit or feet-elevated).'; }
    return base;
  }
  if (ex.core) { base.repTarget = ex.repLow; return base; }
  if (ex.repsOnly) {
    base.repTarget = ex.repLow;
    if (hitTop) { base.ready = true;
      base.suggestion = 'All sets hit ' + top + ' — add a light DB between your feet (or slow the lowering to 3s) and rebuild from ' + ex.repLow + '.'; }
    return base;
  }
  if (!hitTop) { base.repTarget = ex.repLow; return base; }
  /* Hit the top of the range on every set. */
  base.ready = true;
  if (ex.band) {
    const idx = BAND_LEVELS.indexOf(base.band);
    if (idx >= 0 && idx < BAND_LEVELS.length - 1) {
      base.band = BAND_LEVELS[idx + 1]; base.movedUp = true;
      base.suggestion = 'All sets hit ' + top + ' — moved up to the ' + base.band + ' band.';
    } else {
      base.suggestion = 'Top band maxed — add a second band or slow the tempo.';
    }
    base.repTarget = ex.repLow;
    return base;
  }
  if (ex.small && (!choice || (choice.mode === 'band' && choice.weight != null &&
      choice.weight !== lastWeight))) {
    base.promptChoice = true;
    base.suggestion = 'All sets hit ' + top + ' reps. +5 lb is a big jump here — pick how to progress:';
    base.repTarget = ex.repLow;
    return base;
  }
  if (ex.small && choice && choice.mode === 'extend' && top < extendedTop(ex)) {
    base.repTarget = ex.repLow; return base; // unreachable guard
  }
  if (ex.small && choice && choice.mode === 'band' &&
      (choice.weight == null || choice.weight === lastWeight)) {
    base.bandAdded = true; base.repTarget = ex.repLow;
    base.suggestion = 'Same weight + light band added. Build back to ' + top + ' reps.';
    return base;
  }
  /* Standard move-up (also small lifts with choice 'weight', or extended top reached). */
  base.weight = lastWeight + (settings.increment || 5);
  base.movedUp = true;
  base.repTarget = ex.repLow;
  base.suggestion = 'All sets hit ' + top + ' — moved up to ' + base.weight + ' ' + ex.unit + '. Back to ' + ex.repLow + ' reps.';
  return base;
}
function trendFor(ex, sessions) {
  const entries = [];
  sortedSessions(sessions).forEach((s) => {
    const en = (s.entries || []).find((x) => x.exId === ex.id);
    if (en && doneSets(en).length) entries.push(en);
  });
  if (entries.length < 2) return null;
  const score = (en) => doneSets(en).reduce((a, s) => a + (s.weight || 0) * (s.reps || 0) + (s.reps || 0), 0);
  const cur = score(entries[entries.length - 1]);
  const prev = score(entries[entries.length - 2]);
  if (cur > prev) return 'up';
  if (cur < prev) return 'down';
  return 'flat';
}
function exerciseStats(ex, sessions, settings, choice) {
  let prWeight = 0, prReps = 0, bestVolume = 0, count = 0;
  const points = [];
  sortedSessions(sessions).forEach((s) => {
    const en = (s.entries || []).find((x) => x.exId === ex.id);
    if (!en || !doneSets(en).length) return;
    count++;
    const sets = doneSets(en);
    const topW = Math.max.apply(null, sets.map((x) => x.weight || 0));
    const totalReps = sets.reduce((a, x) => a + (x.reps || 0), 0);
    const volume = sets.reduce((a, x) => a + (x.weight || 0) * (x.reps || 0), 0);
    prWeight = Math.max(prWeight, topW);
    prReps = Math.max(prReps, Math.max.apply(null, sets.map((x) => x.reps || 0)));
    bestVolume = Math.max(bestVolume, volume);
    points.push({ date: s.date, topW, totalReps, volume });
  });
  const pre = computePrefill(ex, sessions, settings, choice);
  return { prWeight, prReps, bestVolume, count, points, ready: pre.ready, prefill: pre };
}
/* 'Beat last time' target for one set. Returns {lastReps,target,text} or null
   on a first/calibration session (no history to beat). */
function beatTarget(ex, pre, si) {
  if (!pre || !pre.last || !pre.last.reps || !pre.last.reps.length) return null;
  const repsArr = pre.last.reps;
  const lastReps = repsArr[Math.min(si, repsArr.length - 1)] || 0;
  const lastDesc = ex.band ? pre.last.band + ' × ' + lastReps
    : ex.bodyweight || ex.core || ex.repsOnly ? '× ' + lastReps
    : pre.last.weight + '×' + lastReps;
  let target;
  if (pre.movedUp) target = ex.repLow;                 /* new weight/band: rebuild from bottom */
  else if (ex.bodyweight) target = lastReps >= 20 ? 20 : lastReps + 1;
  else if (lastReps >= (pre.top || ex.repHigh)) target = pre.top || ex.repHigh; /* at top: match it */
  else target = Math.min(lastReps + 1, pre.top || ex.repHigh);
  const verb = pre.movedUp ? 'target' : (target > lastReps ? 'beat it' : 'match it');
  return { lastReps, target, text: 'Last ' + lastDesc + ' · ' + verb + ': ' + target };
}
/* Backup nudge: due if >30d since last export, or never exported and the
   logged history spans >14 days. Dismissing snoozes 14 days. */
function backupNudgeDue(settings, sessions, nowMs) {
  const now = nowMs || Date.now();
  const DAY = 86400000;
  if (settings && settings.backupSnoozedUntil && settings.backupSnoozedUntil > now) return false;
  if (settings && settings.lastExportAt) return now - settings.lastExportAt > 30 * DAY;
  if (!sessions || !sessions.length) return false;
  const earliest = Math.min.apply(null, sessions.map((x) => {
    const t = Date.parse(x.date + 'T12:00:00');
    return isNaN(t) ? now : t;
  }));
  return now - earliest > 14 * DAY;
}
/* Validate a typed stepper value. Weight snaps to 5 lb dumbbell steps. */
function clampStepValue(field, raw) {
  const n = parseFloat(raw);
  if (!isFinite(n)) return null;
  if (field === 'weight') return Math.min(200, Math.max(0, Math.round(n / 5) * 5));
  return Math.min(300, Math.max(0, Math.round(n))); /* reps / seconds */
}
/* One-time v13 migration: set every exercise rest to the recommended
   catalog default (90s compounds, 60s secondary/supersets, 45s isolation) once, superseding the v12 all-30s migration. The flag makes
   later manual Settings changes stick. */
function applyRestRecMigration(settings) {
  if (!settings || settings.restRecMigrated) return false;
  settings.rest = settings.rest || {};
  EXERCISES.forEach((e) => { settings.rest[e.id] = e.rest; });
  settings.restRecMigrated = true;
  settings.rest30Migrated = true;
  return true;
}
/* ---------- Update version logic (pure, testable) ---------- */
function versionNum(v) {
  const m = /(\d+)/.exec(String(v == null ? '' : v));
  return m ? parseInt(m[1], 10) : null;
}
function isNewerVersion(server, current) {
  const s = versionNum(server), c = versionNum(current);
  return s !== null && c !== null && s > c;
}
/* Loop guard: never auto-attempt the same target version twice in a session. */
function shouldAttemptUpdate(server, current, attempted) {
  return isNewerVersion(server, current) && attempted !== server;
}
/* ---------- Rolling schedule (pure, testable) ----------
   Cycle: Push,Pull,Push,Pull,Push,Pull,Rest repeating, driven by
   completed workouts, not the weekday. Missing a day does not advance
   the sequence: the missed workout is simply what's up next, and
   everything after it shifts a day later. State fields (additive):
     schedNext        'push' | 'pull' | 'rest' — the next slot due
     schedCycle       workouts completed in the current cycle (0-6)
     schedRestDate    date (yyyy-mm-dd) the pending rest day falls on
     schedLastRestDate most recent rest date (streak skips it)
     schedAdvancedDate last date the sequence advanced (once per day max)
*/
function schedAddDays(dateStr, n) {
  const p = String(dateStr).split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') +
    '-' + String(d.getUTCDate()).padStart(2, '0');
}
function schedMonday(dateStr) {
  const p = String(dateStr).split('-').map(Number);
  const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return schedAddDays(dateStr, -((dow + 6) % 7));
}
function oppositeKind(kind) { return kind === 'push' ? 'pull' : 'push'; }
/* Initial derivation from existing history (migration): next is the
   opposite of the last completed kind; cycle count is the distinct
   workout dates in the current Mon-Sun week, capped at 6. */
function deriveSchedule(sessions, today) {
  const list = (sessions || []).filter((s) => s && (s.kind === 'push' || s.kind === 'pull') && s.date);
  if (!list.length) return { schedNext: 'push', schedCycle: 0, schedRestDate: null,
    schedLastRestDate: null, schedAdvancedDate: null };
  const last = list[list.length - 1];
  const monday = schedMonday(today), sunday = schedAddDays(monday, 6);
  const dates = new Set(list.filter((s) => s.date >= monday && s.date <= sunday).map((s) => s.date));
  const cycle = Math.min(6, dates.size);
  if (cycle >= 6) {
    const restDate = schedAddDays(last.date, 1);
    return { schedNext: 'rest', schedCycle: 6, schedRestDate: restDate,
      schedLastRestDate: restDate, schedAdvancedDate: last.date };
  }
  return { schedNext: oppositeKind(last.kind), schedCycle: cycle, schedRestDate: null,
    schedLastRestDate: null, schedAdvancedDate: last.date };
}
/* If the pending rest day has passed, a new cycle starts at Push.
   Returns true if state changed. A missed workout day changes nothing. */
function normalizeSchedule(state, today) {
  if (state.schedNext === 'rest' && state.schedRestDate && state.schedRestDate < today) {
    state.schedLastRestDate = state.schedRestDate;
    state.schedNext = 'push'; state.schedCycle = 0; state.schedRestDate = null;
    return true;
  }
  return false;
}
/* Advance after a finished workout (>=1 set done; caller enforces).
   Any kind counts as filling a slot, even out of order: next becomes
   the opposite kind and the cycle count increments. Finishing Push on
   the rest day starts the new cycle at 1. Only one advance per
   calendar day, so a same-day add-on session never double-advances.
   Returns true if the sequence advanced. */
function advanceSchedule(state, kind, today) {
  normalizeSchedule(state, today);
  if (state.schedAdvancedDate === today) return false;
  if (state.schedNext === 'rest') state.schedCycle = 0; /* early start */
  state.schedCycle = Math.min(6, (state.schedCycle || 0) + 1);
  state.schedAdvancedDate = today;
  if (state.schedCycle >= 6) {
    state.schedNext = 'rest';
    state.schedRestDate = schedAddDays(today, 1);
    state.schedLastRestDate = state.schedRestDate;
  } else {
    state.schedNext = oppositeKind(kind);
    state.schedRestDate = null;
  }
  return true;
}
/* Next-7-days projection starting today, assuming one slot per day.
   If a workout was already done today, today shows that kind as done
   and the sequence continues tomorrow. */
function projectSchedule(state, sessions, today) {
  const doneToday = (sessions || []).filter((s) => s.date === today);
  let next = state.schedNext, cycle = state.schedCycle || 0;
  const out = [];
  for (let i = 0; i < 7; i++) {
    const date = schedAddDays(today, i);
    if (i === 0 && doneToday.length) {
      out.push({ date, kind: doneToday[doneToday.length - 1].kind, done: true, today: true });
      continue;
    }
    if (next === 'rest') {
      /* Rest slot: if its date is still ahead, today is the last workout
         day already handled above; otherwise rest lands on this day. */
      out.push({ date, kind: 'rest', done: false, today: i === 0 });
      next = 'push'; cycle = 0;
      continue;
    }
    out.push({ date, kind: next, done: false, today: i === 0 });
    cycle += 1;
    if (cycle >= 6) { next = 'rest'; } else { next = oppositeKind(next); }
  }
  return out;
}

/* ---------- Gamification (pure, derived from history) ----------
   XP, levels, achievements, boss fights and the ghost race are all
   computed deterministically from logged sessions — there is no separate
   ledger to desync, so editing/deleting history recomputes everything,
   and existing history earns retroactive XP/badges.
   XP: per done set 10 + work bonus (workScore/75, cap +15), +50 for a
   fully completed workout, +25 per PR set, +40 per move-up earned,
   +300 per boss kill. workScore = weight x reps, or reps x 15 for
   band/bodyweight work so fly/push-ups count too. */
const LEVEL_TITLES = ['Rookie', 'Gym Regular', 'Grinder', 'Plate Loader', 'Volume Goblin',
  'Pump Chaser', 'Ironclad', 'Swole Scholar', 'Apex Lifter', 'Titan of the Upper Body'];
function xpForLevel(level) { /* cumulative XP to reach this level */
  const n = Math.max(0, level - 1);
  return 250 * n + 75 * n * n;
}
function levelForXP(xp) {
  xp = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const floor = xpForLevel(level), ceil = xpForLevel(level + 1);
  return { level, title: LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1],
    xp, into: xp - floor, need: ceil - floor, nextAt: ceil,
    progress: ceil > floor ? (xp - floor) / (ceil - floor) : 0 };
}
function setWorkScore(ex, set) {
  const reps = set.reps || 0;
  return (set.weight || 0) > 0 ? (set.weight || 0) * reps : reps * 15;
}
function setXP(ex, set) {
  return 10 + Math.min(15, Math.floor(setWorkScore(ex, set) / 75));
}
function sessionSets(session) { /* flattened done sets in entry order */
  const out = [];
  (session.entries || []).forEach((en) => {
    const ex = EX[en.exId]; if (!ex) return;
    doneSets(en).forEach((set) => out.push({ ex, set }));
  });
  return out;
}
function sessionWorkScore(session) {
  return sessionSets(session).reduce((a, x) => a + setWorkScore(x.ex, x.set), 0);
}
function sortedSessions(sessions) {
  return (sessions || []).filter((s) => s && s.date && Array.isArray(s.entries))
    .slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1
      : (a.finishedAt || 0) - (b.finishedAt || 0));
}
/* Group sessions into rolling cycles: every 6 distinct workout dates is
   one cycle (the schedule advances once per day), matching the rolling
   Push/Pull x3 + Rest sequence. */
function cycleGroups(sessions) {
  const list = sortedSessions(sessions);
  const dates = [];
  list.forEach((s) => { if (dates.indexOf(s.date) < 0) dates.push(s.date); });
  const groups = [];
  dates.forEach((date, i) => {
    const idx = Math.floor(i / 6);
    if (!groups[idx]) groups[idx] = { index: idx, dates: [], sessions: [] };
    groups[idx].dates.push(date);
  });
  list.forEach((s) => {
    const idx = Math.floor(dates.indexOf(s.date) / 6);
    if (groups[idx]) groups[idx].sessions.push(s);
  });
  return groups;
}
const BOSS_TEMPLATES = [
  { id: 'volume', name: 'The Plateau', unit: 'lb·reps',
    desc: 'Total weighted volume this cycle',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s)
      .reduce((b, x) => b + (x.set.weight || 0) * (x.set.reps || 0), 0), 0),
    fallback: 24000 },
  { id: 'bigthree', name: 'Sir Skips-Legs', unit: 'lb·reps',
    desc: 'Bench + row volume this cycle (beat your best cycle)',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s)
      .filter((x) => x.ex.id === 'bench' || x.ex.id === 'row')
      .reduce((b, x) => b + (x.set.weight || 0) * (x.set.reps || 0), 0), 0),
    fallback: 8000, scale: 1.03 },
  { id: 'reps', name: 'The Rep Reaper', unit: 'reps',
    desc: 'Total reps logged this cycle',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s)
      .reduce((b, x) => b + (x.set.reps || 0), 0), 0),
    fallback: 1200 },
  { id: 'delts', name: 'The Shoulder Boulder', unit: 'delt reps',
    desc: 'Lateral raise + rear delt fly reps this cycle',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s)
      .filter((x) => x.ex.id === 'lateral' || x.ex.id === 'rearfly')
      .reduce((b, x) => b + (x.set.reps || 0), 0), 0),
    fallback: 280 },
  { id: 'arms', name: 'The Curl Bro', unit: 'curl reps',
    desc: 'Incline + hammer curl reps this cycle',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s)
      .filter((x) => x.ex.id === 'inclinecurl' || x.ex.id === 'hammer')
      .reduce((b, x) => b + (x.set.reps || 0), 0), 0),
    fallback: 190 },
  { id: 'sets', name: 'The Consistency Kraken', unit: 'sets',
    desc: 'Total sets completed this cycle',
    metric: (ss) => ss.reduce((a, s) => a + sessionSets(s).length, 0),
    fallback: 100 }
];
/* One boss per cycle, rotating templates. Target scales from the best
   prior cycle's metric (x template scale, default match it) so it stays a
   stretch; with no baseline it uses a sensible default. Baseline uses
   only prior cycles, so the target never moves mid-cycle. */
function bossForCycle(cycleIndex, priorSessions) {
  const t = BOSS_TEMPLATES[((cycleIndex % BOSS_TEMPLATES.length) + BOSS_TEMPLATES.length) %
    BOSS_TEMPLATES.length];
  let target = t.fallback;
  const prior = cycleGroups(priorSessions || []);
  if (prior.length) {
    const best = Math.max.apply(null, prior.map((g) => t.metric(g.sessions)));
    if (best > 0) target = Math.max(1, Math.round(best * (t.scale || 1.0)));
  }
  return { templateId: t.id, name: t.name, desc: t.desc, unit: t.unit,
    target, cycleIndex };
}
function bossDamage(boss, cycleSessions) {
  const t = BOSS_TEMPLATES.find((x) => x.id === boss.templateId) || BOSS_TEMPLATES[0];
  return t.metric(cycleSessions || []);
}
/* Longest run of workout days; a 2-day gap only continues the run when
   it lands right after a completed 6-workout cycle (the rest day). */
function maxStreak(sessions) {
  const dates = [];
  sortedSessions(sessions).forEach((s) => { if (dates.indexOf(s.date) < 0) dates.push(s.date); });
  let best = 0, run = 0, prev = null;
  dates.forEach((date) => {
    if (!prev) run = 1;
    else {
      const gap = Math.round((Date.parse(date + 'T12:00:00') -
        Date.parse(prev + 'T12:00:00')) / 86400000);
      if (gap === 1) run++;
      else if (gap === 2 && run % 6 === 0) run++;
      else run = 1;
    }
    best = Math.max(best, run); prev = date;
  });
  return best;
}
const ACHIEVEMENTS = [
  { id: 'first-workout', icon: '🌱', name: 'First Rep', desc: 'Log your first workout',
    test: (g) => g.workouts >= 1 },
  { id: 'first-cycle', icon: '🔁', name: 'Full Cycle', desc: 'Complete a 6-workout cycle',
    test: (g) => g.cyclesDone >= 1 },
  { id: 'workouts-10', icon: '🔟', name: 'Double Digits', desc: '10 workouts logged',
    test: (g) => g.workouts >= 10 },
  { id: 'workouts-25', icon: '🥉', name: 'Quarter Century', desc: '25 workouts logged',
    test: (g) => g.workouts >= 25 },
  { id: 'workouts-50', icon: '🥈', name: 'Half Hundred', desc: '50 workouts logged',
    test: (g) => g.workouts >= 50 },
  { id: 'workouts-100', icon: '🥇', name: 'Centurion', desc: '100 workouts logged',
    test: (g) => g.workouts >= 100 },
  { id: 'first-pr', icon: '⭐', name: 'PR Breaker', desc: 'Set your first personal record',
    test: (g) => g.prCount >= 1 },
  { id: 'pr-10', icon: '🌟', name: 'Record Machine', desc: 'Set 10 personal records',
    test: (g) => g.prCount >= 10 },
  { id: 'streak-7', icon: '🔥', name: 'On Fire', desc: '7-workout streak',
    test: (g) => g.maxStreak >= 7 },
  { id: 'streak-14', icon: '☄️', name: 'Meteor', desc: '14-workout streak',
    test: (g) => g.maxStreak >= 14 },
  { id: 'streak-30', icon: '🌋', name: 'Unstoppable', desc: '30-workout streak',
    test: (g) => g.maxStreak >= 30 },
  { id: 'volume-50k', icon: '🏋️', name: '50K Club', desc: '50,000 lb·reps total volume',
    test: (g) => g.totalVolume >= 50000 },
  { id: 'volume-250k', icon: '🚚', name: 'Quarter Million', desc: '250,000 lb·reps total volume',
    test: (g) => g.totalVolume >= 250000 },
  { id: 'volume-1m', icon: '🐘', name: 'Million Pound Club', desc: '1,000,000 lb·reps total volume',
    test: (g) => g.totalVolume >= 1000000 },
  { id: 'all-moveup', icon: '📈', name: 'Everything Up', desc: 'Move up in weight/band on every exercise slot',
    test: (g) => g.allMovedUp },
  { id: 'boss-1', icon: '⚔️', name: 'Boss Slayer', desc: 'Defeat your first cycle boss',
    test: (g) => g.bossKills >= 1 },
  { id: 'boss-5', icon: '👑', name: 'Boss Royalty', desc: 'Defeat 5 cycle bosses',
    test: (g) => g.bossKills >= 5 },
  { id: 'superset-100', icon: '⚡', name: 'Superset Machine', desc: '100 superset sets completed',
    test: (g) => g.supersetSets >= 100 },
  { id: 'abs-500', icon: '🧱', name: 'Shoulder Boulder', desc: '750 lateral + rear delt reps logged',
    test: (g) => g.deltReps >= 750 || g.absReps >= 500 },
  { id: 'pushup-500', icon: '💪', name: 'Push-Up Pro', desc: '500 push-up reps logged',
    test: (g) => g.pushupReps >= 500 }
];
/* Full derived game state from history. PR = a set beating every prior
   set of that exercise (weight for weighted lifts, reps for band/BW);
   the first session of an exercise sets the baseline, never a PR.
   Move-up = full prescribed sets at the top of the range in a session. */
function analyzeHistory(sessions) {
  const list = sortedSessions(sessions);
  const best = {}; /* exId -> {weight, reps} */
  const movedUp = new Set();
  let xp = 0, prCount = 0, totalVolume = 0, totalReps = 0,
    absReps = 0, deltReps = 0, pushupReps = 0, supersetSets = 0, setsDone = 0;
  list.forEach((session) => {
    let done = 0, total = 0;
    (session.entries || []).forEach((en) => {
      const ex = EX[en.exId]; if (!ex) return;
      total += (en.sets || []).length;
      const sets = doneSets(en);
      done += sets.length;
      if (allSetsAtTop(en, ex.repHigh, ex.sets)) {
        movedUp.add(ex.id); xp += 40;
      }
      sets.forEach((set) => {
        xp += setXP(ex, set);
        setsDone++;
        totalVolume += (set.weight || 0) * (set.reps || 0);
        totalReps += set.reps || 0;
        if (ex.id === 'weightedcrunch' || ex.id === 'reversecrunch' || ex.id === 'bandcrunch') absReps += set.reps || 0;
        if (ex.id === 'lateral' || ex.id === 'rearfly') deltReps += set.reps || 0;
        if (ex.id === 'pushup') pushupReps += set.reps || 0;
        if (ex.superset) supersetSets++;
        const b = best[ex.id];
        if (b) {
          const isPR = (ex.band || ex.bodyweight || ex.repsOnly || ex.core)
            ? (set.reps || 0) > b.reps
            : (set.weight || 0) > b.weight;
          if (isPR) { prCount++; xp += 25; }
        }
        if (!b) best[ex.id] = { weight: set.weight || 0, reps: set.reps || 0 };
        else {
          b.weight = Math.max(b.weight, set.weight || 0);
          b.reps = Math.max(b.reps, set.reps || 0);
        }
      });
    });
    if (total >= 10 && done >= total) xp += 50; /* full workout bonus */
  });
  const groups = cycleGroups(list);
  let bossKills = 0;
  const cycles = groups.map((g, i) => {
    const prior = groups.slice(0, i).reduce((a, x) => a.concat(x.sessions), []);
    const boss = bossForCycle(i, prior);
    const damage = bossDamage(boss, g.sessions);
    const killed = damage >= boss.target;
    if (killed) { bossKills++; xp += 300; }
    return { index: i, dates: g.dates, sessions: g.sessions, boss, damage, killed };
  });
  const slots = ['bench', 'chestfly', 'lateral', 'tricep', 'pushup',
    'row', 'pullover', 'onearmrow', 'rearfly', 'inclinecurl', 'hammer'];
  const allMovedUp = slots.every((id) => movedUp.has(id)) &&
    (movedUp.has('incline') || movedUp.has('overhead'));
  const stats = { xp, level: levelForXP(xp), workouts: list.length,
    cyclesDone: groups.filter((g) => g.dates.length >= 6).length,
    prCount, totalVolume, totalReps, absReps, deltReps, pushupReps, supersetSets,
    setsDone, maxStreak: maxStreak(list), bossKills, cycles,
    movedUp: Array.from(movedUp), allMovedUp };
  stats.achievements = ACHIEVEMENTS.map((a) => ({
    id: a.id, icon: a.icon, name: a.name, desc: a.desc, earned: !!a.test(stats) }));
  /* Current boss: the in-progress cycle, or the next cycle's boss if the
     last cycle is complete (6 dates) / no history yet. */
  const last = cycles[cycles.length - 1];
  if (!last) {
    const boss = bossForCycle(0, []);
    stats.currentBoss = { boss, damage: 0, killed: false, cycleIndex: 0 };
  } else if (last.dates.length >= 6) {
    const boss = bossForCycle(last.index + 1, list);
    stats.currentBoss = { boss, damage: 0, killed: false, cycleIndex: last.index + 1 };
  } else {
    stats.currentBoss = { boss: last.boss, damage: last.damage,
      killed: last.killed, cycleIndex: last.index };
  }
  return stats;
}
/* Ghost race: current done-set work score vs the ghost session's score
   through the same number of done sets (entry order). */
function ghostDelta(active, ghost) {
  if (!active || !ghost) return null;
  const noAbs = (x) => x.ex.id !== 'weightedcrunch' && x.ex.id !== 'reversecrunch' &&
    x.ex.id !== 'bandcrunch' && x.ex.id !== 'core';
  const cur = sessionSets(active).filter(noAbs);
  const ghostSets = sessionSets(ghost).filter(noAbs);
  const curScore = cur.reduce((a, x) => a + setWorkScore(x.ex, x.set), 0);
  const paceScore = ghostSets.slice(0, cur.length)
    .reduce((a, x) => a + setWorkScore(x.ex, x.set), 0);
  const ghostTotal = ghostSets.reduce((a, x) => a + setWorkScore(x.ex, x.set), 0);
  return { curScore, paceScore, ghostTotal, delta: curScore - paceScore,
    setsDone: cur.length, ghostSets: ghostSets.length, ghostDate: ghost.date };
}
function lastGhostFor(sessions, kind, today) {
  const list = sortedSessions(sessions)
    .filter((s) => s.kind === kind && s.date < today);
  return list.length ? list[list.length - 1] : null;
}
/* Live PR check for a set about to be celebrated: beats all history. */
function isLivePR(ex, set, sessions) {
  let seen = false, bestW = 0, bestR = 0;
  sortedSessions(sessions).forEach((s) => {
    (s.entries || []).forEach((en) => {
      if (en.exId !== ex.id) return;
      doneSets(en).forEach((x) => {
        seen = true;
        bestW = Math.max(bestW, x.weight || 0);
        bestR = Math.max(bestR, x.reps || 0);
      });
    });
  });
  if (!seen) return false;
  return (ex.band || ex.bodyweight || ex.repsOnly || ex.core)
    ? (set.reps || 0) > bestR : (set.weight || 0) > bestW;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EXERCISES, EX, BAND_LEVELS, PUSHUP_VARIATIONS, extendedTop,
    lastEntryFor, allSetsAtTop, effectiveTop, computePrefill, trendFor, exerciseStats,
    beatTarget, backupNudgeDue, clampStepValue, applyRestRecMigration, PUSH_ORDER, PULL_ORDER, versionNum, isNewerVersion, shouldAttemptUpdate,
    schedAddDays, deriveSchedule, normalizeSchedule, advanceSchedule, projectSchedule, oppositeKind,
    LEVEL_TITLES, xpForLevel, levelForXP, setWorkScore, setXP, sessionSets, sessionWorkScore,
    cycleGroups, BOSS_TEMPLATES, bossForCycle, bossDamage, maxStreak, ACHIEVEMENTS,
    analyzeHistory, ghostDelta, lastGhostFor, isLivePR };
}

/* ================= Browser app ================= */
if (typeof document !== 'undefined') {
const LS_KEY = 'ubw.v1';
const SCHEMA_VERSION = 1;

function defaultState() {
  const rest = {}, startWeights = {};
  EXERCISES.forEach((e) => { rest[e.id] = e.rest; startWeights[e.id] = e.startWeight; });
  return { schema: SCHEMA_VERSION, sessions: [], active: null, altNext: 'incline',
    schedNext: 'push', schedCycle: 0, schedRestDate: null, schedLastRestDate: null, schedAdvancedDate: null,
    choices: {}, notes: {},
    settings: { increment: 5, sound: true, vibrate: true, keepAwake: true, confetti: true,
      lastExportAt: null, backupSnoozedUntil: 0, chartMetric: 'volume', rest30Migrated: true, restRecMigrated: true, rest, startWeights,
      bandLevel: 'Medium', pushupVariation: PUSHUP_VARIATIONS[0] } };
}
function migrate(state) {
  /* Migration stub: future schema versions transform here. Never wipe logs. */
  if (!state || typeof state !== 'object') return defaultState();
  if (!state.schema) state.schema = SCHEMA_VERSION;
  const d = defaultState();
  state.sessions = (Array.isArray(state.sessions) ? state.sessions : [])
    .filter((x) => x && typeof x.date === 'string' && Array.isArray(x.entries))
    .map((x) => Object.assign({}, x, { entries: x.entries
      .filter((en) => en && typeof en.exId === 'string' && Array.isArray(en.sets)) }));
  if (state.active && (!Array.isArray(state.active.entries) ||
      !state.active.entries.every((en) => en && Array.isArray(en.sets)))) state.active = null;
  /* Resuming a started workout on a later day: it counts for today. */
  if (state.active && state.active.startedAt && state.active.date !== todayStr()) {
    state.active.date = todayStr();
  }
  state.choices = state.choices || {}; state.notes = state.notes || {};
  state.altNext = state.altNext === 'overhead' ? 'overhead' : 'incline';
  const hadRestRec = !!(state.settings && state.settings.restRecMigrated);
  state.settings = Object.assign({}, d.settings, state.settings || {});
  state.settings.rest = Object.assign({}, d.settings.rest, state.settings.rest || {});
  if (!hadRestRec) { state.settings.restRecMigrated = false; applyRestRecMigration(state.settings); }
  state.settings.startWeights = Object.assign({}, d.settings.startWeights, state.settings.startWeights || {});
  if (['volume', 'weight', 'reps'].indexOf(state.settings.chartMetric) < 0) state.settings.chartMetric = 'volume';
  state.settings.increment = Math.min(25, Math.max(1, +state.settings.increment || 5));
  if (['push', 'pull', 'rest'].indexOf(state.schedNext) < 0 ||
      typeof state.schedCycle !== 'number') {
    Object.assign(state, deriveSchedule(state.sessions, todayStr()));
  }
  normalizeSchedule(state, todayStr());
  return state;
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    return migrate(JSON.parse(raw));
  } catch (err) { return defaultState(); }
}
let state = loadState();
let currentTab = 'today';
let expandedHistory = null;
let openNotes = new Set();
let audioCtx = null;

function save() {
  try {
    /* An unstarted preview is view-only: never persist it, so leaving or
       closing the app without checking a set logs nothing. */
    const toSave = (state.active && !state.active.startedAt)
      ? Object.assign({}, state, { active: null }) : state;
    localStorage.setItem(LS_KEY, JSON.stringify(toSave));
  }
  catch (err) { toast('Storage full — export a backup in Settings.'); }
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}
function todayStr(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._h); toast._h = setTimeout(() => t.classList.add('hidden'), 3200);
}

/* ---------- Gamification UI: confetti, XP bar, boss, ghost ---------- */
function confettiEnabled() {
  if (state.settings.confetti === false) return false;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch (e) {}
  return true;
}
/* Lightweight canvas confetti — no library, self-removing, pointer-events
   none so it can never block a tap mid-workout. */
function confettiBurst(count) {
  if (!confettiEnabled()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const colors = ['#ffb020', '#34d399', '#60a5fa', '#f472b6', '#f4f7fb'];
  const parts = Array.from({ length: count || 90 }, () => ({
    x: Math.random() * canvas.width, y: -20 - Math.random() * canvas.height * 0.35,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
    vy: 2.2 + Math.random() * 3.2, vx: -1.4 + Math.random() * 2.8,
    rot: Math.random() * Math.PI, vr: -0.12 + Math.random() * 0.24,
    color: colors[Math.floor(Math.random() * colors.length)] }));
  const started = Date.now();
  (function frame() {
    const elapsed = Date.now() - started;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 2600);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (elapsed < 2600) requestAnimationFrame(frame);
    else canvas.remove();
  })();
}
function gameStats() { return analyzeHistory(state.sessions); }
function xpBarHTML(g) {
  const lv = g.level;
  return '<div class="xp-block"><div class="xp-head"><span class="xp-level">Lv ' + lv.level +
    ' · ' + esc(lv.title) + '</span><span class="xp-num">' + lv.xp.toLocaleString() + ' XP</span></div>' +
    '<div class="xp-track"><div class="xp-fill" style="width:' +
    Math.round(lv.progress * 100) + '%"></div></div>' +
    '<div class="xp-sub">' + lv.into.toLocaleString() + ' / ' + lv.need.toLocaleString() +
    ' XP to Lv ' + (lv.level + 1) + '</div></div>';
}
function bossCardHTML(g, compact) {
  const cb = g.currentBoss, boss = cb.boss;
  const pct = Math.min(100, Math.round((cb.damage / boss.target) * 100));
  const hpLeft = Math.max(0, boss.target - cb.damage);
  return '<section class="card boss-card' + (compact ? ' boss-compact' : '') + '">' +
    '<p class="eyebrow">⚔️ Cycle boss · cycle ' + (cb.cycleIndex + 1) + '</p>' +
    '<h2>' + esc(boss.name) + (cb.killed ? ' — DEFEATED 👑' : '') + '</h2>' +
    '<p class="muted small">' + esc(boss.desc) + '. Kill it for +300 XP.</p>' +
    '<div class="boss-track"><div class="boss-fill" style="width:' + pct + '%"></div></div>' +
    '<div class="boss-meta"><span>' + cb.damage.toLocaleString() + ' / ' +
    boss.target.toLocaleString() + ' ' + esc(boss.unit) + '</span><b>' +
    (cb.killed ? 'Boss down!' : hpLeft.toLocaleString() + ' HP left') + '</b></div></section>';
}
function streakFlameHTML(n) {
  if (!n) return '0';
  const size = Math.min(30, 17 + n); /* flame grows with the streak */
  return '<span class="streak-flame" style="font-size:' + size + 'px" aria-hidden="true">🔥</span>' + n;
}

/* ---------- Rolling schedule / consistency / streak ---------- */
function ensureSchedule() {
  if (['push', 'pull', 'rest'].indexOf(state.schedNext) < 0) {
    Object.assign(state, deriveSchedule(state.sessions, todayStr()));
  }
  if (normalizeSchedule(state, todayStr())) save();
}
/* Workouts completed in the current cycle, x/6. */
function consistency() {
  ensureSchedule();
  return Math.min(6, state.schedCycle || 0);
}
/* Consecutive calendar days with a workout, skipping the sequence's
   rest day. A missed workout day breaks the streak. */
function streak() {
  ensureSchedule();
  const doneDates = new Set(state.sessions.map((s) => s.date));
  let n = 0; let d = todayStr();
  if (!doneDates.has(d)) d = schedAddDays(d, -1);
  while (n <= 400) {
    if (d === state.schedRestDate || d === state.schedLastRestDate) { d = schedAddDays(d, -1); continue; }
    if (doneDates.has(d)) { n++; d = schedAddDays(d, -1); }
    else break;
  }
  return n;
}

/* ---------- Session building ---------- */
function orderFor(kind, altId) {
  const order = kind === 'push' ? PUSH_ORDER : PULL_ORDER;
  return order.map((id) => id === 'ALT' ? altId : id);
}
function buildSession(kind) {
  const altId = state.altNext;
  const entries = orderFor(kind, altId).map((id) => {
    const ex = EX[id];
    const pre = computePrefill(ex, state.sessions, state.settings, state.choices[id]);
    return { exId: id, note: state.notes[id] || '', prefill: pre,
      sets: Array.from({ length: ex.sets }, () => ({
        weight: pre.weight, reps: pre.repTarget, done: false,
        band: pre.band, variation: pre.variation, seconds: 0 })) };
  });
  return { id: 's' + Date.now(), kind, date: todayStr(), startedAt: null,
    finishedAt: null, altUsed: kind === 'push' ? altId : null, entries };
}
function viewWorkout(kind) {
  /* Opens a preview only: no timer, no wake lock, nothing persisted
     until the workout actually begins (Start button or first check). */
  if (state.active) { currentTab = 'today'; render(); return; }
  state.active = buildSession(kind);
  render();
  window.scrollTo(0, 0);
}
function beginWorkout() {
  const a = state.active;
  if (!a || a.startedAt) return;
  a.startedAt = Date.now();
  save(); syncWakeLock(); updateHeader();
}
function finishWorkout() {
  const a = state.active; if (!a) return;
  const anyDone = a.entries.some((en) => en.sets.some((s) => s.done));
  if (!anyDone) {
    if (!confirm('No sets checked off. Discard this workout?')) return;
    state.active = null; save(); stopTimer(); render(); return;
  }
  a.finishedAt = Date.now();
  a.entries.forEach((en) => { state.notes[en.exId] = en.note || ''; delete en.prefill; });
  const altEntry = a.entries.find((en) => en.exId === a.altUsed);
  if (a.kind === 'push' && a.altUsed && altEntry && altEntry.sets.some((x) => x.done)) {
    state.altNext = a.altUsed === 'incline' ? 'overhead' : 'incline';
  }
  const lastPush = a.entries.find((en) => en.exId === 'pushup');
  if (lastPush && lastPush.sets.some((x) => x.done)) {
    state.settings.pushupVariation = lastPush.sets.find((x) => x.done).variation;
  }
  ensureSchedule();
  advanceSchedule(state, a.kind, todayStr());
  const gameBefore = analyzeHistory(state.sessions);
  const ghost = lastGhostFor(state.sessions, a.kind, todayStr());
  const ghostResult = ghostDelta(a, ghost);
  state.sessions.push(a);
  state.active = null; save(); stopTimer();
  const gameAfter = analyzeHistory(state.sessions);
  const xpEarned = Math.max(0, gameAfter.xp - gameBefore.xp);
  const leveledUp = gameAfter.level.level > gameBefore.level.level;
  const unlocked = gameAfter.achievements.filter((x) => x.earned &&
    !gameBefore.achievements.find((y) => y.id === x.id && y.earned));
  const bossKilledNow = gameAfter.bossKills > gameBefore.bossKills;
  const mins = a.startedAt ? Math.max(1, Math.round((a.finishedAt - a.startedAt) / 60000)) : 1;
  const setsDone = a.entries.reduce((n, en) => n + en.sets.filter((s) => s.done).length, 0);
  const setsTotal = a.entries.reduce((n, en) => n + en.sets.length, 0);
  const partial = setsDone < setsTotal;
  let gameHtml = '<div class="xp-earned">+' + xpEarned.toLocaleString() + ' XP</div>' + xpBarHTML(gameAfter);
  if (leveledUp) gameHtml += '<p class="level-up">🎉 Level up! Lv ' + gameAfter.level.level +
    ' · ' + esc(gameAfter.level.title) + '</p>';
  if (bossKilledNow) gameHtml += '<p class="level-up">⚔️ Boss defeated! +300 XP</p>';
  unlocked.forEach((x) => {
    gameHtml += '<p class="unlock-line">' + x.icon + ' Achievement unlocked: <b>' +
      esc(x.name) + '</b> — ' + esc(x.desc) + '</p>';
  });
  if (ghostResult) {
    gameHtml += '<p class="muted small">👻 Ghost race vs ' + esc(ghostResult.ghostDate) + ': ' +
      (ghostResult.curScore >= ghostResult.ghostTotal
        ? 'you beat your ghost by ' + (ghostResult.curScore - ghostResult.ghostTotal).toLocaleString() + ' pts!'
        : (ghostResult.ghostTotal - ghostResult.curScore).toLocaleString() + ' pts behind your ghost this time.') + '</p>';
  }
  showModal('<h2>' + (a.kind === 'push' ? 'Push' : 'Pull') + (partial ? ' logged 💪' : ' complete 💪') + '</h2>' +
    '<p class="muted">' + (partial
      ? 'Partial workout saved — the sets you did count in full, and anything skipped just picks up where you left off next time.'
      : 'Nice work. Next ' + a.kind + ' session is already loaded with your targets.') + '</p>' +
    '<div class="stat-row"><div class="stat"><div class="num">' + mins + '</div><div class="lbl">MINUTES</div></div>' +
    '<div class="stat"><div class="num">' + setsDone + '<span class="muted" style="font-size:.55em"> / ' + setsTotal + '</span></div><div class="lbl">SETS DONE</div></div>' +
    '<div class="stat"><div class="num">' + consistency() + '/6</div><div class="lbl">THIS CYCLE</div></div></div>' +
    gameHtml +
    '<p style="margin-top:14px"><button class="big-cta" data-action="close-modal">Done</button></p>');
  render();
  if (leveledUp || bossKilledNow || unlocked.length) confettiBurst(leveledUp || bossKilledNow ? 130 : 80);
  if (unlocked.length) {
    setTimeout(() => toast('🏆 ' + unlocked.map((x) => x.name).join(' · ') + ' unlocked!'), 600);
  }
}

/* ---------- Rest timer (timestamp-based) ---------- */
let timer = null; // {endsAt,total,label,pausedRemaining}
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function beep() {
  if (!state.settings.sound) return;
  ensureAudio(); if (!audioCtx) return;
  [0, 0.22, 0.44].forEach((offset) => {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.frequency.value = 880; osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.35, audioCtx.currentTime + offset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + offset + 0.2);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + offset); osc.stop(audioCtx.currentTime + offset + 0.22);
  });
}
function startTimer(seconds, label) {
  if (!seconds || seconds <= 0) return;
  timer = { endsAt: Date.now() + seconds * 1000, total: seconds, label: label || '', pausedRemaining: null };
  try { localStorage.setItem('ubw.timer', JSON.stringify(timer)); } catch (e) {}
  document.getElementById('rest-timer').classList.remove('hidden');
  tickTimer();
}
function stopTimer() {
  timer = null;
  try { localStorage.removeItem('ubw.timer'); } catch (e) {}
  document.getElementById('rest-timer').classList.add('hidden');
}
function tickTimer() {
  if (!timer) return;
  const remaining = timer.pausedRemaining != null
    ? timer.pausedRemaining : (timer.endsAt - Date.now()) / 1000;
  document.getElementById('rest-clock').textContent = fmtClock(remaining);
  document.getElementById('rest-next').textContent = timer.label;
  document.getElementById('rest-pause').textContent = timer.pausedRemaining != null ? 'Resume' : 'Pause';
  const frac = Math.max(0, Math.min(1, remaining / timer.total));
  const ring = document.getElementById('rest-ring-fg');
  const circ = 2 * Math.PI * 33;
  ring.style.strokeDasharray = circ.toFixed(1);
  ring.style.strokeDashoffset = (circ * (1 - frac)).toFixed(1);
  if (remaining <= 0 && timer.pausedRemaining == null) {
    stopTimer(); beep();
    if (state.settings.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 300]);
    document.body.classList.remove('timer-done'); void document.body.offsetWidth;
    document.body.classList.add('timer-done');
    toast('Rest over — next set!');
  }
}
/* ---------- Screen wake lock during workouts ---------- */
let wakeLock = null;
let wakeLockPending = false;
async function acquireWakeLock() {
  if (!state.active || !state.active.startedAt || state.settings.keepAwake === false) return;
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  if (wakeLock || wakeLockPending) return;
  wakeLockPending = true;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch (err) { wakeLock = null; /* unsupported / denied: silent no-op */ }
  wakeLockPending = false;
}
function releaseWakeLock() {
  if (wakeLock) { const wl = wakeLock; wakeLock = null; wl.release().catch(() => {}); }
}
function syncWakeLock() {
  if (state.active && state.active.startedAt && state.settings.keepAwake !== false) acquireWakeLock();
  else releaseWakeLock();
}
document.addEventListener('visibilitychange', () => {
  /* iOS drops the lock when the app backgrounds; re-acquire on return. */
  if (document.visibilityState === 'visible') syncWakeLock();
});
function updateHeader() {
  const el = document.getElementById('elapsed');
  const wp = document.getElementById('workout-progress');
  if (state.active) {
    el.classList.remove('hidden');
    el.textContent = state.active.startedAt ? fmtClock((Date.now() - state.active.startedAt) / 1000) : '0:00';
    const total = state.active.entries.reduce((n, en) => n + en.sets.length, 0);
    const done = state.active.entries.reduce((n, en) => n + en.sets.filter((x) => x.done).length, 0);
    wp.classList.remove('hidden');
    document.getElementById('wp-label').textContent =
      (state.active.kind === 'push' ? 'Push' : 'Pull') + ' workout' +
      (state.active.startedAt ? '' : ' · preview');
    document.getElementById('wp-count').textContent = done + '/' + total + ' sets';
    document.getElementById('wp-fill').style.width = (total ? (done / total) * 100 : 0) + '%';
  } else { el.classList.add('hidden'); wp.classList.add('hidden'); }
}
setInterval(() => { tickTimer(); updateHeader(); }, 250);
document.addEventListener('visibilitychange', tickTimer);
(function restoreTimer() {
  try {
    const raw = localStorage.getItem('ubw.timer');
    if (!raw) return;
    const t = JSON.parse(raw);
    if (t && (t.pausedRemaining != null || t.endsAt > Date.now())) {
      timer = t;
      document.getElementById('rest-timer').classList.remove('hidden');
      tickTimer();
    }
  } catch (e) {}
})();
document.querySelectorAll('[data-timer]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!timer) return;
    const act = btn.getAttribute('data-timer');
    if (act === 'skip') stopTimer();
    else if (act === 'pause') {
      if (timer.pausedRemaining != null) {
        timer.endsAt = Date.now() + timer.pausedRemaining * 1000; timer.pausedRemaining = null;
      } else timer.pausedRemaining = Math.max(0, (timer.endsAt - Date.now()) / 1000);
      try { localStorage.setItem('ubw.timer', JSON.stringify(timer)); } catch (e) {}
      tickTimer();
    } else {
      const delta = act === 'plus' ? 15 : -15;
      if (timer.pausedRemaining != null) timer.pausedRemaining = Math.max(1, timer.pausedRemaining + delta);
      else timer.endsAt += delta * 1000;
      timer.total = Math.max(1, timer.total + delta);
      try { localStorage.setItem('ubw.timer', JSON.stringify(timer)); } catch (e) {}
      tickTimer();
    }
  });
});

/* ---------- Animated SVG demos (inline, no external GIFs) ----------
   Hand-drawn stick figures with articulated two-segment arms (shoulder +
   elbow). Angles are degrees from "arm hanging straight down", positive
   rotating toward the left of the screen. Each loop holds briefly at both
   ends (stretch / contraction) so the positions read at phone size. */
function demoSVG(kind) {
  const skin = '#f2f5f9', acc = '#ffb020', benchC = '#4da3ff', dim = '#66788f', far = '#8fa3ba';
  const KT = '0;0.14;0.5;0.64;1', DUR = '2.8s';
  const hold = (a, b) => a + ';' + a + ';' + b + ';' + b + ';' + a;
  const rotA = (cx, cy, a, b) => '<animateTransform attributeName="transform" type="rotate" values="' +
    hold(a + ' ' + cx + ' ' + cy, b + ' ' + cx + ' ' + cy) + '" keyTimes="' + KT +
    '" dur="' + DUR + '" repeatCount="indefinite"/>';
  const trA = (x1, y1, x2, y2) => '<animateTransform attributeName="transform" type="translate" values="' +
    hold(x1 + ' ' + y1, x2 + ' ' + y2) + '" keyTimes="' + KT +
    '" dur="' + DUR + '" repeatCount="indefinite"/>';
  const numA = (attr, a, b) => '<animate attributeName="' + attr + '" values="' + hold(a, b) +
    '" keyTimes="' + KT + '" dur="' + DUR + '" repeatCount="indefinite"/>';
  const seg = (x1, y1, x2, y2, c, w) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
    '" stroke="' + (c || skin) + '" stroke-width="' + (w || 7) + '" stroke-linecap="round"/>';
  const path = (d, c, w) => '<path d="' + d + '" fill="none" stroke="' + (c || dim) +
    '" stroke-width="' + (w || 7) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const head = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="10.5" fill="#141a23" stroke="' +
    skin + '" stroke-width="4.5"/>';
  const joint = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + (c || skin) + '"/>';
  const db = (x, y) => '<g><rect x="' + (x - 9) + '" y="' + (y - 2.5) + '" width="18" height="5" rx="2" fill="' + acc + '"/>' +
    '<rect x="' + (x - 15) + '" y="' + (y - 10) + '" width="6" height="20" rx="2.5" fill="' + acc + '"/>' +
    '<rect x="' + (x + 9) + '" y="' + (y - 10) + '" width="6" height="20" rx="2.5" fill="' + acc + '"/></g>';
  /* Two-segment arm: shoulder at (sx,sy), upper/forearm lengths ul/fl,
     shoulder angle sa->sb, elbow bend (relative) ea->eb. */
  const limb = (sx, sy, ul, fl, sa, sb, ea, eb, o) => {
    o = o || {};
    const c = o.far ? far : skin, w = o.far ? 6 : 7;
    return '<g>' + rotA(sx, sy, sa, sb) + seg(sx, sy, sx, sy + ul, c, w) +
      '<g>' + rotA(sx, sy + ul, ea, eb) + seg(sx, sy + ul, sx, sy + ul + fl, c, w) +
      (o.db ? db(sx, sy + ul + fl + 2) : '') + '</g></g>';
  };
  const floor = seg(14, 150, 208, 150, dim, 4);
  /* Bench pad from (x1,y1) to (x2,y2) with legs down to the floor. */
  const benchPad = (x1, y1, x2, y2) => seg(x1, y1, x2, y2, benchC, 9) +
    seg(x1 + 14, y1 + (y2 - y1) * 0.12 + 4, x1 + 14, 150, dim, 6) +
    seg(x2 - 14, y2 - (y2 - y1) * 0.12 + 4, x2 - 14, 150, dim, 6);
  /* Lying-on-flat-bench body shared by bench press / pullover. */
  const lying = () => floor + benchPad(34, 106, 168, 106) +
    path('M144 98 l26 16 l0 34', dim) + path('M138 100 l24 16 l2 32', far, 6) +
    seg(76, 97, 144, 98, skin, 9) + head(54, 95);
  let body = '';
  switch (kind) {
    case 'bench': /* side view: DBs lower to chest, press up over shoulders */
      body = lying() +
        limb(100, 99, 15, 25, 40, 172, 132, 6, { db: true, far: true }) +
        limb(92, 96, 15, 25, 40, 172, 132, 6, { db: true }) + joint(92, 96); break;
    case 'pullover': /* side view: arc from over chest to behind head */
      body = lying() +
        limb(88, 99, 26, 25, 176, 124, -10, -14, { far: true }) +
        limb(84, 96, 26, 25, 176, 124, -10, -14, { db: true }) + joint(84, 96); break;
    case 'incline': /* side view on a ~30° bench, head end raised (left) */
      body = floor + benchPad(46, 70, 156, 122) +
        path('M140 110 l28 14 l2 26', dim) + path('M134 114 l26 13 l3 23', far, 6) +
        seg(92, 84, 140, 110, skin, 9) + head(68, 68) +
        limb(108, 92, 17, 24, 48, 154, 116, 8, { db: true, far: true }) +
        limb(100, 88, 17, 24, 48, 154, 116, 8, { db: true }) + joint(100, 88); break;
    case 'overhead': /* front view, seated: DBs at ear height -> overhead */
      body = floor + benchPad(66, 124, 154, 124) +
        path('M104 116 l-24 10 l-2 24 M116 116 l24 10 l2 24', dim) +
        seg(110, 64, 110, 116, skin, 9) + head(110, 46) +
        limb(90, 68, 24, 23, 58, 168, 116, 8, { db: true }) +
        limb(130, 68, 24, 23, -58, -168, -116, -8, { db: true }) +
        joint(90, 68) + joint(130, 68); break;
    case 'chestfly': /* side view facing right; band anchored behind (left) */
      body = floor +
        seg(26, 34, 26, 150, dim, 7) + joint(26, 62, acc) +
        '<line x1="26" y1="62" x2="72" y2="70" stroke="' + acc + '" stroke-width="4" stroke-linecap="round">' +
          numA('x2', 78, 168) + numA('y2', 88, 66) + '</line>' +
        '<line x1="26" y1="62" x2="78" y2="76" stroke="' + acc + '" stroke-width="3" stroke-linecap="round" opacity="0.55">' +
          numA('x2', 86, 164) + numA('y2', 92, 74) + '</line>' +
        path('M122 108 l-18 42 M122 108 l22 26 l6 16', dim) +
        seg(122, 62, 122, 108, skin, 9) + head(124, 42) +
        limb(128, 68, 25, 25, 60, -82, 10, -6, { far: true }) +
        limb(120, 64, 25, 25, 60, -82, 10, -6, {}) + joint(120, 64); break;
    case 'lateral': /* front view: raise out to shoulder height */
      body = floor +
        path('M106 106 l-16 44 M114 106 l16 44', dim) +
        seg(110, 56, 110, 106, skin, 9) + head(110, 38) +
        limb(92, 60, 25, 24, 10, 84, 6, 8, { db: true }) +
        limb(128, 60, 25, 24, -10, -84, -6, -8, { db: true }) +
        joint(92, 60) + joint(128, 60); break;
    case 'tricep': /* side view facing left: forearm folds behind head, extends up */
      body = floor +
        path('M108 108 l-12 42 M112 108 l16 42', dim) +
        seg(110, 60, 110, 108, skin, 9) + head(104, 42) +
        limb(118, 66, 24, 23, 172, 172, 128, 4, { far: true }) +
        limb(110, 64, 24, 23, 172, 172, 128, 4, { db: true }) + joint(110, 62); break;
    case 'pushup': /* side view: straight body lowers, elbows bend back */
      body = floor +
        '<g>' + rotA(190, 146, 0, -4.5) +
          path('M150 112 l40 34', dim) +
          seg(70, 94, 150, 112, skin, 9) + head(54, 88) + '</g>' +
        '<g>' + trA(0, 0, -3, 11) +
          limb(70, 94, 24, 24, 2, 38, -4, -76, {}) + '</g>' +
        joint(66, 146, dim); break;
    case 'weightedcrunch': /* side view: shoulders curl up, DB held on chest */
      body = floor +
        path('M122 134 l26 -24 l14 36', dim) + path('M118 136 l24 -22 l13 32', far, 6) +
        '<g>' + rotA(122, 134, 0, 27) +
          seg(122, 134, 84, 128, skin, 9) + head(68, 124) +
          seg(88, 127, 96, 116, skin, 6) + db(98, 112) + '</g>'; break;
    case 'row': /* chest-supported on incline bench, prone, head end raised */
      body = floor + benchPad(50, 76, 158, 120) +
        path('M140 104 l28 18 l2 28', dim) + path('M134 108 l26 16 l3 26', far, 6) +
        seg(86, 70, 140, 104, skin, 9) + head(72, 60) +
        limb(94, 78, 25, 24, 4, -52, -4, -42, { db: true, far: true }) +
        limb(86, 73, 25, 24, 4, -52, -4, -42, { db: true }) + joint(86, 73); break;
    case 'onearmrow': /* knee + hand on flat bench, row DB to hip */
      body = floor + benchPad(44, 106, 168, 106) +
        path('M142 88 l28 34 l6 28', dim) +
        path('M142 88 l-22 16 l-26 2', far, 6) +
        seg(84, 72, 142, 88, skin, 9) + head(64, 62) +
        seg(88, 74, 98, 104, far, 6) +
        limb(94, 78, 25, 24, 2, -50, -4, -44, { db: true }) + joint(94, 78); break;
    case 'rearfly': /* front view, chest on incline bench: arms hang, open wide */
      body = floor +
        '<rect x="96" y="48" width="28" height="80" rx="9" fill="' + benchC + '"/>' +
        seg(82, 130, 138, 130, benchC, 8) + seg(92, 134, 92, 150, dim, 6) + seg(128, 134, 128, 150, dim, 6) +
        path('M102 112 l-20 38 M118 112 l20 38', dim) +
        seg(110, 58, 110, 112, skin, 9) + head(110, 40) +
        limb(92, 62, 25, 24, 8, 82, 6, 10, { db: true }) +
        limb(128, 62, 25, 24, -8, -82, -6, -10, { db: true }) +
        joint(92, 62) + joint(128, 62); break;
    case 'curl': /* incline bench ~50°, arms hang behind torso, curl up */
      body = floor + benchPad(62, 58, 150, 124) +
        path('M134 112 l30 14 l2 24', dim) + path('M128 116 l28 13 l3 21', far, 6) +
        seg(96, 74, 134, 112, skin, 9) + head(82, 58) +
        limb(106, 84, 24, 23, 30, 30, -8, 104, { db: true, far: true }) +
        limb(96, 78, 24, 23, 30, 30, -8, 104, { db: true }) + joint(96, 78); break;
    case 'hammer': /* standing side view facing right, neutral-grip curl */
      body = floor +
        path('M104 108 l-12 42 M110 108 l14 42', dim) +
        seg(107, 60, 107, 108, skin, 9) + head(107, 42) +
        limb(100, 64, 24, 23, -6, -6, -4, -128, { db: true, far: true }) +
        limb(112, 64, 24, 23, -6, -6, -4, -128, { db: true }) + joint(112, 64); break;
    case 'reversecrunch': /* side view: hips curl up, knees to chest */
      body = floor + head(48, 130) + seg(60, 134, 114, 136, skin, 9) +
        seg(68, 136, 96, 142, far, 6) +
        '<g>' + trA(0, 0, -10, -17) +
          '<g>' + rotA(114, 136, 0, 28) +
            seg(98, 136, 116, 136, skin, 9) +
            path('M114 136 l28 -28 l4 34', dim) +
            path('M110 138 l26 -26 l5 32', far, 6) + '</g></g>'; break;
    default: /* retired kinds / fallback: standing curl */
      body = floor + path('M104 108 l-12 42 M110 108 l14 42', dim) +
        seg(107, 60, 107, 108, skin, 9) + head(107, 42) +
        limb(112, 64, 24, 23, -6, -6, -4, -128, { db: true });
  }
  return '<svg viewBox="0 0 220 165" role="img" aria-label="Animated exercise demonstration">' + body + '</svg>';
}
function showDemo(exId) {
  const ex = EX[exId]; if (!ex) return;
  showModal('<h2>' + esc(ex.name) + '</h2><p class="muted">' + esc(ex.muscles) + '</p>' +
    '<div class="demo-stage">' + demoSVG(ex.demo) + '</div>' +
    '<ul class="cue-list">' + ex.cues.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
    '<p class="muted small">Target: ' + ex.sets + ' sets × ' +
    (ex.bodyweight ? 'max reps' : ex.repLow + '–' + ex.repHigh + ' reps') +
    (ex.startWeight ? ' · start ' + ex.startWeight + ' ' + ex.unit : '') + '</p>');
}
function showModal(html) {
  document.getElementById('modal-sheet').innerHTML =
    '<button class="modal-close" data-action="close-modal" aria-label="Close">✕</button>' + html;
  document.getElementById('modal').classList.remove('hidden');
}
function closeModal() { document.getElementById('modal').classList.add('hidden'); }

/* ---------- Rendering: Today / workout ---------- */
function render() {
  document.querySelectorAll('.tab').forEach((t) =>
    t.classList.toggle('active', t.getAttribute('data-tab') === currentTab));
  const view = document.getElementById('view');
  if (currentTab === 'today') view.innerHTML = state.active ? workoutHTML() : todayHTML();
  else if (currentTab === 'progress') view.innerHTML = progressHTML();
  else if (currentTab === 'history') view.innerHTML = historyHTML();
  else view.innerHTML = settingsHTML();
  updateHeader();
  syncWakeLock();
}
function todayHTML() {
  ensureSchedule();
  const today = todayStr();
  const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const proj = projectSchedule(state, state.sessions, today);
  const strip = proj.map((slot) => {
    const d = new Date(slot.date + 'T12:00:00');
    return '<div class="week-day' + (slot.today ? ' today' : '') + (slot.done ? ' done' : '') + '">' +
      '<div class="dow">' + dowNames[d.getDay()] + ' ' + d.getDate() + '</div><div class="kind">' +
      (slot.done ? '✓ ' + (slot.kind === 'push' ? 'Push' : 'Pull')
        : slot.kind === 'rest' ? 'Rest' : slot.kind === 'push' ? 'Push' : 'Pull') + '</div></div>';
  }).join('');
  const readyCount = EXERCISES.filter((ex) => (!ex.alt || ex.id === state.altNext) &&
    computePrefill(ex, state.sessions, state.settings, state.choices[ex.id]).ready).length;
  const planLine = (kind) => kind === 'push'
    ? 'Bench · ' + (state.altNext === 'incline' ? 'Incline press' : 'Overhead press') + ' · band chest fly · lateral/tricep superset · push-ups'
    : 'Rows · DB pullover · single-arm rows · rear delt/curl superset · hammer curls';
  const doneTodayList = state.sessions.filter((x) => x.date === today);
  let cta = '';
  if (doneTodayList.length) {
    const doneKind = doneTodayList[doneTodayList.length - 1].kind;
    const upNext = state.schedNext === 'rest' ? 'Rest day tomorrow 😴'
      : 'Up next tomorrow: ' + (state.schedNext === 'push' ? 'Push' : 'Pull') +
        ' · workout ' + ((state.schedCycle || 0) + 1) + ' of 6';
    cta = '<p class="eyebrow">Completed today · ' + consistency() + ' of 6 this cycle</p><h2>' +
      (doneKind === 'push' ? 'Push day' : 'Pull day') + ' ✓</h2>' +
      '<p class="plan-line">' + upNext + '. Miss a day and the schedule just shifts — nothing gets skipped.</p>' +
      '<button class="big-cta" data-action="view" data-kind="' + doneKind + '">View today\'s workout again</button>' +
      (state.schedNext !== 'rest'
        ? '<p style="margin-top:10px"><button class="secondary-cta" data-action="view" data-kind="' +
          state.schedNext + '">View ' + (state.schedNext === 'push' ? 'Push' : 'Pull') + ' instead</button></p>'
        : '');
  } else if (state.schedNext === 'rest') {
    cta = '<p class="eyebrow">Cycle complete · 6 of 6</p><h2>Rest day 😴</h2>' +
      '<p class="plan-line">Growth happens between sessions — eat, sleep, and Push starts the new cycle tomorrow. ' +
      'Feeling fresh? You can start Push early and the schedule shifts with you.</p>' +
      '<button class="big-cta" data-action="view" data-kind="push">View Push workout (start early)</button>' +
      '<p style="margin-top:10px"><button class="secondary-cta" data-action="view" data-kind="pull">View Pull instead</button></p>';
  } else {
    const kind = state.schedNext;
    cta = '<p class="eyebrow">Up next · workout ' + ((state.schedCycle || 0) + 1) + ' of 6, then rest</p><h2>' +
      (kind === 'push' ? 'Push day' : 'Pull day') + '</h2>' +
      '<p class="plan-line">' + planLine(kind) + '</p>' +
      '<button class="big-cta" data-action="view" data-kind="' + kind + '">View today\'s workout</button>' +
      '<p style="margin-top:10px"><button class="secondary-cta" data-action="view" data-kind="' +
      oppositeKind(kind) + '">View ' + (kind === 'push' ? 'Pull' : 'Push') + ' instead</button></p>';
  }
  const backupBanner = backupNudgeDue(state.settings, state.sessions)
    ? '<section class="card backup-banner"><p class="eyebrow">Backup</p>' +
      '<p><b>Your logs live only on this phone.</b> Export a backup so a lost phone or cleared Safari data can\'t erase your year.</p>' +
      '<div class="row"><button class="secondary-cta" data-action="export-json">Export backup</button>' +
      '<button class="text-btn" data-action="backup-dismiss">Later</button></div></section>'
    : '';
  const game = gameStats();
  return backupBanner + '<section class="card hero">' + cta + '<div class="week-strip">' + strip + '</div>' +
    '<div class="stat-row"><div class="stat"><div class="num">' + consistency() + '/6</div><div class="lbl">THIS CYCLE</div></div>' +
    '<div class="stat"><div class="num">' + streakFlameHTML(streak()) + '</div><div class="lbl">SESSION STREAK</div></div>' +
    '<div class="stat"><div class="num">' + readyCount + '</div><div class="lbl">READY TO MOVE UP</div></div></div>' +
    xpBarHTML(game) + '</section>' + bossCardHTML(game) +
    '<section class="card"><p class="eyebrow">Progressive overload</p><h2>How overload works here</h2>' +
    '<p class="muted">Hit the <b>top of the rep range on every set</b> and the app moves you up ' +
    state.settings.increment + ' lb next session, back to the bottom of the range. ' +
    'Just beat last time by a rep somewhere and you are progressing.</p></section>';
}
function lastLineHTML(ex, pre) {
  if (!pre.last) return '<div class="info-strip"><span>✦</span><span><b>Calibration session.</b> Pick a weight that leaves 2–3 reps in the tank.</span></div>';
  const trend = trendFor(ex, state.sessions);
  const trendHtml = trend === 'up' ? ' <span class="trend-up">▲ improving</span>'
    : trend === 'down' ? ' <span class="trend-flat">▼ down last time</span>' : ' <span class="trend-flat">● steady</span>';
  const desc = ex.band ? pre.last.band + ' band × ' + pre.last.reps.join('/')
    : ex.repsOnly ? '× ' + pre.last.reps.join('/')
    : ex.bodyweight ? pre.last.variation + ' × ' + pre.last.reps.join('/')
    : pre.last.weight + ' ' + ex.unit + ' × ' + pre.last.reps.join('/');
  return '<div class="info-strip"><span>↺</span><span>Last time: <b>' + esc(desc) + '</b></span>' + trendHtml + '</div>';
}
function workoutHTML() {
  const a = state.active;
  let html = '<div class="workout-head"><h2>' + (a.kind === 'push' ? 'Push' : 'Pull') + '</h2>' +
    '<div class="hint">' + (a.startedAt ? 'Check a set to start<br>your rest timer'
      : 'Just looking — timer starts<br>on your first checked set') + '</div></div>';
  if (!a.startedAt) {
    html += '<div class="preview-bar"><button class="text-btn" data-action="close-preview">← Back</button>' +
      '<span class="preview-note">Preview — nothing is logged yet</span>' +
      '<button class="secondary-cta preview-start" data-action="begin">Start workout</button></div>';
  }
  /* Ghost race + boss HP: one compact strip, updates on every check-off. */
  const game = gameStats();
  const ghost = lastGhostFor(state.sessions, a.kind, todayStr());
  const gd = ghostDelta(a, ghost);
  const cb = game.currentBoss;
  /* Active sets count toward boss damage live (not yet in history). */
  const liveBossDamage = cb.damage + bossDamage(cb.boss, [a]);
  const bossPct = Math.min(100, Math.round((liveBossDamage / cb.boss.target) * 100));
  html += '<section class="card game-strip">' +
    (gd ? '<div class="ghost-line">👻 Ghost (' + esc(gd.ghostDate) + '): <b class="' +
      (gd.delta >= 0 ? 'ghost-ahead' : 'ghost-behind') + '">' +
      (gd.delta >= 0 ? '+' : '−') + Math.abs(gd.delta).toLocaleString() + ' pts</b> ' +
      (gd.delta >= 0 ? 'ahead of pace' : 'behind pace') + ' · ' +
      gd.curScore.toLocaleString() + ' / ' + gd.ghostTotal.toLocaleString() + ' pts</div>'
      : '<div class="ghost-line">👻 No ghost yet — this session becomes the one to beat.</div>') +
    '<div class="boss-meta"><span>⚔️ ' + esc(cb.boss.name) + '</span><b>' +
    liveBossDamage.toLocaleString() + ' / ' + cb.boss.target.toLocaleString() + ' ' +
    esc(cb.boss.unit) + (liveBossDamage >= cb.boss.target ? ' · DEFEATED 👑' : '') + '</b></div>' +
    '<div class="boss-track"><div class="boss-fill" style="width:' + bossPct + '%"></div></div></section>';
  a.entries.forEach((en, ei) => {
    const ex = EX[en.exId];
    const pre = en.prefill || computePrefill(ex, state.sessions, state.settings, state.choices[ex.id]);
    const allDone = en.sets.length > 0 && en.sets.every((x) => x.done);
    html += '<section class="card exercise' + (allDone ? ' all-done' : '') + '" data-entry="' + ei + '">';
    if (ex.superset) html += '<div class="superset-tag">SUPERSET — no rest between a/b</div>';
    html += '<div class="ex-head"><div class="ex-chip">' + (allDone ? '✓' : (ei + 1)) + '</div>' +
      '<div class="ex-titles"><h3 class="ex-name">' + esc(ex.name) + '</h3>' +
      '<div class="ex-meta">' + ex.sets + ' sets × ' + (ex.bodyweight ? 'max' : ex.repLow + '–' + ex.repHigh) +
      ' reps · rest ' + (state.settings.rest[ex.id] != null ? state.settings.rest[ex.id] : ex.rest) + 's</div></div>' +
      '<button class="demo-btn" data-action="demo" data-ex="' + ex.id + '" aria-label="Show demo for ' + esc(ex.name) + '"><span class="play">▶</span>Demo</button></div>';
    if (pre.movedUp) html += '<div class="badge-row"><span class="badge badge-moveup">↑ MOVED UP</span></div>';
    else if (pre.ready && !pre.promptChoice) html += '<div class="badge-row"><span class="badge badge-ready">READY TO MOVE UP</span></div>';
    html += lastLineHTML(ex, pre);
    if (pre.suggestion) {
      html += '<div class="suggest"><p>' + esc(pre.suggestion) + '</p>';
      if (pre.promptChoice) {
        html += '<div class="row">' +
          '<button data-action="choice" data-ex="' + ex.id + '" data-mode="extend">Extend to ' + extendedTop(ex) + ' reps</button>' +
          '<button data-action="choice" data-ex="' + ex.id + '" data-mode="band">Add a band</button>' +
          '<button data-action="choice" data-ex="' + ex.id + '" data-mode="weight">Take +' + state.settings.increment + ' lb</button></div>';
      }
      html += '</div>';
    }
    if (ex.band) {
      html += '<div class="select-row"><select data-field="band" data-entry="' + ei + '" aria-label="Band level">' +
        BAND_LEVELS.map((b) => '<option' + (en.sets[0].band === b ? ' selected' : '') + '>' + b + '</option>').join('') +
        '</select></div>';
    }
    if (ex.bodyweight) {
      html += '<div class="select-row"><select data-field="variation" data-entry="' + ei + '" aria-label="Push-up variation">' +
        PUSHUP_VARIATIONS.map((v) => '<option' + (en.sets[0].variation === v ? ' selected' : '') + '>' + esc(v) + '</option>').join('') +
        '</select></div>';
    }
    if (ex.core) {
      html += '<div class="select-row"><select data-field="variation" data-entry="' + ei + '" aria-label="Core exercise">' +
        ['Band Crunch', 'Dead Bug'].map((v) => '<option' + (en.sets[0].variation === v ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></div>';
    }
    html += '<div class="set-cols"><span>Set</span><span>' +
      (ex.band ? 'Band' : ex.bodyweight ? 'Type' : ex.core ? 'Mode' : ex.repsOnly ? 'Load' : 'Weight') +
      '</span><span>Reps</span><span>Done</span></div>';
    const currentSet = en.sets.findIndex((x) => !x.done);
    en.sets.forEach((s, si) => { html += setRowHTML(ex, ei, si, s, si === currentSet, pre); });
    const noteOpen = !!(en.note && en.note.trim()) || openNotes.has(ei);
    html += '<div class="ex-actions"><button class="text-btn accent" data-action="add-set" data-entry="' + ei + '">+ Add set</button>' +
      (en.sets.length > 1 ? '<button class="text-btn" data-action="remove-set" data-entry="' + ei + '">− Remove</button>' : '') +
      (ex.alt ? '<button class="text-btn" data-action="swap-alt" data-entry="' + ei + '">⇄ ' + esc(EX[ex.alt].name) + '</button>' : '') +
      '<span class="spacer"></span>' +
      (noteOpen ? '' : '<button class="text-btn" data-action="toggle-note" data-entry="' + ei + '">+ Note</button>') +
      '</div>';
    if (noteOpen) {
      html += '<input class="note-input" data-field="note" data-entry="' + ei + '" placeholder="Note — grip, bench angle, how it felt…" value="' + esc(en.note || '') + '">';
    }
    html += '</section>';
  });
  if (a.startedAt) {
    html += '<button class="big-cta" data-action="finish">Finish workout</button>' +
      '<p style="margin-top:10px"><button class="secondary-cta danger" data-action="discard">Discard workout</button></p>';
  } else {
    html += '<button class="big-cta" data-action="begin">Start workout</button>' +
      '<p style="margin-top:10px"><button class="secondary-cta" data-action="close-preview">Close preview</button></p>';
  }
  return html;
}
function setRowHTML(ex, ei, si, s, isCurrent, pre) {
  const weightStepper = (ex.band || ex.bodyweight || ex.core || ex.repsOnly)
    ? '<div class="stepper solo"><div class="val"><b>' + (ex.band ? '🎗' : (ex.bodyweight || ex.repsOnly) ? 'BW' : '—') + '</b><span>' + esc(ex.unit) + '</span></div></div>'
    : '<div class="stepper"><button data-action="step" data-entry="' + ei + '" data-set="' + si + '" data-field="weight" data-delta="-5" aria-label="Less weight">−</button>' +
      '<button type="button" class="val" data-action="edit-value" data-entry="' + ei + '" data-set="' + si + '" data-field="weight" aria-label="Type weight"><b>' + s.weight + '</b><span>' + esc(ex.unit) + '</span></button>' +
      '<button data-action="step" data-entry="' + ei + '" data-set="' + si + '" data-field="weight" data-delta="5" aria-label="More weight">+</button></div>';
  const beat = beatTarget(ex, pre, si);
  const beatHtml = beat && !s.done
    ? '<div class="beat-hint' + (s.reps >= beat.target ? ' beat-met' : '') + '">' + esc(beat.text) + '</div>' : '';
  return '<div class="set-block' + (s.done ? ' done-block' : isCurrent ? ' current' : '') +
    '" data-set-block="' + si + '">' +
    '<div class="set-row">' +
    '<div class="set-num">' + (si + 1) + '</div>' + weightStepper +
    '<div class="stepper"><button data-action="step" data-entry="' + ei + '" data-set="' + si + '" data-field="reps" data-delta="-1" aria-label="Fewer reps">−</button>' +
    '<button type="button" class="val" data-action="edit-value" data-entry="' + ei + '" data-set="' + si + '" data-field="reps" aria-label="Type reps"><b>' + s.reps + '</b><span>REPS</span></button>' +
    '<button data-action="step" data-entry="' + ei + '" data-set="' + si + '" data-field="reps" data-delta="1" aria-label="More reps">+</button></div>' +
    '<button class="check-btn' + (s.done ? ' done' : '') + '" data-action="check" data-entry="' + ei + '" data-set="' + si +
    '" aria-label="' + (s.done ? 'Set done — tap to undo' : 'Mark set done') + '" aria-pressed="' + !!s.done + '">✓</button></div>' +
    beatHtml + '</div>';
}

/* ---------- Rendering: Progress / History / Settings ---------- */
function chartSVG(points, key, label, unit) {
  if (!points.length) return '<p class="muted small">No sessions logged yet.</p>';
  const vals = points.map((p) => p[key]);
  let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
  if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
  const padV = (hi - lo) * 0.15; hi += padV; lo = Math.max(0, lo - padV);
  const w = 320, h = 118, padL = 44, padR = 10, padT = 12, padB = 16;
  const x = (i) => points.length === 1 ? (padL + w - padR) / 2
    : padL + (i * (w - padL - padR)) / (points.length - 1);
  const y = (v) => h - padB - ((v - lo) / (hi - lo)) * (h - padT - padB);
  const line = points.map((p, i) => x(i).toFixed(1) + ',' + y(p[key]).toFixed(1)).join(' ');
  const dots = points.map((p, i) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p[key]).toFixed(1) +
    '" r="4" fill="#ffb020"><title>' + esc(p.date) + ': ' + p[key].toLocaleString() + ' ' + esc(unit) + '</title></circle>').join('');
  const fmt = (v) => Math.round(v).toLocaleString();
  const latest = vals[vals.length - 1];
  return '<div class="chart-wrap"><div class="chart-head"><span class="chart-label">' + label + '</span>' +
    '<span class="chart-latest">' + latest.toLocaleString() + ' ' + esc(unit) + '</span></div>' +
    '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + ' chart, latest ' +
    latest.toLocaleString() + ' ' + esc(unit) + '">' +
    '<line x1="' + padL + '" y1="' + y(hi - padV) + '" x2="' + (w - padR) + '" y2="' + y(hi - padV) + '" stroke="#26303f" stroke-dasharray="3 4"/>' +
    '<line x1="' + padL + '" y1="' + y(lo + padV) + '" x2="' + (w - padR) + '" y2="' + y(lo + padV) + '" stroke="#26303f" stroke-dasharray="3 4"/>' +
    '<text x="' + (padL - 6) + '" y="' + (y(hi - padV) + 4) + '" text-anchor="end" class="chart-axis">' + fmt(hi - padV) + '</text>' +
    '<text x="' + (padL - 6) + '" y="' + (y(lo + padV) + 4) + '" text-anchor="end" class="chart-axis">' + fmt(lo + padV) + '</text>' +
    '<polyline points="' + line + '" fill="none" stroke="#37d67a" stroke-width="3" stroke-linejoin="round"/>' + dots + '</svg>' +
    '<div class="chart-dates"><span>' + esc(points[0].date) + '</span><span>' + points.length +
    (points.length === 1 ? ' session' : ' sessions') + '</span><span>' + esc(points[points.length - 1].date) + '</span></div></div>';
}
const CHART_METRICS = [
  { id: 'volume', label: 'Volume', key: 'volume', chartLabel: 'VOLUME / SESSION', unit: 'lb·reps' },
  { id: 'weight', label: 'Weight', key: 'topW', chartLabel: 'TOP-SET WEIGHT', unit: 'lb' },
  { id: 'reps', label: 'Total reps', key: 'totalReps', chartLabel: 'TOTAL REPS / SESSION', unit: 'reps' }];
function progressHTML() {
  const game = gameStats();
  const earnedCount = game.achievements.filter((x) => x.earned).length;
  let html = '<section class="card hero"><p class="eyebrow">Your training</p><h2>Progress</h2>' +
    '<div class="stat-row"><div class="stat"><div class="num">' + state.sessions.length + '</div><div class="lbl">WORKOUTS</div></div>' +
    '<div class="stat"><div class="num">' + consistency() + '/6</div><div class="lbl">THIS CYCLE</div></div>' +
    '<div class="stat"><div class="num">' + streakFlameHTML(streak()) + '</div><div class="lbl">STREAK</div></div></div>' +
    xpBarHTML(game) + '</section>' + bossCardHTML(game) +
    '<section class="card"><p class="eyebrow">Trophy shelf · ' + earnedCount + ' / ' +
    game.achievements.length + '</p><h2>Achievements</h2><div class="trophy-grid">' +
    game.achievements.map((x) => '<div class="trophy' + (x.earned ? ' earned' : ' locked') + '">' +
      '<div class="trophy-icon">' + x.icon + '</div><div class="trophy-name">' + esc(x.name) +
      '</div><div class="trophy-desc">' + esc(x.desc) + '</div></div>').join('') +
    '</div></section><section class="card hero"><p class="eyebrow">Exercises</p><h2>By exercise</h2>' +
    '<div class="metric-toggle" role="group" aria-label="Chart metric">' +
    CHART_METRICS.map((m) => '<button data-action="chart-metric" data-metric="' + m.id + '"' +
      ((state.settings.chartMetric || 'volume') === m.id ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') +
      '>' + m.label + '</button>').join('') + '</div>' +
    '<p class="muted small metric-note">Volume = weight × reps summed over the session, so rep progress at the same weight shows up. Band / bodyweight always chart total reps.</p></section>';
  EXERCISES.forEach((ex) => {
    const st = exerciseStats(ex, state.sessions, state.settings, state.choices[ex.id]);
    html += '<section class="card progress-ex"><div class="ex-head"><div class="ex-titles"><h3 class="ex-name">' + esc(ex.name) + '</h3>' +
      '<div class="ex-meta">' + esc(ex.muscles) + '</div></div>' +
      '<button class="demo-btn" data-action="demo" data-ex="' + ex.id + '" aria-label="Show demo for ' + esc(ex.name) + '"><span class="play">▶</span>Demo</button></div>';
    if (st.ready) html += '<div class="badge-row"><span class="badge badge-ready">READY TO MOVE UP</span></div>';
    if (!st.count) { html += '<p class="muted">Not logged yet' + (ex.startWeight ? ' — start ' + ex.startWeight + ' ' + esc(ex.unit) : ex.band ? ' — start with a band that leaves 1–3 reps in the tank' : '') + '.</p></section>'; return; }
    html += '<div class="kv"><span>Top weight PR</span><b>' + (ex.band || ex.bodyweight || ex.core || ex.repsOnly ? '—' : st.prWeight + ' ' + esc(ex.unit)) + '</b></div>' +
      '<div class="kv"><span>Best set</span><b>' + st.prReps + ' reps</b></div>' +
      '<div class="kv"><span>Best session volume</span><b>' + st.bestVolume.toLocaleString() + ' lb·reps</b></div>' +
      '<div class="kv"><span>Sessions</span><b>' + st.count + '</b></div>' +
      '<div class="kv"><span>Next target</span><b>' + (ex.band ? st.prefill.band + ' band' : ex.repsOnly ? 'BW' : ex.bodyweight ? esc(st.prefill.variation) : st.prefill.weight + ' ' + esc(ex.unit)) +
      ' × ' + st.prefill.repTarget + '+ reps</b></div>' +
      chartSVG(st.points,
        (ex.band || ex.bodyweight || ex.core || ex.repsOnly) ? 'totalReps'
          : (CHART_METRICS.find((m) => m.id === (state.settings.chartMetric || 'volume')) || CHART_METRICS[0]).key,
        (ex.band || ex.bodyweight || ex.core || ex.repsOnly) ? 'TOTAL REPS / SESSION'
          : (CHART_METRICS.find((m) => m.id === (state.settings.chartMetric || 'volume')) || CHART_METRICS[0]).chartLabel,
        (ex.band || ex.bodyweight || ex.core || ex.repsOnly) ? 'reps'
          : (CHART_METRICS.find((m) => m.id === (state.settings.chartMetric || 'volume')) || CHART_METRICS[0]).unit) + '</section>';
  });
  return html;
}
function historyHTML() {
  if (!state.sessions.length) {
    return '<section class="card"><p class="eyebrow">Past sessions</p><h2>History</h2><p class="muted">No workouts logged yet. Your first session starts the streak.</p></section>';
  }
  let html = '<div class="workout-head"><h2>History</h2><div class="hint">Tap a session to<br>view or edit it</div></div>';
  state.sessions.slice().reverse().forEach((s) => {
    const setsDone = s.entries.reduce((n, en) => n + en.sets.filter((x) => x.done).length, 0);
    const mins = (s.finishedAt && s.startedAt) ? Math.max(1, Math.round((s.finishedAt - s.startedAt) / 60000)) : '—';
    html += '<section class="card history-item"><button class="history-head" data-action="toggle-history" data-id="' + s.id + '">' +
      '<span><b>' + (s.kind === 'push' ? 'Push' : 'Pull') + '</b> · ' + esc(s.date) +
      '<br><span class="muted small">' + setsDone + ' sets · ' + mins + ' min</span></span><span>' +
      (expandedHistory === s.id ? '▾' : '▸') + '</span></button>';
    if (expandedHistory === s.id) {
      s.entries.forEach((en, ei) => {
        const ex = EX[en.exId]; if (!ex) return;
        html += '<h3 class="ex-name" style="margin-top:14px">' + esc(ex.name) + '</h3>';
        en.sets.forEach((set, si) => {
          html += '<div class="edit-grid"><span class="muted">Set ' + (si + 1) + (set.done ? ' ✓' : '') + '</span>' +
            '<input type="number" inputmode="numeric" value="' + (set.weight || 0) + '" data-edit="weight" data-id="' + s.id + '" data-entry="' + ei + '" data-set="' + si + '" aria-label="Weight">' +
            '<input type="number" inputmode="numeric" value="' + (set.reps || 0) + '" data-edit="reps" data-id="' + s.id + '" data-entry="' + ei + '" data-set="' + si + '" aria-label="Reps">' +
            '<button data-action="delete-set" data-id="' + s.id + '" data-entry="' + ei + '" data-set="' + si + '" aria-label="Delete set">✕</button></div>';
        });
        if (en.note) html += '<p class="muted small">“' + esc(en.note) + '”</p>';
      });
      html += '<p style="margin-top:12px"><button class="secondary-cta danger" data-action="delete-session" data-id="' + s.id + '">Delete this workout</button></p>';
    }
    html += '</section>';
  });
  return html;
}
function settingsHTML() {
  const s = state.settings;
  let html = '<div class="workout-head"><h2>Settings</h2></div><section class="card"><p class="eyebrow">Workout</p><h2>Preferences</h2>' +
    '<div class="setting-row"><label>Weight increment (lb)</label>' +
    '<input type="number" id="set-increment" value="' + s.increment + '" min="1" step="1"></div>' +
    '<div class="setting-row"><label>Timer sound</label><button class="toggle' + (s.sound ? ' on' : '') + '" data-action="toggle" data-key="sound">' + (s.sound ? 'ON' : 'OFF') + '</button></div>' +
    '<div class="setting-row"><label>Keep screen awake in workout</label><button class="toggle' + (s.keepAwake !== false ? ' on' : '') + '" data-action="toggle" data-key="keepAwake">' + (s.keepAwake !== false ? 'ON' : 'OFF') + '</button></div>' +
    '<div class="setting-row"><label>Vibration</label><button class="toggle' + (s.vibrate ? ' on' : '') + '" data-action="toggle" data-key="vibrate">' + (s.vibrate ? 'ON' : 'OFF') + '</button></div>' +
    '<div class="setting-row"><label>Celebration confetti</label><button class="toggle' + (s.confetti !== false ? ' on' : '') + '" data-action="toggle" data-key="confetti">' + (s.confetti !== false ? 'ON' : 'OFF') + '</button></div></section>';
  html += '<section class="card"><p class="eyebrow">Timer</p><h2>Rest times</h2><p class="muted small">Seconds after each set (after the pair on supersets).</p>';
  EXERCISES.forEach((ex) => {
    html += '<div class="setting-row"><label>' + esc(ex.name) + '</label>' +
      '<input type="number" min="0" step="5" value="' + (s.rest[ex.id] != null ? s.rest[ex.id] : ex.rest) +
      '" data-rest="' + ex.id + '" aria-label="Rest seconds for ' + esc(ex.name) + '"></div>' +
      '<div class="preset-row">' + [30, 45, 60, 90, 120, 180].map((p) =>
        '<button data-action="rest-preset" data-ex="' + ex.id + '" data-sec="' + p + '"' +
        ((s.rest[ex.id] != null ? s.rest[ex.id] : ex.rest) === p ? ' class="sel"' : '') + '>' + p + 's</button>').join('') + '</div>';
  });
  html += '</section><section class="card"><p class="eyebrow">Calibration</p><h2>Starting weights</h2><p class="muted small">Used before your first logged session of each exercise.</p>';
  EXERCISES.filter((ex) => ex.startWeight > 0).forEach((ex) => {
    html += '<div class="setting-row"><label>' + esc(ex.name) + ' (' + esc(ex.unit) + ')</label>' +
      '<input type="number" min="0" step="5" value="' + s.startWeights[ex.id] + '" data-start="' + ex.id + '"></div>';
  });
  html += '</section><section class="card"><p class="eyebrow">Backup</p><h2>Your data</h2>' +
    '<div class="warn"><b>Logs live on this phone only.</b> Deleting the app or clearing Safari website data erases them. Export a backup regularly — monthly is plenty.</div>' +
    '<p class="muted small">' + (s.lastExportAt ? 'Last backup: ' + esc(new Date(s.lastExportAt).toLocaleDateString()) : 'No backup exported yet.') + '</p>' +
    '<p style="margin-top:12px"><button class="secondary-cta" data-action="export-json">Export backup (JSON)</button></p>' +
    '<p><button class="secondary-cta" data-action="export-csv">Export log (CSV)</button></p>' +
    '<p><button class="secondary-cta" data-action="import">Import backup (JSON)</button></p>' +
    '<input type="file" id="import-file" accept="application/json,.json" class="hidden">' +
    '<p><button class="secondary-cta danger" data-action="reset">Reset all data</button></p></section>' +
    '<section class="card"><p class="eyebrow">Home Screen</p><h2>Install</h2><p class="muted">In Safari: <b>Share → Add to Home Screen</b>. ' +
    'After that it launches full-screen from its own icon and works offline.</p>' +
    '<p class="muted small">Upper Body 2027 · ' + APP_VERSION + '</p>' +
    '<p><button class="secondary-cta" data-action="check-update">Check for update</button></p>' +
    '<p class="muted small" id="update-status" aria-live="polite"></p></section>';
  return html;
}

/* ---------- Export / import ---------- */
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}
function exportJSON() {
  download('upper-body-backup-' + todayStr() + '.json',
    JSON.stringify({ app: 'upper-body-2027', exportedAt: new Date().toISOString(), state }, null, 2),
    'application/json');
  state.settings.lastExportAt = Date.now();
  state.settings.backupSnoozedUntil = 0;
  save(); render();
  toast('Backup exported — keep it somewhere safe.');
}
function exportCSV() {
  const rows = [['date', 'workout', 'exercise', 'set', 'weight', 'unit', 'reps', 'band', 'variation', 'done']];
  state.sessions.forEach((s) => s.entries.forEach((en) => {
    const ex = EX[en.exId];
    en.sets.forEach((set, i) => rows.push([s.date, s.kind, ex ? ex.name : en.exId, i + 1,
      set.weight || 0, ex ? ex.unit : '', set.reps || 0,
      set.band || '', set.variation || '', set.done ? 'yes' : 'no']));
  }));
  const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  download('upper-body-log-' + todayStr() + '.csv', csv, 'text/csv');
}
function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const incoming = parsed.state || parsed;
      if (!incoming || !Array.isArray(incoming.sessions)) throw new Error('bad file');
      if (!confirm('Replace current data with this backup (' + incoming.sessions.length + ' workouts)?')) return;
      state = migrate(incoming); state.active = null; save(); render();
      toast('Backup restored ✓');
    } catch (err) { toast('That file is not a valid backup.'); }
  };
  reader.readAsText(file);
}

/* ---------- Events ---------- */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});
document.getElementById('tabbar').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]'); if (!btn) return;
  currentTab = btn.getAttribute('data-tab'); render(); window.scrollTo(0, 0);
});
document.getElementById('view').addEventListener('click', handleClick);
document.getElementById('modal').addEventListener('click', handleClick);
function scrollToNextSet(a, ei, si) {
  const ex = EX[a.entries[ei].exId];
  let target = null;
  if (ex.superset) { /* partner exercise, same round first */
    a.entries.forEach((en, i) => {
      if (!target && i !== ei && EX[en.exId].superset === ex.superset &&
          en.sets[si] && !en.sets[si].done) target = { ei: i, si };
    });
  }
  if (!target) {
    for (let i = ei; i < a.entries.length && !target; i++) {
      const from = i === ei ? si + 1 : 0;
      for (let j = from; j < a.entries[i].sets.length; j++) {
        if (!a.entries[i].sets[j].done) { target = { ei: i, si: j }; break; }
      }
    }
  }
  if (!target) { /* checked out of order: any remaining set */
    a.entries.forEach((en, i) => en.sets.forEach((set, j) => {
      if (!target && !set.done) target = { ei: i, si: j };
    }));
  }
  if (!target) return;
  requestAnimationFrame(() => setTimeout(() => {
    const card = document.querySelector('section.exercise[data-entry="' + target.ei + '"]');
    const block = card && card.querySelector('[data-set-block="' + target.si + '"]');
    if (!block) return;
    const header = document.getElementById('app-header');
    const topLimit = (header ? header.offsetHeight : 0) + 10;
    const timerEl = document.getElementById('rest-timer');
    const bottomLimit = window.innerHeight - 84 -
      (timerEl && !timerEl.classList.contains('hidden') ? timerEl.offsetHeight + 16 : 0);
    const rect = block.getBoundingClientRect();
    if (rect.top >= topLimit && rect.bottom <= bottomLimit) return; /* already visible: don't yank */
    const y = rect.top + window.scrollY - topLimit;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }, 60));
}
/* In-memory juice state (per app open; never persisted). */
const prCelebrated = new Set();
const supersetFirstAt = {}; /* superset id + round -> timestamp of first check */
let supersetCombo = 0;
function handleClick(e) {
  const btn = e.target.closest('[data-action]'); if (!btn) return;
  const act = btn.getAttribute('data-action');
  const a = state.active;
  if (act === 'close-modal') {
    closeModal();
    /* Deferred update applies once the finish summary is dismissed. */
    if (pendingUpdateVersion && !(state.active && state.active.startedAt)) silentVersionCheck(true);
  }
  else if (act === 'view') { viewWorkout(btn.getAttribute('data-kind')); }
  else if (act === 'begin') { ensureAudio(); beginWorkout(); render(); toast('Workout started — timer running.'); }
  else if (act === 'close-preview') {
    if (a && !a.startedAt) { state.active = null; render(); window.scrollTo(0, 0); }
  }
  else if (act === 'finish') finishWorkout();
  else if (act === 'discard') {
    if (confirm('Discard this workout and its logged sets?')) {
      state.active = null; save(); stopTimer(); render();
      if (pendingUpdateVersion) silentVersionCheck(true);
    }
  }
  else if (act === 'demo') showDemo(btn.getAttribute('data-ex'));
  else if (act === 'choice') {
    const exId = btn.getAttribute('data-ex'); const mode = btn.getAttribute('data-mode');
    const choiceEntry = a && a.entries.find((x) => x.exId === exId);
    state.choices[exId] = { mode, chosenAt: todayStr(),
      weight: choiceEntry && choiceEntry.prefill && choiceEntry.prefill.last
        ? choiceEntry.prefill.last.weight : null };
    if (a) {
      const en = a.entries.find((x) => x.exId === exId);
      if (en) en.prefill = computePrefill(EX[exId], state.sessions, state.settings, state.choices[exId]);
    }
    save(); render();
    toast(mode === 'extend' ? 'Rep target extended — build to ' + extendedTop(EX[exId]) + '.'
      : mode === 'band' ? 'Band added at the same weight.' : 'Taking the weight jump.');
  }
  else if (act === 'step' && a) {
    if (suppressStepClick) { suppressStepClick = false; return; }
    const en = a.entries[+btn.getAttribute('data-entry')];
    const set = en.sets[+btn.getAttribute('data-set')];
    const field = btn.getAttribute('data-field');
    const delta = +btn.getAttribute('data-delta');
    set[field] = clampStepValue(field, (set[field] || 0) + delta);
    save(); render();
  }
  else if (act === 'check' && a) {
    ensureAudio();
    const ei = +btn.getAttribute('data-entry'); const si = +btn.getAttribute('data-set');
    const en = a.entries[ei]; const ex = EX[en.exId]; const set = en.sets[si];
    set.done = !set.done;
    if (!set.done) stopTimer();
    if (set.done) beginWorkout(); /* first checked set starts timer + wake lock */
    save(); render();
    if (set.done) {
      let startRest = true; let label = 'Next: ' + ex.name + ' set ' + (si + 2);
      if (ex.superset) {
        const pair = a.entries.filter((x) => EX[x.exId].superset === ex.superset);
        const pairDone = pair.every((x) => x.sets[si] && x.sets[si].done);
        startRest = pairDone;
        label = 'Superset round ' + (si + 2) + ' next';
        if (!pairDone) label = '';
      }
      const isLastSet = si === en.sets.length - 1;
      if (startRest && !isLastSet) {
        startTimer(state.settings.rest[ex.id] != null ? state.settings.rest[ex.id] : ex.rest, label);
      } else if (startRest && isLastSet) {
        const next = a.entries[ei + 1];
        if (next) startTimer(state.settings.rest[ex.id] != null ? state.settings.rest[ex.id] : ex.rest,
          'Next: ' + EX[next.exId].name);
      }
      scrollToNextSet(a, ei, si);
      /* Juice: live PR confetti + superset combo, toast-only, never modal. */
      const prKey = ex.id + ':' + (set.weight || 0) + 'x' + (set.reps || 0);
      if (!prCelebrated.has(prKey) && isLivePR(ex, set, state.sessions)) {
        prCelebrated.add(prKey);
        confettiBurst(70);
        toast('⭐ PR! ' + ex.name + ' — ' +
          ((ex.band || ex.bodyweight || ex.repsOnly) ? set.reps + ' reps'
            : set.weight + ' ' + ex.unit + ' × ' + set.reps));
      } else if (ex.superset) {
        const pair = a.entries.filter((x) => EX[x.exId].superset === ex.superset);
        const pairDone = pair.every((x) => x.sets[si] && x.sets[si].done);
        const key = ex.superset + ':' + si;
        if (!pairDone) supersetFirstAt[key] = Date.now();
        else if (supersetFirstAt[key] && Date.now() - supersetFirstAt[key] < 180000) {
          supersetCombo++;
          toast('⚡ Superset combo ×' + supersetCombo + ' — back-to-back, no rest!');
          delete supersetFirstAt[key];
        }
      }
    }
  }
  else if (act === 'toggle-note' && a) {
    const ei = +btn.getAttribute('data-entry');
    openNotes.add(ei); render();
    const input = document.querySelector('.note-input[data-entry="' + ei + '"]');
    if (input) input.focus();
  }
  else if (act === 'add-set' && a) {
    const en = a.entries[+btn.getAttribute('data-entry')];
    const last = en.sets[en.sets.length - 1];
    en.sets.push(Object.assign({}, last, { done: false }));
    save(); render();
  }
  else if (act === 'remove-set' && a) {
    const en = a.entries[+btn.getAttribute('data-entry')];
    const lastSet = en.sets[en.sets.length - 1];
    if (en.sets.length > 1 && (!lastSet.done || confirm('Remove a checked-off set?'))) en.sets.pop();
    save(); render();
  }
  else if (act === 'swap-alt' && a) {
    const ei = +btn.getAttribute('data-entry');
    const cur = a.entries[ei];
    if (cur.sets.some((x) => x.done) &&
        !confirm('Swap exercise? Checked-off sets here will be discarded.')) return;
    const altId = EX[cur.exId].alt;
    const ex = EX[altId];
    const pre = computePrefill(ex, state.sessions, state.settings, state.choices[altId]);
    a.entries[ei] = { exId: altId, note: state.notes[altId] || '', prefill: pre,
      sets: Array.from({ length: ex.sets }, () => ({ weight: pre.weight, reps: pre.repTarget,
        done: false, band: pre.band, variation: pre.variation, seconds: 0 })) };
    a.altUsed = altId;
    save(); render();
  }
  else if (act === 'toggle-history') {
    const id = btn.getAttribute('data-id');
    expandedHistory = expandedHistory === id ? null : id; render();
  }
  else if (act === 'delete-set') {
    const s = state.sessions.find((x) => x.id === btn.getAttribute('data-id'));
    if (s && confirm('Delete this set from history?')) {
      s.entries[+btn.getAttribute('data-entry')].sets.splice(+btn.getAttribute('data-set'), 1);
      save(); render();
    }
  }
  else if (act === 'delete-session') {
    if (confirm('Delete this workout permanently?')) {
      const del = state.sessions.find((x) => x.id === btn.getAttribute('data-id'));
      state.sessions = state.sessions.filter((x) => x.id !== btn.getAttribute('data-id'));
      /* Roll the rolling schedule back if this was the session that
         advanced it and no other workout remains that day. */
      if (del && state.schedAdvancedDate === del.date &&
          !state.sessions.some((x) => x.date === del.date)) {
        state.schedCycle = Math.max(0, (state.schedCycle || 1) - 1);
        state.schedNext = del.kind; state.schedRestDate = null;
        const prev = sortedSessions(state.sessions);
        state.schedAdvancedDate = prev.length ? prev[prev.length - 1].date : null;
        if (del.kind === 'push' && del.altUsed) state.altNext = del.altUsed;
      }
      expandedHistory = null; save(); render(); toast('Workout deleted.');
    }
  }
  else if (act === 'toggle') {
    const key = btn.getAttribute('data-key');
    state.settings[key] = (key === 'keepAwake' || key === 'confetti')
      ? state.settings[key] === false : !state.settings[key];
    save(); render(); syncWakeLock();
  }
  else if (act === 'rest-preset') {
    state.settings.rest[btn.getAttribute('data-ex')] = +btn.getAttribute('data-sec');
    save(); render();
  }
  else if (act === 'edit-value' && a) {
    const en = a.entries[+btn.getAttribute('data-entry')];
    const set = en.sets[+btn.getAttribute('data-set')];
    const field = btn.getAttribute('data-field');
    const ex = EX[en.exId];
    const label = field === 'weight' ? 'Weight (' + ex.unit + ')' : 'Reps';
    const raw = prompt(label, String(set[field] || 0));
    if (raw != null) {
      const v = clampStepValue(field, raw);
      if (v != null) { set[field] = v; save(); render(); }
      else toast('Enter a number.');
    }
  }
  else if (act === 'backup-dismiss') {
    state.settings.backupSnoozedUntil = Date.now() + 14 * 86400000;
    save(); render();
  }
  else if (act === 'chart-metric') {
    state.settings.chartMetric = btn.getAttribute('data-metric'); save(); render();
  }
  else if (act === 'check-update') checkForUpdate(btn);
  else if (act === 'export-json') exportJSON();
  else if (act === 'export-csv') exportCSV();
  else if (act === 'import') document.getElementById('import-file').click();
  else if (act === 'reset') {
    if (confirm('Delete ALL workout data on this phone? Export a backup first if unsure.') &&
        confirm('Really sure? This cannot be undone.')) {
      state = defaultState(); save(); stopTimer(); render(); toast('All data reset.');
    }
  }
}
/* Long-press a stepper to repeat (accelerating). A normal tap still goes
   through the click handler; a fired long-press suppresses that click. */
let longPress = null;
let suppressStepClick = false;
document.getElementById('view').addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('[data-action="step"]');
  if (!btn || !state.active) return;
  const ei = +btn.getAttribute('data-entry'), si = +btn.getAttribute('data-set');
  const field = btn.getAttribute('data-field'), delta = +btn.getAttribute('data-delta');
  let repeats = 0;
  const apply = () => {
    if (!state.active) return;
    const set = state.active.entries[ei].sets[si];
    set[field] = clampStepValue(field, (set[field] || 0) + delta);
    const val = btn.parentElement.querySelector('.val b');
    if (val) val.textContent = set[field];
    save();
  };
  const tick = () => {
    repeats++;
    apply();
    longPress.timer = setTimeout(tick, Math.max(50, 150 - repeats * 12));
  };
  longPress = { timer: setTimeout(() => { suppressStepClick = true; tick(); }, 380) };
});
['pointerup', 'pointercancel'].forEach((ev) =>
  window.addEventListener(ev, () => {
    if (longPress) {
      clearTimeout(longPress.timer); longPress = null;
      if (suppressStepClick) {
        render();
        /* The click that follows pointerup consumes the suppress flag; if
           re-rendering detached the button so no click arrives, clear it
           shortly after so the next genuine tap is not swallowed. */
        setTimeout(() => { suppressStepClick = false; }, 400);
      }
    }
  }));
document.getElementById('view').addEventListener('contextmenu', (e) => {
  if (e.target.closest('.stepper')) e.preventDefault(); /* no iOS callout on long-press */
});
document.getElementById('view').addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'import-file' && el.files[0]) { importJSON(el.files[0]); return; }
  if (el.id === 'set-increment') {
    state.settings.increment = Math.min(25, Math.max(1, +el.value || 5)); save(); return;
  }
  if (el.hasAttribute('data-rest')) {
    state.settings.rest[el.getAttribute('data-rest')] = Math.max(0, +el.value || 0); save(); render(); return;
  }
  if (el.hasAttribute('data-start')) {
    state.settings.startWeights[el.getAttribute('data-start')] = Math.max(0, +el.value || 0); save(); return;
  }
  if (el.hasAttribute('data-edit')) {
    const s = state.sessions.find((x) => x.id === el.getAttribute('data-id'));
    if (s) {
      const set = s.entries[+el.getAttribute('data-entry')].sets[+el.getAttribute('data-set')];
      set[el.getAttribute('data-edit')] = Math.max(0, +el.value || 0);
      save(); toast('Saved ✓');
    }
    return;
  }
  if (el.hasAttribute('data-field') && state.active) {
    const en = state.active.entries[+el.getAttribute('data-entry')];
    const field = el.getAttribute('data-field');
    if (field === 'note') en.note = el.value;
    else en.sets.forEach((set) => { set[field] = el.value; });
    save();
  }
});
document.getElementById('view').addEventListener('input', (e) => {
  const el = e.target;
  if (el.hasAttribute('data-field') && el.getAttribute('data-field') === 'note' && state.active) {
    state.active.entries[+el.getAttribute('data-entry')].note = el.value;
    save();
  }
});

/* ---------- App updates (self-healing) ----------
   iOS may serve an HTTP-cached sw.js (GitHub Pages sends max-age=600) and
   ignore updateViaCache:'none', so reg.update() can report "nothing new"
   while a newer deploy is live. Ground truth is version.json, fetched
   no-store with a cache-busting query (sw.js bypasses it entirely).
   If the server is newer but no new worker materializes, self-heal:
   unregister the worker, delete all caches, prime the HTTP cache with
   fresh files, and reload cache-busted. localStorage (ubw.v1) is never
   touched, so logs/settings survive. */
let swRegistration = null;
let lastVersionCheckAt = 0;
let pendingUpdateVersion = null;
let updateToastShownFor = null;

async function fetchServerVersion() {
  const res = await fetch('version.json?ts=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) throw new Error('version check HTTP ' + res.status);
  const data = await res.json();
  if (!data || !data.version) throw new Error('bad version.json');
  return String(data.version);
}
async function getSwRegistration() {
  if (swRegistration) return swRegistration;
  if (!('serviceWorker' in navigator)) return null;
  swRegistration = await navigator.serviceWorker.getRegistration() ||
    await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  return swRegistration;
}
function markUpdateAttempt(version) {
  try { sessionStorage.setItem('ubw.updateAttempt', version); } catch (e) { /* private mode */ }
}
function attemptedUpdateVersion() {
  try { return sessionStorage.getItem('ubw.updateAttempt'); } catch (e) { return null; }
}
/* Give the normal service-worker update path a brief chance. Returns true
   if a waiting/installing worker showed up (and was told to activate). */
async function tryServiceWorkerUpdate(timeoutMs) {
  let reg = null;
  try { reg = await getSwRegistration(); } catch (e) { return false; }
  if (!reg) return false;
  reg.update().catch(() => {});
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const worker = reg.waiting || reg.installing;
    if (worker) {
      if (reg.waiting || worker.state === 'installed' || worker.state === 'activating') {
        worker.postMessage({ type: 'SKIP_WAITING' });
        return true;
      }
      if (worker.state === 'activated') return true;
      if (worker.state === 'redundant') return false;
      /* still installing: keep polling until the deadline */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  const worker = reg.waiting || reg.installing;
  if (worker) { worker.postMessage({ type: 'SKIP_WAITING' }); return true; }
  return false;
}
async function selfHealUpdate(targetVersion) {
  markUpdateAttempt(targetVersion);
  try {
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (e) { /* cache API unavailable: reload still helps */ }
  /* Prime the HTTP cache with fresh copies so the reload cannot resurrect
     stale app.js/styles.css from GitHub Pages' max-age=600. */
  try {
    await Promise.all(['index.html', 'app.js', 'styles.css', 'sw.js'].map((u) =>
      fetch(u, { cache: 'reload' }).catch(() => null)));
  } catch (e) { /* offline: reload will fall back to whatever loads */ }
  try {
    const reg = await getSwRegistration().catch(() => null);
    if (reg) await reg.unregister();
  } catch (e) { /* already gone */ }
  swRegistration = null;
  const url = new URL(window.location.href);
  url.searchParams.set('ubw-update', targetVersion);
  url.searchParams.set('ts', String(Date.now()));
  window.location.replace(url.toString());
}
async function applyUpdate(serverVersion, say) {
  markUpdateAttempt(serverVersion);
  if (say) say('Update found (' + serverVersion + ') — installing…');
  const viaWorker = await tryServiceWorkerUpdate(3000);
  if (viaWorker) {
    /* controllerchange normally reloads; this is the fallback. */
    setTimeout(() => window.location.reload(), 1500);
    return;
  }
  if (say) say('Update found (' + serverVersion + ') — refreshing app files…');
  await selfHealUpdate(serverVersion);
}
async function checkForUpdate(btn) {
  const status = document.getElementById('update-status');
  const say = (msg) => { if (status) status.textContent = msg; };
  if (btn) btn.disabled = true;
  say('Checking for updates…');
  let serverVersion;
  try {
    serverVersion = await fetchServerVersion();
  } catch (err) {
    say('Could not check for updates — are you online? (Still on ' + APP_VERSION + '.)');
    if (btn) btn.disabled = false;
    return;
  }
  if (!isNewerVersion(serverVersion, APP_VERSION)) {
    say(serverVersion === APP_VERSION
      ? 'You are on the latest version (' + APP_VERSION + ').'
      : 'You are on ' + APP_VERSION + '; the server reports ' + serverVersion + '.');
    if (btn) btn.disabled = false;
    return;
  }
  /* Manual check is explicit user intent: bypass the loop guard. */
  await applyUpdate(serverVersion, say);
}
/* Silent check on load/foreground, throttled to once per 5 minutes.
   Never reloads mid-workout; defers with a toast instead. */
async function silentVersionCheck(force) {
  const now = Date.now();
  if (!force && now - lastVersionCheckAt < 5 * 60 * 1000) return;
  lastVersionCheckAt = now;
  let serverVersion;
  try { serverVersion = await fetchServerVersion(); } catch (e) { return; }
  if (!isNewerVersion(serverVersion, APP_VERSION)) { pendingUpdateVersion = null; return; }
  if (state.active && state.active.startedAt) {
    pendingUpdateVersion = serverVersion;
    if (updateToastShownFor !== serverVersion) {
      updateToastShownFor = serverVersion;
      toast('Update ready (' + serverVersion + ') — will apply after your workout.');
    }
    return;
  }
  if (!shouldAttemptUpdate(serverVersion, APP_VERSION, attemptedUpdateVersion())) return;
  await applyUpdate(serverVersion, null);
}

/* ---------- Init ---------- */
render();
if ('serviceWorker' in navigator) {
  /* GitHub Pages caches sw.js for up to 10 min, so check for updates
     proactively on load and whenever the app comes back to the foreground.
     When a new worker takes control, reload once so the fresh files show
     immediately instead of on some later reopen. */
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return; /* first install: no reload */
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    /* updateViaCache 'none' asks update checks to bypass the HTTP cache;
       the version.json silent check is the self-healing backstop for
       browsers (iOS) that ignore it. */
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      swRegistration = reg;
      reg.update().catch(() => {});
      silentVersionCheck();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          reg.update().catch(() => {});
          silentVersionCheck();
        }
      });
    }).catch(() => { silentVersionCheck(); });
  });
} else {
  window.addEventListener('load', () => silentVersionCheck());
}
}
