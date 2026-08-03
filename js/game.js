/* Gamification layer: XP, levels, badges and the treat vault.

   Nothing here is stored — XP, levels and badge/treat unlock state are all
   derived from the raw logs every render. That means the game can never drift
   out of sync with the data, and editing a mistaken entry correctly rewinds
   any progress it earned.

   Only two things get persisted: which treats have been CLAIMED (that is a
   real-world event the app cannot infer), and any custom treats added. */

const XP_RULES = {
  perWeighIn: 10,
  perWorkout: 25,
  longWorkoutBonus: 10,      // sessions of 45 minutes or more
  longWorkoutMinutes: 45,
  perWeeklyTargetHit: 50,
  perBadge: 100,
  perNewLowWeight: 20
};

const LEVELS = [
  { level: 1,  xp: 0,     name: "Couch Sprout" },
  { level: 2,  xp: 150,   name: "Getting Started" },
  { level: 3,  xp: 400,   name: "Showing Up" },
  { level: 4,  xp: 750,   name: "Habit Forming" },
  { level: 5,  xp: 1200,  name: "Regular" },
  { level: 6,  xp: 1800,  name: "Committed" },
  { level: 7,  xp: 2600,  name: "Strong" },
  { level: 8,  xp: 3600,  name: "Relentless" },
  { level: 9,  xp: 4800,  name: "Machine" },
  { level: 10, xp: 6200,  name: "Certified Beast" },
  { level: 11, xp: 8000,  name: "Gym Folklore" },
  { level: 12, xp: 10000, name: "Legend" }
];

function levelFor(xp) {
  let current = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.xp) current = l;
  const next = LEVELS.find(l => l.xp > xp) || null;
  const span = next ? next.xp - current.xp : 1;
  const into = next ? xp - current.xp : 1;
  return {
    ...current,
    next,
    xpIntoLevel: into,
    xpForLevel: span,
    pct: next ? Math.min(100, Math.round((into / span) * 100)) : 100
  };
}

/* -------------------------------------------------------------- badges
   Pure recognition — earned automatically, never claimed. */

const BADGES = [
  { id: "first-step",     icon: "👟", name: "First Step",        desc: "Log your first workout.",                    test: s => s.workoutsTotal >= 1 },
  { id: "first-weigh",    icon: "⚖️", name: "On the Record",     desc: "Log your first weigh-in.",                   test: s => s.weighInsTotal >= 1 },
  { id: "ten-sessions",   icon: "🔟", name: "Double Digits",     desc: "Complete 10 workouts.",                      test: s => s.workoutsTotal >= 10 },
  { id: "quarter-ton",    icon: "🏋️", name: "Twenty-Five",       desc: "Complete 25 workouts.",                      test: s => s.workoutsTotal >= 25 },
  { id: "fifty-club",     icon: "🎖️", name: "Fifty Club",        desc: "Complete 50 workouts.",                      test: s => s.workoutsTotal >= 50 },
  { id: "century",        icon: "💯", name: "Century",           desc: "Complete 100 workouts.",                     test: s => s.workoutsTotal >= 100 },
  { id: "perfect-week",   icon: "✅", name: "Perfect Week",      desc: "Hit your weekly workout target.",            test: s => s.bestWeekStreak >= 1 },
  { id: "month-streak",   icon: "🔥", name: "Four in a Row",     desc: "Hit your weekly target 4 weeks running.",    test: s => s.bestWeekStreak >= 4 },
  { id: "quarter-streak", icon: "🌋", name: "Unbreakable",       desc: "Hit your weekly target 12 weeks running.",   test: s => s.bestWeekStreak >= 12 },
  { id: "big-week",       icon: "⚡", name: "Big Week",          desc: "Five workouts in a single week.",            test: s => s.bestWorkoutsInWeek >= 5 },
  { id: "big-month",      icon: "📅", name: "Twenty in a Month", desc: "Twenty workouts in a calendar month.",       test: s => s.bestWorkoutsInMonth >= 20 },
  { id: "ten-hours",      icon: "⏱️", name: "Ten Hours In",      desc: "Accumulate 10 hours of training.",           test: s => s.minutesTotal >= 600 },
  { id: "fifty-hours",    icon: "🕰️", name: "Fifty Hours In",    desc: "Accumulate 50 hours of training.",           test: s => s.minutesTotal >= 3000 },
  { id: "scale-habit",    icon: "📊", name: "Consistent",        desc: "Weigh in 7 days in a row.",                  test: s => s.bestLogStreakDays >= 7 },
  { id: "scale-devotee",  icon: "📈", name: "Data Nerd",         desc: "Weigh in 30 days in a row.",                 test: s => s.bestLogStreakDays >= 30 },
  { id: "first-kg",       icon: "🌱", name: "Moving",            desc: "First 1 kg / 2 lb of change from your start.", test: s => s.movedKg >= 1 },
  { id: "five-kg",        icon: "🍃", name: "Five Down",         desc: "5 kg / 11 lb from your starting weight.",    test: s => s.movedKg >= 5 },
  { id: "ten-kg",         icon: "🌟", name: "Ten Down",          desc: "10 kg / 22 lb from your starting weight.",   test: s => s.movedKg >= 10 },
  { id: "goal-hit",       icon: "🏆", name: "Goal Weight",       desc: "Reach your target weight.",                  test: s => s.goalReached },
  { id: "variety",        icon: "🎲", name: "Mixed Bag",         desc: "Try 5 different routines from the library.", test: s => s.distinctRoutines >= 5 },
  { id: "all-routines",   icon: "🗺️", name: "Completionist",     desc: "Try every routine in the library.",          test: s => s.distinctRoutines >= WORKOUTS.length }
];

