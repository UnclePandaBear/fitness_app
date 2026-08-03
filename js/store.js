/* State, persistence and every derived statistic.

   Weight is stored canonically in KILOGRAMS everywhere in state. The unit
   preference is display-only and lives per profile, so M can work in lbs
   while N works in kg without either of them converting anything by hand. */

const STORAGE_KEY = "mn-fitness-v1";
const KG_PER_LB = 0.45359237;              // exact, by definition
const LB_PER_KG = 1 / KG_PER_LB;           // derived so conversions round-trip cleanly

/* ------------------------------------------------------------ date helpers
   All dates are local-time "YYYY-MM-DD" strings. Weeks are keyed by the
   Monday that starts them, which sidesteps ISO week-number edge cases. */

function todayISO() {
  const d = new Date();
  return isoOf(d);
}

function isoOf(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseISO(s) {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

function daysBetween(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 86400000);
}

/* Monday that starts the week containing `iso`. */
function weekKey(iso) {
  const d = parseISO(iso);
  const dow = (d.getDay() + 6) % 7;      // Mon = 0 … Sun = 6
  d.setDate(d.getDate() - dow);
  return isoOf(d);
}

function monthKey(iso) {
  return String(iso).slice(0, 7);
}

function formatDate(iso, opts) {
  return parseISO(iso).toLocaleDateString(undefined,
    opts || { month: "short", day: "numeric", year: "numeric" });
}

function formatDateShort(iso) {
  return parseISO(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/* ------------------------------------------------------------------ units */

function kgToUnit(kg, unit) {
  return unit === "lbs" ? kg * LB_PER_KG : kg;
}

function unitToKg(v, unit) {
  return unit === "lbs" ? v * KG_PER_LB : v;
}

function fmtWeight(kg, unit, decimals) {
  if (kg == null || Number.isNaN(kg)) return "—";
  const d = decimals == null ? 1 : decimals;
  return `${kgToUnit(kg, unit).toFixed(d)} ${unit}`;
}

function fmtDelta(kg, unit) {
  if (kg == null || Number.isNaN(kg)) return "—";
  const v = kgToUnit(kg, unit);
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${Math.abs(v).toFixed(1)} ${unit}`;
}

/* ------------------------------------------------------------------ state */

function now() { return Date.now(); }

function blankProfile(name) {
  return {
    name,
    unit: "lbs",
    heightCm: null,
    goalKg: null,
    startKgOverride: null,   // if unset, the first weigh-in is the start
    weeklyTarget: 3,
    settingsUpdatedAt: 0,    // last-write-wins clock for the scalar fields above
    weights: [],             // { id, date, kg, note, updatedAt }
    workouts: [],            // { id, date, routineId, title, minutes, intensity, note, updatedAt }
    claimed: {},             // treatId -> { at, claimed, updatedAt }
    deletedWeights: {},      // id -> deletion timestamp (tombstone)
    deletedWorkouts: {}
  };
}

function defaultState() {
  return {
    version: 2,
    active: "M",
    profiles: { M: blankProfile("M"), N: blankProfile("N") },
    sharedClaimed: {},
    customTreats: [],
    settings: { theme: "auto" }
  };
}

let STATE = defaultState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { STATE = defaultState(); return STATE; }
    const parsed = JSON.parse(raw);
    STATE = migrate(parsed);
  } catch (err) {
    console.warn("Could not read saved data, starting fresh.", err);
    STATE = defaultState();
  }
  return STATE;
}

/* Claims were once just `treatId -> "YYYY-MM-DD"`. Sync needs an unclaim to
   be able to travel between devices, so they are now objects carrying their
   own clock and a claimed flag (a soft delete). */
function normaliseClaims(bag) {
  const out = {};
  for (const [id, v] of Object.entries(bag || {})) {
    if (typeof v === "string") out[id] = { at: v, claimed: true, updatedAt: 0 };
    else if (v && typeof v === "object") {
      out[id] = { at: v.at || null, claimed: v.claimed !== false, updatedAt: Number(v.updatedAt) || 0 };
    }
  }
  return out;
}

function cleanStamps(bag) {
  const out = {};
  for (const [id, ts] of Object.entries(bag || {})) {
    const n = Number(ts);
    if (Number.isFinite(n)) out[id] = n;
  }
  return out;
}

/* Fills in anything an older or hand-edited payload is missing, so a partial
   import can never leave the app in a half-built state. */
function migrate(raw) {
  const base = defaultState();
  const s = Object.assign(base, raw || {});
  s.profiles = s.profiles || {};
  for (const key of ["M", "N"]) {
    s.profiles[key] = Object.assign(blankProfile(key), s.profiles[key] || {});
    const p = s.profiles[key];
    p.weights = (Array.isArray(p.weights) ? p.weights : []).filter(e => e && e.id);
    p.workouts = (Array.isArray(p.workouts) ? p.workouts : []).filter(e => e && e.id);
    /* Entries written before sync existed have no clock. Leaving it at 0 is
       correct: any later edit on any device beats them. */
    for (const e of p.weights)  if (!Number.isFinite(e.updatedAt)) e.updatedAt = 0;
    for (const e of p.workouts) if (!Number.isFinite(e.updatedAt)) e.updatedAt = 0;
    p.claimed = normaliseClaims(p.claimed);
    p.deletedWeights = cleanStamps(p.deletedWeights);
    p.deletedWorkouts = cleanStamps(p.deletedWorkouts);
    if (!Number.isFinite(p.settingsUpdatedAt)) p.settingsUpdatedAt = 0;
    if (p.unit !== "kg" && p.unit !== "lbs") p.unit = "lbs";
    if (!Number.isFinite(p.weeklyTarget)) p.weeklyTarget = 3;
  }
  s.sharedClaimed = normaliseClaims(s.sharedClaimed);
  s.customTreats = (Array.isArray(s.customTreats) ? s.customTreats : [])
    .filter(t => t && t.id)
    .map(t => Object.assign({ updatedAt: 0, deleted: false }, t));
  s.settings = Object.assign({ theme: "auto" }, s.settings || {});
  if (s.active !== "M" && s.active !== "N") s.active = "M";
  s.version = 2;
  return s;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
  } catch (err) {
    console.error("Could not save.", err);
    toast("⚠️", "Could not save your data",
          "Storage is full or blocked — in a private window nothing persists");
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function activeProfile() { return STATE.profiles[STATE.active]; }
function otherKey() { return STATE.active === "M" ? "N" : "M"; }

/* Weigh-ins sorted oldest first. */
function sortedWeights(p) {
  return [...p.weights].sort((a, b) => a.date.localeCompare(b.date));
}

function sortedWorkouts(p) {
  return [...p.workouts].sort((a, b) => b.date.localeCompare(a.date));
}

/* ------------------------------------------------------------------ stats */

function countsByKey(items, keyFn) {
  const map = new Map();
  for (const it of items) {
    const k = keyFn(it.date);
    map.set(k, (map.get(k) || 0) + 1);
  }
  return map;
}

/* Longest run of consecutive weeks (by Monday key) where `meets(count)` holds,
   scanning every week from the first entry through the current week. */
function weekRuns(weekCounts, target, firstDate) {
  if (!firstDate) return { best: 0, current: 0 };
  const start = weekKey(firstDate);
  const nowWeek = weekKey(todayISO());
  const weeks = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= nowWeek && guard++ < 5000) {
    weeks.push(cursor);
    cursor = addDays(cursor, 7);
  }

  let best = 0, run = 0;
  for (const w of weeks) {
    if ((weekCounts.get(w) || 0) >= target) { run++; best = Math.max(best, run); }
    else run = 0;
  }

  /* Current streak counts back from this week. An in-progress week that has
     not yet hit target is skipped rather than treated as a break — you have
     not failed a week that is not over yet. */
  let current = 0;
  let i = weeks.length - 1;
  if (i >= 0 && (weekCounts.get(weeks[i]) || 0) < target) i--;
  for (; i >= 0; i--) {
    if ((weekCounts.get(weeks[i]) || 0) >= target) current++;
    else break;
  }
  return { best, current };
}

/* Consecutive-day streak over a set of dates. Current streak allows one day
   of grace so a not-yet-weighed-in today does not read as a broken streak. */
function dayStreaks(dates) {
  if (!dates.length) return { best: 0, current: 0 };
  const set = new Set(dates);
  const sorted = [...set].sort();

  let best = 1, run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (daysBetween(sorted[i - 1], sorted[i]) === 1) { run++; best = Math.max(best, run); }
    else run = 1;
  }

  const today = todayISO();
  let anchor = null;
  if (set.has(today)) anchor = today;
  else if (set.has(addDays(today, -1))) anchor = addDays(today, -1);

  let current = 0;
  if (anchor) {
    let d = anchor;
    while (set.has(d)) { current++; d = addDays(d, -1); }
  }
  return { best, current };
}

function movingAverage(points, window) {
  return points.map((_, i) => {
    const slice = points.slice(Math.max(0, i - window + 1), i + 1);
    return slice.reduce((a, b) => a + b.kg, 0) / slice.length;
  });
}

function personalStats(key) {
  const p = STATE.profiles[key];
  const weights = sortedWeights(p);
  const workouts = p.workouts;

  const startKg = p.startKgOverride != null
    ? p.startKgOverride
    : (weights.length ? weights[0].kg : null);
  const currentKg = weights.length ? weights[weights.length - 1].kg : null;
  const goalKg = p.goalKg;

  /* Direction of travel: toward the goal if one is set, otherwise assume the
     usual case of wanting to come down. */
  const dir = (goalKg != null && startKg != null)
    ? Math.sign(goalKg - startKg) || -1
    : -1;

  let movedKg = 0;
  if (startKg != null && currentKg != null) {
    movedKg = Math.max(0, (currentKg - startKg) * dir);
  }

  let goalReached = false;
  if (goalKg != null && currentKg != null) {
    goalReached = dir < 0 ? currentKg <= goalKg : currentKg >= goalKg;
  }

  const weekCounts = countsByKey(workouts, weekKey);
  const monthCounts = countsByKey(workouts, monthKey);
  const thisWeek = weekKey(todayISO());
  const thisMonth = monthKey(todayISO());

  const firstActivity = [...workouts.map(w => w.date), ...weights.map(w => w.date)]
    .sort()[0] || null;
  const runs = weekRuns(weekCounts, p.weeklyTarget, firstActivity);
  const logStreaks = dayStreaks(weights.map(w => w.date));

  const minutesTotal = workouts.reduce((a, w) => a + (Number(w.minutes) || 0), 0);
  const distinctRoutines = new Set(workouts.map(w => w.routineId).filter(Boolean)).size;

  /* Recent trend: change over the last 7 and 30 days, using the earliest
     weigh-in inside each window as the baseline. */
  const deltaOver = days => {
    if (weights.length < 2) return null;
    const cutoff = addDays(todayISO(), -days);
    const inWindow = weights.filter(w => w.date >= cutoff);
    if (inWindow.length < 2) return null;
    return inWindow[inWindow.length - 1].kg - inWindow[0].kg;
  };

  const lowestKg = weights.length ? Math.min(...weights.map(w => w.kg)) : null;
  const highestKg = weights.length ? Math.max(...weights.map(w => w.kg)) : null;

  const stats = {
    key,
    name: p.name,
    unit: p.unit,
    weights,
    workouts,
    startKg, currentKg, goalKg, dir, movedKg, goalReached,
    lowestKg, highestKg,
    remainingKg: (goalKg != null && currentKg != null)
      ? Math.max(0, (currentKg - goalKg) * dir * -1) : null,
    goalPct: (goalKg != null && startKg != null && currentKg != null && goalKg !== startKg)
      ? Math.max(0, Math.min(100, Math.round((movedKg / Math.abs(goalKg - startKg)) * 100)))
      : null,
    delta7: deltaOver(7),
    delta30: deltaOver(30),
    workoutsTotal: workouts.length,
    minutesTotal,
    weighInsTotal: weights.length,
    workoutsThisWeek: weekCounts.get(thisWeek) || 0,
    workoutsThisMonth: monthCounts.get(thisMonth) || 0,
    bestWorkoutsInWeek: weekCounts.size ? Math.max(...weekCounts.values()) : 0,
    bestWorkoutsInMonth: monthCounts.size ? Math.max(...monthCounts.values()) : 0,
    weeklyTarget: p.weeklyTarget,
    currentWeekStreak: runs.current,
    bestWeekStreak: runs.best,
    currentLogStreakDays: logStreaks.current,
    bestLogStreakDays: logStreaks.best,
    distinctRoutines,
    weekCounts, monthCounts,
    bmi: (p.heightCm && currentKg)
      ? currentKg / Math.pow(p.heightCm / 100, 2) : null
  };

  stats.badges = BADGES.filter(b => {
    try { return b.test(stats); } catch { return false; }
  });
  stats.xp = computeXP(stats);
  stats.level = levelFor(stats.xp);
  return stats;
}

function computeXP(s) {
  let xp = 0;
  xp += s.weighInsTotal * XP_RULES.perWeighIn;
  xp += s.workoutsTotal * XP_RULES.perWorkout;
  xp += s.workouts.filter(w => (Number(w.minutes) || 0) >= XP_RULES.longWorkoutMinutes).length
        * XP_RULES.longWorkoutBonus;

  /* One award per week the target was met, across all history. */
  let weeksHit = 0;
  for (const [, count] of s.weekCounts) if (count >= s.weeklyTarget) weeksHit++;
  xp += weeksHit * XP_RULES.perWeeklyTargetHit;

  /* Reward each new best weight in the goal direction. */
  let best = null, newBests = 0;
  for (const w of s.weights) {
    if (best == null) { best = w.kg; continue; }
    const better = s.dir < 0 ? w.kg < best : w.kg > best;
    if (better) { best = w.kg; newBests++; }
  }
  xp += newBests * XP_RULES.perNewLowWeight;
  xp += s.badges.length * XP_RULES.perBadge;
  return xp;
}

function sharedStats(sM, sN) {
  const allWorkouts = [...sM.workouts, ...sN.workouts];
  const monthCounts = countsByKey(allWorkouts, monthKey);
  const thisMonth = monthKey(todayISO());

  /* Weeks where BOTH profiles independently met their own weekly target. */
  const first = [...allWorkouts.map(w => w.date)].sort()[0] || null;
  let bestBoth = 0, currentBoth = 0;
  if (first) {
    const weeks = [];
    let cursor = weekKey(first);
    const nowWeek = weekKey(todayISO());
    let guard = 0;
    while (cursor <= nowWeek && guard++ < 5000) { weeks.push(cursor); cursor = addDays(cursor, 7); }

    const hit = w => (sM.weekCounts.get(w) || 0) >= sM.weeklyTarget &&
                     (sN.weekCounts.get(w) || 0) >= sN.weeklyTarget;

    let run = 0;
    for (const w of weeks) {
      if (hit(w)) { run++; bestBoth = Math.max(bestBoth, run); } else run = 0;
    }
    let i = weeks.length - 1;
    if (i >= 0 && !hit(weeks[i])) i--;
    for (; i >= 0; i--) { if (hit(weeks[i])) currentBoth++; else break; }
  }

  return {
    combinedWorkoutsTotal: allWorkouts.length,
    combinedWorkoutsThisMonth: monthCounts.get(thisMonth) || 0,
    bestCombinedMonth: monthCounts.size ? Math.max(...monthCounts.values()) : 0,
    combinedMinutes: sM.minutesTotal + sN.minutesTotal,
    combinedMovedKg: sM.movedKg + sN.movedKg,
    bestBothTargetStreak: bestBoth,
    currentBothTargetStreak: currentBoth,
    combinedXP: sM.xp + sN.xp
  };
}

/* All treats, default plus custom, for a given scope. Custom treats are
   soft-deleted so the deletion itself can travel to the other device. */
function treatsFor(scope) {
  const custom = STATE.customTreats.filter(t => t.scope === scope && !t.deleted);
  return [...DEFAULT_TREATS.filter(t => t.scope === scope), ...custom];
}

/* Returns the claim date, or null when not claimed. */
function isClaimed(treat, profileKey) {
  const bag = treat.scope === "shared"
    ? STATE.sharedClaimed
    : STATE.profiles[profileKey].claimed;
  const rec = bag[treat.id];
  return rec && rec.claimed ? (rec.at || todayISO()) : null;
}

function setClaimed(treat, profileKey, dateOrNull) {
  const bag = treat.scope === "shared"
    ? STATE.sharedClaimed
    : STATE.profiles[profileKey].claimed;
  bag[treat.id] = { at: dateOrNull || null, claimed: !!dateOrNull, updatedAt: now() };
  saveState();
}

/* -------------------------------------------------------- export & import */

function exportData() {
  const payload = { ...STATE, exportedAt: new Date().toISOString(), app: "M&N Fitness" };
  const json = JSON.stringify(payload, null, 2);
  const filename = `mn-fitness-${todayISO()}.json`;

  /* When the app runs as a published page the frame cannot start a download
     itself — the host asks the reader to approve the save. Fall back to a
     plain blob link everywhere else (opening the file directly, a local
     server, a normal browser tab). */
  const host = window.claude && window.claude.downloads;
  if (host) {
    host.save({ filename, data: json })
      .then(() => toast("⬇", "Backup saved", filename))
      .catch(err => {
        const code = err && err.code;
        if (code === "declined" || code === "rate_limited") return;   // never auto-retry
        console.warn("Host save unavailable, falling back.", err);
        blobDownload(filename, json);
      });
    return;
  }
  blobDownload(filename, json);
}

function blobDownload(filename, text) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("⬇", "Backup downloaded", filename);
  } catch (err) {
    console.error(err);
    toast("⚠️", "Could not save the backup", "Your browser blocked the download");
  }
}

/* --------------------------------------------------------------- merging
   The merge is order-independent and repeatable: merging the same two states
   twice gives the same answer, and it does not matter which device runs it.
   That is what lets sync be "pull, merge, push" with no locking — a push that
   loses a race is restored by the next cycle rather than lost.

   Every record carries its own updatedAt, and deletions leave a tombstone, so
   "this was deleted" beats "this still exists" instead of the deleted entry
   reappearing from the other device forever. */

const TOMBSTONE_TTL_MS = 180 * 86400000;   // long after every device has synced

function mergeStamps(a, b) {
  const out = {};
  const cutoff = now() - TOMBSTONE_TTL_MS;
  for (const src of [a, b]) {
    for (const [id, ts] of Object.entries(src || {})) {
      const n = Number(ts) || 0;
      if (n < cutoff) continue;                       // prune ancient tombstones
      if (!(id in out) || n > out[id]) out[id] = n;
    }
  }
  return out;
}

/* Remote first, local second, so an exact tie resolves in favour of the copy
   in front of you rather than silently swapping it for an identical one. */
function mergeEntries(localList, remoteList, tombstones) {
  const byId = new Map();
  for (const e of [...(remoteList || []), ...(localList || [])]) {
    if (!e || !e.id) continue;
    const prev = byId.get(e.id);
    if (!prev || (e.updatedAt || 0) >= (prev.updatedAt || 0)) byId.set(e.id, e);
  }
  const out = [];
  for (const [id, e] of byId) {
    const killed = tombstones[id];
    if (killed != null && killed >= (e.updatedAt || 0)) continue;   // deleted after its last edit
    out.push(e);
  }
  return out.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function mergeClaims(local, remote) {
  const out = {};
  for (const src of [remote, local]) {
    for (const [id, v] of Object.entries(src || {})) {
      const prev = out[id];
      if (!prev || (v.updatedAt || 0) >= (prev.updatedAt || 0)) out[id] = v;
    }
  }
  return out;
}

function mergeCustomTreats(local, remote) {
  const byId = new Map();
  for (const t of [...(remote || []), ...(local || [])]) {
    if (!t || !t.id) continue;
    const prev = byId.get(t.id);
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) byId.set(t.id, t);
  }
  return [...byId.values()];
}

/* Returns a new merged state. Neither input is modified. */
function mergeStates(local, remote) {
  const merged = migrate(JSON.parse(JSON.stringify(local)));
  const inc = migrate(JSON.parse(JSON.stringify(remote)));

  for (const key of ["M", "N"]) {
    const mine = merged.profiles[key];
    const theirs = inc.profiles[key];

    mine.deletedWeights = mergeStamps(mine.deletedWeights, theirs.deletedWeights);
    mine.deletedWorkouts = mergeStamps(mine.deletedWorkouts, theirs.deletedWorkouts);
    mine.weights = mergeEntries(mine.weights, theirs.weights, mine.deletedWeights);
    mine.workouts = mergeEntries(mine.workouts, theirs.workouts, mine.deletedWorkouts);
    mine.claimed = mergeClaims(mine.claimed, theirs.claimed);

    /* Goal, units, name and target move together as one block — whichever
       device changed them most recently wins the lot. Merging them field by
       field could otherwise produce a combination neither of you ever set. */
    if ((theirs.settingsUpdatedAt || 0) > (mine.settingsUpdatedAt || 0)) {
      mine.name = theirs.name;
      mine.unit = theirs.unit;
      mine.heightCm = theirs.heightCm;
      mine.goalKg = theirs.goalKg;
      mine.startKgOverride = theirs.startKgOverride;
      mine.weeklyTarget = theirs.weeklyTarget;
      mine.settingsUpdatedAt = theirs.settingsUpdatedAt;
    }
  }

  merged.sharedClaimed = mergeClaims(merged.sharedClaimed, inc.sharedClaimed);
  merged.customTreats = mergeCustomTreats(merged.customTreats, inc.customTreats);
  return merged;
}

/* Everything a merge needs to compare two states, ignoring purely local
   preferences like the active profile or the theme. */
function stateFingerprint(s) {
  const bits = [];
  for (const key of ["M", "N"]) {
    const p = s.profiles[key];
    bits.push(key, p.name, p.unit, p.goalKg, p.startKgOverride, p.weeklyTarget, p.heightCm,
      p.weights.length, p.workouts.length);
    for (const e of [...p.weights].sort((a, b) => a.id.localeCompare(b.id)))
      bits.push(e.id, e.date, e.kg, e.note || "", e.updatedAt || 0);
    for (const e of [...p.workouts].sort((a, b) => a.id.localeCompare(b.id)))
      bits.push(e.id, e.date, e.title, e.minutes, e.routineId || "", e.intensity || "", e.note || "", e.updatedAt || 0);
    for (const id of Object.keys(p.claimed).sort())
      bits.push(id, p.claimed[id].claimed, p.claimed[id].at, p.claimed[id].updatedAt);
    for (const id of Object.keys(p.deletedWeights).sort()) bits.push("dw", id);
    for (const id of Object.keys(p.deletedWorkouts).sort()) bits.push("dk", id);
  }
  for (const id of Object.keys(s.sharedClaimed).sort())
    bits.push(id, s.sharedClaimed[id].claimed, s.sharedClaimed[id].at, s.sharedClaimed[id].updatedAt);
  for (const t of [...s.customTreats].sort((a, b) => a.id.localeCompare(b.id)))
    bits.push(t.id, t.title, t.reward, t.tier, t.icon, t.deleted, t.updatedAt, JSON.stringify(t.condition));
  return bits.join("");
}

function importData(json, mode) {
  const incoming = migrate(JSON.parse(json));
  STATE = mode === "replace" ? incoming : mergeStates(STATE, incoming);
  saveState();
}

/* Sample data so the charts and treats have something to show on first run.
   Wiped completely by "Clear all data" in Settings. */
function loadSampleData() {
  const today = todayISO();
  const mk = (key, startKg, goalKg, unit, drop) => {
    const p = STATE.profiles[key];
    p.unit = unit;
    p.goalKg = goalKg;
    p.weights = [];
    p.workouts = [];
    /* Every third day early on, then daily for the last three weeks — which is
       roughly how people actually behave, and it gives the streak badges
       something to fire on. */
    for (let i = 84; i >= 0; i--) {
      if (i > 21 && i % 3 !== 0) continue;
      const progress = (84 - i) / 84;
      const noise = (Math.sin(i * 1.7) + Math.cos(i * 0.9)) * 0.35;
      p.weights.push({
        id: uid(),
        date: addDays(today, -i),
        kg: Math.round((startKg - drop * progress + noise) * 10) / 10,
        note: "",
        updatedAt: now()
      });
    }
    const routines = WORKOUTS.map(w => w.id);
    for (let i = 84; i >= 0; i--) {
      const dow = parseISO(addDays(today, -i)).getDay();
      const scheduled = [1, 3, 5].includes(dow) || (dow === 6 && Math.random() > 0.65);
      if (scheduled && Math.random() > 0.08) {
        const rid = routines[Math.floor(Math.random() * routines.length)];
        const routine = WORKOUTS.find(w => w.id === rid);
        p.workouts.push({
          id: uid(),
          date: addDays(today, -i),
          routineId: rid,
          title: routine.name,
          minutes: 60,
          intensity: ["Easy", "Moderate", "Hard"][Math.floor(Math.random() * 3)],
          note: "",
          updatedAt: now()
        });
      }
    }
  };
  mk("M", 92, 82, "lbs", 6.5);
  mk("N", 71, 65, "kg", 4.0);
  saveState();
}

function clearAllData() {
  STATE = defaultState();
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
  saveState();
}
