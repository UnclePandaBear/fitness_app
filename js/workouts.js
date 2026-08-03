/* Hour-long gym sessions using standard commercial-gym equipment:
   barbell, dumbbells, cable machine, common plate/selectorised machines,
   bench, treadmill/bike/rower. Each session is built to land at ~60 minutes.

   Block shape: { name, note, exercises: [{ name, sets, reps, rest, cue }] }  */

const WORKOUTS = [
  {
    id: "push-day",
    name: "Push Day — Chest, Shoulders, Triceps",
    focus: "Push",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Cable", "Bench"],
    summary: "Heavy horizontal press, then vertical press, finished with cable and dumbbell isolation.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Bike or rower, easy", sets: 1, reps: "5 min", rest: "—", cue: "Just raise the heart rate and body temperature." },
          { name: "Band pull-apart", sets: 2, reps: 15, rest: "30s", cue: "Wakes up the rear delts before you load the shoulders." },
          { name: "Empty-bar bench press", sets: 2, reps: 12, rest: "30s", cue: "Groove the bar path before adding weight." }
        ]
      },
      {
        name: "Main strength",
        note: "~22 minutes",
        exercises: [
          { name: "Barbell bench press", sets: 4, reps: "6–8", rest: "2 min", cue: "Shoulder blades pinned down and back, feet driving into the floor." },
          { name: "Seated dumbbell shoulder press", sets: 3, reps: "8–10", rest: "90s", cue: "Stop just short of locking out to keep tension on the delts." }
        ]
      },
      {
        name: "Accessory",
        note: "~20 minutes",
        exercises: [
          { name: "Incline dumbbell press", sets: 3, reps: "10–12", rest: "75s", cue: "Bench at 30°. Higher than that turns it into a shoulder press." },
          { name: "Cable chest fly", sets: 3, reps: "12–15", rest: "60s", cue: "Soft elbow angle held constant — hug, don't press." },
          { name: "Lateral raise", sets: 3, reps: "12–15", rest: "45s", cue: "Lead with the elbows, stop at shoulder height." }
        ]
      },
      {
        name: "Finisher & cooldown",
        note: "~10 minutes",
        exercises: [
          { name: "Rope triceps pushdown", sets: 3, reps: "12–15", rest: "45s", cue: "Elbows glued to the ribs, spread the rope at the bottom." },
          { name: "Overhead dumbbell triceps extension", sets: 2, reps: 12, rest: "45s", cue: "Slow on the way down, full stretch at the bottom." },
          { name: "Doorway chest stretch + child's pose", sets: 1, reps: "3 min", rest: "—", cue: "Breathe out into the stretch." }
        ]
      }
    ]
  },

  {
    id: "pull-day",
    name: "Pull Day — Back & Biceps",
    focus: "Pull",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Cable", "Pull-up bar"],
    summary: "Vertical and horizontal pulling volume, then direct arm and rear-delt work.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Rower, moderate", sets: 1, reps: "5 min", rest: "—", cue: "Drive with the legs first, then hinge, then pull." },
          { name: "Scapular pull-up or dead hang", sets: 2, reps: 8, rest: "45s", cue: "Shoulders down and back without bending the arms." },
          { name: "Light lat pulldown", sets: 1, reps: 15, rest: "45s", cue: "Feel the lats switch on." }
        ]
      },
      {
        name: "Main strength",
        note: "~22 minutes",
        exercises: [
          { name: "Pull-up (or assisted / lat pulldown)", sets: 4, reps: "6–10", rest: "2 min", cue: "Chest to the bar, control the descent for 2–3 seconds." },
          { name: "Barbell bent-over row", sets: 4, reps: "8", rest: "2 min", cue: "Torso around 45°, pull to the belly button, no jerking." }
        ]
      },
      {
        name: "Accessory",
        note: "~20 minutes",
        exercises: [
          { name: "Seated cable row", sets: 3, reps: "10–12", rest: "75s", cue: "Squeeze the shoulder blades for a full second at the back." },
          { name: "Single-arm dumbbell row", sets: 3, reps: "10 each", rest: "60s", cue: "Let the lat stretch fully at the bottom of every rep." },
          { name: "Face pull", sets: 3, reps: "15", rest: "45s", cue: "Pull to the forehead, thumbs back. The best shoulder-health exercise there is." }
        ]
      },
      {
        name: "Arms & cooldown",
        note: "~10 minutes",
        exercises: [
          { name: "Barbell or EZ-bar curl", sets: 3, reps: "10–12", rest: "60s", cue: "No swinging. If the hips move, the weight is too heavy." },
          { name: "Hammer curl", sets: 2, reps: 12, rest: "45s", cue: "Neutral grip hits the brachialis and thickens the arm." },
          { name: "Lat stretch on the rack + thoracic rotations", sets: 1, reps: "3 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "leg-day",
    name: "Leg Day — Quads, Glutes, Hamstrings",
    focus: "Legs",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Squat rack", "Leg press", "Dumbbells", "Machines"],
    summary: "Squat-led session with a hip hinge, then unilateral and machine accessory work.",
    blocks: [
      {
        name: "Warm-up",
        note: "10 minutes",
        exercises: [
          { name: "Bike, easy", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Bodyweight squat", sets: 2, reps: 15, rest: "30s", cue: "Sink as deep as your ankles allow." },
          { name: "Glute bridge", sets: 2, reps: 15, rest: "30s", cue: "Squeeze hard at the top — this switches the glutes on for the whole session." },
          { name: "Empty-bar squat", sets: 2, reps: 10, rest: "45s", cue: "" }
        ]
      },
      {
        name: "Main strength",
        note: "~24 minutes",
        exercises: [
          { name: "Barbell back squat", sets: 4, reps: "6–8", rest: "2.5 min", cue: "Brace as if bracing for a punch, knees tracking over the toes." },
          { name: "Romanian deadlift", sets: 3, reps: "8–10", rest: "2 min", cue: "Push the hips back, bar stays close, stop when the hamstrings run out." }
        ]
      },
      {
        name: "Accessory",
        note: "~18 minutes",
        exercises: [
          { name: "Leg press", sets: 3, reps: "10–12", rest: "90s", cue: "Do not let the lower back round off the pad at the bottom." },
          { name: "Walking lunge", sets: 3, reps: "12 each leg", rest: "75s", cue: "Long step for glutes, short step for quads." },
          { name: "Seated leg curl", sets: 3, reps: "12–15", rest: "60s", cue: "Slow, controlled negative." }
        ]
      },
      {
        name: "Finisher & cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Standing calf raise", sets: 3, reps: "15–20", rest: "45s", cue: "Full stretch at the bottom, pause at the top." },
          { name: "Couch stretch + figure-four", sets: 1, reps: "4 min", rest: "—", cue: "Both sides, 60 seconds each." }
        ]
      }
    ]
  },

  {
    id: "upper-strength",
    name: "Upper Body Strength",
    focus: "Upper",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Cable", "Bench"],
    summary: "Balanced push and pull in supersets — efficient if you can only train 3 days a week.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Rower or brisk treadmill walk", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Band pull-apart + arm circles", sets: 2, reps: "15 each", rest: "30s", cue: "" }
        ]
      },
      {
        name: "Superset A",
        note: "~18 minutes — alternate, 90s rest after each pair",
        exercises: [
          { name: "Barbell bench press", sets: 4, reps: "6–8", rest: "—", cue: "" },
          { name: "Barbell bent-over row", sets: 4, reps: "8", rest: "90s", cue: "Matching the press with a row keeps the shoulders healthy." }
        ]
      },
      {
        name: "Superset B",
        note: "~16 minutes",
        exercises: [
          { name: "Seated dumbbell shoulder press", sets: 3, reps: "10", rest: "—", cue: "" },
          { name: "Lat pulldown", sets: 3, reps: "10–12", rest: "90s", cue: "" }
        ]
      },
      {
        name: "Arms & cooldown",
        note: "~15 minutes",
        exercises: [
          { name: "Cable curl", sets: 3, reps: 12, rest: "45s", cue: "" },
          { name: "Rope pushdown", sets: 3, reps: 12, rest: "45s", cue: "" },
          { name: "Lateral raise", sets: 2, reps: 15, rest: "45s", cue: "" },
          { name: "Upper-body stretch circuit", sets: 1, reps: "4 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "lower-strength",
    name: "Lower Body Strength",
    focus: "Lower",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Machines", "Cable"],
    summary: "Deadlift-led lower session — the hinge counterpart to leg day.",
    blocks: [
      {
        name: "Warm-up",
        note: "10 minutes",
        exercises: [
          { name: "Bike, easy", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Hip hinge with a dowel", sets: 2, reps: 10, rest: "30s", cue: "Three points of contact: head, mid back, tailbone." },
          { name: "Glute bridge + bodyweight squat", sets: 2, reps: "15 each", rest: "30s", cue: "" }
        ]
      },
      {
        name: "Main strength",
        note: "~24 minutes",
        exercises: [
          { name: "Conventional deadlift", sets: 4, reps: "5", rest: "3 min", cue: "Take the slack out of the bar before you pull. Reset every rep." },
          { name: "Front squat or goblet squat", sets: 3, reps: "8–10", rest: "2 min", cue: "Elbows high, chest tall." }
        ]
      },
      {
        name: "Accessory",
        note: "~18 minutes",
        exercises: [
          { name: "Bulgarian split squat", sets: 3, reps: "10 each", rest: "90s", cue: "Front shin close to vertical, weight through the front heel." },
          { name: "Hip thrust", sets: 3, reps: "12", rest: "90s", cue: "Chin tucked, ribs down, one-second squeeze at the top." },
          { name: "Cable pull-through", sets: 3, reps: 15, rest: "60s", cue: "" }
        ]
      },
      {
        name: "Core & cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Hanging knee raise", sets: 3, reps: 12, rest: "45s", cue: "No swinging — curl the pelvis up." },
          { name: "Hamstring and hip flexor stretch", sets: 1, reps: "4 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "full-body-machines",
    name: "Full Body Machine Circuit",
    focus: "Full body",
    level: "Beginner",
    minutes: 60,
    equipment: ["Machines", "Cable"],
    summary: "Machine-only session. Fixed paths make it the safest place to start if the free-weight area feels intimidating.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Treadmill incline walk", sets: 1, reps: "6 min", rest: "—", cue: "3–5% incline, brisk pace." },
          { name: "Arm swings and leg swings", sets: 1, reps: "2 min", rest: "—", cue: "" }
        ]
      },
      {
        name: "Circuit A",
        note: "3 rounds, ~20 minutes",
        exercises: [
          { name: "Leg press", sets: 3, reps: 12, rest: "60s", cue: "Feet mid-platform, shoulder-width." },
          { name: "Chest press machine", sets: 3, reps: 12, rest: "60s", cue: "Handles level with mid-chest." },
          { name: "Seated row machine", sets: 3, reps: 12, rest: "60s", cue: "Chest against the pad, no torso rocking." }
        ]
      },
      {
        name: "Circuit B",
        note: "3 rounds, ~20 minutes",
        exercises: [
          { name: "Leg curl machine", sets: 3, reps: 12, rest: "60s", cue: "" },
          { name: "Shoulder press machine", sets: 3, reps: 12, rest: "60s", cue: "" },
          { name: "Lat pulldown", sets: 3, reps: 12, rest: "60s", cue: "Pull to the collarbone, not behind the neck." }
        ]
      },
      {
        name: "Core & cooldown",
        note: "~12 minutes",
        exercises: [
          { name: "Cable woodchop", sets: 2, reps: "12 each side", rest: "45s", cue: "" },
          { name: "Plank", sets: 3, reps: "30–45s", rest: "45s", cue: "Squeeze glutes, ribs down, don't sag." },
          { name: "Full-body stretch", sets: 1, reps: "5 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "full-body-dumbbell",
    name: "Full Body Dumbbell Session",
    focus: "Full body",
    level: "All levels",
    minutes: 60,
    equipment: ["Dumbbells", "Bench"],
    summary: "Everything from one rack of dumbbells — ideal when the gym is packed and the barbells are all taken.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Jump rope or brisk walk", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "World's greatest stretch", sets: 2, reps: "5 each side", rest: "—", cue: "" }
        ]
      },
      {
        name: "Strength pairs",
        note: "~26 minutes",
        exercises: [
          { name: "Dumbbell goblet squat", sets: 4, reps: "10", rest: "—", cue: "" },
          { name: "Dumbbell bench press", sets: 4, reps: "10", rest: "90s", cue: "Alternate with the squat." },
          { name: "Dumbbell Romanian deadlift", sets: 3, reps: "12", rest: "—", cue: "" },
          { name: "Single-arm dumbbell row", sets: 3, reps: "10 each", rest: "90s", cue: "" }
        ]
      },
      {
        name: "Accessory",
        note: "~16 minutes",
        exercises: [
          { name: "Dumbbell shoulder press", sets: 3, reps: 10, rest: "60s", cue: "" },
          { name: "Reverse lunge", sets: 3, reps: "10 each", rest: "60s", cue: "Easier on the knees than a forward lunge." },
          { name: "Lateral raise", sets: 3, reps: 15, rest: "45s", cue: "" }
        ]
      },
      {
        name: "Core & cooldown",
        note: "~10 minutes",
        exercises: [
          { name: "Renegade row", sets: 3, reps: "8 each", rest: "60s", cue: "Widen the feet to stop the hips rotating." },
          { name: "Dead bug", sets: 3, reps: "10 each", rest: "45s", cue: "Lower back stays flat on the floor throughout." },
          { name: "Stretch", sets: 1, reps: "4 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "cardio-core",
    name: "Cardio & Core Burner",
    focus: "Conditioning",
    level: "All levels",
    minutes: 60,
    equipment: ["Treadmill", "Rower", "Bike", "Mat"],
    summary: "Intervals on the machines with core work slotted into the recovery periods. Great for a rest-day-from-lifting.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Easy jog or bike", sets: 1, reps: "6 min", rest: "—", cue: "Build gradually to a conversational pace." },
          { name: "Dynamic leg swings and hip openers", sets: 1, reps: "2 min", rest: "—", cue: "" }
        ]
      },
      {
        name: "Interval block 1 — Rower",
        note: "~14 minutes",
        exercises: [
          { name: "Row hard", sets: 6, reps: "60s", rest: "60s easy", cue: "Target a consistent split across all six — do not blow up on the first." }
        ]
      },
      {
        name: "Core circuit",
        note: "3 rounds, ~12 minutes",
        exercises: [
          { name: "Plank", sets: 3, reps: "45s", rest: "15s", cue: "" },
          { name: "Russian twist", sets: 3, reps: "20", rest: "15s", cue: "" },
          { name: "Hollow hold", sets: 3, reps: "30s", rest: "60s", cue: "Lower back pressed down. Bend the knees if it lifts." }
        ]
      },
      {
        name: "Interval block 2 — Treadmill",
        note: "~14 minutes",
        exercises: [
          { name: "Incline walk / run intervals", sets: 7, reps: "60s hard", rest: "60s easy", cue: "Use incline rather than speed if your knees prefer it." }
        ]
      },
      {
        name: "Cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Easy walk then full stretch", sets: 1, reps: "8 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "glutes-hamstrings",
    name: "Glutes & Hamstrings Focus",
    focus: "Lower",
    level: "All levels",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Cable", "Machines"],
    summary: "Posterior-chain session — hinge patterns, thrusts and abduction work.",
    blocks: [
      {
        name: "Warm-up",
        note: "10 minutes",
        exercises: [
          { name: "Bike, easy", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Banded glute bridge", sets: 2, reps: 20, rest: "30s", cue: "" },
          { name: "Banded lateral walk", sets: 2, reps: "15 each way", rest: "30s", cue: "Stay low, tension on the band the whole time." }
        ]
      },
      {
        name: "Main strength",
        note: "~24 minutes",
        exercises: [
          { name: "Barbell hip thrust", sets: 4, reps: "8–10", rest: "2 min", cue: "Full lockout, ribs down, one-second hold at the top." },
          { name: "Romanian deadlift", sets: 4, reps: "10", rest: "2 min", cue: "" }
        ]
      },
      {
        name: "Accessory",
        note: "~18 minutes",
        exercises: [
          { name: "Reverse lunge from a deficit", sets: 3, reps: "10 each", rest: "90s", cue: "Standing on a low step increases the glute stretch." },
          { name: "Seated leg curl", sets: 3, reps: "12–15", rest: "60s", cue: "" },
          { name: "Cable kickback", sets: 3, reps: "15 each", rest: "45s", cue: "Squeeze, don't swing." },
          { name: "Hip abduction machine", sets: 3, reps: 20, rest: "45s", cue: "Lean forward slightly to bias the upper glute." }
        ]
      },
      {
        name: "Cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Pigeon pose, hamstring stretch, couch stretch", sets: 1, reps: "8 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "chest-back-superset",
    name: "Chest & Back Supersets",
    focus: "Upper",
    level: "Intermediate",
    minutes: 60,
    equipment: ["Barbell", "Dumbbells", "Cable", "Bench"],
    summary: "Antagonist supersets — high density, big pump, and you get out on time.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Rower", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Push-up + band pull-apart", sets: 2, reps: "10 / 15", rest: "30s", cue: "" }
        ]
      },
      {
        name: "Superset A",
        note: "4 rounds, ~18 minutes",
        exercises: [
          { name: "Barbell bench press", sets: 4, reps: "8", rest: "—", cue: "" },
          { name: "Pull-up or lat pulldown", sets: 4, reps: "8–10", rest: "2 min", cue: "" }
        ]
      },
      {
        name: "Superset B",
        note: "3 rounds, ~14 minutes",
        exercises: [
          { name: "Incline dumbbell press", sets: 3, reps: 12, rest: "—", cue: "" },
          { name: "Chest-supported row", sets: 3, reps: 12, rest: "90s", cue: "" }
        ]
      },
      {
        name: "Superset C",
        note: "3 rounds, ~12 minutes",
        exercises: [
          { name: "Cable fly", sets: 3, reps: 15, rest: "—", cue: "" },
          { name: "Straight-arm pulldown", sets: 3, reps: 15, rest: "60s", cue: "" }
        ]
      },
      {
        name: "Cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Chest doorway stretch, lat hang, thoracic openers", sets: 1, reps: "8 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "arms-shoulders",
    name: "Arms & Shoulders Sculpt",
    focus: "Upper",
    level: "All levels",
    minutes: 60,
    equipment: ["Dumbbells", "Cable", "EZ bar"],
    summary: "Higher-rep delt and arm session. A good lighter day between heavy sessions.",
    blocks: [
      {
        name: "Warm-up",
        note: "8 minutes",
        exercises: [
          { name: "Bike or brisk walk", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Band pull-apart + shoulder dislocates", sets: 2, reps: "15 each", rest: "30s", cue: "" }
        ]
      },
      {
        name: "Shoulders",
        note: "~22 minutes",
        exercises: [
          { name: "Seated dumbbell shoulder press", sets: 4, reps: "10", rest: "90s", cue: "" },
          { name: "Cable lateral raise", sets: 4, reps: "12–15", rest: "60s", cue: "Cables keep tension at the bottom where dumbbells lose it." },
          { name: "Rear-delt fly", sets: 3, reps: 15, rest: "45s", cue: "Thumbs down, small range, high control." }
        ]
      },
      {
        name: "Arms",
        note: "~22 minutes — superset the pairs",
        exercises: [
          { name: "EZ-bar curl", sets: 3, reps: 12, rest: "—", cue: "" },
          { name: "Close-grip push-up or dip", sets: 3, reps: "10–12", rest: "75s", cue: "" },
          { name: "Incline dumbbell curl", sets: 3, reps: 12, rest: "—", cue: "Biggest biceps stretch you can get." },
          { name: "Rope overhead extension", sets: 3, reps: 12, rest: "75s", cue: "" },
          { name: "Hammer curl", sets: 2, reps: 15, rest: "45s", cue: "" }
        ]
      },
      {
        name: "Cooldown",
        note: "~8 minutes",
        exercises: [
          { name: "Arm and shoulder stretches", sets: 1, reps: "8 min", rest: "—", cue: "" }
        ]
      }
    ]
  },

  {
    id: "athletic-conditioning",
    name: "Athletic Conditioning",
    focus: "Conditioning",
    level: "Advanced",
    minutes: 60,
    equipment: ["Dumbbells", "Kettlebell", "Rower", "Box"],
    summary: "Strength and conditioning circuits back to back. Hardest session on the list — bring a towel.",
    blocks: [
      {
        name: "Warm-up",
        note: "10 minutes",
        exercises: [
          { name: "Rower, building pace", sets: 1, reps: "5 min", rest: "—", cue: "" },
          { name: "Dynamic mobility flow", sets: 1, reps: "3 min", rest: "—", cue: "" },
          { name: "Bodyweight squat + push-up", sets: 2, reps: "10 each", rest: "30s", cue: "" }
        ]
      },
      {
        name: "Strength",
        note: "~18 minutes",
        exercises: [
          { name: "Front squat or goblet squat", sets: 4, reps: "8", rest: "90s", cue: "" },
          { name: "Push press", sets: 4, reps: "6", rest: "90s", cue: "Dip with the legs, drive through, then press." }
        ]
      },
      {
        name: "Conditioning circuit",
        note: "4 rounds, ~22 minutes — 40s work / 20s rest",
        exercises: [
          { name: "Kettlebell swing", sets: 4, reps: "40s", rest: "20s", cue: "Hinge, not squat. The hips throw the bell." },
          { name: "Box step-up", sets: 4, reps: "40s", rest: "20s", cue: "" },
          { name: "Dumbbell thruster", sets: 4, reps: "40s", rest: "20s", cue: "" },
          { name: "Row for calories", sets: 4, reps: "40s", rest: "60s", cue: "" }
        ]
      },
      {
        name: "Cooldown",
        note: "~10 minutes",
        exercises: [
          { name: "Easy bike then full stretch", sets: 1, reps: "10 min", rest: "—", cue: "Do not skip this one after a session like that." }
        ]
      }
    ]
  }
];

const WORKOUT_FOCUSES = [...new Set(WORKOUTS.map(w => w.focus))].sort();
const WORKOUT_LEVELS = ["Beginner", "All levels", "Intermediate", "Advanced"];