/* --------------------------------------------------------------- treats
   Real-world rewards. Unlocked by the data, then CLAIMED by hand when you
   actually cash it in.

   condition.type — personal:
     workouts_total | workouts_week | workouts_month | week_streak
     weight_lost | goal_reached | log_streak_days | minutes_total
   condition.type — shared (M + N combined):
     combined_workouts_total | combined_workouts_month
     both_target_weeks | combined_weight_lost

   Weight values are in kg internally and re-formatted into whichever unit
   the profile is using at render time. {value} in a title is substituted. */

const DEFAULT_TREATS = [
  /* ---- personal: bronze ---- */
  { id: "t-coffee",     scope: "personal", tier: "bronze", icon: "☕",
    title: "Three workouts in a week",
    reward: "Your fancy coffee or smoothie of choice, guilt free",
    condition: { type: "workouts_week", value: 3 } },

  { id: "t-episode",    scope: "personal", tier: "bronze", icon: "📺",
    title: "Five workouts in a week",
    reward: "One evening of whatever you want to watch — no negotiation, no compromise show",
    condition: { type: "workouts_week", value: 5 } },

  { id: "t-playlist",   scope: "personal", tier: "bronze", icon: "🎧",
    title: "Ten workouts logged",
    reward: "Buy yourself one album, game, or that thing in your cart under $20",
    condition: { type: "workouts_total", value: 10 } },

  { id: "t-liein",      scope: "personal", tier: "bronze", icon: "🛌",
    title: "Weigh in seven days straight",
    reward: "A proper lie-in and breakfast made for you",
    condition: { type: "log_streak_days", value: 7 } },

  /* ---- personal: silver ---- */
  { id: "t-gymshirt",   scope: "personal", tier: "silver", icon: "👕",
    title: "Twenty-five workouts logged",
    reward: "New gym shirt, shorts, or shoes",
    condition: { type: "workouts_total", value: 25 } },

  { id: "t-firstloss",  scope: "personal", tier: "silver", icon: "📗",
    title: "{value} of change from your start",
    reward: "A new book, or the small thing you keep talking yourself out of",
    condition: { type: "weight_lost", value: 2 } },

  { id: "t-monthstreak", scope: "personal", tier: "silver", icon: "🔥",
    title: "Hit your weekly target four weeks running",
    reward: "A full afternoon off, completely to yourself, no chores allowed",
    condition: { type: "week_streak", value: 4 } },

  { id: "t-bigmonth",   scope: "personal", tier: "silver", icon: "📅",
    title: "Fifteen workouts in one month",
    reward: "Takeout from the good place, not the cheap place",
    condition: { type: "workouts_month", value: 15 } },

  /* ---- personal: gold ---- */
  { id: "t-dinner",     scope: "personal", tier: "gold", icon: "🍽️",
    title: "{value} of change from your start",
    reward: "Dinner out somewhere you would normally call too expensive",
    condition: { type: "weight_lost", value: 5 } },

  { id: "t-massage",    scope: "personal", tier: "gold", icon: "💆",
    title: "Fifty workouts logged",
    reward: "A real massage. Booked, paid for, in a diary.",
    condition: { type: "workouts_total", value: 50 } },

  { id: "t-headphones", scope: "personal", tier: "gold", icon: "🎁",
    title: "Fifty hours of training",
    reward: "The big-ticket gym upgrade — headphones, watch, whatever you have been eyeing",
    condition: { type: "minutes_total", value: 3000 } },

  { id: "t-wardrobe",   scope: "personal", tier: "gold", icon: "🧥",
    title: "{value} of change from your start",
    reward: "A full new outfit, properly fitted",
    condition: { type: "weight_lost", value: 10 } },

  /* ---- personal: legendary ---- */
  { id: "t-goal",       scope: "personal", tier: "legendary", icon: "🏆",
    title: "Reach your goal weight",
    reward: "The big one. Decide together what this is worth — and make it something you would genuinely be excited about.",
    condition: { type: "goal_reached", value: 1 } },

  { id: "t-century",    scope: "personal", tier: "legendary", icon: "💯",
    title: "One hundred workouts",
    reward: "Whatever you want. You earned the right not to justify it.",
    condition: { type: "workouts_total", value: 100 } },

  /* ---- shared: M + N together ---- */
  { id: "s-movienight", scope: "shared", tier: "bronze", icon: "🍿",
    title: "Eight combined workouts in a month",
    reward: "Movie night — whoever logged fewer workouts picks the snacks, the other picks the film",
    condition: { type: "combined_workouts_month", value: 8 } },

  { id: "s-breakfast",  scope: "shared", tier: "bronze", icon: "🥞",
    title: "Both hit your weekly target in the same week",
    reward: "Weekend breakfast out",
    condition: { type: "both_target_weeks", value: 1 } },

  { id: "s-datenight",  scope: "shared", tier: "silver", icon: "🍷",
    title: "Twenty combined workouts in a month",
    reward: "A proper date night. Reservation, not a takeaway on the sofa.",
    condition: { type: "combined_workouts_month", value: 20 } },

  { id: "s-kitchen",    scope: "shared", tier: "silver", icon: "🍳",
    title: "Fifty combined workouts",
    reward: "The kitchen gadget you both keep pointing at",
    condition: { type: "combined_workouts_total", value: 50 } },

  { id: "s-getaway",    scope: "shared", tier: "gold", icon: "🏖️",
    title: "Both hit your weekly target four weeks running",
    reward: "A weekend away. Book it the week you unlock it, or it will never happen.",
    condition: { type: "both_target_weeks", value: 4 } },

  { id: "s-combined10", scope: "shared", tier: "gold", icon: "🎉",
    title: "{value} of combined change between you",
    reward: "Celebrate properly — new bikes, a concert, a fancy weekend, your call",
    condition: { type: "combined_weight_lost", value: 10 } },

  { id: "s-bigtrip",    scope: "shared", tier: "legendary", icon: "✈️",
    title: "Two hundred combined workouts",
    reward: "The trip. Start a jar now and put a note in it every time either of you logs a session.",
    condition: { type: "combined_workouts_total", value: 200 } }
];

