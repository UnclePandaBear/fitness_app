# M & N Fitness

A private fitness tracker built for two people — M and N. Weight tracking in lbs or kg,
a recipe library, hour-long gym sessions, and a reward system that unlocks real-world
treats as you hit milestones. Syncs between your phones.

No framework, no build step, no npm. It is plain HTML, CSS and JavaScript.

---

## Running it

**Locally** — double-click `index.html`. Works offline, data stays in that browser.
Sync is off in this mode, which the Settings tab tells you.

**Hosted** — see [Deploying](#deploying) below. That's what gives you sync, a proper
home-screen app, and offline support.

---

## The tabs

| Tab | What's in it |
|---|---|
| **Home** | Level and XP, current weight, this week's progress, closest treats, M-vs-N comparison, recent activity |
| **Weight** | Chart with goal line and 7-point trend, full weigh-in history, edit/delete any entry |
| **Train** | 12 hour-long routines with full set/rep/rest breakdowns, plus your workout log |
| **Recipes** | 24 healthy recipes with macros, filterable by meal, tag, or ingredient search |
| **Rewards** | Badges, personal treats, shared treats, and a builder for your own |
| **Settings** | Names, units, goals, weekly targets, theme, sync, backups |

The two round buttons at the bottom right log a weigh-in (⚖️) or a workout (＋) from anywhere.

## Units

Each profile picks lbs or kg independently — M can use pounds while N uses kilograms.
Weight is stored internally in kilograms and converted only for display, so switching
units never alters your history.

## Gamification

12 levels, 21 badges, 21 treats.

| Action | XP |
|---|---|
| Weigh-in | +10 |
| Workout | +25 |
| Session of 45 min or more | +10 bonus |
| Hitting your weekly workout target | +50 |
| A new best weight in your goal direction | +20 |
| Earning a badge | +100 |

**Treats** are the real-world rewards — unlocked by your data, then claimed by hand when
you actually cash one in. Seven of them are **shared**, unlocked by M and N's combined
numbers: a date night at 20 combined workouts in a month, a weekend away for four straight
weeks where you both hit target. Add your own from Rewards → Add your own.

Nothing about XP, badges or treat progress is stored — it is recalculated from your raw
logs on every render, so correcting a mistyped entry rewinds whatever it earned.

---

## Deploying

Hosting is **Cloudflare Pages** (static app) with **Pages Functions** (the sync API) and
**Workers KV** (storage). All free, nothing sleeps, no credit card. The source of truth
stays on GitHub — Cloudflare builds from it.

The API lives on the same origin as the app, which is why there is no CORS handling
anywhere and why the passphrase can live in an httpOnly cookie the page cannot read.

### 1. Push this folder to GitHub

Make it the repository root, so `index.html` sits at the top level.

### 2. Create a KV namespace

Cloudflare dashboard → **Workers & Pages** → **KV** → create a namespace. Call it
anything; `mn-fitness` is fine.

### 3. Create the Pages project

**Workers & Pages** → **Create** → **Pages** → **Connect to Git**, then pick the repo.

Build settings — this is a static site, so there is nothing to build:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | *(leave empty)* |
| Build output directory | `/` |

Cloudflare picks up `functions/` automatically.

### 4. Add the two bindings

In the Pages project's settings, for the **Production** environment:

- **KV namespace binding** — variable name `FITNESS`, pointed at the namespace from step 2.
  The name must be exactly `FITNESS`.
- **Environment variable** `PASSPHRASE` — click **Encrypt** so it is stored as a secret.
  This is the shared phrase you and N will both type in once per device. Make it long;
  it is the only thing protecting your data.

**Then redeploy.** Bindings only take effect on a deployment created after they were
added — an existing deployment will keep returning `server_not_configured`.

### 5. Turn on sync

Open the `*.pages.dev` address on each phone → **Settings** → **Sync** → enter the
passphrase. Then **Share** → **Add to Home Screen** on each phone.

### Checking it worked

- `https://<your-site>.pages.dev/api/state` should return `{"error":"unauthorized"}`.
  If it returns `server_not_configured`, the bindings are missing or you have not
  redeployed since adding them.
- The pill in the top bar shows sync status: 📴 local only, 🔒 locked, ✅ synced.

---

## How sync works

Every device does the same cycle: **pull remote → merge → push if we hold anything new.**

The merge is order-independent and repeatable, so two devices syncing at the same moment
cannot lose data — whichever push lands second already contains the first one's entries,
and if a push does get overwritten the next cycle restores it. That is why there is no
locking, no revision conflict to resolve, and no spinner waiting on the server.

Two details make that safe:

- **Every record carries its own `updatedAt`.** A newer edit always beats an older one,
  whichever device it came from.
- **Deletes leave a tombstone.** Without one, deleting an entry on your phone would just
  mean N's phone re-uploads it forever. Tombstones are pruned after 180 days, long after
  every device has seen them.

An idle device never writes, which keeps you far inside KV's free write budget.

Your device's own preferences — active profile, theme — are deliberately excluded from the
payload, so N switching to dark mode does not change your phone.

## Backups

Sync is not a backup: it faithfully replicates a mistake to both devices. **Settings →
Export backup** writes a `.json` file, and **Import & merge** folds one back in using the
same merge logic as sync, so importing an old backup can never clobber newer entries.

`.gitignore` excludes `mn-fitness-*.json` so an exported backup is never committed by
accident.

---

## Files

```
index.html                    page shell and tab bar
manifest.webmanifest          home-screen app metadata
sw.js                         service worker (offline; never caches /api)
css/styles.css                all styling, light and dark
icons/                        app icons
js/
  recipes.js                  the 24 recipes
  workouts.js                 the 12 routines
  game.js                     XP, levels, badges, treat definitions
  store.js                    state, persistence, units, stats, the merge engine
  sync.js                     the pull/merge/push cycle and its UI
  app.js                      rendering, chart, modals, interaction
functions/api/[[route]].js    the entire backend (login, logout, state)
build-single-file.ps1         bundles everything into one .html file
```

To change the rewards, edit `DEFAULT_TREATS` in `js/game.js`. To add recipes or routines,
append to the arrays in `js/recipes.js` and `js/workouts.js`. Anything you add through the
app's own UI is stored with your data instead, so it survives editing these files.

`build-single-file.ps1` produces `dist/mn-fitness-single.html` for hosts that accept only
one file. That build has no sync — there is no backend alongside it.

---

## A note on the content

The recipe macros and workout plans are general guidance, not personalised medical or
nutritional advice. If either of you has a health condition, is pregnant, or is returning
from an injury, check the plan with a doctor or a qualified trainer first. The projected
goal date on the Weight tab is a naive extrapolation of the last 30 days — a rough
indicator, not a promise.
