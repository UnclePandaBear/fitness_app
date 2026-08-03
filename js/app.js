/* UI: rendering, the weight chart, modals and all interaction.

   Rendering is deliberately dumb — every mutation goes through mutate(),
   which saves, re-derives all stats, diffs the unlock state and repaints the
   whole view. The app is small enough that this is instant, and it removes an
   entire class of "the badge did not appear until I refreshed" bugs. */

let TAB = "dashboard";
let CHART_RANGE = "3m";
let CHART_COMPARE = false;
let RECIPE_FILTER = { meal: "All", tag: "All", q: "" };
let WORKOUT_FILTER = { focus: "All", level: "All" };
let REWARD_FILTER = "all";

const $  = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* Colour a weight change by whether it moved toward the goal. Anything under
   50 g is scale noise, not progress, so it stays neutral rather than being
   painted red for standing still. */
function deltaClass(kg, dir) {
  if (kg == null || Math.abs(kg) < 0.05) return "";
  return kg * dir > 0 ? "good" : "bad";
}

/* ============================================================ bootstrapping */

function init() {
  loadState();
  applyTheme();
  document.body.dataset.active = STATE.active;

  $("#tabs").addEventListener("click", e => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    TAB = btn.dataset.tab;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("#profileSwitch").addEventListener("click", e => {
    const btn = e.target.closest(".pswitch");
    if (!btn) return;
    STATE.active = btn.dataset.profile;
    document.body.dataset.active = STATE.active;
    saveState();
    render();
  });

  /* #view and #modalBody survive re-renders, so these delegated handlers are
     bound exactly once. Binding them inside render() would stack duplicates. */
  $("#view").addEventListener("click", onAction);
  $("#modalBody").addEventListener("click", onAction);

  $("#syncPill").addEventListener("click", () => {
    if (SYNC.mode === "on") { syncNow().then(render); return; }
    TAB = "settings"; render(); window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("#themeBtn").addEventListener("click", cycleTheme);
  $("#fabWorkout").addEventListener("click", () => openWorkoutForm());
  $("#fabWeight").addEventListener("click", () => openWeightForm());
  $("#modalClose").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", e => {
    if (e.target === $("#modalBackdrop")) closeModal();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#modalBackdrop").hidden) closeModal();
  });

  /* The chart picks its viewBox from the window width, so it needs a repaint
     when the layout crosses the mobile breakpoint. */
  let wasNarrow = window.innerWidth < 620;
  window.addEventListener("resize", () => {
    const isNarrow = window.innerWidth < 620;
    if (isNarrow !== wasNarrow) { wasNarrow = isNarrow; render(); }
  });

  render();
  initSync();
  registerServiceWorker();
}

/* Offline support, only where it can actually work. Opened straight off the
   disk there is no service worker scope, and in a single-file build there is
   no sw.js to fetch — both are expected, so neither is reported as an error. */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (!location.protocol.startsWith("http")) return;
  navigator.serviceWorker.register("sw.js").catch(err => {
    console.info("Offline support unavailable here.", err && err.message);
  });
}

function applyTheme() {
  const pref = STATE.settings.theme || "auto";
  const root = document.documentElement;

  /* When this page is embedded somewhere that sets its own theme, leave that
     alone until the reader actually picks one here — otherwise the host's
     light/dark toggle would be silently overridden on every load. */
  const hostTheme = root.dataset.theme;
  const hostDecided = (hostTheme === "light" || hostTheme === "dark") && !STATE.settings.themeTouched;
  if (!hostDecided) root.dataset.theme = pref;

  const icons = { auto: "◐", light: "☀", dark: "☾" };
  $("#themeBtn").textContent = hostDecided ? icons[hostTheme] : (icons[pref] || "◐");
}

function cycleTheme() {
  const order = ["auto", "light", "dark"];
  const i = order.indexOf(STATE.settings.theme || "auto");
  STATE.settings.theme = order[(i + 1) % order.length];
  STATE.settings.themeTouched = true;
  saveState();
  applyTheme();
}

/* Every state change funnels through here so unlocks can never be missed. */
function mutate(fn) {
  const before = unlockSnapshot();
  fn();
  saveState();
  const after = unlockSnapshot();
  celebrate(before, after);
  render();
  scheduleSync();
}

function unlockSnapshot() {
  const sM = personalStats("M");
  const sN = personalStats("N");
  const sh = sharedStats(sM, sN);
  const set = new Set();
  for (const [key, s] of [["M", sM], ["N", sN]]) {
    for (const b of s.badges) set.add(`badge|${key}|${b.id}`);
    set.add(`level|${key}|${s.level.level}`);
    for (const t of treatsFor("personal")) {
      if (treatProgress(t, s).done) set.add(`treat|${key}|${t.id}`);
    }
  }
  for (const t of treatsFor("shared")) {
    if (treatProgress(t, sh).done) set.add(`treat|shared|${t.id}`);
  }
  return set;
}

function celebrate(before, after) {
  const fresh = [...after].filter(k => !before.has(k));

  /* A bulk import or the sample-data button can unlock dozens of things at
     once. Summarise rather than burying the screen in toasts. */
  if (fresh.length > 4) {
    const badges = fresh.filter(k => k.startsWith("badge|")).length;
    const treats = fresh.filter(k => k.startsWith("treat|")).length;
    const bits = [];
    if (badges) bits.push(`${badges} badge${badges > 1 ? "s" : ""}`);
    if (treats) bits.push(`${treats} treat${treats > 1 ? "s" : ""}`);
    toast("🎉", `${fresh.length} new unlocks`, bits.join(" and ") + " — check the Rewards tab", true);
    return;
  }

  for (const key of fresh) {
    const [kind, who, id] = key.split("|");
    if (kind === "badge") {
      const b = BADGES.find(x => x.id === id);
      if (b) toast(b.icon, `Badge unlocked — ${b.name}`, `${who} · ${b.desc}`, true);
    } else if (kind === "treat") {
      const t = [...treatsFor("personal"), ...treatsFor("shared")].find(x => x.id === id);
      if (t) toast(t.icon || "🎁", `Treat unlocked!`, t.reward, true);
    } else if (kind === "level") {
      const s = personalStats(who);
      toast("⭐", `${STATE.profiles[who].name} reached level ${s.level.level}`, s.level.name, true);
    }
  }
}

function toast(icon, title, sub, win) {
  const el = document.createElement("div");
  el.className = "toast" + (win ? " win" : "");
  el.innerHTML = `<span class="toast-ico">${esc(icon)}</span>
    <span><span>${esc(title)}</span>${sub ? `<br><span class="toast-sub">${esc(sub)}</span>` : ""}</span>`;
  $("#toasts").appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity .3s, transform .3s";
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(() => el.remove(), 320);
  }, win ? 5200 : 2800);
}

/* ================================================================= rendering */

function render() {
  $$(".tab").forEach(b => b.classList.toggle("is-on", b.dataset.tab === TAB));
  $$(".pswitch").forEach(b => b.classList.toggle("is-on", b.dataset.profile === STATE.active));

  const views = {
    dashboard: viewDashboard,
    weight: viewWeight,
    workouts: viewWorkouts,
    recipes: viewRecipes,
    rewards: viewRewards,
    settings: viewSettings
  };
  $("#view").innerHTML = views[TAB]();
  bindView();
}

/* ------------------------------------------------------------------- home */