const TIER_ORDER = { bronze: 0, silver: 1, gold: 2, legendary: 3 };
const TIER_LABEL = { bronze: "Bronze", silver: "Silver", gold: "Gold", legendary: "Legendary" };

/* Returns { current, target, done, pct } for a treat against the stats it
   applies to. `stats` is a personal stat block for personal treats and the
   shared stat block for shared treats. */
function treatProgress(treat, stats) {
  const c = treat.condition || {};
  const target = Number(c.value) || 1;
  let current = 0;

  switch (c.type) {
    case "workouts_total":           current = stats.workoutsTotal; break;
    case "workouts_week":            current = stats.bestWorkoutsInWeek; break;
    case "workouts_month":           current = stats.bestWorkoutsInMonth; break;
    case "week_streak":              current = stats.bestWeekStreak; break;
    case "minutes_total":            current = stats.minutesTotal; break;
    case "log_streak_days":          current = stats.bestLogStreakDays; break;
    case "weight_lost":              current = stats.movedKg; break;
    case "goal_reached":             current = stats.goalReached ? 1 : 0; break;
    case "combined_workouts_total":  current = stats.combinedWorkoutsTotal; break;
    case "combined_workouts_month":  current = stats.bestCombinedMonth; break;
    case "both_target_weeks":        current = stats.bestBothTargetStreak; break;
    case "combined_weight_lost":     current = stats.combinedMovedKg; break;
    default:                         current = 0;
  }

  current = Number(current) || 0;
  return {
    current,
    target,
    done: current >= target,
    pct: Math.min(100, Math.round((current / target) * 100))
  };
}

