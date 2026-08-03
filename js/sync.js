/* Cloud sync against the Pages Function in /functions/api.

   The cycle is always: pull remote → merge → push if we changed anything.
   Because mergeStates() is order-independent and repeatable, two devices
   syncing at the same moment cannot lose data — whichever push lands second
   already contains the first one's entries, and if a push is overwritten the
   next cycle restores it. That is why there is no locking here.

   The app must stay fully usable with no backend at all: opening index.html
   straight off the disk, or before the passphrase is entered. Every failure
   path below therefore degrades to plain local-only operation rather than
   blocking the UI. */

const SYNC = {
  mode: "unknown",     // unknown | off (no backend) | locked (needs passphrase) | on
  busy: false,
  lastAt: null,
  lastError: null,
  pending: false
};

const SYNC_DEBOUNCE_MS = 2500;
let syncTimer = null;

function syncAvailable() { return SYNC.mode === "on"; }

async function apiFetch(path, options) {
  const res = await fetch(path, Object.assign({
    credentials: "same-origin",
    headers: { "content-type": "application/json" }
  }, options || {}));
  return res;
}

/* Works out whether there is a backend at all, and whether we are signed in.
   A network error or a non-JSON response means we are running from a file or
   a plain static host: local-only, no error shown. */
async function syncProbe() {
  try {
    const res = await apiFetch("/api/state", { method: "GET" });
    if (res.status === 401) { SYNC.mode = "locked"; return; }
    if (!res.ok) { SYNC.mode = "off"; return; }
    const body = await res.json();
    if (!body || typeof body !== "object" || !("state" in body)) { SYNC.mode = "off"; return; }
    SYNC.mode = "on";
  } catch {
    SYNC.mode = "off";
  }
}

async function syncLogin(passphrase) {
  const res = await apiFetch("/api/login", {
    method: "POST",
    body: JSON.stringify({ passphrase })
  });
  if (res.status === 401) throw new Error("That passphrase does not match.");
  if (!res.ok) throw new Error("Could not reach the server.");
  SYNC.mode = "on";
  await syncNow();
}

async function syncLogout() {
  try { await apiFetch("/api/logout", { method: "POST" }); } catch {}
  SYNC.mode = "locked";
  SYNC.lastAt = null;
  render();
}

/* Merge a remote payload into the local state, saving and repainting only
   when it actually changed something. Returns true if local was updated. */
async function applyRemote(remote) {
  if (!remote || !remote.profiles) return false;
  const before = stateFingerprint(STATE);
  const merged = mergeStates(STATE, remote);
  const after = stateFingerprint(merged);
  if (before === after) return false;

  /* Purely local preferences never travel — they belong to this device. */
  merged.active = STATE.active;
  merged.settings = STATE.settings;
  STATE = merged;
  saveState();
  return true;
}

async function syncNow(opts) {
  const quiet = opts && opts.quiet;
  if (SYNC.mode === "off") return;
  if (SYNC.busy) { SYNC.pending = true; return; }

  SYNC.busy = true;
  SYNC.lastError = null;
  if (!quiet) renderSyncBar();

  try {
    const res = await apiFetch("/api/state", { method: "GET" });
    if (res.status === 401) { SYNC.mode = "locked"; render(); return; }
    if (!res.ok) throw new Error(`Server returned ${res.status}`);

    const body = await res.json();
    const changedLocally = await applyRemote(body.state);

    /* Push when we hold anything the server does not. Comparing fingerprints
       rather than timestamps means an idle device never writes, which keeps
       us well inside the free tier's write budget. */
    const remoteFp = body.state && body.state.profiles
      ? stateFingerprint(migrate(JSON.parse(JSON.stringify(body.state))))
      : null;
    const localFp = stateFingerprint(STATE);

    if (remoteFp !== localFp) {
      const put = await apiFetch("/api/state", {
        method: "PUT",
        body: JSON.stringify({ state: exportableState() })
      });
      if (put.status === 401) { SYNC.mode = "locked"; render(); return; }
      if (!put.ok) throw new Error(`Upload failed (${put.status})`);
    }

    SYNC.mode = "on";
    SYNC.lastAt = Date.now();
    if (changedLocally) render();
  } catch (err) {
    console.warn("Sync failed", err);
    SYNC.lastError = err.message || "Sync failed";
  } finally {
    SYNC.busy = false;
    renderSyncBar();
    if (SYNC.pending) { SYNC.pending = false; setTimeout(() => syncNow({ quiet: true }), 400); }
  }
}

/* The shared payload: everything except this device's own preferences. */
function exportableState() {
  const copy = JSON.parse(JSON.stringify(STATE));
  delete copy.active;
  delete copy.settings;
  return copy;
}

function scheduleSync() {
  if (SYNC.mode !== "on") return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNow({ quiet: true }), SYNC_DEBOUNCE_MS);
  renderSyncBar();
}

/* -------------------------------------------------------------------- UI */