function viewDashboard() {
  const key = STATE.active;
  const s = personalStats(key);
  const sh = sharedStats(personalStats("M"), personalStats("N"));
  const p = STATE.profiles[key];
  const u = p.unit;

  const nothingYet = s.weights.length === 0 && s.workouts.length === 0;

  const lvl = s.level;
  const hero = `
    <div class="hero">
      <div class="hero-top">
        <span class="hero-level">Lv ${lvl.level} · ${esc(lvl.name)}</span>
        <span class="hero-name">${esc(p.name)}</span>
        <span class="hero-xp">${s.xp.toLocaleString()} XP</span>
      </div>
      <div class="hero-bar"><i style="width:${lvl.pct}%"></i></div>
      <div class="hero-next">${lvl.next
        ? `${(lvl.next.xp - s.xp).toLocaleString()} XP to level ${lvl.next.level} — ${esc(lvl.next.name)}`
        : "Maximum level reached. Genuinely impressive."}</div>
      <div class="hero-chips">
        <span class="hero-chip">🔥 ${s.currentWeekStreak} week streak</span>
        <span class="hero-chip">💪 ${s.workoutsTotal} workouts</span>
        <span class="hero-chip">🏅 ${s.badges.length}/${BADGES.length} badges</span>
        <span class="hero-chip">📆 ${s.workoutsThisWeek}/${s.weeklyTarget} this week</span>
      </div>
    </div>`;

  if (nothingYet) {
    return hero + `
      <div class="section-head"><h2>Get started</h2></div>
      <div class="card pad-lg">
        <p><b>Nothing logged yet for ${esc(p.name)}.</b> Two entries and the whole thing comes alive.</p>
        <div class="flex flex-wrap mt-2">
          <button class="btn btn-primary" data-act="log-weight">⚖️ Log first weigh-in</button>
          <button class="btn" data-act="log-workout">💪 Log a workout</button>
          <button class="btn btn-ghost" data-act="goto" data-tab="settings">Set a goal weight</button>
        </div>
        <div class="callout mt-2">
          <b>Want to see it in action first?</b> Settings → Load sample data fills both profiles with
          twelve weeks of made-up history. Clearing it later takes one click.
        </div>
      </div>` + dashboardNextTreats(s, sh, u);
  }

  const deltaCls = v => deltaClass(v, s.dir);
  const tiles = `
    <div class="grid grid-4 mt-2">
      <div class="stat">
        <span class="stat-label">Current</span>
        <span class="stat-value">${fmtWeight(s.currentKg, u)}</span>
        <span class="stat-note ${deltaCls(s.currentKg != null && s.startKg != null ? s.currentKg - s.startKg : null)}">
          ${s.startKg != null && s.currentKg != null ? `${fmtDelta(s.currentKg - s.startKg, u)} from start` : "—"}
        </span>
      </div>
      <div class="stat">
        <span class="stat-label">Last 7 days</span>
        <span class="stat-value">${s.delta7 == null ? "—" : fmtDelta(s.delta7, u)}</span>
        <span class="stat-note ${deltaCls(s.delta7)}">${s.delta7 == null ? "need 2 weigh-ins" : "week over week"}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Goal</span>
        <span class="stat-value">${s.goalKg == null ? "—" : fmtWeight(s.goalKg, u)}</span>
        <span class="stat-note">${s.goalPct != null ? `${s.goalPct}% of the way` : "set one in Settings"}</span>
      </div>
      <div class="stat">
        <span class="stat-label">This month</span>
        <span class="stat-value">${s.workoutsThisMonth}</span>
        <span class="stat-note">workouts · ${Math.round(s.minutesTotal / 60)}h all time</span>
      </div>
    </div>`;

  return hero + tiles
    + dashboardWeekStrip(s)
    + `<div class="section-head"><h2>Weight trend</h2><span class="sub">last 90 days</span>
         <span class="spacer"></span>
         <button class="btn btn-sm" data-act="goto" data-tab="weight">Full history →</button>
       </div>
       <div class="card">${chartHTML([{ key, stats: s }], "3m", u)}</div>`
    + dashboardNextTreats(s, sh, u)
    + dashboardHeadToHead(personalStats("M"), personalStats("N"), sh)
    + dashboardRecent(s);
}

function dashboardWeekStrip(s) {
  const monday = weekKey(todayISO());
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const done = new Set(s.workouts.map(w => w.date));
  const today = todayISO();

  const cells = days.map((d, i) => {
    const iso = addDays(monday, i);
    const has = done.has(iso);
    const isToday = iso === today;
    const future = iso > today;
    const bg = has ? "var(--accent)" : future ? "transparent" : "var(--bg-2)";
    const color = has ? "#fff" : "var(--text-3)";
    const border = isToday ? "2px solid var(--accent)" : "1px solid var(--border)";
    return `<div style="flex:1;text-align:center">
      <div class="small dim" style="margin-bottom:5px;font-weight:650">${d[0]}</div>
      <div style="height:34px;border-radius:9px;background:${bg};color:${color};border:${border};
                  display:grid;place-items:center;font-size:15px;font-weight:700">${has ? "✓" : ""}</div>
    </div>`;
  }).join("");

  const hit = s.workoutsThisWeek >= s.weeklyTarget;
  return `
    <div class="section-head"><h2>This week</h2>
      <span class="sub">${s.workoutsThisWeek} of ${s.weeklyTarget} target sessions</span>
      <span class="spacer"></span>
      ${hit ? `<span class="ribbon unlocked">Target hit 🎉</span>`
            : `<span class="tag">${s.weeklyTarget - s.workoutsThisWeek} to go</span>`}
    </div>
    <div class="card"><div class="flex" style="gap:6px;align-items:flex-end">${cells}</div></div>`;
}

function dashboardNextTreats(s, sh, u) {
  const pers = treatsFor("personal")
    .map(t => ({ t, p: treatProgress(t, s), scope: "personal" }))
    .filter(x => !x.p.done && !isClaimed(x.t, STATE.active));
  const shar = treatsFor("shared")
    .map(t => ({ t, p: treatProgress(t, sh), scope: "shared" }))
    .filter(x => !x.p.done && !isClaimed(x.t, STATE.active));

  const next = [...pers, ...shar].sort((a, b) => b.p.pct - a.p.pct).slice(0, 3);
  if (!next.length) return "";

  const cards = next.map(({ t, p, scope }) => `
    <div class="treat" data-tier="${esc(t.tier || "bronze")}">
      <div class="treat-top">
        <span class="treat-ico">${esc(t.icon || "🎁")}</span>
        <div style="flex:1;min-width:0">
          <div class="treat-tier">${TIER_LABEL[t.tier] || "Bronze"}${scope === "shared" ? " · Together" : ""}</div>
          <div class="treat-title">${esc(treatTitle(t, u))}</div>
        </div>
      </div>
      <div class="treat-reward">${esc(t.reward)}</div>
      <div class="treat-foot">
        <div class="treat-prog">
          <div class="prog-bar"><i style="width:${p.pct}%"></i></div>
          <div class="prog-txt">${esc(treatProgressLabel(t, p, u))}</div>
        </div>
      </div>
    </div>`).join("");

  return `<div class="section-head"><h2>Closest treats</h2><span class="sub">what you are nearest to unlocking</span>
    <span class="spacer"></span>
    <button class="btn btn-sm" data-act="goto" data-tab="rewards">All rewards →</button></div>
    <div class="grid grid-3">${cards}</div>`;
}

function dashboardHeadToHead(sM, sN, sh) {
  if (!sM.workoutsTotal && !sN.workoutsTotal) return "";
  const rows = [
    ["Workouts",      sM.workoutsTotal,   sN.workoutsTotal,   v => v],
    ["This month",    sM.workoutsThisMonth, sN.workoutsThisMonth, v => v],
    ["Week streak",   sM.currentWeekStreak, sN.currentWeekStreak, v => `${v}w`],
    ["Hours trained", Math.round(sM.minutesTotal / 60), Math.round(sN.minutesTotal / 60), v => `${v}h`],
    ["XP",            sM.xp, sN.xp, v => v.toLocaleString()],
    ["Badges",        sM.badges.length, sN.badges.length, v => `${v}`]
  ];

  const body = rows.map(([label, m, n, fmt]) => {
    const max = Math.max(m, n, 1);
    return `<div class="vs-row">
      <span class="vs-label">${label}</span>
      <div class="vs-bar">
        <span class="vs-num dot-m">${fmt(m)}</span>
        <div class="vs-track vs-m"><i style="width:${(m / max) * 100}%"></i></div>
        <div class="vs-track vs-n"><i style="width:${(n / max) * 100}%"></i></div>
        <span class="vs-num dot-n" style="text-align:left">${fmt(n)}</span>
      </div>
    </div>`;
  }).join("");

  return `<div class="section-head"><h2>${esc(STATE.profiles.M.name)} &amp; ${esc(STATE.profiles.N.name)}</h2>
      <span class="sub">friendly competition, obviously</span></div>
    <div class="card">
      <div class="flex mb-2 small" style="gap:16px">
        <span><b class="dot-m">■</b> ${esc(STATE.profiles.M.name)}</span>
        <span><b class="dot-n">■</b> ${esc(STATE.profiles.N.name)}</span>
        <span class="spacer"></span>
        <span class="dim">${sh.combinedWorkoutsTotal} sessions between you · ${Math.round(sh.combinedMinutes / 60)} hours</span>
      </div>
      ${body}
    </div>`;
}