/* Weight-based conditions are stored in kg but should read in whatever unit
   the profile uses, so titles carry a {value} placeholder. */
const WEIGHT_CONDITIONS = new Set(["weight_lost", "combined_weight_lost"]);

/* At most one decimal, with a bare integer when the decimal is zero, so a
   title and its progress bar never disagree about the same threshold
   ("4.4 lbs" in both places, and "11 lbs" rather than "11.0"). */
function fmtNum(v) {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function treatTitle(treat, unit) {
  const c = treat.condition || {};
  if (!treat.title.includes("{value}")) return treat.title;
  const raw = Number(c.value) || 0;
  const shown = WEIGHT_CONDITIONS.has(c.type)
    ? `${fmtNum(kgToUnit(raw, unit))} ${unit}`
    : fmtNum(raw);
  return treat.title.replace("{value}", shown);
}

/* Human-readable progress, e.g. "3 / 5 workouts" or "1.8 / 5 kg". */
function treatProgressLabel(treat, prog, unit) {
  const c = treat.condition || {};
  if (c.type === "goal_reached") return prog.done ? "Reached" : "Not yet";
  if (WEIGHT_CONDITIONS.has(c.type)) {
    return `${fmtNum(kgToUnit(prog.current, unit))} / ${fmtNum(kgToUnit(prog.target, unit))} ${unit}`;
  }
  if (c.type === "minutes_total") {
    return `${Math.round(prog.current / 60)} / ${Math.round(prog.target / 60)} hrs`;
  }
  if (c.type === "week_streak" || c.type === "both_target_weeks") {
    return `${prog.current} / ${prog.target} weeks`;
  }
  if (c.type === "log_streak_days") {
    return `${prog.current} / ${prog.target} days`;
  }
  return `${prog.current} / ${prog.target} workouts`;
}

const CONDITION_TYPES = [
  { value: "workouts_total",          label: "Total workouts logged",              scope: "personal", unitHint: "workouts" },
  { value: "workouts_week",           label: "Workouts in a single week",          scope: "personal", unitHint: "workouts" },
  { value: "workouts_month",          label: "Workouts in a single month",         scope: "personal", unitHint: "workouts" },
  { value: "week_streak",             label: "Consecutive weeks hitting target",   scope: "personal", unitHint: "weeks" },
  { value: "minutes_total",           label: "Total minutes trained",              scope: "personal", unitHint: "minutes" },
  { value: "log_streak_days",         label: "Consecutive days weighing in",       scope: "personal", unitHint: "days" },
  { value: "weight_lost",             label: "Weight change from start",           scope: "personal", unitHint: "weight" },
  { value: "goal_reached",            label: "Reaching goal weight",               scope: "personal", unitHint: "none" },
  { value: "combined_workouts_total", label: "Combined workouts (both of you)",    scope: "shared",   unitHint: "workouts" },
  { value: "combined_workouts_month", label: "Combined workouts in a month",       scope: "shared",   unitHint: "workouts" },
  { value: "both_target_weeks",       label: "Weeks you both hit target",          scope: "shared",   unitHint: "weeks" },
  { value: "combined_weight_lost",    label: "Combined weight change",             scope: "shared",   unitHint: "weight" }
];