function syncLabel() {
  if (SYNC.mode === "off") return { icon: "📴", text: "This device only", tone: "dim" };
  if (SYNC.mode === "locked") return { icon: "🔒", text: "Sync locked", tone: "warn" };
  if (SYNC.busy) return { icon: "⟳", text: "Syncing…", tone: "dim" };
  if (SYNC.lastError) return { icon: "⚠️", text: "Sync failed", tone: "bad" };
  if (SYNC.lastAt) {
    const mins = Math.round((Date.now() - SYNC.lastAt) / 60000);
    return { icon: "✅", text: mins < 1 ? "Synced just now" : `Synced ${mins}m ago`, tone: "good" };
  }
  return { icon: "☁️", text: "Sync on", tone: "dim" };
}

/* Updates just the status pill without repainting the whole view — this is
   called on a timer and mid-typing, so a full render would steal focus. */
function renderSyncBar() {
  const el = document.getElementById("syncPill");
  if (!el) return;
  const l = syncLabel();
  el.dataset.tone = l.tone;
  el.title = SYNC.lastError || l.text;
  el.innerHTML = `<span class="sync-ico">${l.icon}</span><span class="sync-txt">${esc(l.text)}</span>`;
}

function syncSettingsCard() {
  const l = syncLabel();
  if (SYNC.mode === "off") {
    return `<div class="card pad-lg">
      <div class="flex mb-1"><b>Sync</b><span class="spacer"></span>
        <span class="tag">Not available here</span></div>
      <p class="muted small" style="margin-bottom:0">
        You are running the app from a file or a host without the sync backend, so
        everything stays on this device. Open the hosted address to sync with
        ${esc(STATE.profiles[otherKey()].name)}, or keep using export and import below.
      </p>
    </div>`;
  }

  if (SYNC.mode === "locked") {
    return `<div class="card pad-lg">
      <div class="flex mb-2"><b>Sync</b><span class="spacer"></span>
        <span class="tag">🔒 Locked</span></div>
      <p class="muted small">Enter the shared passphrase to sync this device with
        ${esc(STATE.profiles.M.name)} and ${esc(STATE.profiles.N.name)}'s other devices.</p>
      <div class="field">
        <label for="syncPass">Passphrase</label>
        <input type="password" id="syncPass" autocomplete="current-password" placeholder="the phrase you both agreed on">
      </div>
      <button class="btn btn-primary" id="syncLoginBtn">Unlock sync</button>
      <div class="hint mt-1">Stored as a secure cookie on this device only — never in the page.</div>
    </div>`;
  }

  return `<div class="card pad-lg">
    <div class="flex mb-1"><b>Sync</b><span class="spacer"></span>
      <span class="tag" style="color:var(--good)">${l.icon} ${esc(l.text)}</span></div>
    <p class="muted small">
      Changes upload a couple of seconds after you make them, and this device pulls
      whenever you open or return to the app.
      ${SYNC.lastError ? `<br><span style="color:var(--bad)">Last attempt failed: ${esc(SYNC.lastError)}</span>` : ""}
    </p>
    <div class="flex flex-wrap mt-2">
      <button class="btn" id="syncNowBtn">⟳ Sync now</button>
      <button class="btn btn-ghost" id="syncOutBtn">Sign out of sync</button>
    </div>
  </div>`;
}

function bindSyncUI(view) {
  const loginBtn = document.getElementById("syncLoginBtn");
  if (loginBtn) {
    const submit = async () => {
      const input = document.getElementById("syncPass");
      const pass = input.value.trim();
      if (!pass) { toast("⚠️", "Enter the passphrase"); return; }
      loginBtn.disabled = true;
      loginBtn.textContent = "Checking…";
      try {
        await syncLogin(pass);
        toast("☁️", "Sync unlocked", "This device is now connected");
        render();
      } catch (err) {
        toast("⚠️", err.message || "Could not unlock sync");
        loginBtn.disabled = false;
        loginBtn.textContent = "Unlock sync";
      }
    };
    loginBtn.addEventListener("click", submit);
    const input = document.getElementById("syncPass");
    if (input) input.addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  }

  const nowBtn = document.getElementById("syncNowBtn");
  if (nowBtn) nowBtn.addEventListener("click", async () => {
    await syncNow();
    if (SYNC.lastError) toast("⚠️", "Sync failed", SYNC.lastError);
    else toast("✅", "Up to date");
    render();
  });

  const outBtn = document.getElementById("syncOutBtn");
  if (outBtn) outBtn.addEventListener("click", async () => {
    if (!await confirmDialog("Sign out of sync?",
      "This device keeps its data but stops sharing it until you enter the passphrase again.",
      "Sign out")) return;
    await syncLogout();
    toast("🔒", "Sync signed out");
  });
}

/* Pull on return to the app — the common case is picking your phone back up
   after the other person has logged something. */
function initSync() {
  syncProbe()
    .then(() => (SYNC.mode === "on" ? syncNow({ quiet: true }) : null))
    .then(() => { render(); renderSyncBar(); });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && SYNC.mode === "on") syncNow({ quiet: true });
  });
  window.addEventListener("online", () => { if (SYNC.mode === "on") syncNow({ quiet: true }); });

  setInterval(renderSyncBar, 30000);
}
