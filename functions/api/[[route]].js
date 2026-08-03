/* Cloudflare Pages Function — the whole backend.
 *
 * Served from the same origin as the app, which is the point: no CORS, no
 * preflight, and the passphrase lives in an httpOnly cookie that page
 * JavaScript cannot read.
 *
 * Routes (all under /api):
 *   POST /api/login    { passphrase }  -> sets the auth cookie
 *   POST /api/logout                   -> clears it
 *   GET  /api/state                    -> { state, rev, updatedAt }
 *   PUT  /api/state    { state }       -> stores it, returns the new rev
 *
 * Required bindings on the Pages project:
 *   KV namespace  FITNESS
 *   Secret        PASSPHRASE
 */

const COOKIE = "mn_auth";
const MAX_BYTES = 4 * 1024 * 1024;      // KV's limit is 25 MB; this is far more than the app can produce

export async function onRequest(context) {
  const { request, env, params } = context;
  const route = Array.isArray(params.route) ? params.route.join("/") : (params.route || "");

  if (!env.PASSPHRASE) return json({ error: "server_not_configured" }, 500);
  if (!env.FITNESS) return json({ error: "storage_not_configured" }, 500);

  try {
    if (route === "login")  return await handleLogin(request, env);
    if (route === "logout") return handleLogout();
    if (route === "state")  return await handleState(request, env);
    return json({ error: "not_found" }, 404);
  } catch (err) {
    return json({ error: "server_error", detail: String(err && err.message || err) }, 500);
  }
}

/* --------------------------------------------------------------- helpers */

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

/* The cookie holds an HMAC of a fixed string keyed by the passphrase, never
   the passphrase itself — so a leaked cookie cannot be read back into the
   secret, and rotating PASSPHRASE invalidates every existing session. */
async function token(secret) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("mn-fitness-auth-v1"));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

/* Length-independent comparison, so response timing does not leak how much of
   the value matched. */
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function authed(request, env) {
  const got = readCookie(request, COOKIE);
  if (!got) return false;
  return safeEqual(got, await token(env.PASSPHRASE));
}

/* ---------------------------------------------------------------- routes */

async function handleLogin(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }

  const supplied = body && typeof body.passphrase === "string" ? body.passphrase : "";
  if (!safeEqual(await token(supplied), await token(env.PASSPHRASE))) {
    /* Small delay so this endpoint is not a fast oracle for guessing. */
    await new Promise(r => setTimeout(r, 600));
    return json({ error: "unauthorized" }, 401);
  }

  const value = await token(env.PASSPHRASE);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "set-cookie": `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`
    }
  });
}

function handleLogout() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "set-cookie": `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`
    }
  });
}

async function handleState(request, env) {
  if (!await authed(request, env)) return json({ error: "unauthorized" }, 401);

  if (request.method === "GET") {
    const raw = await env.FITNESS.get("state");
    if (!raw) return json({ state: null, rev: 0, updatedAt: null });
    try {
      return json(JSON.parse(raw));
    } catch {
      return json({ state: null, rev: 0, updatedAt: null });
    }
  }

  if (request.method === "PUT") {
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: "too_large" }, 413);

    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body.state !== "object" || body.state === null || !body.state.profiles) {
      return json({ error: "bad_state" }, 400);
    }

    /* rev is advisory — the client merges rather than locking, so this is for
       diagnostics and for spotting a device that is wildly out of date. */
    let rev = 0;
    const existing = await env.FITNESS.get("state");
    if (existing) {
      try { rev = Number(JSON.parse(existing).rev) || 0; } catch { rev = 0; }
    }

    const record = { state: body.state, rev: rev + 1, updatedAt: new Date().toISOString() };
    await env.FITNESS.put("state", JSON.stringify(record));
    return json({ ok: true, rev: record.rev, updatedAt: record.updatedAt });
  }

  return json({ error: "method_not_allowed" }, 405);
}
