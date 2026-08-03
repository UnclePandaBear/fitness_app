/* Healthy recipe library.
   Macros are per serving. Times are hands-on minutes unless noted. */

const RECIPES = [
  /* ---------------------------------------------------------------- breakfast */
  {
    id: "greek-protein-bowl",
    name: "Greek Yogurt Protein Bowl",
    meal: "Breakfast",
    tags: ["high-protein", "quick", "vegetarian", "no-cook"],
    kcal: 420, protein: 38, carbs: 44, fat: 10, timeMin: 5, serves: 1,
    ingredients: [
      "200 g plain 0% Greek yogurt",
      "1 scoop vanilla whey or plant protein",
      "1 cup mixed berries (fresh or frozen)",
      "2 tbsp rolled oats",
      "1 tbsp chopped almonds",
      "1 tsp honey (optional)"
    ],
    steps: [
      "Stir the protein powder into the yogurt with a splash of water until smooth.",
      "Top with berries, oats and almonds.",
      "Drizzle honey if you want it sweeter."
    ],
    tip: "Frozen berries thaw into a syrup overnight — build it the night before for a grab-and-go breakfast."
  },
  {
    id: "savoury-oats-egg",
    name: "Savoury Oats with a Jammy Egg",
    meal: "Breakfast",
    tags: ["high-protein", "vegetarian", "budget"],
    kcal: 450, protein: 25, carbs: 52, fat: 16, timeMin: 15, serves: 1,
    ingredients: [
      "50 g rolled oats",
      "250 ml low-sodium chicken or veg stock",
      "1 large egg",
      "2 handfuls baby spinach",
      "20 g grated parmesan",
      "Black pepper, chili flakes"
    ],
    steps: [
      "Simmer the egg 6.5 minutes, then drop into cold water and peel.",
      "Cook the oats in the stock over medium heat, stirring, 5–6 minutes.",
      "Stir the spinach through until wilted, then the parmesan.",
      "Top with the halved egg, pepper and chili flakes."
    ],
    tip: "Oats do not have to be sweet. Treating them like risotto cuts the sugar hit completely."
  },
  {
    id: "egg-muffins",
    name: "Spinach & Feta Egg Muffins",
    meal: "Breakfast",
    tags: ["high-protein", "meal-prep", "vegetarian", "low-carb"],
    kcal: 210, protein: 18, carbs: 4, fat: 14, timeMin: 30, serves: 6,
    ingredients: [
      "10 large eggs",
      "150 g frozen spinach, thawed and squeezed dry",
      "80 g feta, crumbled",
      "1 red pepper, finely diced",
      "3 spring onions, sliced",
      "Salt, pepper, pinch of nutmeg"
    ],
    steps: [
      "Heat oven to 180 °C / 350 °F and oil a 12-hole muffin tin well.",
      "Whisk the eggs with salt, pepper and nutmeg.",
      "Divide spinach, pepper, spring onion and feta between the holes.",
      "Pour over the egg to about 3/4 full.",
      "Bake 20–22 minutes until just set and puffed."
    ],
    tip: "Serving is 2 muffins. They keep 4 days in the fridge and reheat in 40 seconds."
  },
  {
    id: "overnight-protein-oats",
    name: "Overnight Protein Oats",
    meal: "Breakfast",
    tags: ["high-protein", "meal-prep", "vegetarian", "no-cook", "quick"],
    kcal: 400, protein: 30, carbs: 48, fat: 11, timeMin: 5, serves: 1,
    ingredients: [
      "50 g rolled oats",
      "1 scoop chocolate or vanilla protein powder",
      "150 ml milk of choice",
      "100 g Greek yogurt",
      "1 tbsp chia seeds",
      "1/2 banana, sliced"
    ],
    steps: [
      "Combine everything except the banana in a jar and shake or stir well.",
      "Refrigerate overnight (minimum 4 hours).",
      "Top with banana before eating."
    ],
    tip: "Make four jars on Sunday. Breakfast decisions are the first thing to go on a busy week."
  },
  {
    id: "salmon-avo-toast",
    name: "Smoked Salmon & Avocado Toast",
    meal: "Breakfast",
    tags: ["high-protein", "quick", "omega-3"],
    kcal: 430, protein: 26, carbs: 32, fat: 22, timeMin: 10, serves: 1,
    ingredients: [
      "2 slices dense wholegrain or rye bread",
      "80 g smoked salmon",
      "1/2 ripe avocado",
      "1 tbsp cottage cheese or cream cheese",
      "Lemon juice, capers, dill, black pepper"
    ],
    steps: [
      "Toast the bread well.",
      "Mash the avocado with lemon juice, salt and pepper; spread on the toast.",
      "Layer over the salmon, dot with cottage cheese.",
      "Finish with capers, dill and a crack of pepper."
    ],
    tip: "Rye keeps you full noticeably longer than white sourdough for the same calories."
  },
  {
    id: "banana-protein-pancakes",
    name: "Banana Protein Pancakes",
    meal: "Breakfast",
    tags: ["high-protein", "vegetarian", "weekend"],
    kcal: 480, protein: 35, carbs: 55, fat: 12, timeMin: 15, serves: 1,
    ingredients: [
      "1 ripe banana",
      "2 eggs",
      "1 scoop vanilla protein powder",
      "30 g oat flour (blitzed oats)",
      "1/2 tsp baking powder",
      "Pinch of cinnamon and salt"
    ],
    steps: [
      "Blend everything until smooth; rest the batter 5 minutes.",
      "Cook in a non-stick pan over medium-low heat, about 2 minutes a side.",
      "Serve with Greek yogurt and berries rather than syrup."
    ],
    tip: "Medium-LOW heat. Protein batters burn outside before the middle sets if the pan is too hot."
  },

  /* -------------------------------------------------------------------- lunch */
  {
    id: "chicken-burrito-bowl",
    name: "Chicken Burrito Bowl",
    meal: "Lunch",
    tags: ["high-protein", "meal-prep", "gluten-free"],
    kcal: 560, protein: 45, carbs: 55, fat: 16, timeMin: 25, serves: 2,
    ingredients: [
      "300 g chicken breast, cubed",
      "1 tbsp olive oil",
      "2 tsp smoked paprika, 1 tsp cumin, 1/2 tsp garlic powder",
      "150 g brown rice (dry weight)",
      "1 can black beans, drained",
      "1 cup corn",
      "Cherry tomatoes, red onion, coriander, lime",
      "60 g light sour cream or Greek yogurt"
    ],
    steps: [
      "Cook the rice. Toss the chicken with oil and spices.",
      "Sear the chicken in a hot pan 6–8 minutes until cooked through and browned.",
      "Warm the beans and corn in the same pan for a minute.",
      "Build bowls: rice, chicken, beans, corn, chopped salsa of tomato/onion/coriander.",
      "Squeeze over lime and add a spoon of yogurt."
    ],
    tip: "Cook a double batch of chicken and rice — it becomes tomorrow's wrap with zero extra effort."
  },
  {
    id: "tuna-white-bean",
    name: "Tuna & White Bean Salad",
    meal: "Lunch",
    tags: ["high-protein", "quick", "no-cook", "budget"],
    kcal: 420, protein: 38, carbs: 34, fat: 14, timeMin: 10, serves: 1,
    ingredients: [
      "1 can tuna in water, drained",
      "1/2 can cannellini beans, rinsed",
      "1/2 red onion, thinly sliced",
      "Handful cherry tomatoes, halved",
      "Big handful rocket or spinach",
      "1 tbsp olive oil, 1 tbsp red wine vinegar, 1 tsp dijon"
    ],
    steps: [
      "Whisk oil, vinegar and dijon with salt and pepper.",
      "Toss everything together and let it sit 5 minutes.",
      "Serve as is or stuffed into a wholegrain pita."
    ],
    tip: "Soak the sliced onion in cold water for 5 minutes to take the harsh edge off."
  },
  {
    id: "turkey-hummus-wrap",
    name: "Turkey & Hummus Wrap",
    meal: "Lunch",
    tags: ["high-protein", "quick", "no-cook"],
    kcal: 450, protein: 35, carbs: 42, fat: 15, timeMin: 10, serves: 1,
    ingredients: [
      "1 large wholewheat tortilla",
      "120 g sliced roast turkey breast",
      "3 tbsp hummus",
      "Grated carrot, cucumber ribbons, lettuce",
      "Handful of pickled jalapeños or gherkins"
    ],
    steps: [
      "Spread hummus over the tortilla, leaving a border.",
      "Layer the turkey, then the vegetables, keeping it to the lower third.",
      "Fold in the sides and roll tightly. Cut on the diagonal."
    ],
    tip: "Warm the tortilla 15 seconds first — it rolls without cracking."
  },
  {
    id: "lentil-roast-veg",
    name: "Lentil & Roasted Veg Salad",
    meal: "Lunch",
    tags: ["vegetarian", "meal-prep", "high-fibre"],
    kcal: 480, protein: 22, carbs: 58, fat: 17, timeMin: 35, serves: 3,
    ingredients: [
      "250 g cooked puy or green lentils",
      "1 sweet potato, cubed",
      "1 red onion, wedged",
      "1 courgette, sliced",
      "2 tbsp olive oil",
      "100 g feta or goat cheese",
      "Lemon zest and juice, parsley, cumin"
    ],
    steps: [
      "Heat oven to 200 °C / 400 °F.",
      "Toss the vegetables with oil, cumin, salt and pepper; roast 25–30 minutes.",
      "Fold the warm vegetables through the lentils.",
      "Add lemon, parsley and crumbled cheese off the heat."
    ],
    tip: "Lentils absorb dressing best while still warm — dress immediately, not at serving time."
  },
  {
    id: "soba-chicken-salad",
    name: "Sesame Soba & Chicken Salad",
    meal: "Lunch",
    tags: ["high-protein", "meal-prep"],
    kcal: 520, protein: 40, carbs: 56, fat: 14, timeMin: 20, serves: 2,
    ingredients: [
      "150 g soba noodles",
      "2 cooked chicken breasts, shredded",
      "1 cup shredded red cabbage",
      "1 carrot, julienned",
      "3 spring onions, sliced",
      "2 tbsp soy sauce, 1 tbsp rice vinegar, 1 tbsp sesame oil, 1 tsp honey, 1 tsp grated ginger",
      "1 tbsp toasted sesame seeds"
    ],
    steps: [
      "Cook the soba, then rinse under cold water and drain very well.",
      "Whisk the dressing ingredients together.",
      "Toss noodles, chicken and vegetables with the dressing.",
      "Finish with sesame seeds."
    ],
    tip: "Rinsing the soba is not optional — the surface starch turns it into a solid brick otherwise."
  },
  {
    id: "chickpea-shakshuka",
    name: "Chickpea Shakshuka",
    meal: "Lunch",
    tags: ["vegetarian", "high-fibre", "one-pan"],
    kcal: 430, protein: 22, carbs: 44, fat: 18, timeMin: 25, serves: 2,
    ingredients: [
      "1 tbsp olive oil",
      "1 onion, diced; 1 red pepper, sliced; 2 garlic cloves",
      "1 can chopped tomatoes",
      "1 can chickpeas, drained",
      "1 tsp cumin, 1 tsp paprika, pinch of cayenne",
      "4 eggs",
      "Feta and parsley to finish"
    ],
    steps: [
      "Soften the onion and pepper in oil, 6 minutes. Add garlic and spices, 1 minute.",
      "Add tomatoes and chickpeas; simmer 10 minutes until thickened.",
      "Make four wells, crack in the eggs, cover and cook 5–7 minutes.",
      "Scatter over feta and parsley."
    ],
    tip: "Take it off the heat when the whites are just set — carryover heat finishes the yolks."
  },

  /* ------------------------------------------------------------------- dinner */
  {
    id: "sheetpan-lemon-chicken",
    name: "Sheet-Pan Lemon Chicken & Vegetables",
    meal: "Dinner",
    tags: ["high-protein", "one-pan", "gluten-free", "meal-prep"],
    kcal: 520, protein: 48, carbs: 38, fat: 18, timeMin: 40, serves: 2,
    ingredients: [
      "2 chicken breasts or 4 thighs",
      "400 g baby potatoes, halved",
      "200 g green beans",
      "1 lemon, sliced",
      "2 tbsp olive oil, 3 garlic cloves, 1 tsp dried oregano"
    ],
    steps: [
      "Heat oven to 200 °C / 400 °F.",
      "Toss potatoes with half the oil and roast 15 minutes alone.",
      "Add the chicken, beans, lemon slices, garlic, oregano and remaining oil.",
      "Roast a further 20–22 minutes until the chicken hits 74 °C / 165 °F."
    ],
    tip: "Potatoes need a head start. Adding everything at once gives you either raw potatoes or dry chicken."
  },
  {
    id: "garlic-butter-salmon",
    name: "Garlic Butter Salmon with Asparagus",
    meal: "Dinner",
    tags: ["high-protein", "omega-3", "low-carb", "quick"],
    kcal: 540, protein: 42, carbs: 12, fat: 34, timeMin: 25, serves: 2,
    ingredients: [
      "2 salmon fillets (150 g each)",
      "1 bunch asparagus, trimmed",
      "20 g butter, 1 tbsp olive oil",
      "3 garlic cloves, minced",
      "Lemon, dill, salt, pepper"
    ],
    steps: [
      "Pat the salmon very dry and season. Heat oil in a pan over medium-high.",
      "Sear skin-side down 4–5 minutes without moving it, then flip for 2–3.",
      "Add butter, garlic and asparagus; baste the fish for 2 minutes.",
      "Finish with lemon juice and dill."
    ],
    tip: "Dry skin plus a hot pan plus not touching it for four minutes is the whole trick to crisp salmon skin."
  },
  {
    id: "turkey-chili",
    name: "Turkey & Black Bean Chili",
    meal: "Dinner",
    tags: ["high-protein", "meal-prep", "batch-cook", "high-fibre"],
    kcal: 460, protein: 40, carbs: 42, fat: 14, timeMin: 45, serves: 4,
    ingredients: [
      "500 g lean ground turkey",
      "1 onion, 1 red pepper, 3 garlic cloves — all diced",
      "1 can chopped tomatoes, 1 can black beans, 1 can kidney beans",
      "2 tbsp tomato paste",
      "1 tbsp chili powder, 2 tsp cumin, 1 tsp smoked paprika, 1 tsp oregano",
      "250 ml stock"
    ],
    steps: [
      "Brown the turkey hard in a large pot; remove and set aside.",
      "Soften the vegetables 6 minutes, add garlic, spices and tomato paste for 1 minute.",
      "Return the turkey, add tomatoes, beans and stock.",
      "Simmer uncovered 25–30 minutes until thick. Season generously."
    ],
    tip: "Better on day two, and it freezes for three months. This is the single highest-leverage batch cook on the list."
  },
  {
    id: "beef-broccoli",
    name: "Beef & Broccoli Stir-Fry",
    meal: "Dinner",
    tags: ["high-protein", "quick", "one-pan"],
    kcal: 510, protein: 42, carbs: 40, fat: 20, timeMin: 20, serves: 2,
    ingredients: [
      "300 g flank or sirloin steak, sliced thin against the grain",
      "1 large head broccoli, florets",
      "1 tbsp cornflour",
      "3 tbsp soy sauce, 1 tbsp oyster sauce, 1 tsp sesame oil, 1 tsp honey",
      "Garlic, ginger, 1 tbsp neutral oil",
      "150 g rice or noodles to serve"
    ],
    steps: [
      "Toss the beef with cornflour and 1 tbsp of the soy sauce.",
      "Blanch or steam the broccoli 2 minutes until bright green.",
      "Sear the beef in a very hot pan in a single layer, 60–90 seconds a side. Remove.",
      "Fry garlic and ginger 30 seconds, add remaining sauce and broccoli, return the beef and toss."
    ],
    tip: "Slicing against the grain matters more than the cut of beef you buy."
  },
  {
    id: "cod-tomato-olive",
    name: "Cod with Tomato & Olive Sauce",
    meal: "Dinner",
    tags: ["high-protein", "low-carb", "one-pan", "mediterranean"],
    kcal: 400, protein: 38, carbs: 16, fat: 20, timeMin: 25, serves: 2,
    ingredients: [
      "2 cod or haddock fillets",
      "1 can cherry tomatoes",
      "60 g kalamata olives, pitted",
      "1 tbsp capers",
      "2 garlic cloves, 2 tbsp olive oil",
      "Parsley, chili flakes"
    ],
    steps: [
      "Soften the garlic in oil with chili flakes, 1 minute.",
      "Add tomatoes, olives and capers; simmer 8 minutes to reduce.",
      "Nestle the cod into the sauce, cover and cook 8–10 minutes.",
      "Scatter with parsley. Good with greens or crusty bread."
    ],
    tip: "White fish is done the moment it flakes at a nudge. Ninety seconds past that and it is cotton wool."
  },
  {
    id: "tofu-peanut-stirfry",
    name: "Crispy Tofu Peanut Stir-Fry",
    meal: "Dinner",
    tags: ["vegetarian", "vegan-option", "high-protein"],
    kcal: 490, protein: 26, carbs: 44, fat: 24, timeMin: 25, serves: 2,
    ingredients: [
      "400 g extra-firm tofu, pressed and cubed",
      "2 tbsp cornflour",
      "Mixed stir-fry vegetables (pepper, snap peas, carrot, bok choy)",
      "2 tbsp peanut butter, 2 tbsp soy sauce, 1 tbsp rice vinegar, 1 tsp honey or maple, 60 ml warm water",
      "Garlic, ginger, crushed peanuts"
    ],
    steps: [
      "Press the tofu 15 minutes, cube and toss in cornflour with salt.",
      "Fry in a little oil until golden on most sides, 8 minutes. Remove.",
      "Stir-fry the vegetables 4 minutes; add garlic and ginger.",
      "Whisk the sauce, pour in, return the tofu and toss to coat.",
      "Top with crushed peanuts."
    ],
    tip: "Pressing and the cornflour coating are what separate crispy tofu from sad tofu. Skip neither."
  },
  {
    id: "chicken-fajita-traybake",
    name: "Chicken Fajita Traybake",
    meal: "Dinner",
    tags: ["high-protein", "one-pan", "meal-prep"],
    kcal: 500, protein: 45, carbs: 40, fat: 18, timeMin: 35, serves: 3,
    ingredients: [
      "500 g chicken breast, sliced",
      "3 bell peppers, sliced",
      "2 onions, sliced",
      "2 tbsp olive oil",
      "2 tbsp fajita spice (chili, cumin, paprika, garlic, oregano)",
      "Tortillas, lime, yogurt to serve"
    ],
    steps: [
      "Heat oven to 220 °C / 425 °F.",
      "Toss everything with oil and spices on a large tray — do not crowd it.",
      "Roast 22–25 minutes, tossing once, until edges char.",
      "Squeeze over lime and serve with tortillas and yogurt."
    ],
    tip: "Use two trays if it looks tight. Crowded vegetables steam instead of charring."
  },
  {
    id: "shrimp-scampi-zoodles",
    name: "Shrimp Scampi with Zucchini Ribbons",
    meal: "Dinner",
    tags: ["high-protein", "low-carb", "quick"],
    kcal: 430, protein: 38, carbs: 18, fat: 22, timeMin: 20, serves: 2,
    ingredients: [
      "400 g raw prawns, peeled",
      "3 courgettes, ribboned or spiralised",
      "4 garlic cloves, sliced",
      "20 g butter, 1 tbsp olive oil",
      "100 ml white wine or stock",
      "Lemon, parsley, chili flakes"
    ],
    steps: [
      "Salt the courgette ribbons 10 minutes, then squeeze dry.",
      "Sizzle the garlic in oil and butter; add prawns and cook 2 minutes a side.",
      "Deglaze with wine or stock and reduce by half.",
      "Toss the courgette through for 1 minute only, then lemon, parsley and chili."
    ],
    tip: "Salting and squeezing the courgette is the difference between scampi and soup."
  },

  /* -------------------------------------------------------------------- snack */
  {
    id: "cottage-berry-bowl",
    name: "Cottage Cheese & Berry Bowl",
    meal: "Snack",
    tags: ["high-protein", "quick", "no-cook", "vegetarian"],
    kcal: 250, protein: 25, carbs: 20, fat: 6, timeMin: 3, serves: 1,
    ingredients: [
      "200 g cottage cheese",
      "80 g berries",
      "1 tsp honey",
      "Cinnamon, few chopped walnuts"
    ],
    steps: [
      "Spoon cottage cheese into a bowl.",
      "Top with berries, walnuts, cinnamon and honey."
    ],
    tip: "Twenty-five grams of protein in three minutes. Hard to beat as an evening snack."
  },
  {
    id: "protein-bites",
    name: "No-Bake Protein Energy Bites",
    meal: "Snack",
    tags: ["meal-prep", "vegetarian", "no-cook"],
    kcal: 160, protein: 8, carbs: 16, fat: 8, timeMin: 15, serves: 12,
    ingredients: [
      "120 g rolled oats",
      "2 scoops protein powder",
      "120 g peanut or almond butter",
      "60 ml honey or maple syrup",
      "2 tbsp mini chocolate chips",
      "Splash of milk if dry"
    ],
    steps: [
      "Mix everything in a bowl until it holds together when squeezed.",
      "Chill 15 minutes, then roll into 12 balls.",
      "Keep refrigerated up to 2 weeks."
    ],
    tip: "Serving is 2 bites. Portion them into a container away from the sofa."
  },
  {
    id: "edamame-chili-salt",
    name: "Edamame with Chili Salt",
    meal: "Snack",
    tags: ["high-protein", "quick", "vegetarian", "vegan-option"],
    kcal: 190, protein: 17, carbs: 14, fat: 8, timeMin: 6, serves: 1,
    ingredients: [
      "150 g frozen edamame in pods",
      "Flaky salt, chili flakes, squeeze of lime",
      "Optional: pinch of garlic powder"
    ],
    steps: [
      "Boil or steam the edamame 4–5 minutes.",
      "Drain and toss immediately with salt, chili and lime."
    ],
    tip: "Seventeen grams of protein for under 200 calories, and eating them pod by pod slows you down."
  },
  {
    id: "apple-pb-rice-cakes",
    name: "Apple & Peanut Butter Rice Cakes",
    meal: "Snack",
    tags: ["quick", "vegetarian", "no-cook", "budget"],
    kcal: 230, protein: 9, carbs: 30, fat: 10, timeMin: 3, serves: 1,
    ingredients: [
      "2 brown rice cakes",
      "1 tbsp peanut butter",
      "1/2 apple, thinly sliced",
      "Cinnamon"
    ],
    steps: [
      "Spread the peanut butter over the rice cakes.",
      "Layer the apple slices on top and dust with cinnamon."
    ],
    tip: "A solid pre-workout snack about 45 minutes out — fast carbs plus a little fat and protein."
  }
];

const RECIPE_TAGS = [...new Set(RECIPES.flatMap(r => r.tags))].sort();
const RECIPE_MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"];