function dashboardRecent(s) {
  const items = [
    ...s.workouts.map(w => ({ date: w.date, kind: "workout", data: w })),
    ...s.weights.map(w => ({ date: w.date, kind: "weight", data: w }))
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  if (!items.length) return "";
  const u = STATE.profiles[STATE.active].unit;

  const rows = items.map(it => it.kind === "workout"
    ? `<div class="row">
         <span style="font-size:19px">💪</span>
         <div class="row-main">
           <div class="row-title">${esc(it.data.title || "Workout")}</div>
           <div class="row-sub">${formatDate(it.date)} · ${it.data.minutes || 0} min${it.data.intensity ? ` · ${esc(it.data.intensity)}` : ""}</div>
         </div>
       </div>`
    : `<div class="row">
         <span style="font-size:19px">⚖️</span>
         <div class="row-main">
           <div class="row-title">${fmtWeight(it.data.kg, u)}</div>
           <div class="row-sub">${formatDate(it.date)}${it.data.note ? ` · ${esc(it.data.note)}` : ""}</div>
         </div>
       </div>`).join("");

  return `<div class="section-head"><h2>Recent activity</h2></div>
    <div class="card"><div class="list">${rows}</div></div>`;
}

/* ----------------------------------------------------------------- weight */

function viewWeight() {
  const key = STATE.active;
  const s = personalStats(key);
  const o = personalStats(otherKey());
  const p = STATE.profiles[key];
  const u = p.unit;

  const series = [{ key, stats: s }];
  if (CHART_COMPARE) series.push({ key: otherKey(), stats: o });

  const ranges = [["1m", "1M"], ["3m", "3M"], ["6m", "6M"], ["1y", "1Y"], ["all", "All"]];
  const rangeBtns = ranges.map(([v, l]) =>
    `<button class="range-btn ${CHART_RANGE === v ? "is-on" : ""}" data-range="${v}">${l}</button>`).join("");

  const tiles = `
    <div class="grid grid-4">
      <div class="stat"><span class="stat-label">Current</span>
        <span class="stat-value">${fmtWeight(s.currentKg, u)}</span>
        <span class="stat-note">${s.weights.length ? formatDate(s.weights[s.weights.length - 1].date) : "no data"}</span></div>
      <div class="stat"><span class="stat-label">Start</span>
        <span class="stat-value sm">${fmtWeight(s.startKg, u)}</span>
        <span class="stat-note">${s.weights.length ? formatDate(s.weights[0].date) : "—"}</span></div>
      <div class="stat"><span class="stat-label">Total change</span>
        <span class="stat-value sm">${s.startKg != null && s.currentKg != null ? fmtDelta(s.currentKg - s.startKg, u) : "—"}</span>
        <span class="stat-note">${s.goalPct != null ? `${s.goalPct}% to goal` : "no goal set"}</span></div>
      <div class="stat"><span class="stat-label">To go</span>
        <span class="stat-value sm">${s.remainingKg != null ? fmtWeight(s.remainingKg, u) : "—"}</span>
        <span class="stat-note">${projection(s, u)}</span></div>
    </div>`;

  const rows = [...s.weights].reverse().map((w, i, arr) => {
    const prev = arr[i + 1];
    const d = prev ? w.kg - prev.kg : null;
    return `<div class="row">
      <div class="row-main">
        <div class="row-title">${fmtWeight(w.kg, u)}
          ${d != null ? `<span class="small stat-note ${deltaClass(d, s.dir)}" style="font-weight:600">${fmtDelta(d, u)}</span>` : ""}
        </div>
        <div class="row-sub">${formatDate(w.date)}${w.note ? ` · ${esc(w.note)}` : ""}</div>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm btn-ghost" data-act="edit-weight" data-id="${w.id}">Edit</button>
        <button class="btn btn-sm btn-ghost" data-act="del-weight" data-id="${w.id}">✕</button>
      </div>
    </div>`;
  }).join("");

  return `
    <div class="section-head"><h2>${esc(p.name)}'s weight</h2>
      <span class="sub">tracking in ${u}</span>
      <span class="spacer"></span>
      <button class="btn btn-sm" data-act="toggle-unit">Switch to ${u === "lbs" ? "kg" : "lbs"}</button>
      <button class="btn btn-sm btn-primary" data-act="log-weight">＋ Log weigh-in</button>
    </div>
    ${tiles}
    <div class="section-head"><h2>Chart</h2>
      <span class="spacer"></span>
      <label class="flex small" style="gap:6px;cursor:pointer">
        <input type="checkbox" id="cmpToggle" ${CHART_COMPARE ? "checked" : ""} style="width:auto">
        Overlay ${esc(STATE.profiles[otherKey()].name)}
      </label>
      <div class="range-btns">${rangeBtns}</div>
    </div>
    <div class="card">${chartHTML(series, CHART_RANGE, u)}</div>
    ${CHART_COMPARE && STATE.profiles[otherKey()].unit !== u
      ? `<div class="callout mt-2">${esc(STATE.profiles[otherKey()].name)} tracks in
         ${STATE.profiles[otherKey()].unit} — their line is converted to ${u} so both fit one axis.</div>` : ""}

    <div class="section-head"><h2>All entries</h2><span class="sub">${s.weights.length} logged</span></div>
    <div class="card">${rows ? `<div class="list">${rows}</div>`
      : `<div class="empty"><span class="big">⚖️</span>No weigh-ins yet.<br>
         <button class="btn btn-primary mt-2" data-act="log-weight">Log the first one</button></div>`}</div>`;
}

/* Rough finish-date estimate from the last 30 days of movement. Deliberately
   conservative — it refuses to guess from noise. */
function projection(s, u) {
  if (s.goalKg == null || s.currentKg == null || s.remainingKg == null) return "set a goal";
  if (s.goalReached) return "goal reached 🏆";
  if (s.delta30 == null) return "need 30 days of data";
  const perDay = s.delta30 / 30;
  if (perDay * s.dir <= 0.0005) return "no clear trend yet";
  const days = Math.abs(s.remainingKg / perDay);
  if (!Number.isFinite(days) || days > 3650) return "a long way at this rate";
  const eta = addDays(todayISO(), Math.round(days));
  return `on pace for ${formatDate(eta, { month: "short", year: "numeric" })}`;
}

/* ------------------------------------------------------------------ chart */

function rangeStart(range) {
  const t = todayISO();
  switch (range) {
    case "1m": return addDays(t, -31);
    case "3m": return addDays(t, -92);
    case "6m": return addDays(t, -183);
    case "1y": return addDays(t, -366);
    default:   return "0000-01-01";
  }
}

function chartHTML(series, range, unit) {
  const from = rangeStart(range);
  const prepared = series.map(sr => ({
    key: sr.key,
    name: STATE.profiles[sr.key].name,
    color: sr.key === "M" ? "var(--m-color)" : "var(--n-color)",
    goalKg: sr.stats.goalKg,
    points: sr.stats.weights.filter(w => w.date >= from)
  })).filter(sr => sr.points.length);

  if (!prepared.length) {
    return `<div class="chart-empty"><span class="big">📉</span>
      <div>No weigh-ins in this range.</div>
      <button class="btn btn-sm mt-1" data-act="log-weight">Log one now</button></div>`;
  }

  /* A narrower viewBox on small screens keeps the chart from collapsing into
     a letterbox strip — everything inside scales with it, so the labels stay
     legible instead of shrinking. */
  const narrow = window.innerWidth < 620;
  const W = narrow ? 420 : 820, H = 300;
  const PAD = { t: 14, r: 18, b: 30, l: 46 };
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;

  const allDates = prepared.flatMap(s => s.points.map(p => p.date)).sort();
  const d0 = allDates[0], d1 = allDates[allDates.length - 1];
  const span = Math.max(1, daysBetween(d0, d1));

  const goals = prepared.map(s => s.goalKg).filter(v => v != null);
  const vals = prepared.flatMap(s => s.points.map(p => p.kg)).concat(goals);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1.5) { const mid = (hi + lo) / 2; lo = mid - 1; hi = mid + 1; }
  const pad = (hi - lo) * 0.14;
  lo -= pad; hi += pad;

  const X = iso => PAD.l + (daysBetween(d0, iso) / span) * iw;
  const Y = kg => PAD.t + (1 - (kg - lo) / (hi - lo)) * ih;

  /* gridlines + y labels, in the viewer's display unit */
  let grid = "";
  const TICKS = 5;
  for (let i = 0; i <= TICKS; i++) {
    const kg = lo + ((hi - lo) * i) / TICKS;
    const y = Y(kg);
    grid += `<line class="grid-l" x1="${PAD.l}" y1="${y.toFixed(1)}" x2="${W - PAD.r}" y2="${y.toFixed(1)}"/>`;
    grid += `<text class="axis-t" x="${PAD.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${kgToUnit(kg, unit).toFixed(1)}</text>`;
  }

  /* x labels */
  let xlab = "";
  const LABELS = Math.min(6, Math.max(2, Math.floor(iw / 110)));
  for (let i = 0; i <= LABELS; i++) {
    const iso = addDays(d0, Math.round((span * i) / LABELS));
    xlab += `<text class="axis-t" x="${X(iso).toFixed(1)}" y="${H - 9}" text-anchor="middle">${formatDateShort(iso)}</text>`;
  }

  /* goal lines */
  let goalEls = "";
  for (const s of prepared) {
    if (s.goalKg == null || s.goalKg < lo || s.goalKg > hi) continue;
    const y = Y(s.goalKg);
    goalEls += `<line class="goal-l" x1="${PAD.l}" y1="${y.toFixed(1)}" x2="${W - PAD.r}" y2="${y.toFixed(1)}"/>
      <text class="goal-t" x="${W - PAD.r}" y="${(y - 6).toFixed(1)}" text-anchor="end">${s.name} goal ${kgToUnit(s.goalKg, unit).toFixed(1)}</text>`;
  }

  /* series */
  let body = "", dots = "", hits = "";
  prepared.forEach((s, si) => {
    const pts = s.points.map(p => ({ x: X(p.date), y: Y(p.kg), ...p }));
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const area = `${line} L${pts[pts.length - 1].x.toFixed(1)} ${(PAD.t + ih).toFixed(1)} L${pts[0].x.toFixed(1)} ${(PAD.t + ih).toFixed(1)} Z`;

    body += `<path class="series-a" d="${area}" fill="${s.color}"/>`;
    body += `<path class="series-l" d="${line}" stroke="${s.color}"/>`;

    if (pts.length >= 4) {
      const ma = movingAverage(s.points, 7);
      const trend = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${Y(ma[i]).toFixed(1)}`).join(" ");
      body += `<path class="trend-l" d="${trend}" stroke="${s.color}"/>`;
    }

    /* Keep the dot count sane on long ranges — the line still shows every point. */
    const step = Math.max(1, Math.ceil(pts.length / 45));
    pts.forEach((p, i) => {
      const last = i === pts.length - 1;
      if (i % step !== 0 && !last) return;
      dots += `<circle class="dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${last ? 4.5 : 3.2}" fill="${s.color}"/>`;
    });
    pts.forEach(p => {
      hits += `<circle class="hit" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14"
        data-d="${p.date}" data-v="${kgToUnit(p.kg, unit).toFixed(1)}"
        data-u="${unit}" data-n="${esc(s.name)}" data-note="${esc(p.note || "")}"></circle>`;
    });
  });

  const legend = prepared.map(s =>
    `<span class="legend-item"><span class="legend-swatch" style="background:${s.color}"></span>${esc(s.name)}</span>`).join("")
    + `<span class="legend-item" style="color:var(--text-3)"><span class="legend-swatch dash"></span>7-point average</span>`
    + (goalEls ? `<span class="legend-item" style="color:var(--warn)"><span class="legend-swatch dash"></span>goal</span>` : "");

  return `
    <div class="chart-wrap" id="chartWrap">
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight over time">
        ${grid}${goalEls}${body}${dots}${hits}${xlab}
      </svg>
      <div class="chart-tip" id="chartTip"></div>
    </div>
    <div class="chart-legend">${legend}</div>`;
}

/* ------------------------------------------------------------------ train */

function viewWorkouts() {
  const s = personalStats(STATE.active);
  const p = STATE.profiles[STATE.active];

  const focusChips = ["All", ...WORKOUT_FOCUSES].map(f =>
    `<button class="chip ${WORKOUT_FILTER.focus === f ? "is-on" : ""}" data-wfocus="${esc(f)}">${esc(f)}</button>`).join("");
  const levelChips = ["All", ...WORKOUT_LEVELS].map(l =>
    `<button class="chip ${WORKOUT_FILTER.level === l ? "is-on" : ""}" data-wlevel="${esc(l)}">${esc(l)}</button>`).join("");

  const list = WORKOUTS.filter(w =>
    (WORKOUT_FILTER.focus === "All" || w.focus === WORKOUT_FILTER.focus) &&
    (WORKOUT_FILTER.level === "All" || w.level === WORKOUT_FILTER.level));

  const doneCount = id => s.workouts.filter(w => w.routineId === id).length;

  const cards = list.map(w => {
    const n = doneCount(w.id);
    return `<div class="wcard" data-routine="${w.id}">
      <div class="wcard-top">
        <div class="wcard-name">${esc(w.name)}</div>
        ${n ? `<span class="tag accent nowrap">${n}×</span>` : ""}
      </div>
      <div class="flex flex-wrap" style="gap:5px">
        <span class="tag">${esc(w.focus)}</span>
        <span class="tag">${esc(w.level)}</span>
        <span class="tag">${w.minutes} min</span>
      </div>
      <div class="wcard-sum">${esc(w.summary)}</div>
      <div class="wcard-foot">
        <button class="btn btn-sm" data-act="view-routine" data-id="${w.id}">View plan</button>
        <button class="btn btn-sm btn-primary" data-act="log-routine" data-id="${w.id}">Log it</button>
      </div>
    </div>`;
  }).join("");

  const logged = sortedWorkouts(p).slice(0, 25).map(w => `
    <div class="row">
      <span style="font-size:18px">💪</span>
      <div class="row-main">
        <div class="row-title">${esc(w.title || "Workout")}</div>
        <div class="row-sub">${formatDate(w.date)} · ${w.minutes || 0} min${w.intensity ? ` · ${esc(w.intensity)}` : ""}${w.note ? ` · ${esc(w.note)}` : ""}</div>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm btn-ghost" data-act="edit-workout" data-id="${w.id}">Edit</button>
        <button class="btn btn-sm btn-ghost" data-act="del-workout" data-id="${w.id}">✕</button>
      </div>
    </div>`).join("");

  return `
    <div class="grid grid-4">
      <div class="stat"><span class="stat-label">This week</span>
        <span class="stat-value">${s.workoutsThisWeek}<span class="dim" style="font-size:16px">/${s.weeklyTarget}</span></span>
        <span class="stat-note">${s.workoutsThisWeek >= s.weeklyTarget ? "target hit 🎉" : `${s.weeklyTarget - s.workoutsThisWeek} to go`}</span></div>
      <div class="stat"><span class="stat-label">Streak</span>
        <span class="stat-value">${s.currentWeekStreak}<span class="dim" style="font-size:16px">w</span></span>
        <span class="stat-note">best ${s.bestWeekStreak} weeks</span></div>
      <div class="stat"><span class="stat-label">All time</span>
        <span class="stat-value">${s.workoutsTotal}</span>
        <span class="stat-note">${Math.round(s.minutesTotal / 60)} hours trained</span></div>
      <div class="stat"><span class="stat-label">Routines tried</span>
        <span class="stat-value">${s.distinctRoutines}<span class="dim" style="font-size:16px">/${WORKOUTS.length}</span></span>
        <span class="stat-note">from the library</span></div>
    </div>

    <div class="section-head"><h2>Routine library</h2>
      <span class="sub">every session is built to fill an hour</span>
      <span class="spacer"></span>
      <button class="btn btn-sm btn-primary" data-act="log-workout">＋ Log a session</button>
    </div>
    <div class="chips mb-1">${focusChips}</div>
    <div class="chips mb-2">${levelChips}</div>
    <div class="grid grid-auto-lg">${cards || `<div class="empty">Nothing matches those filters.</div>`}</div>

    <div class="section-head"><h2>Your log</h2><span class="sub">${p.workouts.length} sessions</span></div>
    <div class="card">${logged ? `<div class="list">${logged}</div>`
      : `<div class="empty"><span class="big">💪</span>No sessions logged yet.<br>
         <button class="btn btn-primary mt-2" data-act="log-workout">Log your first</button></div>`}</div>`;
}

function routineModal(id) {
  const w = WORKOUTS.find(x => x.id === id);
  if (!w) return;
  const blocks = w.blocks.map(b => `
    <div class="block">
      <div class="block-head">
        <span class="block-name">${esc(b.name)}</span>
        <span class="block-note">${esc(b.note || "")}</span>
      </div>
      ${b.exercises.map(ex => `
        <div class="ex">
          <div class="ex-top">
            <span class="ex-name">${esc(ex.name)}</span>
            <span class="ex-scheme">${esc(ex.sets)} × ${esc(ex.reps)}</span>
            <span class="ex-rest">${esc(ex.rest)}</span>
          </div>
          ${ex.cue ? `<div class="ex-cue">${esc(ex.cue)}</div>` : ""}
        </div>`).join("")}
    </div>`).join("");

  openModal(w.name, `
    <div class="flex flex-wrap mb-2" style="gap:5px">
      <span class="tag accent">${esc(w.focus)}</span>
      <span class="tag">${esc(w.level)}</span>
      <span class="tag">${w.minutes} min</span>
      ${w.equipment.map(e => `<span class="tag">${esc(e)}</span>`).join("")}
    </div>
    <p class="muted">${esc(w.summary)}</p>
    ${blocks}
    <div class="modal-actions">
      <button class="btn btn-primary" data-act="log-routine" data-id="${w.id}">Log this session</button>
      <span class="spacer"></span>
      <button class="btn btn-ghost" data-act="close-modal">Close</button>
    </div>`);
}

/* ---------------------------------------------------------------- recipes */

function viewRecipes() {
  const mealChips = ["All", ...RECIPE_MEALS].map(m =>
    `<button class="chip ${RECIPE_FILTER.meal === m ? "is-on" : ""}" data-meal="${esc(m)}">${esc(m)}</button>`).join("");
  const tagChips = ["All", ...RECIPE_TAGS].map(t =>
    `<button class="chip ${RECIPE_FILTER.tag === t ? "is-on" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("");

  const q = RECIPE_FILTER.q.trim().toLowerCase();
  const list = RECIPES.filter(r =>
    (RECIPE_FILTER.meal === "All" || r.meal === RECIPE_FILTER.meal) &&
    (RECIPE_FILTER.tag === "All" || r.tags.includes(RECIPE_FILTER.tag)) &&
    (!q || r.name.toLowerCase().includes(q) ||
      r.ingredients.some(i => i.toLowerCase().includes(q)) ||
      r.tags.some(t => t.toLowerCase().includes(q))));

  const cards = list.map(r => `
    <div class="rcard" data-recipe="${r.id}">
      <div class="rcard-head">
        <div class="rcard-meal">${esc(r.meal)} · ${r.timeMin} min</div>
        <div class="rcard-name">${esc(r.name)}</div>
      </div>
      <div class="rcard-tags">${r.tags.slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <div class="rcard-macros">
        <div class="macro"><div class="macro-v">${r.kcal}</div><div class="macro-l">kcal</div></div>
        <div class="macro"><div class="macro-v">${r.protein}g</div><div class="macro-l">protein</div></div>
        <div class="macro"><div class="macro-v">${r.carbs}g</div><div class="macro-l">carbs</div></div>
        <div class="macro"><div class="macro-v">${r.fat}g</div><div class="macro-l">fat</div></div>
      </div>
    </div>`).join("");

  return `
    <div class="section-head"><h2>Recipes</h2>
      <span class="sub">${list.length} of ${RECIPES.length} shown · macros are per serving</span></div>
    <div class="field mb-1">
      <input type="text" id="recipeSearch" placeholder="Search by name, ingredient or tag…" value="${esc(RECIPE_FILTER.q)}">
    </div>
    <div class="chips mb-1">${mealChips}</div>
    <div class="chips mb-2">${tagChips}</div>
    ${cards ? `<div class="grid grid-auto">${cards}</div>`
      : `<div class="empty"><span class="big">🥗</span>Nothing matches that search.</div>`}`;
}

function recipeModal(id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  openModal(r.name, `
    <div class="flex flex-wrap mb-2" style="gap:5px">
      <span class="tag accent">${esc(r.meal)}</span>
      <span class="tag">${r.timeMin} min</span>
      <span class="tag">serves ${r.serves}</span>
      ${r.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}
    </div>
    <div class="rcard-macros mb-2" style="border:1px solid var(--border);border-radius:var(--radius-sm)">
      <div class="macro"><div class="macro-v">${r.kcal}</div><div class="macro-l">kcal</div></div>
      <div class="macro"><div class="macro-v">${r.protein}g</div><div class="macro-l">protein</div></div>
      <div class="macro"><div class="macro-v">${r.carbs}g</div><div class="macro-l">carbs</div></div>
      <div class="macro"><div class="macro-v">${r.fat}g</div><div class="macro-l">fat</div></div>
    </div>
    <h3 class="mb-1" style="font-size:14px">Ingredients</h3>
    <ul class="clean mb-2">${r.ingredients.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
    <h3 class="mb-1" style="font-size:14px">Method</h3>
    <ol class="clean mb-2">${r.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
    ${r.tip ? `<div class="callout"><b>Tip:</b> ${esc(r.tip)}</div>` : ""}
    <div class="modal-actions">
      <span class="spacer"></span>
      <button class="btn btn-ghost" data-act="close-modal">Close</button>
    </div>`);
}

/* ---------------------------------------------------------------- rewards */

function viewRewards() {
  const key = STATE.active;
  const s = personalStats(key);
  const sh = sharedStats(personalStats("M"), personalStats("N"));
  const u = STATE.profiles[key].unit;
  const earned = new Set(s.badges.map(b => b.id));

  const badgeCards = BADGES.map(b => `
    <div class="badge ${earned.has(b.id) ? "earned" : "locked"}" title="${esc(b.desc)}">
      <div class="badge-ico">${b.icon}</div>
      <div class="badge-name">${esc(b.name)}</div>
      <div class="badge-desc">${esc(b.desc)}</div>
    </div>`).join("");

  const renderTreats = (scope, stats) => {
    let list = treatsFor(scope).map(t => ({ t, p: treatProgress(t, stats), claimed: isClaimed(t, key) }));
    if (REWARD_FILTER === "unlocked") list = list.filter(x => x.p.done && !x.claimed);
    if (REWARD_FILTER === "locked")   list = list.filter(x => !x.p.done);
    if (REWARD_FILTER === "claimed")  list = list.filter(x => x.claimed);

    list.sort((a, b) => (TIER_ORDER[a.t.tier] - TIER_ORDER[b.t.tier]) || (b.p.pct - a.p.pct));
    if (!list.length) return `<div class="empty">Nothing here with that filter.</div>`;

    return `<div class="grid grid-3">` + list.map(({ t, p, claimed }) => {
      const state = claimed ? "is-claimed" : p.done ? "is-unlocked" : "is-locked";
      return `<div class="treat ${state}" data-tier="${esc(t.tier || "bronze")}">
        <div class="treat-top">
          <span class="treat-ico">${esc(t.icon || "🎁")}</span>
          <div style="flex:1;min-width:0">
            <div class="treat-tier">${TIER_LABEL[t.tier] || "Bronze"}</div>
            <div class="treat-title">${esc(treatTitle(t, u))}</div>
          </div>
          ${claimed ? `<span class="ribbon claimed">Claimed</span>`
            : p.done ? `<span class="ribbon unlocked">Unlocked</span>` : ""}
        </div>
        <div class="treat-reward">${esc(t.reward)}</div>
        <div class="treat-foot">
          <div class="treat-prog">
            <div class="prog-bar"><i style="width:${p.pct}%"></i></div>
            <div class="prog-txt">${claimed ? `Claimed ${formatDate(claimed)}` : esc(treatProgressLabel(t, p, u))}</div>
          </div>
          ${p.done
            ? `<button class="btn btn-sm ${claimed ? "btn-ghost" : "btn-primary"}"
                 data-act="claim" data-id="${esc(t.id)}" data-scope="${scope}">
                 ${claimed ? "Undo" : "Claim"}</button>`
            : ""}
          ${t.custom ? `<button class="btn btn-sm btn-ghost" data-act="del-treat" data-id="${esc(t.id)}">✕</button>` : ""}
        </div>
      </div>`;
    }).join("") + `</div>`;
  };

  const filters = [["all", "All"], ["unlocked", "Ready to claim"], ["locked", "Still locked"], ["claimed", "Claimed"]]
    .map(([v, l]) => `<button class="chip ${REWARD_FILTER === v ? "is-on" : ""}" data-rfilter="${v}">${l}</button>`).join("");

  const lvl = s.level;
  const unlockedCount = treatsFor("personal").filter(t => treatProgress(t, s).done).length;
  const sharedUnlocked = treatsFor("shared").filter(t => treatProgress(t, sh).done).length;

  return `
    <div class="hero">
      <div class="hero-top">
        <span class="hero-level">Level ${lvl.level}</span>
        <span class="hero-name">${esc(lvl.name)}</span>
        <span class="hero-xp">${s.xp.toLocaleString()} XP</span>
      </div>
      <div class="hero-bar"><i style="width:${lvl.pct}%"></i></div>
      <div class="hero-next">${lvl.next
        ? `${(lvl.next.xp - s.xp).toLocaleString()} XP to ${esc(lvl.next.name)}`
        : "Top of the ladder."}</div>
      <div class="hero-chips">
        <span class="hero-chip">🏅 ${s.badges.length}/${BADGES.length} badges</span>
        <span class="hero-chip">🎁 ${unlockedCount} personal treats unlocked</span>
        <span class="hero-chip">💞 ${sharedUnlocked} shared treats unlocked</span>
      </div>
    </div>

    <div class="section-head"><h2>How XP works</h2></div>
    <div class="card small muted">
      <div class="flex flex-wrap" style="gap:18px">
        <span>⚖️ Weigh-in <b>+${XP_RULES.perWeighIn}</b></span>
        <span>💪 Workout <b>+${XP_RULES.perWorkout}</b></span>
        <span>⏱️ 45 min or longer <b>+${XP_RULES.longWorkoutBonus}</b></span>
        <span>✅ Weekly target <b>+${XP_RULES.perWeeklyTargetHit}</b></span>
        <span>📉 New best weight <b>+${XP_RULES.perNewLowWeight}</b></span>
        <span>🏅 Badge <b>+${XP_RULES.perBadge}</b></span>
      </div>
    </div>

    <div class="section-head"><h2>Your treats</h2>
      <span class="sub">${esc(STATE.profiles[key].name)}'s personal rewards</span>
      <span class="spacer"></span>
      <button class="btn btn-sm" data-act="add-treat">＋ Add your own</button>
    </div>
    <div class="chips mb-2">${filters}</div>
    ${renderTreats("personal", s)}

    <div class="section-head"><h2>Together</h2>
      <span class="sub">unlocked by ${esc(STATE.profiles.M.name)} and ${esc(STATE.profiles.N.name)} combined</span></div>
    <div class="card mb-2 small muted">
      <div class="flex flex-wrap" style="gap:18px">
        <span>Combined workouts: <b>${sh.combinedWorkoutsTotal}</b></span>
        <span>This month: <b>${sh.combinedWorkoutsThisMonth}</b></span>
        <span>Best month: <b>${sh.bestCombinedMonth}</b></span>
        <span>Weeks you both hit target: <b>${sh.currentBothTargetStreak}</b> now, <b>${sh.bestBothTargetStreak}</b> best</span>
      </div>
    </div>
    ${renderTreats("shared", sh)}

    <div class="section-head"><h2>Badges</h2>
      <span class="sub">${s.badges.length} of ${BADGES.length} earned</span></div>
    <div class="badge-grid">${badgeCards}</div>`;
}

/* --------------------------------------------------------------- settings */

function viewSettings() {
  const prof = key => {
    const p = STATE.profiles[key];
    const s = personalStats(key);
    return `
    <div class="card pad-lg">
      <div class="flex mb-2">
        <span class="tag" style="background:${key === "M" ? "var(--m-color)" : "var(--n-color)"};color:#fff">${key}</span>
        <b>${esc(p.name)}</b>
        <span class="spacer"></span>
        <span class="small dim">${s.weights.length} weigh-ins · ${s.workouts.length} workouts</span>
      </div>
      <div class="field">
        <label>Display name</label>
        <input type="text" data-set="name" data-p="${key}" value="${esc(p.name)}" maxlength="24">
      </div>
      <div class="field">
        <label>Units</label>
        <div class="seg">
          <button data-unit="lbs" data-p="${key}" class="${p.unit === "lbs" ? "is-on" : ""}">Pounds (lbs)</button>
          <button data-unit="kg"  data-p="${key}" class="${p.unit === "kg" ? "is-on" : ""}">Kilograms (kg)</button>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Goal weight (${p.unit})</label>
          <input type="number" step="0.1" data-set="goal" data-p="${key}"
                 value="${p.goalKg != null ? kgToUnit(p.goalKg, p.unit).toFixed(1) : ""}" placeholder="optional">
        </div>
        <div class="field">
          <label>Starting weight (${p.unit})</label>
          <input type="number" step="0.1" data-set="start" data-p="${key}"
                 value="${p.startKgOverride != null ? kgToUnit(p.startKgOverride, p.unit).toFixed(1) : ""}"
                 placeholder="${s.weights.length ? kgToUnit(s.weights[0].kg, p.unit).toFixed(1) + " (first entry)" : "first entry"}">
          <div class="hint">Leave blank to use your first weigh-in.</div>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Workouts per week target</label>
          <input type="number" min="1" max="14" step="1" data-set="target" data-p="${key}" value="${p.weeklyTarget}">
        </div>
        <div class="field">
          <label>Height (cm, for BMI)</label>
          <input type="number" min="80" max="260" step="1" data-set="height" data-p="${key}"
                 value="${p.heightCm != null ? p.heightCm : ""}" placeholder="optional">
          <div class="hint">${s.bmi ? `Current BMI ${s.bmi.toFixed(1)}` : "Optional."}</div>
        </div>
      </div>
    </div>`;
  };

  const hasData = STATE.profiles.M.weights.length || STATE.profiles.M.workouts.length ||
                  STATE.profiles.N.weights.length || STATE.profiles.N.workouts.length;

  return `
    <div class="section-head"><h2>Profiles</h2>
      <span class="sub">each of you can use different units — the app converts</span></div>
    <div class="grid grid-2">${prof("M")}${prof("N")}</div>

    <div class="section-head"><h2>Appearance</h2></div>
    <div class="card">
      <div class="field" style="margin-bottom:0">
        <label>Theme</label>
        <div class="seg">
          <button data-theme-set="auto"  class="${STATE.settings.theme === "auto" ? "is-on" : ""}">Auto</button>
          <button data-theme-set="light" class="${STATE.settings.theme === "light" ? "is-on" : ""}">Light</button>
          <button data-theme-set="dark"  class="${STATE.settings.theme === "dark" ? "is-on" : ""}">Dark</button>
        </div>
      </div>
    </div>

    <div class="section-head"><h2>Sync</h2>
      <span class="sub">share data between your phones</span></div>
    ${syncSettingsCard()}

    <div class="section-head"><h2>Backups</h2>
      <span class="sub">a file you keep, independent of sync</span></div>
    <div class="card pad-lg">
      <p class="muted small">
        ${SYNC.mode === "on"
          ? `Your data is synced to the server and also kept in this browser, so the app keeps
             working offline. A backup file is still worth having — it is the only copy that
             survives losing access to both.`
          : `Everything lives in this browser's local storage. That means it is private, works
             offline, and survives closing the tab — but it does <b>not</b> travel between devices,
             and clearing your browsing data will wipe it.`}
      </p>
      <div class="flex flex-wrap mt-2">
        <button class="btn btn-primary" data-act="export">⬇ Export backup (.json)</button>
        <button class="btn" data-act="import-merge">⬆ Import &amp; merge</button>
        <button class="btn" data-act="import-replace">⬆ Import &amp; replace</button>
      </div>
      <div class="hint mt-1">Merge keeps everything from both files and de-duplicates. Replace overwrites what is here.</div>

      <div class="divider"></div>

      <div class="flex flex-wrap">
        ${hasData ? "" : `<button class="btn" data-act="sample">🎲 Load sample data</button>`}
        <button class="btn btn-danger" data-act="wipe">Clear all data</button>
      </div>
      <div class="hint mt-1">
        ${hasData ? "Clearing removes both profiles' entries permanently. Export a backup first."
                  : "Sample data fills both profiles with twelve weeks of invented history so you can see how it all looks."}
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </div>

    <div class="section-head"><h2>About</h2></div>
    <div class="card small muted">
      <p><b>M &amp; N Fitness</b> — a private, offline tracker for two people.</p>
      <p>The recipe macros and workout plans are general guidance, not personalised medical or
      nutritional advice. If either of you has a health condition, is pregnant, or is coming back
      from injury, run the plan past a doctor or a qualified trainer first.</p>
      <p style="margin-bottom:0">Weight is stored internally in kilograms and converted for display,
      so switching units never changes your history.</p>
    </div>`;
}

/* ============================================================== interaction */

function bindView() {
  const view = $("#view");

  $$(".rcard", view).forEach(c => c.addEventListener("click", () => recipeModal(c.dataset.recipe)));
  $$(".wcard", view).forEach(c => c.addEventListener("click", e => {
    if (e.target.closest("button")) return;
    routineModal(c.dataset.routine);
  }));

  const search = $("#recipeSearch", view);
  if (search) {
    search.addEventListener("input", e => {
      RECIPE_FILTER.q = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const again = $("#recipeSearch");
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  }

  const cmp = $("#cmpToggle", view);
  if (cmp) cmp.addEventListener("change", e => { CHART_COMPARE = e.target.checked; render(); });

  $$("[data-range]", view).forEach(b =>
    b.addEventListener("click", () => { CHART_RANGE = b.dataset.range; render(); }));
  $$("[data-meal]", view).forEach(b =>
    b.addEventListener("click", () => { RECIPE_FILTER.meal = b.dataset.meal; render(); }));
  $$("[data-tag]", view).forEach(b =>
    b.addEventListener("click", () => { RECIPE_FILTER.tag = b.dataset.tag; render(); }));
  $$("[data-wfocus]", view).forEach(b =>
    b.addEventListener("click", () => { WORKOUT_FILTER.focus = b.dataset.wfocus; render(); }));
  $$("[data-wlevel]", view).forEach(b =>
    b.addEventListener("click", () => { WORKOUT_FILTER.level = b.dataset.wlevel; render(); }));
  $$("[data-rfilter]", view).forEach(b =>
    b.addEventListener("click", () => { REWARD_FILTER = b.dataset.rfilter; render(); }));

  $$("[data-theme-set]", view).forEach(b => b.addEventListener("click", () => {
    STATE.settings.theme = b.dataset.themeSet;
    STATE.settings.themeTouched = true;
    saveState(); applyTheme(); render();
  }));

  $$("[data-unit]", view).forEach(b => b.addEventListener("click", () => {
    const p = STATE.profiles[b.dataset.p];
    p.unit = b.dataset.unit;
    p.settingsUpdatedAt = now();
    saveState(); render(); scheduleSync();
  }));

  $$("[data-set]", view).forEach(inp => inp.addEventListener("change", () => {
    const p = STATE.profiles[inp.dataset.p];
    const raw = inp.value.trim();
    const num = parseFloat(raw);
    switch (inp.dataset.set) {
      case "name":   p.name = raw || inp.dataset.p; break;
      case "goal":   p.goalKg = raw === "" ? null : unitToKg(num, p.unit); break;
      case "start":  p.startKgOverride = raw === "" ? null : unitToKg(num, p.unit); break;
      case "target": p.weeklyTarget = Math.max(1, Math.min(14, Math.round(num) || 3)); break;
      case "height": p.heightCm = raw === "" ? null : Math.round(num); break;
    }
    p.settingsUpdatedAt = now();
    mutate(() => {});
  }));

  const file = $("#importFile", view);
  if (file) file.addEventListener("change", onImportFile);

  bindSyncUI(view);
  bindChart(view);
  renderSyncBar();
}

function bindChart(view) {
  const wrap = $("#chartWrap", view);
  if (!wrap) return;
  const tip = $("#chartTip", wrap);

  const show = el => {
    const r = el.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    const note = el.dataset.note;
    tip.innerHTML = `<b>${esc(el.dataset.v)} ${esc(el.dataset.u)}</b> · ${esc(el.dataset.n)}<br>
      <span class="dim">${formatDate(el.dataset.d)}${note ? ` · ${esc(note)}` : ""}</span>`;
    tip.style.left = (r.left + r.width / 2 - w.left) + "px";
    tip.style.top = (r.top - w.top) + "px";
    tip.classList.add("on");
  };

  $$(".hit", wrap).forEach(el => {
    el.addEventListener("mouseenter", () => show(el));
    el.addEventListener("click", () => show(el));
    el.addEventListener("mouseleave", () => tip.classList.remove("on"));
  });
  wrap.addEventListener("mouseleave", () => tip.classList.remove("on"));
}

async function onAction(e) {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const id = btn.dataset.id;

  switch (btn.dataset.act) {
    case "goto":         TAB = btn.dataset.tab; render(); window.scrollTo({ top: 0 }); break;
    case "log-weight":   openWeightForm(); break;
    case "log-workout":  openWorkoutForm(); break;
    case "log-routine":  closeModal(); openWorkoutForm(null, id); break;
    case "view-routine": routineModal(id); break;
    case "edit-weight":  openWeightForm(id); break;
    case "edit-workout": openWorkoutForm(id); break;
    case "close-modal":  closeModal(); break;

    case "toggle-unit": {
      const p = activeProfile();
      p.unit = p.unit === "lbs" ? "kg" : "lbs";
      p.settingsUpdatedAt = now();
      saveState(); render(); scheduleSync();
      break;
    }

    case "del-weight": {
      const p = activeProfile();
      const w = p.weights.find(x => x.id === id);
      if (!w) break;
      if (!await confirmDialog("Delete weigh-in?",
        `${fmtWeight(w.kg, p.unit)} on ${formatDate(w.date)} will be removed.`, "Delete", true)) break;
      mutate(() => {
        p.weights = p.weights.filter(x => x.id !== id);
        p.deletedWeights[id] = now();      // tombstone, or sync would restore it
      });
      break;
    }

    case "del-workout": {
      const p = activeProfile();
      const w = p.workouts.find(x => x.id === id);
      if (!w) break;
      if (!await confirmDialog("Delete session?",
        `"${w.title || "Workout"}" on ${formatDate(w.date)} will be removed.`, "Delete", true)) break;
      mutate(() => {
        p.workouts = p.workouts.filter(x => x.id !== id);
        p.deletedWorkouts[id] = now();     // tombstone, or sync would restore it
      });
      break;
    }

    case "claim": {
      const scope = btn.dataset.scope;
      const t = treatsFor(scope).find(x => x.id === id);
      if (!t) break;
      const already = isClaimed(t, STATE.active);
      setClaimed(t, STATE.active, already ? null : todayISO());
      if (!already) toast(t.icon || "🎁", "Treat claimed — enjoy it", t.reward, true);
      render();
      break;
    }

    case "add-treat":   openTreatForm(); break;
    case "del-treat": {
      if (!await confirmDialog("Delete treat?",
        "This removes the treat you added. The built-in ones are unaffected.", "Delete", true)) break;
      mutate(() => {
        const t = STATE.customTreats.find(x => x.id === id);
        if (t) { t.deleted = true; t.updatedAt = now(); }   // soft delete so it syncs
      });
      break;
    }

    case "export": exportData(); break;
    case "import-merge":   window.__importMode = "merge";   $("#importFile").click(); break;
    case "import-replace": window.__importMode = "replace"; $("#importFile").click(); break;

    case "sample":
      if (!await confirmDialog("Load sample data?",
        "Both profiles get twelve weeks of invented history so you can see how everything looks. You can clear it in one click.",
        "Load it")) break;
      mutate(() => loadSampleData());
      toast("🎲", "Sample data loaded", "Clear it any time from Settings");
      break;

    case "wipe":
      if (!await confirmDialog("Delete all data?",
        "Every weigh-in and workout for both profiles will be erased. This cannot be undone — export a backup first if you are unsure.",
        "Delete everything", true)) break;
      if (!await confirmDialog("Are you certain?",
        "Last chance. Nothing is recoverable after this.", "Yes, erase it all", true)) break;
      clearAllData();
      document.body.dataset.active = STATE.active;
      applyTheme(); render();
      toast("🗑", "All data cleared");
      break;
  }
}

async function onImportFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const mode = window.__importMode || "merge";
  if (mode === "replace" && !await confirmDialog("Replace everything?",
      `"${file.name}" will overwrite all data currently in the app.`, "Replace", true)) {
    e.target.value = ""; return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      mutate(() => importData(reader.result, mode));
      document.body.dataset.active = STATE.active;
      applyTheme();
      toast("✅", mode === "merge" ? "Data merged" : "Data replaced");
    } catch (err) {
      console.error(err);
      toast("⚠️", "That file could not be read", "It does not look like an M & N Fitness backup");
    }
    e.target.value = "";
  };
  reader.onerror = () => toast("⚠️", "Could not read that file");
  reader.readAsText(file);
}

/* -------------------------------------------------------------- modal core */

let MODAL_ON_CLOSE = null;

function openModal(title, html) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = html;
  $("#modalBackdrop").hidden = false;
  document.body.style.overflow = "hidden";
  const first = $("#modalBody input, #modalBody select");
  if (first) setTimeout(() => first.focus(), 60);
}

function closeModal() {
  $("#modalBackdrop").hidden = true;
  $("#modalBody").innerHTML = "";
  document.body.style.overflow = "";
  const cb = MODAL_ON_CLOSE;
  MODAL_ON_CLOSE = null;
  if (cb) cb();
}

/* An in-app replacement for window.confirm. Sandboxed frames — a published
   page, some embeds — can block native dialogs outright, which would silently
   turn every destructive action into a no-op. Dismissing counts as "no". */
function confirmDialog(title, message, confirmLabel, danger) {
  return new Promise(resolve => {
    openModal(title, `
      <p class="muted" style="margin-bottom:0">${esc(message)}</p>
      <div class="modal-actions">
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" id="cfmYes">${esc(confirmLabel || "Confirm")}</button>
        <span class="spacer"></span>
        <button class="btn btn-ghost" id="cfmNo">Cancel</button>
      </div>`);

    let done = false;
    const finish = v => {
      if (done) return;
      done = true;
      MODAL_ON_CLOSE = null;      // cleared first, or closeModal would answer for us
      closeModal();
      resolve(v);
    };
    MODAL_ON_CLOSE = () => finish(false);
    $("#cfmYes").addEventListener("click", () => finish(true));
    $("#cfmNo").addEventListener("click", () => finish(false));
    setTimeout(() => { const y = $("#cfmYes"); if (y) y.focus(); }, 60);
  });
}

/* ------------------------------------------------------------- weight form */

function openWeightForm(editId) {
  const p = activeProfile();
  const existing = editId ? p.weights.find(w => w.id === editId) : null;
  const u = p.unit;
  const last = sortedWeights(p).slice(-1)[0];

  openModal(existing ? "Edit weigh-in" : `Log weigh-in — ${p.name}`, `
    <div class="field-row">
      <div class="field">
        <label>Date</label>
        <input type="date" id="wDate" value="${existing ? existing.date : todayISO()}" max="${todayISO()}">
      </div>
      <div class="field">
        <label>Weight (${u})</label>
        <input type="number" id="wVal" step="0.1" inputmode="decimal"
               value="${existing ? kgToUnit(existing.kg, u).toFixed(1) : ""}"
               placeholder="${last ? kgToUnit(last.kg, u).toFixed(1) : u === "lbs" ? "175.0" : "80.0"}">
      </div>
    </div>
    <div class="field">
      <label>Note <span class="dim">(optional)</span></label>
      <input type="text" id="wNote" maxlength="80" value="${existing ? esc(existing.note || "") : ""}"
             placeholder="morning, after holiday, post-workout…">
    </div>
    <div class="callout">Weigh in at the same time of day — first thing, before breakfast, is the most consistent.
      Day-to-day swings of a kilo or two are water, not fat.</div>
    <div class="modal-actions">
      <button class="btn btn-primary" id="wSave">${existing ? "Save changes" : "Log it"}</button>
      <span class="spacer"></span>
      <button class="btn btn-ghost" data-act="close-modal">Cancel</button>
    </div>`);

  $("#wSave").addEventListener("click", () => {
    const date = $("#wDate").value;
    const val = parseFloat($("#wVal").value);
    if (!date || !Number.isFinite(val) || val <= 0) {
      toast("⚠️", "Enter a date and a weight", "Both are needed to save"); return;
    }
    const kg = unitToKg(val, u);
    if (kg < 20 || kg > 400) {
      toast("⚠️", "That weight looks out of range", `Expected roughly ${u === "lbs" ? "44–880 lbs" : "20–400 kg"} — check the unit`); return;
    }
    const note = $("#wNote").value.trim();

    mutate(() => {
      if (existing) Object.assign(existing, { date, kg, note, updatedAt: now() });
      else p.weights.push({ id: uid(), date, kg, note, updatedAt: now() });
    });
    closeModal();
    if (!existing) toast("⚖️", `Logged ${fmtWeight(kg, u)}`, `+${XP_RULES.perWeighIn} XP`);
  });
}

/* ------------------------------------------------------------ workout form */

function openWorkoutForm(editId, presetRoutineId) {
  const p = activeProfile();
  const existing = editId ? p.workouts.find(w => w.id === editId) : null;
  const preset = presetRoutineId ? WORKOUTS.find(w => w.id === presetRoutineId) : null;
  const routineId = existing ? existing.routineId : (preset ? preset.id : "");

  const options = `<option value="">Custom / other</option>` + WORKOUTS.map(w =>
    `<option value="${w.id}" ${routineId === w.id ? "selected" : ""}>${esc(w.name)}</option>`).join("");

  const intensities = ["Easy", "Moderate", "Hard"];
  const current = existing ? existing.intensity : "Moderate";

  openModal(existing ? "Edit session" : `Log workout — ${p.name}`, `
    <div class="field">
      <label>Routine</label>
      <select id="kRoutine">${options}</select>
    </div>
    <div class="field">
      <label>What did you do?</label>
      <input type="text" id="kTitle" maxlength="60"
             value="${esc(existing ? existing.title : (preset ? preset.name : ""))}"
             placeholder="e.g. Push day, swimming, long walk">
    </div>
    <div class="field-row">
      <div class="field">
        <label>Date</label>
        <input type="date" id="kDate" value="${existing ? existing.date : todayISO()}" max="${todayISO()}">
      </div>
      <div class="field">
        <label>Minutes</label>
        <input type="number" id="kMin" min="1" max="480" step="5"
               value="${existing ? existing.minutes : (preset ? preset.minutes : 60)}">
      </div>
    </div>
    <div class="field">
      <label>How did it feel?</label>
      <div class="seg" id="kIntensity">
        ${intensities.map(i => `<button type="button" data-i="${i}" class="${current === i ? "is-on" : ""}">${i}</button>`).join("")}
      </div>
    </div>
    <div class="field">
      <label>Note <span class="dim">(optional)</span></label>
      <input type="text" id="kNote" maxlength="80" value="${esc(existing ? existing.note || "" : "")}"
             placeholder="PB on squats, knee felt fine, short on time…">
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary" id="kSave">${existing ? "Save changes" : "Log it"}</button>
      <span class="spacer"></span>
      <button class="btn btn-ghost" data-act="close-modal">Cancel</button>
    </div>`);

  let intensity = current;
  $$("#kIntensity button").forEach(b => b.addEventListener("click", () => {
    intensity = b.dataset.i;
    $$("#kIntensity button").forEach(x => x.classList.toggle("is-on", x === b));
  }));

  $("#kRoutine").addEventListener("change", e => {
    const w = WORKOUTS.find(x => x.id === e.target.value);
    if (w) { $("#kTitle").value = w.name; $("#kMin").value = w.minutes; }
  });

  $("#kSave").addEventListener("click", () => {
    const date = $("#kDate").value;
    const minutes = parseInt($("#kMin").value, 10);
    if (!date || !Number.isFinite(minutes) || minutes <= 0) {
      toast("⚠️", "Enter a date and a duration", "Both are needed to save"); return;
    }
    const rid = $("#kRoutine").value || null;
    const title = $("#kTitle").value.trim() ||
      (rid ? WORKOUTS.find(w => w.id === rid).name : "Workout");
    const note = $("#kNote").value.trim();

    mutate(() => {
      if (existing) Object.assign(existing, { date, minutes, routineId: rid, title, intensity, note, updatedAt: now() });
      else p.workouts.push({ id: uid(), date, routineId: rid, title, minutes, intensity, note, updatedAt: now() });
    });
    closeModal();
    if (!existing) {
      const bonus = minutes >= XP_RULES.longWorkoutMinutes ? XP_RULES.longWorkoutBonus : 0;
      toast("💪", `${title} logged`, `+${XP_RULES.perWorkout + bonus} XP`);
    }
  });
}

/* -------------------------------------------------------- custom treat form */

function openTreatForm() {
  const u = activeProfile().unit;
  const opts = CONDITION_TYPES.map(c =>
    `<option value="${c.value}" data-scope="${c.scope}" data-hint="${c.unitHint}">${esc(c.label)}</option>`).join("");

  openModal("Add your own treat", `
    <div class="field">
      <label>Reward</label>
      <input type="text" id="tReward" maxlength="120" placeholder="e.g. New running shoes, a weekend away, control of the remote for a week">
    </div>
    <div class="field">
      <label>Short title</label>
      <input type="text" id="tTitle" maxlength="60" placeholder="e.g. Twenty sessions done">
    </div>
    <div class="field">
      <label>Unlocked by</label>
      <select id="tCond">${opts}</select>
    </div>
    <div class="field-row">
      <div class="field">
        <label>Target <span class="dim" id="tUnitHint">workouts</span></label>
        <input type="number" id="tVal" min="1" step="1" value="10">
      </div>
      <div class="field">
        <label>Tier</label>
        <select id="tTier">
          <option value="bronze">Bronze</option>
          <option value="silver" selected>Silver</option>
          <option value="gold">Gold</option>
          <option value="legendary">Legendary</option>
        </select>
      </div>
    </div>
    <div class="field">
      <label>Icon</label>
      <input type="text" id="tIcon" maxlength="4" value="🎁" style="width:80px;text-align:center;font-size:20px">
    </div>
    <div class="callout" id="tScopeNote">Personal — tracked against ${esc(activeProfile().name)}'s numbers only.</div>
    <div class="modal-actions">
      <button class="btn btn-primary" id="tSave">Add treat</button>
      <span class="spacer"></span>
      <button class="btn btn-ghost" data-act="close-modal">Cancel</button>
    </div>`);

  const syncHints = () => {
    const opt = $("#tCond").selectedOptions[0];
    const scope = opt.dataset.scope;
    const hint = opt.dataset.hint;
    $("#tUnitHint").textContent = hint === "weight" ? u : hint === "none" ? "" : hint;
    $("#tVal").disabled = hint === "none";
    $("#tScopeNote").textContent = scope === "shared"
      ? `Together — tracked against ${STATE.profiles.M.name} and ${STATE.profiles.N.name} combined.`
      : `Personal — tracked against ${activeProfile().name}'s numbers only.`;
  };
  $("#tCond").addEventListener("change", syncHints);
  syncHints();

  $("#tSave").addEventListener("click", () => {
    const reward = $("#tReward").value.trim();
    const title = $("#tTitle").value.trim();
    if (!reward || !title) { toast("⚠️", "Give it a title and a reward", "Both fields are needed"); return; }
    const opt = $("#tCond").selectedOptions[0];
    const type = opt.value;
    const hint = opt.dataset.hint;
    let value = parseFloat($("#tVal").value);
    if (hint === "none") value = 1;
    if (!Number.isFinite(value) || value <= 0) { toast("⚠️", "Enter a target above zero"); return; }
    if (hint === "weight") value = unitToKg(value, u);

    mutate(() => {
      STATE.customTreats.push({
        id: "c-" + uid(),
        scope: opt.dataset.scope,
        tier: $("#tTier").value,
        icon: $("#tIcon").value.trim() || "🎁",
        title, reward,
        custom: true,
        deleted: false,
        updatedAt: now(),
        condition: { type, value }
      });
    });
    closeModal();
    toast("🎁", "Treat added");
  });
}

/* Start as soon as the DOM is usable. Checking readyState first matters
   because DOMContentLoaded may already have fired by the time this file
   runs — in which case the event would never arrive and nothing renders. */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
