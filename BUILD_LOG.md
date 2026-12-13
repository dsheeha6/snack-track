# Build log

Newest first. One entry per run: what got done, what was verified, what's blocked.
Nothing gets marked done here that wasn't actually run.

---

## 2026-12-13 — Follow-up questions

The last Phase 4 item. Up to two optional taps under a parsed meal, when the
amount was a guess and the guess is worth a lot.

- **The argument with PRODUCT.md:** it says a chattier sentence box is the wrong
  trade. So nothing is asked before the meal is priced, nothing waits on an
  answer, and the option the numbers already assume is marked "my guess".
- **Three kinds** (`lib/questions.ts`): how much ("pasta: 1½, 2 or 3 cups"),
  what size (pancakes, waffles, tortillas: people give the count, not the size),
  and fat left out of the sentence (dressing, oil, butter). Fat is only asked
  about when the parsed numbers show it isn't counted, and it's added as its own
  row that can be removed.
- **When it stays quiet:** stated amounts, menu or label numbers, their own
  corrections, eating out, shared plates, and anything where the answers differ
  by less than 150 calories (100 for added fat).
- **On the phone, not in the prompt.** parse-meal already says which amounts it
  assumed. No deploy, no extra tokens, and the prompt is untouched.
- **Replayed over saved parses** (no API spend): asks on 10 of 50 everyday meals
  and 5 of 20 hard ones. On those, calorie error goes 19.0% -> 11.1% and
  13.3% -> 3.7% **if every answer is the best one**. That is a ceiling, not a
  result: real people misjudge portions too. The saved parses also predate the
  2026-11-08 locked plain foods, so the live rate may differ a little.
- **Verified:** `tsc` clean, `node evals/questions_check.mjs` passes. In the
  browser with mocked parses: quick taps on both questions, changing and taking
  back answers, removing and hand-fixing rows, skipping, and the rows handed to
  save. Light and dark.
- **Not verified:** on a phone, with a live parse, or saved to a real account.

---

## 2026-12-13 — Food preferences

Suggestions now know what someone doesn't eat.

- **Asked in two places:** a skippable onboarding step (there are ten steps now)
  and "what you eat" on the You tab. Diet, eleven things to leave out, and a box
  for dislikes. Saved in `food_preferences.eating`, so no migration.
- **How it filters** (`lib/eating.ts`): built-in foods have hand-written
  ingredient tags that include what's *often* in a dish. Past meals are only
  names, so each food in one is read with word lists. Both lean towards leaving
  food out. Names can't prove what's in something, so the picker and the cards
  say to check if it's an allergy.
- **16 meat-free foods added**, so every diet and every
  single allergy still fills three cards at each meal.
- **Only suggestions are filtered.** Logging never is.
- **Fixed on the way:** quick taps in the picker could drop one.
- **Verified:** `tsc` clean, `node evals/suggest_check.mjs` passes (each diet with
  each allergy at every meal). In the browser with sample data: full onboarding
  run, saving on You keeps the other settings, and the cards on Today change.
- **Not verified:** on a phone, or signed in to a real account.

---

## 2026-12-13 — Suggestions ("what should i eat?")

Button under the plate on Today opens three cards that fit what's left. One tap
logs, "not for me" drops a food for good (with undo), "show me others" moves on.

- **No AI call.** `lib/suggest.ts` scores on the phone, so it's free and instant.
  Foods come from `lib/suggest-library.ts` (the prototype's list plus bigger
  plates, hand-estimated numbers) and the person's own meals from the last 60
  days, put back together as whole meals.
- **Changed from the prototype:** a food can't be bigger than the calories left
  (it allowed 1.3x); each meal is scored against its share of the day rather
  than all of it; extra protein is barely penalised; carbs count for more.
- **Only for today, and only once today's food has loaded.** Without it the
  calories left are wrong and a card could go past the target.
- **Verified:** `tsc` clean. `node evals/suggest_check.mjs` (free, no network)
  passes, including a sweep of every meal from 200 to 2,900 cal left. The real
  Today screen driven in the browser with sample data: log a card, log a past
  meal as its separate foods, skip, reject, undo, failed save keeps the sheet
  open, failed load and past days hide the button. Light and dark.
- **Not verified:** on a phone, signed in, or a real write to
  `suggestion_feedback` (the read query was accepted by the live API).

---

## 2026-12-13 — You tab, weigh-ins, editing a logged food

Built from the design canvas page "v4: you + edit food", as drawn. Until now
weight, targets and body stats could be set in onboarding and never changed.

- **You tab** (`components/you/`): weight card with trend, your plate, about
  you, how the app acts, sign out, delete account. `you-view.tsx` is the page
  with no data access; `you-screen.tsx` loads and saves.
- **Weight:** one weigh-in a day (logging again replaces it), a smoothed trend
  line, and a list to remove any of them.
- **Change your plate:** worked out from stats with the math shown, or typed in.
  Every change writes `target_history`.
- **Past days keep their target.** Today and Week now read `target_history`
  instead of measuring every day against the current number.
- **Fix this one:** tap a logged food to rename it, step the amount (numbers
  scale with it), correct the numbers, move it to another meal or take it off.
  Corrections can be remembered through the existing `remember_food`.
- **Today:** the lock, strictness and sign-out links moved to You. All three tabs
  reload when you open them, so a change on one shows on the others.
- **Delete account:** new `delete_my_account()` function (migration applied
  live). Only ever removes the caller; the sheet makes you type "delete".
- **Fixed on the way:** side-by-side boxes (height, birthday) overlapped on a
  phone-width web screen, in onboarding too.
- **Verified:** `tsc` clean. Every sheet opened on web at phone width. The real
  Today/Week/You tabs driven end to end against sample data in the browser: fix
  a food, failed save keeps the sheet open, take it off, weigh in, change plate,
  past days hold their old target. Database writes run as a signed-in user in a
  transaction that was rolled back: one weigh-in per day, can't edit someone
  else's food, deleting one account leaves the other alone, anon can't call it.
- **Not verified:** anything on a phone (keyboard over the sheets, the Face ID
  switch, tab bar on iOS), and the app signed in to a real account.

---

## 2026-11-29 — Strictness setting ("when you go over")

Danny said yes to the opt-in strictness setting, so PRODUCT.md's "no red states"
rule now reads "unless the person asks for them" and spells out the guarantees.

- **`lib/tone.ts`:** `easygoing` / `straight` (default) / `coach`, stored at
  `profiles.food_preferences.tone` (merged, no migration); `plateLine` and
  `overLabel` moved here and now depend on the tone.
- **Onboarding:** new step 6 between the goal and the numbers (now 9 steps),
  using `TonePicker` (three tags, each with a sample over-target bar).
  `saveOnboarding` merges the tone into food_preferences.
- **Today:** easygoing says "N past your target" in soft gray; straight-up says
  "N over"; coach turns the plate rim red and "N over" red. A "going over:
  straight-up · change" link opens `ToneSheet` to switch any time.
- **Add sheet:** the totals card shows "today → X / target" in every tone. In
  coach mode only, a log that crosses the target shows a "heads up" card above
  the add button. It never blocks or adds a step.
- **Week:** coach mode reds over-target rims and "+N"; easygoing hides "+N".
- **Verified:** `tsc` clean; the onboarding step renders and switches
  selection on web (`/design-preview?show=tone`). **Not verified:** saving and
  the Today/Week/sheet behavior with real data (needs signing in).

---

## 2026-11-29 — Picnic look on the rest of the app + knot app icon

Danny confirmed the SDK 58 build works on his phone. Committed that (605f26a),
then restyled everything still on the old look:

- **Onboarding** (`onboarding-ui.tsx`): gingham, pretzel-knot progress, Twist
  waving with one line per step, a napkin-hemmed sheet, choices as luggage tags
  (goal colors: sky / matcha / rose / mustard), tangerine "next" button. Cards in
  the steps and the targets screen are InkCards. **The strictness step from the
  design is not built**: it changes behavior and PRODUCT.md's "no red states"
  rule, which waits on Danny's OK.
- **Water and "what you track" sheets:** inked top edge, theme-aware inputs,
  tangerine/sky buttons; preset chips are tags (tangerine when picked).
- **Sign-in and lock screens:** gingham, Twist + salted logo, InkCard, tangerine buttons.
- **App icon:** pretzel knot (thinner rope plus one strand drawn over the
  other so the twist reads) on tangerine, and a dark-mode version on near-black
  with a cream edge. `app.json` now uses `ios.icon: { light, dark }` PNGs instead
  of the Expo template's `expo.icon`; Android adaptive icon, monochrome, splash
  (cream, with a dark variant) and favicon regenerated. The rendering script
  isn't in the repo (scratch, uses `sharp`); the PNGs are. Icons only show in a
  real build, not in Expo Go.
- **Verified:** `tsc` clean; on web, sign-in and an onboarding step
  (`/design-preview?show=onboarding`) match the canvas. **Not verified:** the
  rest of onboarding end to end (needs a fresh account), and the icons in a build.

---

## 2026-11-29 — Upgraded to Expo SDK 58

Danny's phone updated Expo Go to SDK 58, which refuses SDK 57 projects (and iPhone
Expo Go only ever runs the newest SDK), so the app moved to SDK 58: expo 58.1,
react-native 0.88.1, react 19.3, gesture-handler 3.3, reanimated 4.7,
worklets 0.13, react-native-svg 15.16, all expo-* packages ~58.

- **Install trap:** `expo install expo@^58` then `--fix` failed with npm
  ERESOLVE because `package-lock.json` still pinned SDK 57 packages. Fix was to
  delete the lock file and `node_modules` and `npm install` fresh (the new lock
  file belongs in the same commit). `@types/react` needed a separate `npm install -D
  @types/react@~19.3.0`; `expo install --check` is now clean.
- **Code change:** React Native 0.88's `useColorScheme()` returns
  `'light' | 'dark' | null` (no more `'unspecified'`), which broke `use-theme.ts`.
- **Verified:** `tsc` clean, `expo install --check` clean, web bundle runs
  (`/design-preview`, all fonts and SVGs). **Not verified:** the native bundle
  on the phone; Danny is opening it in Expo Go.

---

## 2026-11-29 — Design: picnic look chosen, Today restyled (first build step)

Danny ran a design pass on the canvas https://claude.ai/artifact/3wFj1FdF1vKqtujifkyvtA
(pages Direction v1-v3) and picked: **muted palette, Twist the pretzel mascot,
logo B (salted pretzel-dough Bagel Fat One), knot app icon (tangerine light /
ink dark), picnic style** (gingham, calories as a plate whose rim fills, macros
as a bento box, water as a mason jar, meals as luggage tags). Direction v3 also
has designs for logging a meal, Week, and onboarding. The Figma file
"Snack Track — Hand-Drawn" exists but is empty (the Starter MCP cap was used up).

- **Foundations:** `react-native-svg` + four `@expo-google-fonts` packages
  (Shantell Sans, DM Sans, Caveat, Bagel Fat One), loaded in `app/_layout.tsx`.
  `constants/theme.ts` now holds the muted palette (old `Brand` keys kept, so
  unrestyled screens pick up muted shades) and a `Type` font map; `ThemedText`
  uses it. Per-mode tokens in `components/picnic/tokens.ts`.
- **Pieces** in `components/picnic/pieces.tsx`: Gingham, InkCard (uneven corners +
  hard offset shadow drawn as a second box), Twist (sit/wave/dance), Knot, Logo,
  Plate, MasonJar, Bento.
- **Restyled:** Today (`today-screen.tsx`), WaterCard, DateStepper, tab bar.
  Today also gets a "what did you eat?" bar at the bottom that opens the add
  sheet for the current meal. The "Signed in as" line is gone.
- **Web gotchas:** an `<Svg>` is not position:relative on web, so an absolutely
  positioned View sibling paints over it (the plate's shadow is now a circle
  inside the SVG). Use `transform="..."` strings, not `rotation`/`origin`/`translate`
  props, which become invalid DOM attributes. Gingham's `<Svg>` needs explicit
  `width="100%" height="100%"`.
- **Verified:** `tsc` clean. `/design-preview` (dev-only route, renders nothing
  in release) shows the pieces with sample numbers; checked on web in light and
  dark: all seven fonts load, plate/bento/jar/tag render. **Not verified:** the
  real Today screen with live data (needs a signed-in account), and on a phone.
  Twist's cream "sticker" edge in dark mode only works on iOS (shadow-based).
- **Later the same day — add sheet and Week restyled.** `add-entry-modal.tsx`:
  gingham hem, "what'd you eat?" / "here's what i got" titles, tag-shaped meal
  chips, the sentence box as an ink card, parsed items as luggage tags (the one
  being edited gets a tangerine edge), a mustard "this meal" totals card, and a
  shared tangerine `PrimaryButton` that presses into its shadow. Logic untouched.
  `week-screen.tsx`: the bar chart is now seven mini plates on a stitched table
  runner (rim = share of target; unlogged past days say "day off"; over shows
  "+N" with no red), a pretzel-knot streak card ("N of the last 14 days"), a
  warm one-line summary, the four stats in a bento tray, and the picked day as a
  luggage tag. "on target" is relabeled "days near target" (same ±10% rule).
- **Verified:** `tsc` clean; the add sheet opens from `/design-preview` and
  renders as designed (meal chips fixed to fit one row at 375px). **Not
  verified:** the review step (needs a signed-in parse) and Week with real data.
  On Android, the primary button's hard shadow won't show (it uses iOS/web
  shadow props); cards use InkCard's drawn shadow and are fine everywhere.
- **Next:** onboarding (its new strictness step waits on Danny's OK to amend
  PRODUCT.md's "no red states" rule), app icon, then the nutrient and water
  sheets that still use the old plain style.

---

## 2026-11-21 — Six more chains official (29 of 57); Buffalo Wild Wings refreshed

Supabase had auto-paused after a week idle; restored first.

- **New official:** Subway (251 rows), Panera (601), Zaxby's (233), Dairy Queen
  (340), In-N-Out (89), Jack in the Box (113). Fetchers: `subway.py`, `panera.py`,
  `zaxbys.py`, `dairy_queen.py`, `in_n_out.py`, `jack_in_the_box.py`. Details and
  per-chain traps in `scripts/restaurants/SOURCES.md`.
- **Buffalo Wild Wings** guide had expired 11-17; reloaded from the 11-18-2026 to
  02-23-2027 guide (1,031 rows, 965/967 same-name rows agree).
- **Getting past script blocks:** Subway, Panera, Zaxby's and In-N-Out PDFs were
  saved through Chrome with Danny's OK (fetch as a blob in a same-site tab, then
  click a download link). Chrome blocks a second automatic download from the same
  tab, so use a fresh tab per file. Dairy Queen's three table pages were fetched
  same-origin from one tab, parsed with DOMParser and saved as one text file.
- **Column-laid-out PDFs** (Zaxby's, Jack in the Box's poster) are now readable by
  text position: pypdf's `visitor_text` gives each piece's x/y, rows are rebuilt
  by height. Jack in the Box also draws some numbers as separate pieces at their
  column, so each piece is placed by the nearest column header. Rows must pass a
  column count, calories-from-fat ~ 9 x fat, and 4/4/9, or they're left to the
  model (36 of ~150 there).
- **Agreement with the old rows** where names match exactly: DQ 224/225, JITB
  63/63, Zaxby's 141 (rest are revisions), In-N-Out 41 (Barq's ~10% lower).
  Subway is the big change: its 2026 guide prices the menu build with cheese and
  sauce (6" Black Forest Ham 280 -> 480); the bare build is the "Fresh Fit" size.
  Footlong rows are the guide's own "two 6-inch servings", doubled.
- **Misprints in chains' own guides,** fixed field by field and commented: BWW
  6-count teriyaki (180 g carbs on 100 kcal), Zaxby's Cobb fat, bacon fat, peach
  tea carbs and Grilled Chicken Sandwich calories, DQ's 4-piece Parmesan basket
  (one cell missing on the page).
- **Live check, 4 sentences** (footlong steak philly, Panera Fuji apple salad,
  Zaxby's 5-finger plate, 10 boneless honey BBQ at bdubs): all exact, $0.085.
- **Still on Nutritionix, checked today:** Applebee's and IHOP are app
  calculators (API only, Danny's call like Starbucks); Raising Cane's links only
  allergens.

---

## 2026-11-08 — Qdoba and Sonic moved to official numbers (23 of 57)

Qdoba: 149 rows, guide dated 11-03-2026. Sonic: 576 rows, Fall 2026 guide, sizes
split out. Four live sentences exact, $0.062. Panera joins Subway and Zaxby's as a
PDF that needs saving by hand. Jack in the Box's PDF is one poster page whose text
comes out scrambled. No guide found at IHOP, Carl's Jr., Hardee's, Smoothie King,
Potbelly, Texas Roadhouse or Cracker Barrel on a first look.

---

## 2026-11-08 — Domino's and Red Robin moved to official numbers (21 of 57)

Domino's: 662 rows from its September 2025 PDF, 538/538 same-name rows agree on
calories. Red Robin: 440 rows from its PDF (dated October 2023, still the one it
links), 217/219 agree. Four live sentences exact, $0.066. Web searches found no
guide for most others. Subway and Zaxby's publish PDFs that refuse scripts, so
those two need the files saved by hand to `data/restaurants/raw/`.

---

## 2026-11-08 — Papa John's moved to official numbers (19 of 57)

237 rows from papajohns.com's own tables, loaded to `restaurant_items`. Of 136
pizzas also in the old data, 135 agree on every macro; the other was a Nutritionix
typo. Four live sentences exact, $0.137 total. Drinks and per-slice topping add-ons
(478 old rows) not loaded; the parser estimates those. Testing rule from Danny
today: no more paid eval sweeps at this stage, he tests by using it.

---

## 2026-11-08 (v31) — foods with no stated amount never see the list

`loadStaples` now drops a line unless `statesAmount` passes. Live as parse-meal v31.
Repo changes not committed yet.

- **Live, everyday 50, 5 runs (no-staples baseline from v30, that path unchanged):**
  calories **11.70% -> 10.34%** (t=-2.9), protein 11.48 -> 9.98 (t=-4.2), fat 48.5 ->
  42.4 (t=-2.4), carbs **14.78 -> 16.22 (still worse, t=2.7)**, within 15%: 35.2 -> 37.4
  of 50, meals exact on every run 20 -> 33. Worst spread 170 -> 111. Run-to-run sd of
  calorie error 0.98 -> 0.34.
- **Copying is gone:** "a big bowl of pasta" 440 -> 620-650, "salmon, rice, and
  broccoli" 492 -> 611 (truth 608), "oatmeal with peanutbutter" 262 -> 347 (truth 350).
  Butter with no amount is mostly 34 (1 tsp); one run of three gave 102.
- **Consistency:** the 13 stated-amount and handful sentences exact, 3 of 3.
- **Other sets, one run:** chain items 0.0%, 11 of 11; packaged 1.4%, 15 of 16.
- **Still open:** the carb loss; mixed-dish undercount on the hard set (locking doesn't
  touch it); hard set not rerun live on this version.

---

## 2026-11-08 (v30) — stated-amount check live; the model still copies the list

Danny approved; live as parse-meal v30 (`index.ts`, `staples.ts`, `amount.ts`). Repo
changes not committed yet.

- **Live, 5 runs a side, same deploy, `--no-staples` vs on, everyday 50:** calories
  11.70% -> 10.48% (t=-1.9, suggestive only), protein 11.48 -> 9.50 (t=-4.7), fat
  48.5 -> 37.2 (t=-3.7), carbs **14.78 -> 16.50 (worse, t=3.2)**, meals exact on every
  run 20 -> 35 of 50. Worst spread 170 -> 305.
- **Other sets, one run:** chain items 0.0%, 11 of 11; packaged 1.2%, 16 of 16.
- **Consistency, 20 sentences x3:** all exact.
- **The check works but didn't change the wrong numbers.** "a big bowl of pasta" is
  still 440, "some walnuts" 185, the unstated butter 102, "salmon, rice, and broccoli"
  492 (truth 608). They are no longer locks (confidence medium, so the app says
  "estimated portion"), but the model's own estimate now copies the list it was shown.
- **Next:** in `loadStaples`, only send a line when `statesAmount` passes, so an
  unstated food never sees the list. Needs another deploy.

---

## 2026-11-08 (end of day) — stated-amount check written, deploy held for Danny's OK

`parse-meal/amount.ts`: a lock is only used when the sentence states an amount of
that food. 53 of 53 pass in `evals/variants/test_amount.mjs`, which runs the real
file. `index.ts` is patched and `evals/run.py` has `--no-staples`, but the deploy was
blocked pending Danny's explicit OK, so **live is still v29 without this check**.

---

## 2026-11-08 (latest) — locked numbers live as parse-meal v29

Danny said deploy. v29 carries `index.ts` + `staples.ts` (deploy both from now on);
verify_jwt unchanged. Repo changes not committed yet.

- **Live, same sentence 3 times:** "3 eggs" 234/234/234, "2 pancakes with a tablespoon
  of maple syrup" 224 x3, "1 cup greek yogurt with a cup of blueberries" 263 x3, "a
  handful of cashews" 163 x3. Most locked rows got their food_id link; pancake and
  white toast did not.
- **Live, one run each, v28 -> v29:** chain items 0.0% -> 0.0% (11 of 11); packaged
  calories 1.7% -> 1.9%, protein 8.9 -> 1.2; everyday calories **9.3% -> 10.1%**, carbs
  **11.8 -> 17.1**, fat 39.4 -> 33.3, within 15%: 39 -> 37 of 50. One run sits inside
  the noise (sd 1-2 points), so the local 11.26 -> 9.24 is not confirmed live yet, and
  the carb loss is real in every measurement.
- **Still open:** "a big bowl of pasta" locks at 2 cups (440) and "a slice of toast
  with butter" locks 1 tbsp of butter nobody stated. Next: a code check that a lock
  needs an amount in the sentence, then a 10-run live comparison.

---

## 2026-11-08 (later) — locked numbers for plain foods: built and tested locally

Danny's standard: a stated amount should land within 10-20 calories every time.
`parse-meal/staples.ts` holds 64 plain foods, each one USDA SR row times a household
unit. They join the existing `menu` line path: the model picks a line and a count,
code multiplies. Skipped when a chain matches; a pick more than 2x off the model's
own estimate falls back to the estimate. `index.ts` is patched but uncommitted, and
the deployed function is still v28.

Tested locally (`evals/variants/ab_staples.py` mirrors the path; the function can't
run on this machine, so the TS has only been syntax-checked). Sonnet 5, 10 runs.
New instrument: `evals/meals_consistency.jsonl`, 20 sentences.

- **Consistency:** 12 stated-amount sentences exact on every run (was 4 of 12; worst
  spread 175 -> 0). 8 vague sentences exact (was 0; worst 134 -> 0).
- **Accuracy, everyday 50:** calories **11.26% -> 9.24%** (t=-4.6), protein 10.21 ->
  9.00, fat 49.3 -> 32.4, carbs **13.84 -> 15.78 (worse, t=4.5)**.
- **Accuracy, hard 20:** calories flat (4.70 -> 4.71), carbs 6.79 -> 8.03 (worse), fat
  4.85 -> 5.92.
- **The "no amount" rule is only partly obeyed.** "some walnuts", "a bowl of oatmeal",
  "a big bowl of pasta" (440, was 650-700) and "salmon, rice, and broccoli" (610 ->
  492, truth 608) still lock, and a home stir fry locks some components (537 -> 497,
  already under its band). Sentences that lock on some runs got wider: m45 492-932,
  m29 440-748.
- Input tokens +17% (2,418 -> 2,818 a parse). First wording leaked "half an avocado";
  caught by the contamination check and reworded.

---

## 2026-11-08 — portion accuracy: mixed-dish rule tested, not shipped

Danny picked portion accuracy as the next job. Nothing deployed.

- **Hard set bias is still one-way:** 88 of 200 runs under the calorie band, 4 over.
  The worst are mixed dishes (a home stir fry 537 against a 735-965 band).
- **Prompt test** (`evals/variants/v29_home_dishes.ts`, 10 runs a side, local, Sonnet
  5, leak check clean): a cooked dish is the sum of its components, cooking fat
  included. Hard 20 **4.70% -> 3.50%** (t=-2.7), under-band runs 88 -> 75. Everyday 50
  **11.26% -> 12.58%** (t=3.0), and that is almost all two meals: 2 pancakes 276 -> 374
  (truth 232, the inflation v23 fixed) and a plate of chicken and rice 555 -> 630.
  Without those two, 11.28% -> 11.47%. Not shippable as written.
- **Everyday answer key is part of the error.** m15 keys 1 cup cooked pasta at 300
  (USDA about 220); m11 and m13 assume low-fat dairy where the model assumes full-fat;
  m45 alone is 16% of the set's total error. Not changed: truth edits need Danny's OK.
- **Run-to-run spread, same sentence** (saved live runs, max minus min): chains 0 on
  all 7 chain-tagged meals; packaged label lookup 12 of 16 exact, worst 10; stated
  amounts median 8 but 5 of 18 over 20 (pancakes 128, yogurt 70, eggs on sourdough 49);
  hard set median 78, worst 550. Generic foods are estimated fresh on every parse
  (`resolve: "estimate"`), so the database only links them.
- Only one correction exists in `personal_foods`, so real-use correction data is
  not a signal yet.

---

## 2026-11-07 (later) — chain rewrite: 18 of 57, looking in Chrome

Danny OK'd checking the app-rendered sites in Chrome. Four more chains moved:

- **Popeyes** (`popeyes.py`): its own November 2026 guide on Restaurant Brands' CDN.
  69 rows. Newer than Nutritionix: bone-in pieces are much higher (breast 380 ->
  620, thigh 280 -> 490; both pass 4/4/9), several wing flavors and boneless are gone.
- **Wingstop** (`wingstop.py`): April 2025 PDF, per piece per flavor with the sauce
  included, so ten wings is ten of one row. 47/47 flavor rows agree exactly.
- **Whataburger** (`pdf_guides.py`): the only file the site links is "as of March
  29, 2021", but Nutritionix carried the same data (239/239 agree), so nothing is
  lost by switching. Still stale; watch for a newer file.
- **Panda Express** (`panda_express.py`): its own page is an HTML table that
  scripts can't load (403). Read in Chrome and saved verbatim to
  `raw/panda-express_nutrition_2026-11-07.txt` with the page's checksum (141
  rows, 80189.5; the capture reproduces it exactly). 131 rows. Newer than
  Nutritionix (Orange Chicken 510 -> 560).
- **Shared PDF parser fixes, found on Whataburger:** "(CONTINUED)" headings, and a
  row that never matches (sodium "90-140") gluing onto the next. Rechecked the
  other PDF guides: Outback, Bojangles, Cheesecake unchanged; P.F. Chang's loses a
  garbled name ("Kids Soda 1 0-80 ... Kids Coconut Pineapple Ice Cream"); Denny's
  regains two rows it was silently dropping (Grilled Ham Slice, Flour Tortillas;
  their category labels are wrong, harmless). Both reloaded.
- **Live check**, all official rows: Popeyes 2-pc spicy + Cajun fries + biscuit
  690 + 270 + 230; classic sandwich + large red beans 700 + 640. Wingstop 10 lemon
  pepper 1,200 (10 x 120); 8 boneless garlic parm 880 + ranch 320. Whataburger
  double meat + medium fries + medium Coke 830 + 400 + 390. Panda plate chow mein +
  orange chicken + Beijing beef 520 + 560 + 480; 2 rangoons 127 (of 3 for 190).
  Soft spot: "kids cub meal orange chicken" logged just the 4 oz chicken (360), not the meal.
- **Found but not moved:** Culver's, Jimmy John's, Chili's, Blaze, KFC and
  McAlister's publish *through* Nutritionix embeds, so there is no chain-owned copy
  (license or FatSecret). MOD lists calories only. Papa John's is 70 client-side
  tables, doable the Panda way, left for next run. Details in SOURCES.md.

---

## 2026-11-07 — chain rewrite: 14 of 57 off Nutritionix (Cheesecake Factory)

The Cheesecake Factory was on hold for "big gaps" (meatloaf 1,930 vs 1,400,
fries 530 vs 1,060). They were our parser, not the guide:

- **LUNCH sections reuse dinner names** at smaller portions, and dedupe kept
  whichever printed first, so several dinner dishes were loaded at lunch
  numbers. Lunch rows now carry size "lunch portion"; gluten-free sections
  "gluten free". The **fries printed under the burgers** are the side that comes
  with one (530); the side order is 1,060. Both are kept, the first sized "with a burger".
- **A page's first row was dropped** when the page header glued onto its name;
  names are now cut at the last heading (`strip_to_heading`).
- **Hawaii-only section** ("ISLAND FAVORITES (HI)") slipped past the heading
  pattern and its 220 kcal Coconut Margarita beat the mainland 330. Skipped now.
- Caught in my own change: a `\d+-\d+` range skip also deleted every "Serves
  2-4" appetizer. Narrowed to 3-4 digit ranges.
- pf-changs, dennys, outback and bojangles re-parse byte-identical (bar the date).
- `compare.py` now matches Nutritionix "Lunch X" to X / "lunch portion".
  Result: 612 rows, 513/541 matched agree; the rest are state pours and renamed drinks.
- **Live check** (deployed parse-meal, all from official rows): Louisiana
  Chicken Pasta 2,270; lunch portion 1,380; Old Fashioned Burger with fries
  990 + 530; side of fries 1,060 (530 before the "side" label fix); meatloaf
  1,930; Coconut Margarita + Original cheesecake 330 + 830; Chinese Chicken
  Salad for lunch 970.
- **No other chain moved.** Probing 21 more sites found no usable PDFs (403s,
  404s, app-rendered pages; list in SOURCES.md). Starbucks' only PDF is a
  modern-slavery statement; its menu JSON API was refused by the session's
  safety check, so that's Danny's call. Remaining chains mostly need either a
  browser look or licensing.

---

## 2026-11-02 — chain rewrite: 13 of 57 off Nutritionix

Danny: keep going with the per-chain rewrite; he'll talk to a lawyer before the
full launch. Five Guys (41 rows), Del Taco (166), Shake Shack (275) now come from
their own PDFs and are loaded. No Nutritionix URLs remain on those rows.

- **Caught by the live check, after loading:** Shake Shack's spirit ranges parsed
  as a name ending "100-" with 150 calories, and one row had a blank name. Fixed,
  reloaded, and confirmed against the live table (no blanks, no spirits).
- **Also from the live check:** "regular fries" at Five Guys picked the Cajun row
  when the plain one was named "Five Guys Style Fries". Now "Fries" / "Cajun Fries".
- **Guide misprints handled:** Five Guys Hot Dog (Supplier K) 460 g carbs (dropped,
  Supplier H kept); Little Cajun fat 28 -> 23 (matches its 204 kcal from fat); Shake
  Shack Add Grilled Chicken's shifted columns; Chopped Cheese Loaded Fries' 147 g
  carbs on 910 kcal (dropped, the model estimates it).
- **Live check** through deployed parse-meal, all from official rows: ShackBurger +
  regular fries 970; Double SmokeShack + large lemonade 1,130; 6 bites + vanilla
  shake 1,030; 2 The Del Tacos + regular fries 920; Epic Grilled Chicken Loaded Queso
  + large Coke 1,230.
- **Open, not fixed:** Five Guys has no burger rows, so the model builds one.
  "five guys cheeseburger" came back 1,147: two patties, bun and two cheese is 984,
  so about 163 is toppings it chose. And Hamburger Patty prints 302 kcal where its
  own macros give 217 (65 g), which Nutritionix copied too. Left as published. If
  302 is wrong, every Five Guys burger is about 170 kcal high.
- Blocked and no-PDF sites are listed in SOURCES.md. 403s were left alone.

---

## 2026-11-01 — prototype retired, archived in `reference/prototype/`

Danny's call. `../calorie-tracker` is gone; `index.html` (style reference),
`parse.py` (eval baseline), `suggest.py` (Phase 5), plus `server.py` and
`data/log.json` so the page still opens, now live in `reference/prototype/`.
`evals/run.py` points there: baseline report byte-identical before and after.
`log.py`, `run.bat` and the old one-commit git history were not carried over.
Phase 2's "done when" closed with this. The comment edit in `parse-meal/index.ts`
was not redeployed; the live function differs only by that comment.

---

## 2026-10-30 — chain rewrite: 10 of 57 off Nutritionix

The four guides downloaded last run are parsed, checked and loaded: Olive
Garden, Buffalo Wild Wings, Bojangles, Tropical Smoothie Cafe (1,609 rows).
SOURCES.md has each one's agreement numbers.

- **Olive Garden** (`olive_garden.py`): pypdf's plain text lists every number
  row, then every name, in a different order, so rows are paired by text
  position instead. The name column runs one item ahead across page breaks
  (a page's last name belongs to the next page's top row). Lunch, lighter,
  kids, gluten-sensitive, catering and to-go repeat dinner dishes, so `size`
  keeps them apart; before that, dedupe was silently collapsing lunch into
  dinner. The guide is newer: Alfredos ~80 kcal lower, lunch Fettuccine
  Alfredo 650 -> 920 (self-consistent on 4/4/9; the other 7 lunch rows
  Nutritionix also had match exactly).
- **Buffalo Wild Wings** (`buffalo_wild_wings.py`): 1,050 rows vs
  Nutritionix's 313. Each wing count is followed by every sauce at that
  count's amount. **Live check caught a real bug:** "10 boneless honey bbq"
  logged as the 140 kcal sauce row and the 610 kcal of wings vanished. Fixed
  by writing wings + sauce as one dish per count ("Boneless Wings with Honey
  BBQ", 10 count, 750). "a / b" rows split into regular/large, 3/5-count
  dippers, or "with bacon / with sausage"; party-menu and sampler rows are
  sized so a plain "potato wedges" can't hit the 2,240 kcal pan. Range rows
  (Saucy Chicken Sandwich, 570-840) are skipped. **Guide expires 11-17-2026.**
- **Bojangles** (`pdf_guides.py`): new per-guide options (serving pattern,
  heading pattern, allergen marks, oz-in-name, category size). 139/141
  matched agree.
- **Tropical Smoothie** (`tropical_smoothie_cafe.py`): food is 11 columns,
  smoothies 15 with Splenda variants, each written as a second row. Named
  "X Smoothie" as people say it.
- `common.pdf_rows` now reads ".5" as 0.5. Re-ran every shipped PDF chain
  against HEAD ignoring `fetched_on`: numbers identical; P.F. Chang's only
  gained a category spelling fix ("Chef'S" -> "Chef's"), reloaded.
- **Live check** through deployed parse-meal, all from official rows: BWW 10
  boneless Honey BBQ + regular fries 1,120; OG lunch Alfredo + breadstick
  1,060; OG Chicken Parm 1,020; Bojangles breast, leg, individual pintos,
  large sweet tea 1,210; Tropical Smoothie Mango Magic + Chicken Pesto
  Flatbread 940.
- Not touched: the P.F. Chang's row whose name still starts with its heading
  ("NOODLES & RICE CHEF'S FEAST Pad Thai"), pre-existing.

---

## 2026-09-28 (later) — chain rewrite started: 6 of 57 off Nutritionix

Danny: do the chain rewrite first, then portion accuracy; blanket OK to
download chains' own nutrition PDFs.

- **Official now:** Arby's, Dunkin', El Pollo Loco (commit 15f533a), P.F.
  Chang's, Denny's, Outback (8b2b509). 2,118 rows loaded, each with the
  chain's `source_url` and `fetched_on`. Where official and Nutritionix
  disagree, the guide is the newer one: Nutritionix still lists retired
  items (Arby's burgers, El Pollo Loco's Pollo Fit bowls), had Dunkin's
  small/medium macchiato swapped, and its El Pollo Loco drinks were about
  half the guide's no-ice figures.
- **Tooling:** `common.pdf_rows()` handles wrapped names, wrapped number
  runs, thousands separators, footnote marks and optional trailing columns.
  `pdf_guides.py` is table-driven for one-row-per-item guides. `compare.py`
  and `exact.py` check a fetch against the rows it replaces (old rows from
  git). `SOURCES.md` tracks all 57.
- **Live check:** parse-meal on three meals picked the new rows (Dunkin'
  latte + bagel sandwich 810, Arby's beef 'n cheddar + medium curly fries
  once the page-first-row bug was fixed, El Pollo Loco bowl + horchata).
- **Held:** Cheesecake Factory parses (413/445 agree) but has big gaps
  (meatloaf 1,930 vs 1,400) to check first. **Blocked:** Taco Bell publishes
  only calories; its own calculator *is* Nutritionix. Burger King and the
  other RBI chains are app-only (the menu needs a store selected).
- **Downloaded, not parsed yet:** Olive Garden, Buffalo Wild Wings,
  Tropical Smoothie, Bojangles (Feb 2025) guides in `data/restaurants/raw/`.
- **Trap:** writing Python through a bash heredoc turned `` into a
  literal backspace twice (a regex silently stopped matching). Edit these
  scripts with the editor, not heredocs.
- Leaked-password protection is **Pro plan only** (Supabase docs), which is
  why Danny couldn't find it. Parked with launch, which needs Pro anyway.

---

## 2026-09-28 — goal-based nutrients on Today; food-data sourcing research

- **Nutrients:** new `lib/nutrients.ts` (presets, defaults, read/save into
  `profiles.food_preferences.nutrients`, merged rather than overwritten) and
  `components/nutrient-sheet.tsx`. The Today card renders whatever is shown,
  sums sugar and fiber (null counts as 0, and a quiet note says how many items
  had no info), and has a "choose what you track" link. The onboarding numbers
  screen lists what the goal will show. `tsc` clean; the preset/default logic
  was run in Node (cut -> calories,protein,fiber; 2,900 kcal -> 40 g fiber,
  75 g sugar); the web bundle builds with no errors. **Not clicked through
  signed-in**: the preview was signed out, and signing in needs Danny's email
  code. Check on the phone.
- **Security:** the advisor showed a new finding, `rls_auto_enable()`
  (Supabase's auto-RLS event trigger) executable by anon/authenticated. Revoked;
  migration saved. Its filename timestamp is local, not read from the project
  (that read was blocked), so if `check_migrations.py` flags a version
  mismatch, rename the file to the applied version. Leaked-password protection
  still reads off.
- **Research:** `docs/food-data-sourcing.md`, covering how MyFitnessPal,
  Cronometer, MacroFactor and Cal AI source their data, the US legal picture
  (Feist, FDA menu labeling, ToS vs copyright, hiQ, Meta v. Bright Data), and
  the plan: per-chain fetchers instead of Nutritionix, provenance columns,
  label-scan community foods, FatSecret's free tier as the fallback.
- PRODUCT.md "Simple" rule updated to Danny's preset call; ROADMAP's stale
  "v24 not deployed" line corrected.

---

## 2026-09-25 (night, bread) — the bread double count is gone under Sonnet; closed without a change

Danny asked for the code-level dedupe and to spend API frugally, so this was
checked against the 25 h01 parses already saved tonight (fx_*, px_*, px2_*)
before writing anything. Truth: one "bread service (includes the baguette),
with butter", band 260-450 kcal. Sonnet's bread+butter per run: 22 of 25 in
band, 3 at 470-500; median ~400. Two-item runs are "Baguette" + "Bread service
butter" (bread and its butter), and 1-item runs are "Baguette with bread
service". The Haiku-era failure (two breads, ~460 over) no longer occurs. A
merge rule would mostly have merged butter into bread or, as the 09-22 prompt
attempt did, eaten h15's second helping. h01's real gap is elsewhere (total
median 3,460 vs 4,560-5,364). API calls spent on this item: 0.

---

## 2026-09-25 (night, coda) — search handles plurals

`search_foods` matched every word as typed, so "eggs" never found "Egg,
whole". Words now match on a light stem (-ies/-oes/-s trimmed; -ss/-us/-is
kept, so "hummus" is safe; length guards keep "fries"). New rank key: the
row's first word is the stem, which fixed "chips" -> "Chipotle dip". Checked:
apples, tomatoes, blueberries, oats, grits, bananas, chips correct; brand
queries (quest bar, chobani, oreo) unchanged. "eggs" still leads with "Eggs,
scrambled, frozen mixture" (literal prefix) with real eggs next.

---

## 2026-09-25 (night, last) — packaged-product lookup: v27 measured, v28 on by default

- **Design:** chain-menu mechanism reused. `brand_key()` (normalised brand,
  expression-indexed over branded rows) + `product_candidates(q)`: the
  sentence's 1-3 word grams (and word pairs run together, "rx bar") matched
  against brands, products ranked by sentence words in the name, per-brand
  cap 6, 24 lines max. parse-meal lists them after any chain lines as
  "L7 | RXBAR | ... | one package: 1 bar (52g), 52 g | 210 cal" under
  PRODUCT_RULES (brand-as-ordinary-word, form must match: a bar is not a
  powder, count is packages). Picks go through the existing `menu` field;
  all-product picks get `source: "package"`, and sugar/fiber come from the
  label when present. Skipped when a chain matched.
- **Speed:** first SQL version took **9.7 s** (hash join over 400k rows);
  plpgsql with grams in an array and `brand_key(brand) = any(array)` probes
  the index: 55 ms warm.
- **A/B 1 (opt-in deploy, 5 runs on/off):** packaged 4.82 -> 3.74; easy
  9.80 -> 10.20; hard 4.96 -> 5.38 with **one false pick**: h01 "gelato" at
  a restaurant -> brand GELATO, 118 ml pint. Fixed in two passes:
  `food_head_words` (every 4+ letter word in SR/FNDDS names + first
  segments, 4,973) makes food-word brands need two matching words; the
  6+-letter bare-brand exception is gone (it let TRATTORIA in). "a celsius"
  now falls back to the estimate, which was already exact.
- **A/B 2 (tightened):** packaged **1.94%** (se 0.30 vs 4.82), sugar 0.9 g,
  fiber 0.6 g; easy 10.30 / hard 5.68 with **zero** product lines on either
  set, i.e. identical prompts: noise. Flipped on by default (v28).
  `run.py --no-products` to A/B from here.
- **Live v28:** packaged 2.0 / 1.7%, item names 0.0%, easy 9.3%. RXBAR logs
  200 not 210: USDA holds two label versions of that bar.
- Security advisor flagged `brand_key` search_path; pinned to pg_catalog.
  Only leaked-password protection remains. Migrations saved (the two
  superseded function bodies are noted in their files; the last file holds
  the final definition); `check_migrations.py` agrees; contamination clean.
- App: `source: 'package'` -> "from the label". `tsc` clean.

---

## 2026-09-25 (later still) — FNDDS loaded; search ranks generic food first; FNDDS-in-parser measured

- **Downloaded** `FoodData_Central_survey_food_csv_2024-10-31.zip` (3.3 MB,
  fdc.nal.usda.gov; FNDDS 2021-2023, Danny's go-ahead) to `scripts/.cache/`.
  Later-dated URLs 404; USDA's download page is JS-rendered.
- **Trap:** FNDDS `food_nutrient.csv` puts the legacy nutrient *number* (208
  kcal, 203 protein, 269 sugar, 291 fiber) in its `nutrient_id` column where
  SR/Branded put the id (1008...). First dry run matched 0 foods.
  `seed_foods_fndds.py` maps number -> id through FNDDS's own nutrient.csv.
- **Loaded 5,431 rows**, source `usda_fndds`, insert-only (never deletes; see
  the ON DELETE SET NULL trap). One REST 500 on the first try was transient
  (autovacuum after the 400k-row update); retried clean.
- **search_foods** (two migrations, the second supersedes): generic (SR +
  FNDDS) first, then exact, prefix, fewest extra words in the first comma
  segment, length. Before/after in ROADMAP. 281 ms for "chicken".
- **food_candidates_fndds** + parse-meal **v26** `resolve: "fndds"` (opt-in;
  the app's `estimate` path is byte-for-byte the same logic). Rows show
  "| 1 sandwich = 112 g"; a picked row prices sugar/fiber from the row too.
  Live 5 runs: easy estimate 9.80 / fndds 10.26 (se 0.58); hard 4.92 / 7.10
  (se 1.35, one run 11.8%). 40 of 450 easy items took a row. The bad run:
  bibimbap 162 g = 123 kcal (FNDDS "1 cup"), chili 400 g, beer 700 g.
  Not adopted.
- Migrations saved; `check_migrations.py` agrees; contamination check clean.

---

## 2026-09-25 (late) — parse-meal v25: sugar and fiber reach the entry

- **Function:** `sugar`, `fiber` added to the strict log_meal tool (required)
  and to the response items and totals. Chain menu picks sum the chain's
  published sugar/fiber from `restaurant_items`, but only when every picked
  line publishes it (a NULL line would otherwise count as 0); otherwise the
  model's estimate stands for those two. USDA row paths (`foods`, `db`
  modes) keep the model's sugar/fiber, since those RPCs return four macros.
- **App:** `ParsedItem`, `Entry`, `NewEntry`, `PersonalFood` carry sugar/fiber
  (nullable). Parsed rows save them; hand-edited rows save NULL; a stored
  correction supplies its own sugar/fiber or NULL, never the parser's.
  `tsc --noEmit` clean. Nothing displays them yet.
- **A/B, v24 vs v25, local, 10 runs easy / 5 hard:** calories 11.61% ->
  10.82% (se 0.34), hard 4.70% -> 4.62%; protein 10.48 -> 10.00, carbs
  13.34 -> 12.66, fat 52.05 -> 50.24. No regression anywhere. Deployed.
- **Live:** packaged foods x3 calories 2.8/5.7/3.1%; **sugar 1.9 g, fiber
  0.7 g mean abs error** (new `evals/score_extras.py`; label sugar/fiber
  added to `meals_branded.jsonl` from the rows loaded earlier tonight).
  Easy set 9.0 / 10.7%. Big Mac comes back 7 g sugar / 3 g fiber from the
  menu (McDonald's published figures).
- **Danny's question — popular meals in the DB:** checked, and it's a real
  gap: no PB&J, grilled cheese or chicken caesar; lasagna/burritos only as
  frozen entrees. USDA FNDDS covers it (~5,000 foods as eaten, standard
  portions). Added to ROADMAP, not started.

---

## 2026-09-25 (night) — v24 live; sugar, fiber and package size in the database

**parse-meal v24 deployed** (Danny's yes). Live x3 on the corrected easy set:
9.1 / 9.4 / 10.5% = **9.7%** (v23 9.9%), 7 chain meals exact, item-name set
0.0%. `check_contamination.py` is clean against the live prompt.

**Tier 2 done: sugar + fiber (+ package size) — without a re-seed.**

- **Why not the planned re-seed:** both seeders DELETE their source and
  reinsert, and `entries.food_id` references `foods(id)` ON DELETE SET NULL.
  A re-seed would have quietly unlinked every matched entry (27: 18 whole
  foods, 9 branded). Warning added to `seed_foods_branded.py`.
- **Migration `add_sugar_fiber_package`:** nullable `sugar`, `fiber` on
  `foods`, `entries`, `personal_foods`; `package_size`, `package_unit`
  ('g'|'ml'), `package_label` on `foods`; plus a scratch
  `foods_nutrient_load` (RLS on, no grants), dropped after by
  `drop_foods_nutrient_load`.
- **`scripts/add_sugar_fiber.py`:** `stage` streamed only nutrients 2000/1079
  for the 796k candidate products out of the 1.5 GB CSV (1.43M values);
  `build` replays `seed_foods_branded.SELECT` with fdc_id + serving columns so
  the (brand, name, barcode) keys are byte-identical to what was inserted.
  First build used the seeder's default `--cap 30` and produced 201k rows;
  the 08-23 load was **uncapped** (BUILD_LOG 08-23), which gave exactly
  399,293. `upload` POSTed 407,086 rows. Then a join: 407,086 matched,
  407,086 join rows (1:1), updated in five statements (one call died on a
  network error and had not applied; checked before retrying).
- **Coverage:** branded sugar 384,623 / fiber 349,215 / package 394,670 of
  399,293; SR Legacy sugar 6,007 / fiber 7,231 of 7,793.
- **Checked:** RXBAR Chocolate Sea Salt 404 kcal/100 g x 52 g = 210 kcal,
  sugar 13 g, fiber 5 g (the label); Bananas, raw 12.2 g sugar / 2.6 g fiber
  per 100 g (USDA). 27 entries still linked. Security advisor unchanged (only
  leaked-password protection). `check_migrations.py`: repo and database agree.
- **Repo drift fixed:** `20260923014547_add_food_candidates` was applied but
  never committed; recovered from `supabase_migrations.schema_migrations`.
  Also: the sqlite `candidates` table the branded seeder reads was built by a
  step that isn't in any script. It's cached and intact; rebuilding the cache
  from scratch would need that step reconstructed.
- **Size:** `foods` 154 -> 291 MB (dead tuples), database 309 MB of 500.
  Left for autovacuum; `VACUUM FULL` needs ~160 MB free while running.
- `WANT_NUTRIENTS` now includes sugar/fiber in `seed_foods_usda.py` and
  `stage_branded.py`, and the SR seeder writes them.

**Not done yet:** nothing writes `entries.sugar/fiber` — the parse returns
four macros and the app saves four. That's the next step (ROADMAP Tier 2).

---

## 2026-09-25 (evening) — answer key fixed, chain item names, packaged products measured, leak check

- **Answer key.** m47, m14, m49 corrected (Danny's OK; QUESTIONS.md). Rescored:
  live v22 11.4%, **live v23 9.9%** — first time under 10%.
- **Chain item names.** "a big mac" with no "mcdonalds" never loaded the menu.
  `ITEM_ALIASES` in `scripts/restaurants/load.py` (Big Mac, McChicken,
  McFlurry, Whopper, Baconator, Crunchwrap, Chalupa, ShackBurger, Caniac,
  Frappuccino, Timbits...; not Frosty/Blizzard/Double-Double, which are
  ordinary words or another chain's order), applied to `restaurant_chains`
  with SQL generated from `load.aliases()` so the file and the table agree.
  `evals/meals_items.jsonl`, 11 meals, live x3: **7.1% -> 0.0%** (Caniac
  combo 1,230 -> 1,840 exact). The function caches chains 10 min, so the
  after-run waited that out.
- **Packaged products.** `evals/meals_branded.jsonl`, 16 meals with label
  truth from USDA Branded (serving size x per-100 g): live v23 **5.5%**, 9 of
  16 exact. Danny's 2026-09-24 entries: RX Bar Chocolate 210 (label 210,
  exact); Muscle Milk Pro Series 42 Chocolate 310 (label 250) — not in the
  branded data at all. Found that `foods` holds branded rows **per 100 g
  only** (399,293 of 399,293), so any lookup needs package size; it's staged
  in `scripts/.cache/branded.sqlite` and should ride the Tier 2 re-seed.
  Also noticed junk rows (a Muscle Milk bar with 0.1 g carbs per 100 g).
- **Contamination check.** `scripts/check_contamination.py`: every 3-word run
  of every eval sentence and hard-set item name vs the prompt constants. Found
  one real leak (m21 oatmeal = "about a cup cooked", verbatim in SYSTEM) and a
  Chipotle bowl overlap. v24 (`evals/variants/v24_no_leaks.ts`) rewords them:
  easy 11.31% (sd 1.08, n=10) vs v23 10.52% (sd 0.73) on corrected truths,
  +0.79, se 0.41; hard 5.06% (n=5) vs 4.65%. Scattered per-meal changes,
  m21 unaffected. **Held for Danny** (v23 was the approved deploy); repo stays
  equal to what's live.
- **Tried and dropped:** `temperature: 0` for consistency — Sonnet 5 rejects
  the parameter (`deprecated for this model`).

---

## 2026-09-25 (later) — parse-meal v23: home food stops getting restaurant portions

Live v22 baseline, easy 50 x5: **12.5%** (sd 0.6). Reading the misses per meal:

- **The v19 restaurant rule leaks into home food.** "2 pancakes with a
  tablespoon of maple syrup" came back 402 in 2 of 5 runs (truth 232); "a
  plate of chicken and rice" 650 (487); "a big bowl of pasta with chicken" 850
  (582). Nothing in those sentences says restaurant.
- **No temperature to turn down.** The function never set one, and Sonnet 5
  rejects it outright (`temperature is deprecated for this model`), so the
  run-to-run wobble can only come down through the prompt.
- **Three answer-key errors** (m47 beans, m14 avocado, m49 hot dog; QUESTIONS.md).

**The fix, one rule:** restaurant sizing only when the sentence gives a sign
of a restaurant, takeout, delivery, a venue or a chain; otherwise a standard
home or package serving, with size words read as modestly above that. The
first draft quoted size phrases lifted from eval sentences; removed before
running, per the no-contamination rule.

| 10 runs a side, local, no menus | v22 | v23 |
|---|---|---|
| easy 50 | 13.50% (sd 1.03) | **11.65%** (sd 0.76) |
| hard 20 | 4.58% (sd 0.51) | 4.65% (sd 0.53) |

Difference on the easy set -1.85 points, se 0.40, t=-4.6. Gains are exactly
the home meals (pancakes 323 -> 231, greek yogurt 300 -> 248, pasta, chicken
sandwich, chicken and rice); small losses are on meals whose truth is
questionable (hot dog at the game now gets venue sizing, which is correct).

**Deployed as parse-meal v23** (Danny's go-ahead). Live, 3 runs: **11.0 /
10.7 / 11.3%**, all 7 chain meals exact in 21 of 21 parses. Cost unchanged.

Harness changes: `run.py --repeat N --json` now keeps every run (`runs`), not
only the last; `variants/ab_local.py` takes `PROBE_TEMP` (moot for Sonnet 5,
kept for other models). Variants in `evals/variants/v22_live.ts`,
`v23_home_portions.ts`.

Logged for later (ROADMAP → Tier 1): Danny's RX bar + Muscle Milk 42 read 310
against 250 on the labels. Packaged products should come from the branded
rows, not an estimate. Google/Apple sign-in added to Phase 8 as a line item.

---

## 2026-09-25 — log to a past day, sign-in keyboard fix, audit

Danny's asks: Face ID, Google/Apple sign-in, the keyboard covering the code
step's button, and logging to a different day.

- **Face ID: already built**, not new work. It's an opt-in lock over an existing
  session (`lib/biometrics.ts`): sign in once, then tap "Lock with Face ID" at
  the bottom of Today. It has never been seen running (web has no biometrics).
  Expo Go on iPhone may not support Face ID at all; if it prompts for passcode
  instead, that is why, and it needs a dev build.
- **Google / Apple sign-in: not built**, per Danny's 2026-08-24 build order
  (QUESTIONS.md → "Build order"). Apple also needs the $99 membership.
- **Keyboard fix:** `sign-in-screen.tsx` is now a `KeyboardAvoidingView` around
  a `ScrollView` with `keyboardShouldPersistTaps="handled"`; the code field
  submits on Return where the keyboard has one. Typechecked, not run on a phone.
- **Past-day logging:** new `components/date-stepper.tsx` and `dayLabel()` in
  `lib/meals.ts`. `today-screen.tsx` holds `pickedDate` (null = follow today, so
  midnight still rolls over); the Add food sheet has its own stepper and saves
  to that day, and the screen jumps to it after saving. `tsc` clean and
  `expo export --platform web` bundles; ESLint isn't installed in `mobile/`.
- **npm:** `expo install --fix` moved 12 packages to their SDK 57 versions;
  `npm audit fix` cleared the one high (`@xmldom/xmldom`). 14 moderates remain
  (`decode-uri-component`, `uuid`); the only fix is `--force`, which would
  downgrade `expo-router` to 5.x. Left alone; they arrive with Expo updates.

---

## 2026-09-22 (evening) — Sonnet is live; database-first parse built, measured, left off

**Production is parse-meal v22 on `claude-sonnet-5`** (Danny's go-ahead). The
app still sends `resolve: 'estimate'`, so the only live changes are the model,
the burger-counting rule below, and model override now being limited to
service_role (a signed-in user could previously pick Opus on our key).

### Live numbers, v21/v22 against the deployed function, menus on

| set, 5 runs | current (`estimate`) | database-first (`foods`) |
|---|---|---|
| easy 50 | **15.0%** (sd 1.0) | 15.7% (sd 0.9) |
| hard 20 | **4.3%** (sd 0.9) | 4.6% (sd 1.0) |
| 7 chain meals (v22) | **0.0%, 35 of 35 parses** | — |
| cost / meal | ~$0.008 | ~$0.010 |

(The easy 50 is higher here than the 13.0% in the entry below because this
run includes the chain menus and the old m42 double count; see next section.)

### Sonnet broke one chain meal; fixed in v22

Sonnet built "a five guys little cheeseburger" as 2 patties + 2 cheese, and
sometimes 2 buns: **1,224 against 612** in every run, where Haiku had been
exact. The Five Guys menu is parts only, and Sonnet assumed the regular
two-patty build. One general line added to `MENU_RULES` (one bun per burger or
sandwich; "little/single/junior/small" is one patty) fixed it: all 7 chain
meals exact in 35 of 35 parses. MENU_RULES only goes out when a chain is
detected, so no other meal can move.

Separately, "big mac" with no chain name doesn't load McDonald's menu (the
alias list has chain names, not item names). The estimate is 793 vs 810, so
it's low priority but worth an item-name alias pass later.

### Database-first parse (`resolve: "foods"`): built, not switched on

Danny asked for the AI to check our database before estimating. Built the same
way as the chain menus:

- `public.food_candidates(words[])` (migration `food_candidates_tighten`):
  up to 15 SR Legacy rows per food word in the sentence, ranked by overlap
  with the other words, 80 max. It excludes SR Legacy's per-100 g restaurant
  rows ("SUBWAY, turkey sub" 147). Authenticated + service_role only; the
  security advisor is unchanged.
- The model gets them as numbered F-lines and returns `food_line` + `grams`,
  and code computes row × grams / 100. A result more than 3x off the model's
  own estimate falls back to the estimate (`food_rejected`).
- **Why not `resolve_food`:** its single best guess is often the wrong variant
  for numbers ('white rice' -> glutinous, 'chicken breast' -> deli roll,
  'whole milk' -> buttermilk). It's fine as a provenance link and wrong as a
  calorie source. That's also why the old `db` mode lost.

It works mechanically: 6 oz chicken + rice + greek yogurt + blueberries picked
roasted chicken breast, medium-grain cooked rice, raw blueberries. **It doesn't
move accuracy** (table above), and it costs ~3k more input tokens a meal.
**Why:** Sonnet's per-gram numbers for plain foods were already right. The
remaining error is portion (how much is "2 tortillas with a scoop of black
beans", "2 waffles"), and a database can't answer that. It stays deployed as
an opt-in mode. It's the plumbing Phase 5b (user-contributed foods) needs,
since a community row only helps if the parse can pick it.

---

## 2026-09-22 (later) — Haiku vs Sonnet 5, settled: Sonnet wins where it matters

Same v20 prompt, `ab_local.py` with `PROBE_MODEL`, 10 runs per arm, both arms
running concurrently. There are no menus in either arm, so chain meals are
estimated.

| set | Haiku 4.5 | Sonnet 5 |
|---|---|---|
| **hard 20** | 16.11% (sd 1.55) | **5.04% (sd 1.03)** |
| easy 50 | **17.11%** (sd 3.55) | 21.21% (sd 2.54) |
| easy 50 without m28 | 13.14% (sd 1.07) | 13.02% (sd 0.75) |

- **Hard set: an 11-point cut** with non-overlapping spreads, so this one is
  real. The biggest gains are exactly the undercount cases: office bagel
  spread h11 391 -> 710 (truth ~950), pad thai h14 490 -> 730 (785), cacio e
  pepe + bread h08 675 -> 940 (1,200), omakase h03 550 -> 830 (1,073). Sonnet
  still undercounts, just by less.
- **The easy-set loss is one broken answer.** m28 ("a dozen eggs worth of
  egg whites, like 2 servings") has truth **34 kcal**, which is two egg
  whites. Its own note says it means six (~100), and the literal reading is
  twelve (~204). Sonnet answers ~202 and takes a 435% error on a 34 denominator,
  and that alone moves its mean 13.0 -> 21.2. **m28's ground truth needs
  fixing** (Danny's call on which reading; QUESTIONS.md). Without it the two
  models tie, and Sonnet is steadier.
- **Where Sonnet is worse:** it over-applies restaurant sizing to home food.
  m45 "6 oz chicken with a chipotle-style rice bowl base" 665 -> 820 (487),
  m29 "a big bowl of pasta with chicken" 735 -> 850 (582), m11 greek yogurt +
  blueberries 215 -> 304 (210; it assumes whole-milk yogurt). That's the next
  prompt target if Sonnet ships.
- **Cost:** Sonnet used ~2,130 in / ~245 out tokens per meal vs Haiku's
  ~1,860 / ~220, so it's the ~2.2x already on file (~$0.006 a meal, about
  $0.90/month at Danny's rate). Chain parses add their menu on top.

Not deployed: switching the production model is Danny's call.

**Update, same day:** Danny OK'd fixing m28. It's now the literal reading,
twelve whites = **204 kcal** (USDA 01124). Rescoring the runs above against it,
the easy 50 comes out **Haiku 13.81% (sd 1.41), Sonnet 12.98% (sd 0.88)**. Sonnet
is now ahead on both sets. Scores on the easy 50 from before today used the old
answer, so they aren't directly comparable.

---

## 2026-09-22 — the bread dedupe doesn't ship: it eats second helpings

**Outcome: not deployed, prompt reverted. Production stays v20.** v20 (the
restaurant work) is now committed and pushed as `0ccc27d`. It had been
deployed without being committed.

The v27 paragraph ("a general name beside a specific one for the same course
is one item... tables get one bread service, not two") was moved onto v20's
prompt and A/B'd with `evals/variants/ab_local.py` at 10 runs per arm, with
both arms running concurrently:

| set | v20 | v20 + dedupe |
|---|---|---|
| easy 50 | **17.13%** (sd 2.72) | 19.15% (sd 5.26) |
| hard 20 | **13.46%** (sd 1.26) | 15.38% (sd 1.99) |

`ab_local` sends no menus, so chain meals are estimated in both arms. That's
fine for a prompt A/B but it isn't v20's production number.

- **It does its job on h01 only partly now:** double bread in 10/10 runs to
  4/10 (on v19 it was 0-1/10). h01's total falls further below truth, as
  predicted (median 3,058 -> 2,573 vs ~4,960).
- **The real reason it can't ship: it merges second helpings.** h15 ("chips
  and salsa, then i kept going back for more chips") median **590 -> 430**,
  error 18.2% -> 29.1%. That's the exact case the paragraph says it
  protects. The 09-21 claim that h15 held was on v19 and doesn't hold here.
  h07 (shared cote de boeuf) also fell 1,373 -> 1,213. The "one item" wording
  pushes Haiku toward merging and smaller totals in general, which feeds the
  undercount bias.
- **Easy 50 regression is mostly m28** ("a dozen eggs worth of egg whites"),
  which flips between ~60 and ~204 against a truth of 34. The dedupe arm hit
  204 three times, which accounts for its three spiky runs (24.7/27.1/27.8).
  That's noise on a tiny denominator, but it isn't evidence of a gain either.

### Next

1. **Haiku vs Sonnet 5 at `--repeat 10`**, now the top accuracy item. The
   burger undercount needs it, and a model that does sums correctly may make
   the bread duplicate moot.
2. If the dedupe is retried, do it in code after the parse (collapse
   generic+specific bread items), not with prompt wording that also reaches
   repeat servings.

---

## 2026-09-21 (later) — chain restaurants get their published numbers

Danny, after the entry below: **accuracy is the top priority right now; pull the
chains' own calorie data instead of estimating it.** Shipped as **parse-meal v20**
once Danny added API credits, then measured.

### Result

| set | with menus | without (`--no-menus`) |
|---|---|---|
| **7 chain meals, 10 runs** | **0.0% error, every one of 70 parses** | 4.7-8.8% per run |
| easy 50, 10 runs | 16.9% mean, 5.6% median | 17.2% mean, 7.3% median |
| hard 20, 10 runs | 16.3% | 15.3% |

- **Chain meals are now exact.** Chipotle bowl 630 = chicken + white rice +
  black beans + cheese; Five Guys little cheeseburger 612 = bun + patty +
  cheese; Panda orange chicken + fried rice 1130. Without menus the same model
  was off by up to 18.6% (Panda, 920 vs 1130).
- **Nothing else moved.** No hard-set meal triggered a menu, so its two arms ran
  identical code. The 1.0-point gap between them is run-to-run noise, a free
  calibration. On the easy 50 the chain meals are 7 of 50, so the mean moves
  inside noise; the median error fell 7.3% -> 5.6%.
- **No false positives:** "6 oz chicken with a chipotle-style rice bowl base"
  (m45) correctly got no Chipotle menu.
- Cost: a chain parse carries its menu, $0.0034/meal vs $0.0026 on the easy 50.
  Starbucks was the outlier at 15.8k input tokens ("latte" matches hundreds of
  lines), so `MENU_CAP` went 300 -> 150.

### Coverage: 66 chains, ~15,800 rows

A completeness check (`check_complete.py`, listing vs saved) found 9 chains
short. Item pages had failed under three parallel jobs and been dropped
silently (Pizza Hut 96 of 263). `nix.brand_rows` now retries failures serially
and prints any that still fail, and the nine were re-fetched.

### What was wrong before, measured

- `public.foods` had essentially no restaurant data: "chipotle" matched
  chipotle seasoning, Five Guys/Sweetgreen/CAVA had zero rows, and the few
  restaurant rows (old USDA) are **per 100 g** ("CHICK-FIL-A, chicken sandwich
  249" is 100 g of sandwich).
- **The eval set's own chain answers were stale in 5 of 7 meals.** Re-taken
  from current official data: m39 Big Mac + small fry 780 -> 810 (Big Mac is
  580 now), m40 CFA sandwich + fries 860 -> 840, m42 Five Guys little
  cheeseburger 550 -> 612, m43 Panda orange chicken + fried rice 1010 -> 1130
  (fried rice is 620), m44 Subway 6" turkey 280 -> 270. Each line's `note`
  says so. Chain-meal scores before today were graded against wrong numbers.

### The data: `data/restaurants/*.jsonl` -> `public.restaurant_items`

`scripts/restaurants/`, one fetcher per source, all through `common.py`,
which refuses rows missing macros and flags rows whose 4/4/9 sum disagrees with
stated calories (alcohol exempt). `load.py` replaces each chain's rows wholesale.
Migration `add_restaurant_items`: two tables, read-only to `authenticated`,
written by service_role only, same shape as `foods`.

- **Official feeds:** Chick-fil-A (322 rows, every size, from the page's
  embedded state), Sweetgreen (52, HTML tables), McDonald's (173, the
  calculator's `dnaapp/itemDetails` endpoint) and Chipotle (53). The last two
  only answer inside a browser, so they were captured with the Browser pane into
  `data/restaurants/raw/`. **Chipotle's feed is messy** (the same protein at
  five portions, calorie-only rows, cauliflower rice at both 60 and 140 for the
  same 4 oz, wrong image names), so `chipotle.py` is a reviewed ID map. Nothing
  outside it is imported.
- **Everything else via Nutritionix** (`m.nutritionix.com/<slug>`), which *is*
  Taco Bell's official calculator and mirrors the rest. **Checked before
  trusting it:** Chipotle proteins/rice/beans/guac/chips, Big Mac, McChicken,
  QPCs, McNuggets 4-40, CFA sandwich and nuggets all matched the official feeds
  exactly (one 5-kcal drift). Menu pages show 5 per category. "View More" is
  XHR-only JSON and 400s without `Referer` + `X-Requested-With`, which the
  first pass missed (Taco Bell came back with 68 of 446 rows).
- CAVA publishes only a PDF. Downloaded with Danny's OK and parsed by `cava.py`
  (113 rows).

### How parse-meal uses it (deployed as v20)

1. **Find the chain in the sentence** from `restaurant_chains.aliases`
   ("chickfila", "mickey d's", "bk"). Names that are also words need restaurant
   context: "chipotle mayo", "took the subway", "three chilis", "candy canes",
   "a glass of cava" and "played dominos" all correctly match nothing, while
   "chipotle chicken bowl", "canes box combo", "panda orange chicken" and
   "sonic cherry limeade" match. Tested on 28 sentences against the real alias
   list.
2. **Send that chain's menu** as a second system block: numbered lines with
   calories. Menus over 250 lines (Starbucks is 2,223: every size × milk) are cut to
   the ≤300 lines sharing a word with the sentence. Reads page past PostgREST's
   1,000-row cap.
3. **The model returns line numbers and counts** in a new `menu` field
   ("chicken ×1, white rice ×1, black beans ×1, cheese ×1"; a Five Guys burger
   is bun + patty ×2 + toppings), **and the code sums the official numbers.** No
   model arithmetic, which is exactly what the Haiku A/B below showed can't be
   trusted. Any invalid line voids the pick back to the estimate.
4. Items come back `source: "restaurant"`, `matched_name` listing the lines,
   and the model's own guess kept as `estimate_calories` so an eval can measure
   how far the menu moved it. The app labels them "from the menu" and stores them
   as `ai`, with no enum change. `evals/run.py --no-menus` A/Bs it.

One bug caught by review before it could ship: `loadMenu` redeclared its `text`
parameter, a hard error that the surrounding try/catch would have swallowed.
Menus would have silently never loaded. A stubbed `tsc --strict` pass over the
function now finds nothing new.

### Next

1. The bread-dedupe prompt (v27, entry below) on top, measured the same way.
2. Nutritionix terms before launch (QUESTIONS.md).
3. Menus are refreshed by rerunning the fetchers + `load.py`; nothing does that
   on a schedule yet. Chains change menus a few times a year.

---

## 2026-09-21 — the burger undercount and the bread dedupe: one fixed, one needs Sonnet

**Outcome: nothing deployed. Production is still v19 (the v15 prompt).** The
session ended on an empty Anthropic credit balance, which also took **live
parsing down**: parse-meal returns 500 "credit balance is too low" for every
meal. Same key locally and deployed (sha256 prefix `4d6d6642e83d` both sides).
Adding credits is Danny's; nothing in the code is wrong.

### How it was measured

`evals/variants/ab_local.py` pulls `SYSTEM` and `LOG_MEAL_TOOL` straight out of
a copy of `index.ts` and calls the Messages API directly, scored by `run.py`'s
own `score()`. No deploy per variant, so a prompt A/B costs minutes, not two
deploys. It is not a substitute for `run.py` against the deployed function
before shipping. That rule stands.

### The bread dedupe: fixed, and it makes h01 look worse

On production, h01 lists `baguette` and `bread service` as two items in **7-9
of 10 runs**. One added paragraph to the restatement rule ("a general name
beside a specific one for the same course is one item... tables get one bread
service, not two") takes that to **0-1 of 10**. The second-helping cases hold:
h15 (chips, then more chips) and h17 (two flat whites) still count twice. It
is `evals/variants/v27_bread_only.ts`.

The catch is the one ROADMAP predicted. h01 is under on every item, so removing
~250 kcal of double-counted bread moves its total *further* from the truth.
Run concurrently against production so day drift can't fake it: hard 20
**13.98% (sd 1.41) vs 14.69% (sd 2.06)**, within noise. The easy 50 half of
that pair died on the credit balance and is **not measured**. Ready to ship
once it is, and not before.

### The burger: Haiku can't get there with prompt rules

h01's burger on production: median **850** against 2,100. Attempts, 10 runs each:

    rules: patty sizes, steakhouse vs diner, sides    ~950-1075   no fries, ever
    + a words-only "basis" field before calories       ~1,100      names fries, doesn't add them
    + a numbered basis ("patty 800 + bun 300 + ...")  ~1,720      fixes it, breaks everything else

The numbered basis is the only thing that worked, and on Haiku it is unshippable:
easy 50 **17.2% -> 31.9%, sd 14**. Haiku's per-unit numbers are wrong and the
sum amplifies them: egg whites at 60 kcal each (they're 17), beef at "700
kcal/oz", half a cote de boeuf at 5,005. The rules-only variants also cost more
than they bought. v26 scored hard 15.24% / easy 18.83% against 13.76% / 17.23%,
and broke chain burgers (Five Guys little cheeseburger 550 -> 880) until a
"chains use their published number" line was added.

**Sonnet 5 does the sums correctly.** Same numbered-basis prompt, 5 runs: burger
~1,640 ("10 oz patty 800 + brioche 280 + cheese 110 + fries 450"), h01 total
**4,115** vs production's 2,958, cote de boeuf 1,320 (band 1,334-1,711),
cacio e pepe + bread 1,140 (truth 1,200), Five Guys 490. The full-set Sonnet
runs died on the credit balance, so this is a strong probe and **not yet a
result**. It is `evals/variants/v25_numbered_basis.ts`, and it adds output tokens on top of
Sonnet's 2.2x.

### Next, once there are credits

1. Easy 50 at n=10, production vs v27, run concurrently. If no regression,
   ship v27.
2. Sonnet + v25 on both sets at n=10. That is the burger fix and the
   Haiku-vs-Sonnet decision in one measurement. The tier is Danny's call.

---

## 2026-09-20 (last) — the restaurant-portion prompt ships, measured properly this time

**Shipped: parse-meal v19**, carrying the prompt that the entry below could not
tell apart from noise. Ten runs per variant settled it.

| metric | v13 | v15 | p | verdict |
|---|---|---|---|---|
| hard 20, mean kcal error | 18.09% (sd 3.52) | **14.90%** (sd 1.91) | **0.025** | v15 better |
| hard 20, within 15% | 10.6/20 | 11.4/20 | 0.26 | no difference |
| easy 50, mean kcal error | 16.72% | 17.28% | 0.73 | no regression |
| easy 50, within 15% | 34.6/50 | 35.6/50 | 0.23 | no difference |

The ship criterion was Danny's: improve the hard set without regressing the easy
50. Both hold. Welch t-test, since the two variants have visibly different
variance and pooling them would have been wrong.

**What the extra runs bought, concretely.** The entry below rolled this same
prompt back on the strength of single runs. Ten runs say it was a real
improvement all along — 3.19 points, 95% CI [0.53, 5.85]. The single v13 run
that started the morning (15.1%) sat at the bottom of a 14.0-23.3 range whose
true centre is 18.1%; the single v15 run (14.5%) happened to sit near its centre
of 14.9%. Two unlucky draws in opposite directions produced a confident, wrong
conclusion in both directions on the same day. Total cost of doing it properly:
about $3 and forty minutes.

**A second thing the repeats bought, which was not the goal:** v15 is roughly
half as variable as v13 (sd 1.91 vs 3.52) on the hard set. For a number someone
reads once and acts on, consistency is worth nearly as much as accuracy, and a
single-run comparison cannot see it at all.

**Two limits worth stating rather than burying.** The hard-set confidence
interval is wide — the direction of the win is solid, its size is not. And the
easy-50 test at n=10 has a 95% CI of [-2.81, +3.93] on the difference, so it
rules out a regression larger than about 4 points, not a small one. If the
everyday set ever becomes the thing being optimised, it needs more runs.

Also disproved: the "non-restaurant meals regressed 5.8% -> 16.0%" worry from
the entry below. That was a subset of single runs, and the easy 50 — which is
almost entirely everyday food — shows no regression at n=10.

### Harness change this needed

`--repeat 10` on the hard set is 200 requests, and the first attempt died on its
first meal: a stale negative DNS entry, `getaddrinfo failed`, whole job gone.
`run_claude` now retries transient failures (network errors, 408/429/5xx) four
times with exponential backoff, and still exits immediately on a 400 or a
rejected key, where retrying only spends money. Without this, repeats are not
practical and none of the above gets measured.

### Verification habit worth keeping

Each deploy's `ezbr_sha256` was checked against the previous build of the same
prompt: v17 and v19 both returned `f3f1fe66...` (the v15 prompt) and v18
returned `0c2df6b2...` (the v13 prompt, matching v16). Since deploying means
retyping the whole file through a tool call, that hash is the only cheap proof
that the thing measured is the thing intended.

---

## 2026-09-20 (later still) — Tier 1 attempt 1: no prompt improvement, but the reason is worth more

**Outcome: nothing shipped. Production is back on the v13 prompt (deployed as
v16, byte-identical rules).** The prompt work did not produce a measurable
improvement, and the reason it could not is the actual finding.

### What was tried

Two prompt revisions against the measured undercount bias, both deployed and
scored on the hard 20:

- **v14** added restaurant-portion rules (a restaurant serving is 1.5-2x a home
  or USDA one), a named-dish rule, a "count what the dish arrives with" rule,
  and a restatement exception to "combine nothing".
- **v15** removed one sentence from v14 — "this is not licence to inflate home
  cooking or packaged food, which are already close" — on the theory it was
  suppressing home-cooked estimates.

One thing was caught before deploying and is worth keeping as a habit: the first
draft of the prompt named the eval set's own dishes (pommes aligot, adjaruli
khachapuri, the baguette/bread-service pair). That is teaching to the test and
would have made the re-run meaningless. Rewritten with carbonara, poutine,
moules-frites and a cheeseburger before anything ran. There is a contamination
grep in the session history worth turning into a script.

### The numbers, and why they say nothing

    v13 (before)   15.1% mean   12/20 within 15%   7/20 in band
    v14            16.4%        11/20              7/20
    v15            14.5%        13/20              8/20

Then the rollback was scored, and it was the rollback that produced the finding.
**v16 is byte-identical to v13 and scored 16.8% on the easy 50, against the
14.2% recorded for the same prompt on 2026-09-13.** Same prompt, different day,
2.6 points apart.

So the hard set was run three times with the same prompt and nothing else
changed:

    run 1   22.8% mean   8/20 within 15%
    run 2   16.7%       13/20
    run 3   19.4%        9/20

**Spread 6.1 points, sd 3.1.** Every comparison above — v13 vs v14 vs v15, and
also the Haiku-vs-Sonnet gap from earlier today (15.1% vs 10.2%, 4.9 points) —
sits inside that band. None of them are results. The instrument as used cannot
resolve what it was being asked to resolve.

This invalidates a claim made earlier today in this file and in HARD_MEALS.md,
both now corrected: the single-run Sonnet number was presented as a measured
improvement and it is not one. The prototype baseline row stands — `parse.py` is
deterministic and scores 67.7% every time.

Honest note on the rollback: it was the right place to leave production, but the
stated reason at the time ("v15 regressed the easy 50 from 14.2% to 16.6%") was
wrong. 16.6% is indistinguishable from the 16.8% the old prompt scores today.

### What changed in the repo

`run.py --repeat N` runs the whole set N times and reports per-run figures plus
the spread, ending with the line that matters: a difference smaller than the
observed spread is not a result. The docstring carries the 14.2%/16.8% story so
the next person doesn't rediscover it at the cost of two deploys.

### What to do next, with a price on it

At sd 3.1, ten runs puts the standard error near 1 point. Ten runs of the hard
20 is about **$0.60 a variant**; the easy 50 is about **$1.00**. That is the
real cost of an A/B here and it is cheap — the mistake today was not spending
it. Concretely:

1. Re-run v13 and v15 at `--repeat 10` each. The v15 rules may well be an
   improvement; today simply cannot say.
2. Settle Haiku vs Sonnet the same way, and only then decide on the tier.
3. One signal is suggestive enough to test properly rather than drop: the
   restaurant-tagged subset moved 21.3% -> 18.1% -> 13.5% across v13/v14/v15,
   the same direction both times, while non-restaurant meals moved the other
   way (5.8% -> 13.9% -> 16.0%). If that trade is real, the fix is to scope the
   restaurant guidance to sentences that mention a restaurant rather than
   applying it to everything. If it is noise, repeats will say so.

---

## 2026-09-20 (later) — Tier 0 backend hygiene: RLS initplan, FK indexes, and a repo that can rebuild the database

Danny's call this session: **get the backend, the database and the core function
solid before any visual or feature work.** This is the first half of that — the
database. All three items verified against the live project, not just applied.

### Every RLS policy re-evaluated `auth.uid()` per row

The performance advisor flagged `auth_rls_initplan` on **all nine** RLS'd
tables. Unwrapped, Postgres treats `auth.uid()` as volatile and calls it once
per candidate row; wrapped in a scalar subquery it becomes an InitPlan evaluated
once per statement. Same access control, same rows — purely how often the
function runs. Invisible at 31 entries, not invisible at scale.

Migration `rls_initplan_wrap_auth_uid` rewrites all nine with **`ALTER POLICY`
rather than DROP + CREATE**, so there is never an instant where a table sits
without its policy. `public.foods` is deliberately untouched — its `read foods`
policy is `using (true)` and calls nothing.

Two things stayed as they were, on purpose:
- **`auth.uid()` inside function bodies** (`remember_food`, `touch_personal_food`)
  is not an initplan issue and was left alone.
- **`ai_usage` stays read-only to its owner.** Rows are written by the edge
  function with the service_role key, which bypasses RLS. That split is Phase
  6's unforgeable free-tier count and must not quietly become client-writable
  during a policy rewrite.

**Verified by impersonation, not by reading the diff.** Set `request.jwt.claims`
and `set local role authenticated` for three actors and counted:

    owner (authenticated)                                31 entries
    a different user                                      0
    a different user, explicitly querying the owner id    0
    anon                                                  0

Advisor re-run afterwards: the nine `auth_rls_initplan` warnings are gone.

### Two foreign keys with no covering index

`entries.food_id` arrived 2026-09-14 with the resolve_food link and never got an
index — so `on delete set null` has to sequential-scan `entries` on every
`foods` delete. Cheap at 31 rows; not cheap during the sugar/fiber re-seed,
which will churn 407k `foods` rows in bulk. `target_history.user_id` had the
same gap and got a composite `(user_id, effective_on desc)`, which covers the
constraint and also matches the only read the table has.

Both advisor findings clear. The only performance lint left is `unused_index`
on the two indexes just created, which is what "brand new" looks like.

### The database could not be rebuilt from the repo

This was the real structural problem. **All 21 migrations existed only inside
the Supabase project.** `supabase/` in the repo held one edge function;
`db/schema.sql` was maintained by hand. Lose the project, or want a staging
copy, and there was no way back — and nothing would have noticed `schema.sql`
drifting from reality.

`supabase/migrations/` now holds all 24 (21 + today's 3), exported with their
comments intact. Getting them out took a workaround worth recording: there is
no Supabase CLI on this machine and **we hold the API keys but not the database
password**, so `pg_dump` and a direct connection are both unavailable. The
export ran through a temporary `security definer` function read over PostgREST
with the service_role key, then dropped — checked afterwards that no `__`-prefixed
helper survived.

`scripts/check_migrations.py` is what stops this recurring. Three checks:
applied-vs-repo migrations both ways with name matching; every live table
mentioned in `schema.sql`; every live RPC mentioned in `schema.sql`. Exit code
gates a commit. It needs `public.applied_migrations()` (migration
`add_applied_migrations_introspection`) because `supabase_migrations` is not a
PostgREST-exposed schema — **version and name only, never the SQL body**, and
revoked from public/anon/authenticated. Confirmed: service_role gets 200 and 24
rows, the anon key gets `401 permission denied for function`.

The checks are inventory-level, not column-level, and that limit is honest — a
real column diff needs `pg_dump`. It catches the drift that actually happens
here, which is a change applied straight to the project that the repo never
hears about. It earned itself immediately: first run failed because
`applied_migrations()` was live and missing from `schema.sql`.

`db/schema.sql` now carries the wrapped policies, both new indexes and the new
function, and the check passes clean: **24 applied, 24 in repo, 10 tables, 6
functions, repo and database agree.**

### Still open in Tier 0 — Danny's click

**Leaked password protection** is the only security advisor finding left and
it's a dashboard toggle nobody else can flip: Authentication → Policies. It is
the last item before the backend is clean.

---

## 2026-09-20 — the hard meal set, and the discovery that every miss is an undercount

Danny's call: do the eval set before the last Phase 4 item. The accuracy bet in
`PRODUCT.md` had no instrument pointed at it, and every lever on the list was a
claim that needed a number. Now there's a number, and it says something more
useful than "Sonnet is better".

### What got built

`evals/meals_hard.jsonl` — 20 meals aimed at vague, casual and restaurant
descriptions. `evals/meals.jsonl` was **not touched**: it stays the frozen
regression set so the 19.8% baseline and 14.2% Haiku figures above stay
comparable. Re-running it after the harness change reproduces 19.8% / 28 of 50 /
12 unresolved exactly, which is the only reason to trust anything below.

**Ground truth is a range, and that was the expensive part.** Pommes aligot
spans 267-932 kcal per serving across published recipes; Marcel publishes
nothing at all. A point value would have been a fabrication that every model
then got scored against. So each *item* carries a `[low, high]` band with the
reasoning beside it in `evals/hard_source.json`, and `build_hard.py` rolls those
up into the scored file. Three decisions worth keeping:

- **Bands combine in quadrature, not linearly.** Midpoints add; half-widths add
  as `sqrt(Σh²)`. Adding half-widths straight up makes an eight-item meal's band
  so wide nothing can fail it, and an eval nothing can fail measures nothing.
  The linear band is still written to every row as `expected_range_linear` so
  the looser reading is one flag away.
- **Error is measured from the nearest band edge, not the midpoint.** The band
  is an admission of what we don't know, not a discount applied to every miss.
- **The convention that decides every number: no sharing language means one
  full portion of each named item.** "split", "shared", "a third of" are
  honoured literally. Without this rule the same sentence is scorable to within
  a factor of two. It's why the Marcel dinner's ground truth is ~5,000 kcal.

Ground truth for `h01` came off Marcel's own 2023 dinner menu (which confirms
the Reserve Burger, the tartare's rosemary focaccia, the Caesar à la minute and
aligot as a side) plus press describing the burger: **a one-pound patty of
28-day dry-aged ribeye and chuck, gruyère, an Alon's brioche bun, with frites, a
small salad and a roasted marrow bone**. That item alone is ~2,100 kcal.

`run.py` now scores either file; `--meals` already existed. `HARD_MEALS.md` has
the full method and should be read before anyone edits a band.

### The numbers

| pipeline | mean kcal err | median | within 15% | inside band | unresolved | $/meal |
|---|---|---|---|---|---|---|
| prototype `parse.py` | 67.7% | 78.0% | 2/20 | 2/20 | 17/20 | — |
| `claude-haiku-4-5` | 15.1% | 6.8% | 12/20 | 7/20 | 3/20 | $0.0026 |
| `claude-sonnet-5` | 10.2% | 5.8% | 15/20 | 6/20 | 9/20 | $0.0058 |

The prototype scores 19.8% on the easy 50 and 67.7% here, so the set is doing
its job — it separates pipelines the easy set rates as similar.

### The finding

**27 out-of-band misses across both models. All 27 are undercounts. Zero
overcounts.** That's a bias, not noise, and a bias is a prompt problem before
it's a model problem. Both models price restaurant portions as home portions.
The Marcel dinner item by item — truth / haiku / sonnet:

    Reserve Burger              2100 /  750 /  950
    Caesar à la minute           560 /  320 /  320
    Steak tartare + focaccia     590 /  280 /  300
    Pommes aligot                555 /  400 /  400
    Gelato                       350 /  140 /  200

Every line low. The one apparent exception is the bread, and only by accident:
both models counted `baguette` *and* `bread service` as separate foods (~460
against 355 counted once), so bread was over-counted while everything else was
under. The dedupe isn't working — it's being masked by the bias. Worth saying
plainly rather than claiming a pass.

Two things this reorders:

- **Model tier is real but second.** Sonnet 5 cuts mean error by a third for
  2.2x the cost and does *not* fix the bias — it undercounts on 14 of 20 meals
  too, just by less (14.6% mean shortfall vs Haiku's 23.3%). Revisit it after
  the prompt work, when the remaining error isn't something a sentence can fix.
- **Follow-up questions — the last open Phase 4 item — would not have helped a
  single one of these.** Every sentence was complete; nobody needed to be asked
  anything. The gap is knowledge of what a restaurant serves. That's the
  strongest argument yet for PRODUCT.md's refusal to buy accuracy with
  interrogation, and it's now a measurement rather than a preference.

One honest caveat: Sonnet lands inside the band on *fewer* meals than Haiku
(6 vs 7) while being much better on mean error — the two metrics measure
different things, and Sonnet's misses are smaller but still outside. Sonnet also
flags low confidence three times as often (9 meals vs 3), which for a pipeline
that systematically undercounts is arguably the more honest behaviour.

Nothing was changed in the prompt or the edge function this run. The next move
is the prompt, against a bias that now has a number on it.

---

## 2026-09-17 — corrections that stick, metering that can't be forged, and a marketing folder

Two of Phase 4's three remaining items, both built and both driven by hand in
the running app against a throwaway account. The third — follow-up questions —
is untouched on purpose and is now the only thing left in the phase.

### Token metering into `ai_usage`

The row is written **by the edge function, with the service_role key**, not by
the client. That is the whole design decision: a client that reports its own
usage is a client that can decline to, and Phase 6 enforces a free tier of 5 AI
logs a week off exactly these rows. `ai_usage` was already RLS'd read-only to
its owner (`db/schema.sql`), so the split was waiting to be used.

Three choices worth keeping:

- **It never fails the request.** A meal that parsed correctly is still returned
  if the insert breaks. The user's food is not hostage to our accounting.
- **Eval runs are not metered.** The harness authenticates with the
  service_role key, which carries no `sub` claim — `meterUsage` returns early on
  anything that isn't a real `authenticated` session. Danny's testing shouldn't
  eat a user's quota, and a `user_id` invented for it would be a lie.
- **It runs through `EdgeRuntime.waitUntil`**, after the response is built, so
  metering is never latency in the add-food modal. That is also a testing trap:
  the first verification script read `ai_usage` the instant the parse returned,
  got zero rows, and reported a failure that wasn't one — the row landed a
  moment later. The check polls now.

`callerRole()` became `callerClaims()` and returns `sub` alongside `role`; the
parse path is otherwise untouched. Deployed as **parse-meal v13**.

Verified against the deployed function with a real signed-in JWT: three parses
from the app produced three rows with token counts matching what the function
reported (1356/150, 1359/148, 1359/207), the owner can read their own rows and
only their own, and a hand-rolled insert from a signed-in client is refused —
`42501 new row violates row-level security policy`.

### Corrections into `personal_foods`

**The review list is now editable.** Tap any row in "here's what I got", fix the
name, the amount or any of the four numbers, and on logging that fix is stored
and reused forever after.

**The key is the name the parser produced, not what the user typed.** This is
the one decision everything else follows from. "2 eggz", "some eggs" and "eggs
on toast" are three sentences and one food, and Claude normalises all three to
`Eggs` before the app sees them — so keying corrections on raw sentence text
would learn a fix for one phrasing and forget it the moment someone typed the
same meal slightly differently. `phraseKey()` in the client and
`regexp_replace(btrim(lower(...)), '\s+', ' ')` in SQL are the same
normalisation on both sides.

A corollary that took a moment to see: when someone renames a row, the stored
`phrase` stays the *parser's* name while `name` becomes theirs. The rule being
stored is "when the parser says this, use my numbers" — filing it under "My bar"
would file it under a phrase the parser will never say again.

**Two SQL functions** (migration `add_personal_food_corrections`):
`remember_food` upserts on `(user_id, phrase)` and increments `times_used` in
the same statement, which an upsert from the client cannot do; and
`touch_personal_food`, because *using* a correction changes no values but is
still a use — `times_used` is what Phase 5's favourites and "same as yesterday"
will rank on, so it has to count uses, not just edits. Both are security
invoker: RLS does the access control exactly as it would for a direct insert.

**Where the override is applied: the client, after the parse returns.** The
edge function holds the API key and answers "what is this food, roughly"; whose
numbers win afterwards is the app's business. Doing it client-side means no
extra round trip inside a call the user is waiting on, and a correction that
fails to load leaves a working parse instead of a failed one.

**The amount rule, and the bug the live run caught.** A correction of "1 scoop =
210 cal" has to survive being asked about two scoops. `servingsOf()` scales when
it honestly can — same unit, plurals folded, fractions and mixed numbers ("1 1/2
cups") parsed — and returns **null** when it can't, which leaves the parser's
numbers alone rather than putting a wrong figure on someone's day under the
label "your numbers".

The first version was too strict, and no amount of unit-testing would have found
it because the input came from Claude rather than from my imagination. Typing
*"2 protein shakes"* returns a qty of exactly `2` — no unit — which against a
stored "1 scoop" read as a unit mismatch, so the correction was stored, matched,
and then **silently declined**. In the app it looked like the feature simply
didn't work. Fixed by reading a bare number in the other side's unit: `2`
against "1 scoop" is two scoops, `2` against "3 large" is two of the recorded
three. Only a disagreement between two *named* units gives up now. 22 cases
pinned in a throwaway harness afterwards.

**Entry provenance now distinguishes three things** where it used to say `ai`
for everything from the sentence box: a row the user just typed over is
`manual`, one that arrived already carrying their stored correction is
`history`, and the parser's own is `ai`. The `source` enum already had all
three.

**Copy, checked against PRODUCT.md:** the list header is now "Here's what I got
— tap anything to fix it", an edited row reads "your numbers" where it used to
read "estimated portion", and the edit box says "I'll use these numbers next
time too" — said once, at the moment it's true, so that fixing a number feels
like it buys something. Nothing anywhere says the user got it wrong. The green
log button is disabled while a row is open for editing, so a half-typed
correction can't vanish because someone reached for the wrong button.

### Verified by hand, in the app

Signed in as a throwaway account seeded with Danny's targets (2,878 / 180 / 360
/ 80), on the web build:

1. *"my protein shake and a banana"* → Protein shake 150 cal "estimated
   portion", Banana 105.
2. Tapped the shake, set 1 scoop / 210 / 30 / 8 / 4, Done → the row re-rendered
   as **"1 scoop · your numbers"**, totals recalculated to 315.
3. Logged it. Database: `personal_foods` holds `protein shake / 1 scoop / 210 /
   times_used 1`; the shake entry is `manual`, the banana `ai`, both with
   correct `food_id` links.
4. *"2 protein shakes and a banana"* — first attempt came back at 200 cal as a
   plain estimate, which is the bug above. After the fix: **both shakes at 210
   cal, "your numbers"**, banana still an estimate.
5. Logged that too: two `history` entries, one `ai`, and `times_used` went to 3
   — one correction plus two uses.

The throwaway account was deleted afterwards and the cascades verified: zero
entries, zero usage rows, zero personal foods left, `profiles` back to 2.
`tsc --noEmit` and `expo lint` are both clean.

### Marketing folder

Danny's ask, same session: **`marketing/MARKETING.md`** now exists and
ROADMAP.md points at it. 90-day eating/fitness challenges, his own daily meal
tracking as the long-term content, influencer and informational content around
it, heavy organic and word of mouth, **paid ads only after consistent monthly
profit**. Two things written down that weren't in the ask and should be argued
with if he disagrees: the no-judgement promise binds the marketing as hard as
the app (a challenge is a consistency challenge, not a weight-loss competition,
and no leaderboards get into the product through the back door), and a challenge
can't ask anyone to *install* until Phase 8 — though the daily-tracking content
can start now, since it's the same activity as Phase 2's outstanding "done
when".

### Noted, not fixed

The Supabase security advisor is otherwise clean but flags **leaked-password
protection disabled** — a dashboard toggle that checks new passwords against
HaveIBeenPwned. It's one click, it's Danny's to click, and it's queued in
QUESTIONS.md rather than left as a surprise at beta.

### Direction recorded at the end of the session: accuracy, not a new input

Danny, after seeing the above, and explicitly **not to be worked on yet**: the
way logging works is settled and he likes it — type what you ate, it lands. What
the product should get better at is **accuracy on vague, casual, restaurant
descriptions**, and photo logging is *not* the priority, because typing or
speaking is just as easy, carries what a camera can't, and is a cleaner problem
for the model to solve.

His benchmark is a real dinner at Marcel in Atlanta: reserve burger, caesar
salad, steak tartare, pommes aligot, baguette, bread service, brie, gelato, and
a glass of wine — eleven items, an independent restaurant with no published
nutrition, dish names that aren't generic. He ran it and says it did well.

Written into `PRODUCT.md` (Easy → "The bet") because it's a positioning call
that should settle future arguments, and into ROADMAP.md as **Accuracy work
(not scheduled)** with the honest first step: `evals/meals.jsonl` has a
`restaurant` tag but nothing like this meal, and the hard part of adding it is
the ground truth, not the sentence. No code this session.

### And two more directions, same session, also not started

**The look, in much more detail.** Graza and the Australian peanut butter were
already in `PRODUCT.md`; Danny added **Doodle Jump** — useful because it's a
*product* doing this rather than a package, so it shows how the style behaves
when it has to be tapped — plus five named currents: analogue/handcrafted,
doodle art / conceptual sketch, "toasty" logos, elemental folk, and illustrative
branding. All in `PRODUCT.md` → The look, with one constraint added that the
references imply but don't say: **the imperfection has to vary or it reads as a
texture rather than a hand**, and none of it may cost legibility of the numbers.
ROADMAP.md gets a **design pass (not scheduled)** section repeating why this is
real work — RN has no four-value `border-radius`, so the wobble doesn't port.

**Retention, incentives, and Duolingo.** Danny wants design that draws people
in, onboarding that sets them up, creative incentives, high usage, low churn,
and a lot of inspiration from Duolingo. Recorded in `PRODUCT.md` as a new
section, and the reason it's a section rather than a bullet is that it needs a
line drawn through it: **take the craft, refuse the coercion.** Duolingo's
onboarding-to-value speed, legible daily loop, character, and celebration are
worth studying closely. Its streak anxiety, loss-framed notifications,
leaderboards and disappointed mascot are already forbidden here by the
no-judgement promise and the "not building" list, and a future session reading
"take inspiration from Duolingo" next to "never guilt a broken streak" needs to
know which wins. The test written down for any mechanic: **does it work on
someone coming back after two weeks off?**

Also flagged there: the eight-screen onboarding has never been watched over the
shoulder of someone who isn't Danny, which is worth more than any new mechanic
and costs only a TestFlight build.

**Next run:** follow-up questions are what's left in Phase 4, and they need a
design argument before code — every question is friction in the flow PRODUCT.md
calls the primary one, and Danny's direction above makes that argument harder to
win, not easier. The alternative is to start Phase 5 (suggestions), or to start
the accuracy track by extending the eval set.

---

## 2026-09-14 — single-best food resolution, and the `food_id` link becoming trustworthy

The last structural item in Phase 4's list: *"Fix single-best food resolution
before the `food_id` link is trusted — prefer `source='usda'` for unbranded
queries and return nothing rather than a bad guess."* Done, plus the column the
link had nowhere to go into, and the client flipped from `resolve:'none'` to
`resolve:'estimate'`.

**There were two defects, not one.** The roadmap and yesterday's log both
recorded this as a ranking problem — generic words hitting the 399k branded rows
first. Pulling every resolution the 2026-09-13 `--resolve db` run actually made
(92 items, saved in `evals/claude_db_results.json`) turned up a second and worse
one:

```
Apple        -> LAURA BETH'S MEDIUM PINEAPPLE SALSA
Green beans  -> Soybeans, green, cooked, boiled, drained, with salt
```

`search_foods` matches with `ILIKE '%apple%'`, which matches **inside words** —
`apple` in *pine*`apple`, `beans` in *soy*`beans`. That is not a ranking problem
and no amount of reordering fixes it. The same 92 rows also had `Oatmeal` →
OATMEAL RAISIN SOFT COOKED COOKIES, `Turkey` → Ham turkey sliced, `Pizza` →
PIZZA CHEESE CRUNCHERS, and `wine` → CIRIO RED WINE VINEGAR. **79 of 92 items
"resolved", and a large share of those were wrong** — which is exactly why the
client was shipping `resolve:'none'`.

**`resolve_food(q)` is a new function, deliberately not a change to
`search_foods`.** They answer different questions. Search is the app's search
box: recall is the point, it returns 20 rows, and a human picks. Resolution
answers "which single row IS this", nobody reviews the answer, and the id it
returns gets stamped onto the user's entry. Changing `search_foods` would have
meant regressing the hand-verified Phase 2 search UX to serve the AI path.

**The four rules, and the failure each one prevents.** Every one of these came
from a wrong answer observed in the data, not from theory:

1. **Word boundaries.** Kills pineapple/soybeans.
2. **The head noun must head the food.** USDA names are `Head, qualifier,
   qualifier`, so the last word of the query has to appear in the first
   comma-segment. Without it: `chicken` → `Fat, chicken` (900 cal), `eggs` →
   `Bread, egg`, `milk` → `Crackers, milk`, `wine` → `Vinegar, red wine`.
   Two exceptions, both from the data: restaurant rows are `CHAIN, item`
   (allowed only when the query named the chain), and `Nuts,`/`Seeds,` genuinely
   displace the food's own name (`Nuts, almond butter`).
3. **Whole foods before branded, across both attempts.**
4. **A branded row is linked only when its own name contains everything the user
   said and a brand word appears in the query.**

**Rule 4 took three tries, and the two failures are worth recording.** The first
version tested only whether a brand word appeared in the query — which fails
catastrophically, because *brands are full of food words*:

```
chicken       -> CHICKEN OF THE SEA  / SHRIMP
turkey        -> TURKEY HILL         / MILK
water         -> WATER MAGIC         / PINA COLADA
peanut butter -> BETTER'N PEANUT BUTTER / BANANA
```

In each case the brand alone satisfied the food word and the name was free to be
anything. The second version required the brand to contribute a word the *name*
lacked, which still let `ALMOND JOY` answer `almond milk` with MILK CHOCOLATE
(489 cal). What works is requiring the product's own name to carry every word the
user said. **The cost is real and accepted:** `quest protein bar` no longer
reaches a QUEST-branded row whose name is only "PROTEIN BAR".

**Returning nothing is a feature, and it is the point.** Of 61 hand-checked
terms, 8 now resolve to nothing — `almond milk`, `wine`, `beer`, `oatmeal`,
`hot dog`, `big mac`, `mixed berries`, `sriracha` — where before every one of
them got *something*. In the shipping `estimate` mode the numbers are Claude's
either way, so **a missing link costs nothing and a wrong link is a lie.** That
principle also settled the last design question: a modifier retry.

**The modifier retry, and why it is not general backoff.** Claude's
`search_term` carries the sentence's adjectives — `grilled chicken breast`,
`medium banana`, `large eggs` — and every word is required, so real foods were
missing a link purely because of a word like "grilled". The retry drops leading
**preparation and size** words only. General backoff (drop any leading word) was
rejected outright: it turns `almond milk` into `milk` and links a dairy row.
"grilled" cannot change what the food is; "almond" can. `hot` and `cold` are
excluded from the list for the same reason — dropping `hot` from `hot dog`
leaves `dog`.

**One rule was built, measured, and then cut back.** Allowing a long list of
USDA category prefixes (`Beverages,`, `Snacks,`, `Candies,`, `Sauce,` …) with the
head matched anywhere after it bought `Nuts, almond butter` and `Sauce, hot
chile, sriracha` — and cost `almond milk` → **Candies, milk chocolate, with
almonds (526 cal)**, `oatmeal` → QUAKER OATMEAL TO GO granola bars, `beer` →
root beer, and `wine` → non-alcoholic wine, all of which had correctly returned
nothing. Narrowed to `nuts` and `seeds` only, with the food required in the
segment directly after the category. **One wrong link is worth more than several
right ones here**, and `almond milk` landing on milk chocolate is precisely the
failure this function exists to prevent.

**Performance took four attempts and the fix was not in the rules.** First
working version: **1,339ms** for `chicken breast`, which the edge function pays
*once per item in the sentence*. The scoring was never the problem — the
candidate scan is 27ms. What mattered:

- A CTE referenced by both branches gets **materialised**, so the expensive
  per-row scoring ran for all 2,160 candidates even when the whole-food branch
  had already answered from 7 rows.
- Computing the match patterns in a CTE makes them **join columns rather than
  plan-time values**, and the planner then cannot push them into the trigram
  index — that version measured **5.6s**. As PL/pgSQL locals they are query
  parameters.
- `search_text ILIKE ALL (array)` is **not indexable** (measured: parallel seq
  scan over all 407k rows, 813ms), and neither is the lookahead regex on its own,
  because pg_trgm cannot extract trigrams through `(?=...)`. **One ILIKE per
  word is**, which is why the predicate is built as text. The stems come from a
  split on `[^a-z0-9]+` so they can only ever be letters and digits, and they are
  `quote_literal`'d regardless.

Final: **44-54ms** including the retry, ~10ms when nothing matches.

**`entries.food_id`** — `uuid references foods(id) on delete set null`, nullable
forever. `on delete set null` rather than cascade on purpose: re-seeding `foods`
must never delete a day of someone's food log. The macros on an entry never
depend on it; it is provenance, not arithmetic.

**Verified end to end against the deployed function**, not just in SQL — five
sentences through `parse-meal` v12 with a real JWT, **10 of 13 items linked and
every link correct**:

```
Eggs                   -> Egg, whole, raw, fresh
Banana                 -> Bananas, raw
Green beans            -> Beans, snap, green, raw
Greek yogurt           -> Yogurt, Greek, plain, lowfat
Almond butter          -> Nuts, almond butter, plain, with salt added
Blueberries            -> Blueberries, raw
Almond milk            -> (none)
Oatmeal                -> (none)
```

Calories are Claude's throughout and unchanged by resolution — that is what
`estimate` mode means. `tsc --noEmit` clean, `expo lint` exits 0.

**Not done and deliberately so:** this was scored by hand against 61 terms, not
by a metric. A `--resolve estimate` eval run would cost ~$0.11 and would move the
calorie numbers not at all (estimate mode does not touch them), so it would be
measuring the wrong thing. What is worth building, when the next item needs it,
is a resolution-accuracy scorer over the search terms — which first requires
`parse-meal` to return `search_term` in its response. It does not today.

**Worth carrying forward:** `ILIKE '%x%'` is a substring match, not a word
match, and in a 407k-row food table the difference is `apple` matching
`PINEAPPLE SALSA`. And when a Postgres function is mysteriously slow, check
whether the planner can still see your patterns as values — a CTE boundary is
enough to turn a 27ms index scan into a 5.6s sequential one.

---

## 2026-09-13 (later still) — the silent-write bug behind "water doesn't work well"

Danny reported two symptoms: **the daily water goal wouldn't save, and the count
was wrong or reset.** They turned out to be one bug, and it was never about
water — it sat under *every write in the app*.

**The cause.** `addEntry`, `addEntries`, `addWater`, `updateWaterTarget` and
`saveOnboarding` all began with `supabase.auth.getUser()` to get the id to stamp
on the row. **`getUser()` is a network round trip** to `/auth/v1/user`. So every
write depended on a second request that had nothing to do with the write — and
if that request hung, the write was never attempted, **nothing threw**, and the
optimistic UI went on showing food or water that had never been saved. The next
reload silently took it away.

**Proven, not theorised.** Stalling only `/auth/v1/user` in the running app and
tapping "+ 8 oz" twice: the widget moved 8 → 24 oz, **zero inserts were sent**,
no error appeared, and a reload put it back to 8. The goal edit behaved the same
way — it showed the new number, wrote nothing, and reverted.

**The fix** is `requireUserId()` in `lib/supabase.ts`, using `getSession()`,
which reads the stored session and only touches the network when the token
actually needs refreshing. All five call sites now use it. Re-running the same
stalled-`getUser` test afterwards: both taps sent real inserts (201, 201),
24 oz survived the reload, and there is no `/auth/v1/user` request at all.
This also takes a network round trip off the front of every write.

**Two smaller fixes on the same theme — a silent no-op must not look like
success:**

- `updateWaterTarget` now asks for the row back with `.select()`. PostgREST
  answers an update that matched nothing with **204 and no error**, so a row
  hidden by RLS or a mismatched id was indistinguishable from success. The
  PATCH now returns 200 with the row, and zero rows raises. (Confirmed live:
  the request went from 204 to 200.)
- The goal's Save button no longer greys out when the typed value equals the
  current goal. The field opens pre-filled, so the first thing anyone saw was a
  disabled Save next to their own number — which reads as broken. Re-saving the
  same value costs one request.

**Also landed: the 5 `react-hooks/set-state-in-effect` lint errors are fixed,**
and `npm run lint` now exits 0. That work came from the spun-off session, which
was stopped when Danny asked for everything to happen in one place; it had
edited the **shared checkout**, not an isolated worktree, so its changes were
already in the tree. They were kept because the approach was right — key-based
remounts instead of reset effects (`AddEntryModal` split into a thin modal plus
`AddEntryForm`, `WaterSheet` remounted via a `sheetKey`), search state collapsed
to one `{query, foods}` record with `results`/`searching` derived during render,
`onboarded` stored against its user id, and `useSyncExternalStore` for the web
hydration flag. **It had not verified any of it**; `tsc --noEmit` and
`expo lint` were run here and both pass. Its predicted follow-on error from
`setSearching` never appeared, because that state no longer exists.

**Verified end to end afterwards**, since `entries.ts` changed too: typed "a
banana and black coffee", got Banana (1 medium, estimated portion) and Black
coffee (0 cal, correctly present rather than dropped), logged both, and the day
moved to 105 calories. Throwaway accounts deleted; `auth.users`, `entries` and
`water_log` all back to zero test rows.

**Worth carrying forward:** `getUser()` is the wrong call for "who am I" on a
write path — it is a network request wearing the costume of a local lookup.
Reach for `getSession()`, and prefer `.select()` on any update whose success you
intend to believe.

---

## 2026-09-13 (later) — parse-meal wired into the app, and driven by hand

Phase 4's other half. **Verified by using it, not by reading it**: the web
bundle was run, a throwaway account signed in, and a sentence typed into the
real modal produced real rows in `entries`.

- **`mobile/src/lib/parse-meal.ts`** — client for the edge function.
  `functions.invoke` attaches the session JWT automatically, so the Anthropic
  key stays server-side and this call carries only the user's session.
  Non-2xx responses are unwrapped: `error.message` is a useless generic
  ("Edge Function returned a non-2xx status code") while the function's own
  plain-English message is in the `Response` on `error.context`.
- **It requests `resolve: 'none'`, which is a measured choice.** `estimate`
  would run a `foods` lookup per item to attach `food_id` — but **`entries` has
  no `food_id` column**, so today that buys a database round trip per item and
  nothing else, and this morning's eval showed the match would be wrong as
  often as right (banana → banana pepper). Flip it to `estimate` when
  single-best resolution is fixed and there's a column to put the id in.
- **`addEntries()` in `lib/entries.ts`** — one insert for the whole sentence.
  Inserting per item would mean a half-logged meal whenever one call failed,
  and the user having to work out which half to retype.
- **The add-food modal now leads with the sentence box.** PRODUCT.md is
  explicit that "typing a sentence is the fastest path and stays the primary
  one", so search and the manual form moved below it rather than the sentence
  being bolted on underneath. Parsing swaps the modal into a review state:
  every item with its quantity, a confidence note, its calories and a × to drop
  it, then running totals and one button. Removing an item recomputes the
  totals and the button label.
- **Confidence copy is about the guess, never the person** — "estimated
  portion", not "you didn't say how much". PRODUCT.md's test is whether a
  string would feel bad to read on a day someone already feels bad.
- **Onboarding's last step got the same treatment**, so the first thing a new
  user sees is the primary interaction. Its `logged` state now holds a finished
  sentence rather than a bare name, because one sentence can log four foods and
  "eggs and 3 more is on today's list" is not English.

**What was actually verified, in the running app:**

1. `tsc --noEmit` clean. It caught a real miss — `onboarding-flow.tsx` mounts
   the same modal and needed the new prop.
2. Web bundle boots, renders, no console errors.
3. **The `authenticated` path, which had never been tested.** Every call
   earlier today used `service_role`; the app sends a user JWT. Created a
   throwaway account via the admin API, confirmed `role=authenticated`, and
   called the function with it — HTTP 200.
4. **The whole loop by hand**: typed *"2 eggz on sourdough and a grande latte
   from starbucks"* → came back as **Eggs** (typo fixed), **Sourdough bread**
   (marked "estimated portion"), **Starbucks grande caffe latte** with the real
   grande serving → removed the sourdough, watched totals drop 665 → 345 and
   the button change to "Add all 2" → logged it → both rows appeared under
   lunch and the macro bars moved. Confirmed in the database as `source='ai'`.
5. Throwaway account deleted afterwards (entries and profile cascade); a second
   one from a crashed first attempt was tracked down and deleted too. Security
   advisor re-run: clean.

**Two things noticed and deliberately not fixed here:**

- **`expo lint` fails with 5 errors**, all `react-hooks/set-state-in-effect`,
  across `auth-context.tsx`, `water-card.tsx`, `use-color-scheme.web.ts` and
  the two effects in `add-entry-modal.tsx`. **All five predate this change** —
  confirmed against `git show HEAD:` — but the project's own lint gate is red,
  which will matter the moment anything runs it in CI.
- **The security advisor's `auth_leaked_password_protection` warning was
  dismissed on 2026-08-22 as "doesn't apply — this app is passwordless
  magic-link only". That reasoning expired on 2026-08-23**, when email+password
  sign-in was added. It's a dashboard toggle and Danny's call, but the old note
  shouldn't be trusted next time it appears.

**Next run:** Danny using it for a real day is now the gate on *two* "done
when" lines — Phase 2's (stop using the prototype for a full day) and the
practical half of Phase 4's. After that: follow-up questions for high-variance
foods (capped at two), corrections into `personal_foods`, and `ai_usage`
metering, then Phase 5.

---

## 2026-09-13 — The edge function that calls Claude, on Haiku, plus the eval entry that scores it

Danny added the Anthropic key and picked the model: *"i would like to use
haiku"* → `claude-haiku-4-5`. Built the function and wired it into the harness.
**Not yet scored** — see the two blockers at the bottom, one of which is his.

- **`.env.local` was UTF-16 again.** Same trap as the `service_role` key on
  2026-08-22: Notepad/PowerShell save UTF-16 by default and a plain `utf-8` read
  dies with `UnicodeDecodeError: 0xff in position 0`, which reads like a missing
  key rather than an encoding problem. Converted back to UTF-8 (BOM stripped)
  and **fixed the cause this time**: `load_env_local()` in `evals/run.py` sniffs
  the BOM and decodes UTF-16 or `utf-8-sig`. The copies in
  `scripts/seed_foods_usda.py` and `scripts/seed_foods_branded.py` are still the
  old brittle version — port it over when either is next touched.
- **Key sanity-checked without printing it**: it's a standard `sk-ant-api...`
  key, not `sk-ant-admin...` (admin keys are org-management only and the
  Messages API rejects them), and carries no stray quotes or whitespace.
- **`supabase/functions/parse-meal/index.ts`** — the first edge function in this
  project. Takes `{text, meal, resolve, model}`, returns the same
  `{items, totals, meal, questions}` shape `../calorie-tracker/parse.py`
  produces, so it drops into the existing UI and the harness scores both the
  same way. Decisions worth recording:
  - **Strict tool use, not `output_config.format`.** Both give schema-valid
    JSON, but strict tool use has a raw wire shape that needs no helper subpath
    import — and this file cannot be run locally (no Deno, no Docker on this
    machine), so first execution is on deploy. Fewer exotic imports in code you
    can't test locally is worth more than the marginally nicer API.
  - **`verify_jwt` alone was not enough, and this is the one real security
    finding of the session.** It proves only that the token was signed by this
    project — and the *anon key is a valid project JWT that ships inside the app
    bundle*. Anyone who unzips the APK could have called a function holding an
    Anthropic key. The function now reads the `role` claim and accepts only
    `authenticated` or `service_role`; `anon` gets a 401. No signature check in
    our code on purpose — the platform already did it before the handler ran.
  - **Three resolve modes** rather than one guess about whether the food
    database helps: `none` (Claude's numbers alone — what the first score
    measures), `estimate` (Claude's numbers stand, a `foods` match only attaches
    `food_id`/provenance), `db` (a match overrides the numbers). This turns the
    roadmap's "resolve against `foods` → confidence flags" line into something
    measurable instead of assumed, and reuses the existing `search_foods` RPC
    through the caller's own JWT so RLS and the authenticated-only grant apply
    exactly as they do in the app.
  - **No thinking configured.** Haiku 4.5 takes `budget_tokens` rather than
    adaptive thinking and rejects `effort`; for a one-sentence extraction it
    earns nothing, so it's omitted — which is also the cheap and fast setting.
  - **Missing-secret case returns plain English**, not an SDK stack trace,
    because that is by far the most likely first-run failure.
- **`evals/run.py` gained `--pipeline claude`**, plus `--model` and `--resolve`.
  It calls the **deployed** function over HTTPS rather than reimplementing the
  prompt in Python: a local copy would drift from what ships, and a score for
  code nobody runs is worse than no score. 8-way threaded, and it prints token
  totals and a dollar cost per run and per meal. "Unresolved" is mapped to
  Claude's `confidence: "low"` so the column means the same thing it means for
  the baseline — an item the pipeline couldn't put a real number on.
- **Baseline re-run as a regression check**: still 19.8% mean calorie error,
  28/50 within 15%, 12 meals with an unresolved item. Identical to 2026-08-25,
  so the refactor moved nothing.
- **The Supabase project had auto-paused.** Free tier pauses after ~1 week idle
  and the last run was 2026-08-25, so `deploy_edge_function` failed with
  `status 'INACTIVE'`. Restored it via MCP; it came back `COMING_UP`. **Worth
  knowing for every future unattended run: the first call of a session may fail
  purely because the project is asleep, and the fix is a restore, not a bug
  hunt.**

**RESULT (same day, after Danny set the secret): Haiku beats the baseline.**

| | baseline (`parse.py`) | Haiku 4.5 |
|---|---|---|
| Calorie mean % error | 19.8% | **14.2%** |
| Calorie median % error | **0.0%** | 6.4% |
| Within 15% on calories | 28/50 (56%) | **35/50 (70%)** |
| Meals with an unresolved item | 12 | **1** |

Cost: **$0.106 per 50-meal run, $0.0021/meal.** 68,046 input / 7,685 output
tokens. Run twice (see the caveat below): the second gave 14.6% / 34-of-50, so
**run-to-run variance is roughly ±0.5 points of mean error and ±1 meal** — small,
but real, and worth remembering before reading much into a 1-point difference
between future runs.

**The per-tag view is the actual finding, and it is a trade rather than a clean
win.** Only tags with n≥3 shown, because most of the others are a single meal and
mean nothing:

| tag | n | baseline | Haiku | delta |
|---|---|---|---|---|
| typo | 3 | 61.0% | 7.3% | **−53.7** |
| word-number | 3 | 56.8% | 21.7% | **−35.1** |
| not-in-table | 10 | 39.9% | 7.2% | **−32.7** |
| restaurant | 7 | 36.4% | 3.7% | **−32.7** |
| ambiguous | 9 | 22.5% | 17.2% | −5.3 |
| no-explicit-unit | 6 | 10.9% | 6.4% | −4.6 |
| casual-phrasing | 4 | 5.0% | 9.7% | +4.7 |
| simple | 18 | 4.3% | 14.9% | **+10.7** |
| multi-item | 7 | 3.8% | 20.2% | **+16.5** |

Read that as: **Claude fixed every reading-comprehension failure the baseline
had, and gave back accuracy on the easy meals the ingredient table already knew
cold.** The median error moving 0.0% → 6.4% says the same thing from another
angle — the table is *exactly* right on what it knows, Claude is *approximately*
right on everything. Bias is not the cause: 20 over-estimates to 23 under.

**That is the argument for the hybrid, and it is now a testable one rather than a
hunch:** let Claude do the reading (which foods, how much) and let `foods` supply
the numbers where it has a confident match. That is exactly what `--resolve
estimate` and `--resolve db` exist to measure, and `search_foods` is callable by
both `service_role` and `authenticated` (checked, not assumed), so the eval can
run them. **Not run yet** — each is another ~$0.11 and it's Danny's money.

**Caveat on this run, recorded because the numbers above depend on it:** the eval
was run twice. The first run's headline got cut off by a `tail` in the command
that produced it, so it was re-run to read the calorie line — ~$0.11 of avoidable
spend. Read the saved `evals/claude_results.json` instead of re-running; that is
what it is for.

**Getting the secret set took four attempts and every failure was worth a
guard.** Recorded because all four are the kind that look like a broken key:
1. Secret saved with the **project name in the Name field** (`Snack-Track`), so
   `ANTHROPIC_API_KEY` was simply absent. The function now lists the non-secret
   env names it can see in its 500, which is what found it.
2. Then a **workspace-scoping 400** — a key created at org level rather than
   inside a workspace needs an `anthropic-workspace-id` header. Added an optional
   `ANTHROPIC_WORKSPACE_ID` secret for that case; unused, since the good key is
   workspace-scoped.
3. Then `.env.local` **reverted to UTF-16** (Notepad), so PowerShell's
   `Get-Content` read the 108-char key as 88 characters.
4. Then the Supabase secret held **256 characters with internal whitespace** —
   the PowerShell command text itself. `Set-Clipboard` fails silently when run
   without an interactive window station, so the clipboard still held the copied
   command. **Never verify a clipboard copy by printing the length of the
   variable you copied *from*** — that reports success when the copy failed.
   The fix that worked was printing the key and copying it by hand.

The durable lesson is the diagnostic, not the four mistakes: a `debug: true`
body flag (service_role only) returns the stored key's **length, a 12-hex
SHA-256 prefix, and whitespace flags**. Comparing that prefix against the same
hash of `.env.local` settles "is the secret the key I think it is" in one free
call, and it is what ended this. Use it first next time.

**`--resolve db` was then run and it is WORSE. Do not ship it.** ($0.11)

| | `resolve=none` | `resolve=db` |
|---|---|---|
| Calories mean | 14.2% | 16.1% |
| **Protein mean** | **16.3%** | **32.4%** |
| **Carbs mean** | **24.4%** | **35.3%** |
| **Fat mean** | **33.2%** | **39.7%** |
| Within 15% on calories | 35/50 | 37/50 |

Two separate things are true here and they matter for whoever reads this next:

**1. The calorie column of this experiment is meaningless — that's a design flaw
in the mode, not a result.** `db` computes `servings = claude_calories / row_calories`
and then `calories = row_calories * servings`, which is algebraically
`claude_calories` again. **The db path cannot change calories by construction.**
The 14.2 → 16.1 and 35 → 37 differences are run-to-run noise (±0.5 / ±1, measured
earlier), not the database doing anything. Only the macros are a real comparison.

**2. The macros got much worse, and the cause is match quality, not the scaling.**
79 of 92 items matched a `foods` row, and the matches are bad in a specific,
diagnosable way — generic food words hit the 399k branded rows before the 7,793
clean USDA whole foods:

- `wine` → **CIRIO RED WINE VINEGAR**
- `banana` → **PICKERFRESH MEDIUM HOT SLICED BANANA PEPPER**
- `oatmeal` → **LECOUR'S OATMEAL RAISIN SOFT COOKED COOKIES**
- `Chipotle Chicken Bowl` → **Old El Paso Chipotle Chicken Burrito Bowl** (the
  supermarket freezer product, not the restaurant — and the restaurant tag was
  Claude's single best category at 3.7%)

`search_foods` orders by exact-name, then prefix, then `source='usda'`, then
`length(search_text)`. With `lim: 1` and a one-word query, a short branded name
containing the word beats the correct whole food. **The branded load that made
search good for the app's own search box makes it bad for automated single-best
resolution.**

**Conclusion: ship `resolve: estimate`** — Claude's numbers stand, the database
is used only to attach `food_id`. And note that even *that* is not trustworthy
yet: linking a logged banana to a banana pepper is wrong even when the numbers
don't change. Before the `food_id` link or any `db` numbers can ship,
`search_foods` needs a resolution path that prefers `source='usda'` for
unbranded queries and returns nothing rather than a bad guess.

One fragile code path found and worth fixing when this is next touched: a matched
row with 0 calories makes `servings` default to 1 and zeroes the item. It only
hit `water` → `IGA WATER` this run, where 0 is the right answer anyway, so it did
no damage — but it would silently zero a real food whose row has bad data.

**Still blocked on nothing.** Previous blockers, both now cleared:

1. ~~Danny sets the `ANTHROPIC_API_KEY` secret~~ — done, after the four
   attempts above.
2. ~~Then run it~~ — done. Results above.

**Next run:** the question is no longer "does Claude beat the table", it's
"can we keep both halves". Score `--resolve estimate` and `--resolve db`
(~$0.11 each) and compare against the `none` numbers above, specifically on the
`simple` and `multi-item` tags where the database should win back the +10.7 and
+16.5 regressions without giving up the typo/restaurant gains. If `db` does that,
it's the shipping mode and the confidence flags follow from it. Only if the
hybrid fails to recover those tags is `--model claude-sonnet-5` (~$0.25) worth
trying — the failures here are portion-size judgement, not comprehension, and a
bigger model is not obviously the fix for that.

---

## 2026-08-25 — Phase 4 started: the eval harness and the baseline it exists to beat

Unattended scheduled run. QUESTIONS.md checked first — the one OPEN item
(goal-based nutrient tracking) still has no answer under it, nothing to act
on. Phase 4 is next per every prior "Next run" note, and its own task list is
explicit that the baseline comes before any Claude call, so that's the whole
session: no API key was touched, none is in `.env.local` yet.

- **`evals/meals.jsonl`** — 50 meal sentences, each with hand-entered
  calorie/protein/carb/fat ground truth (cross-checked against standard
  USDA-ballpark values, and for chain-restaurant items each chain's own
  published nutrition figures — not copied from the prototype's ingredient
  table, since scoring the prototype against its own numbers would be
  meaningless). Every meal is tagged by what it's testing:
  - **20 simple/explicit-quantity meals** close to the prototype's ingredient
    table — the easy case.
  - **10 ambiguous meals** with no stated portion ("a bowl of oatmeal", "a
    handful of almonds") — ground truth assumes a typical serving; these
    test whether a pipeline's default guess lands near a normal one.
  - **7 typo/casual-phrasing meals** ("3 eggz", "peanutbutter" run together,
    "grabbed a protien bar") — the way people actually type, not clean text.
  - **7 restaurant/branded meals** (Chipotle, Big Mac, Chick-fil-A, Starbucks,
    Five Guys, Panda Express, Subway) that the local ingredient table has no
    entries for at all — the case a real food-database lookup should win
    outright and a fixed local table structurally cannot.
  - **6 mixed/edge cases** — fractional quantities (3/4 cup), word-numbers
    ("half a dozen"), a zero-calorie meal, a genuinely unknowable homemade
    item.
- **`evals/run.py`** — loads the jsonl, runs a pipeline over each meal's raw
  text, and scores calorie/protein/carb/fat against ground truth (mean and
  median absolute % error, % of meals within a 15%-on-calories tolerance,
  error broken down by tag, worst-10 list, unresolved-item count). Built with
  a `--pipeline` registry so the Claude pipeline slots in later as a second
  entry with the same `{calories, protein, carbs, fat}` output shape — the
  roadmap's "done when" is this same harness reporting Claude beating the
  number below, so the harness had to exist in a form that can score both.
  The baseline pipeline runs the prototype's real `parse_text()` (imported
  directly from `../calorie-tracker/parse.py`, not reimplemented) with an
  **empty logging history** on purpose — otherwise the "same as last time"
  shortcut would make the baseline look better at reading a sentence than it
  actually is, and a future Claude pipeline has no equivalent memory to lean
  on either, so scoring with it on would bias the comparison.
- **Verified by running it**, not by reasoning about the code: `python
  evals/run.py --json evals/baseline_results.json` executes cleanly and
  produces real numbers. Spot-checked one result by hand (m01, "3 eggs on
  sourdough with sriracha") to make sure the harness itself wasn't lying —
  traced the 471-vs-351-calorie gap to a real and defensible cause: the
  sentence's SPLIT regex separates "on sourdough" from the leading "3", so
  the prototype falls back to sourdough's table default of 2 slices where
  the hand-written ground truth assumed 1 — a genuine natural-language
  ambiguity, not a bug in either the parser or the eval.
- **The baseline, for the record — this is the number Phase 4's "done when"
  has to beat:**
  - Mean calorie error **19.8%**, median **0.0%** (most meals it knows
    outright; the mean is dragged up by the ones it doesn't).
  - **56% of meals (28/50) land within 15% on calories.**
  - **12/50 meals have at least one item the parser can't resolve at all** —
    every restaurant meal, plus a couple of typos ("protien", "peanutbutter"
    run together) and one deliberately unknowable homemade item.
  - By tag: restaurant items average **36.4%** calorie error (all-or-nothing
    misses drag this up — an unresolved item scores as 0 predicted, 100%
    error), typos **61.0%**, word-numbers ("half a dozen") **56.8%**, but
    plain multi-item meals with explicit quantities average **3.8-4.3%** —
    the table itself is accurate; the failures are reading comprehension
    (typos, unstated units, world knowledge) rather than nutrition data.
  - Full per-meal breakdown in `evals/baseline_results.json` (not committed —
    regenerate with the command above; it's a derived artifact, not a source
    of truth).
- **Not built this run**: anything touching Claude. No edge function, no
  `ANTHROPIC_API_KEY` in `.env.local` (still empty), no structured-output
  parsing. That's next, now that there's a number to beat and a harness that
  can prove it.

**Next run:** check QUESTIONS.md first, as always. Then Phase 4's next item:
the edge function that holds the Anthropic key (needs `ANTHROPIC_API_KEY`
from Danny — queue it in QUESTIONS.md if it's still not in `.env.local`) and
the structured-output prompt that turns a meal sentence into the same
`{items, totals}` shape `parse.py` already produces, so it can resolve
against `foods` and slot into `evals/run.py` as a second pipeline. Once that
exists, run the harness on both and see whether the baseline above actually
gets beaten before building anything further on top of it (follow-up
questions, `personal_foods` corrections, `ai_usage` metering).

---

## 2026-08-24 (later) — Phase 3 done: onboarding, driven end to end in the running app

Danny was at the keyboard for this one, and answered all four open questions
first. Recorded in QUESTIONS.md and acted on here:

1. **The app is on the Android emulator**, and he's not paying the $99 for an
   iPhone right now. Phase 1's "on his phone" is met; Apple sign-in, TestFlight
   and any physical-iPhone check are parked until that changes.
2. **The redirect URLs — "cant you do that?"** Checked properly instead of
   assuming: no. The Supabase MCP server exposes database and project tools and
   **no auth-config endpoint at all**, and the `service_role` key is a database
   credential while GoTrue's URI allow-list is platform config, so no SQL
   reaches it either. The two ways it could happen (a `sbp_` personal access
   token dropped in `.env.local`, or driving the dashboard in his own logged-in
   Chrome) are both written up in QUESTIONS.md. Not urgent: nothing is blocked
   on it while the email-code flow is the way in.
3. **The session-restore sign-in bug is closed** — "no longer an issue." No root
   cause, which is acceptable only because the two defensive fixes from
   2026-08-23 were built to make it impossible either way. Reopen if it recurs.
4. **Google sign-in is deferred to the end of the build**, and his direction for
   everything else was explicit: *"build out main function, design, features
   before the adding the google authen and the other stuff."* So the order is
   the roadmap's own — Phase 3, then 4, then 5 — with all the auth/accounts work
   late.

**Built: the whole onboarding flow.** Eight screens, not the plan's seven (the
extra is a name/welcome step; the plan's "first natural-language log" is here as
an optional manual first log, since the sentence box is Phase 4 work and pulling
it in early would have meant building it twice).

- `mobile/src/lib/onboarding.ts` — the draft shape, the parsing and validation
  for every answer, and one `saveOnboarding()` that writes all three places a
  finish touches: `profiles`, today's row in `weights`, and the first
  `target_history` row.
- `mobile/src/components/onboarding/` — `onboarding-ui.tsx` (the step frame,
  progress dots, choice grid, number field), `onboarding-flow.tsx` (all state,
  so Back never loses an answer), `targets-review.tsx` (the "show your work"
  screen).
- Route `/onboarding`, gated **twice** on `profiles.onboarded_at`: `index.tsx`
  waits for the check before redirecting, and a root-layout `OnboardingGate`
  catches deep links — the same reasoning the existing `LockGate` was built on.
  The gate redirects from an effect rather than rendering `<Redirect>`, because
  the navigator has to exist before anything can navigate. Onboarding status
  lives on `AuthContext` alongside `session` and `locked`, with a
  `markOnboarded()` the flow calls after saving so the last step doesn't get
  bounced straight back.
- **Migration `add_goal_weight_to_profiles`** — `goal_weight_lb numeric(6,2)`,
  nullable. `db/schema.sql` updated in the same commit, per its own header rule.

**Verified twice over, and the second one is the one that counts.**

*First, the logic on its own.* 27 assertions run under `node`'s TS stripping
against mechanical copies of `targets.ts`/`meals.ts`/`onboarding.ts` — only the
import lines rewritten and `supabase` stubbed, nothing else touched. All pass:
Danny's stats reproduce BMR 1,813 / 180P / 80F exactly and 2,878 cal; 5'10" and
178 cm agree; "6 ft" with blank inches works; 12 inches, 31 February, month 13
and an age of 8 are all rejected; the healthy-BMI floor at 5'10" computes to
129 lb; a 120 lb goal is refused and 135 lb allowed; a blank goal weight is
allowed and a recomp goal is never asked; "I don't track my steps" with a desk
lifestyle gives exactly the same answer as typing 4,000 steps.

*Then the real thing.* Created a throwaway Supabase account with the admin API
(**no email, no touching Danny's inbox and no rate limit spent**), signed into
the running dev server as it, and drove all eight screens by hand:

- Signing in landed **straight on onboarding**, not Today — the gate works.
- The goal-weight floor fired in the app with the right number and the right
  tone: *"For your height, 129 lb is the low end of the healthy range…"*, and
  **Next stayed blocked** until it was fixed. Switching to recomp made the
  question disappear entirely.
- The review screen rendered the whole calculation: 1,813 → × 1.725 →
  3,128 → − 250 → **2,878 cal**, with 180P / 360C / 80F and each macro's rule
  spelled out underneath.
- Hand-editing calories to 900 updated the headline live and tripped the
  1,200 floor warning **on the edited number**, phrased as information and still
  letting you continue.
- Saved with hand-set 2,900 / 180 / 365 / 80. Checked the database directly:
  every profile field correct, `weights` holding 179.00 for today,
  `target_history` reading `onboarding — adjusted by hand`, `onboarded_at` set,
  `goal_weight_lb` correctly null for a recomp goal.
- The optional first log worked through the real food search ("chobani" against
  the 399k-row branded index) and Today then showed **53 / 2900** with the entry
  under dinner. A reload went straight to Today instead of back to onboarding.
- No console errors. `tsc --noEmit` clean, `expo export --platform web` clean.
- **Cleaned up after myself**: the test user was deleted (cascade verified — 0
  rows left in profiles/entries/weights/target_history) and the preview server
  stopped, so no signed-in tab is left lying around. That specific litter cost a
  whole diagnostic cycle last time.

**Three things to know.**

- **Danny's own account has `onboarded_at` null**, so his next sign-in goes
  through onboarding. That's the right outcome rather than a bug — his profile
  is still carrying the schema defaults (2200/165/220/70) instead of his real
  2900/180/365/80, and finishing onboarding fixes that in one pass.
- `expo lint` can't run — `eslint` isn't in `node_modules`, and trying it
  scaffolded an `eslint.config.js`, added two devDependencies and rewrote 5,566
  lines of `package-lock.json` without ever producing a working linter. All of
  that was reverted; adding a linter is its own decision, not a side effect of a
  Phase 3 commit. `tsc --noEmit` is the check this repo has actually been using.
- Known environment quirk, not a bug: in the Browser pane the `AddEntryModal`'s
  contents linger in the DOM after closing, because the pane doesn't composite
  frames so React Native Web's `animationend` never fires. Same thing the log
  noted before; screenshots fail for the same reason, so this run was driven
  through `read_page` and the accessibility tree.

**Next run:** check QUESTIONS.md first, as always — the nutrient/goal question is
the only OPEN item and it's still unanswered. Then **Phase 4, AI logging**, which
is the feature the whole product exists for and the next thing in Danny's stated
order. Its first task needs neither him nor an API key: build `evals/meals.jsonl`
(50 real meals with hand-checked numbers) and `evals/run.py`, then get a baseline
out of the prototype's `parse.py` **before** writing a single Claude call — the
roadmap is explicit that the baseline comes first, and there's no way to tell
whether the AI pipeline is an improvement without it. `ANTHROPIC_API_KEY` in
`.env.local` is still empty, and the key belongs in an edge function rather than
the client, so that's the point at which Danny gets asked for one.

---

## 2026-08-24 — Phase 3 started: the target-math module, checked against Danny's real numbers

Unattended scheduled run. Checked QUESTIONS.md first — every OPEN item still has
an empty `**Danny:**` line, nothing to act on. All of Phase 1/2's remaining work
(phone test, the sign-in root-cause answer, redirect URLs, social sign-in) is
still his. Phase 3 is the next unblocked build work, per every prior entry's
"Next run" note, and the full phase (seven onboarding screens, target math,
editable targets, the safety floor) is too big for one session — picked the
piece that stands alone and is checkable without any UI: the calorie/macro
math itself.

- **Built `mobile/src/lib/targets.ts`**: Mifflin-St Jeor BMR, an activity tier
  (steps + lifting days + cardio minutes → one of the standard 1.2-1.9 PAL
  multipliers), a goal-based calorie adjustment (cut -500 / recomp -250 /
  bulk +300 / track +0 — standard sports-nutrition ranges, not tuned to
  anyone), a macro split anchored to bodyweight (1 g protein/lb, 0.45 g
  fat/lb, both rounded to the nearest 5g, carbs fill the rest), and the
  ~1,200-calorie floor warning PRODUCT.md requires, worded plainly rather than
  as a scold. Pure functions, no React Native imports, so it types and runs on
  its own.
- **Verified against a real worked example, not just types.** Danny's own
  stats are already on record: `../calorie-tracker/data/log.json` has his
  actual targets (2900 cal / 180P / 365C / 80F) and
  `memory/danny-fitness-profile.md` has the inputs (23M, 5'10", 179 lb, ~10k
  steps/day, 4 lifting days/week, 12 mi/week running) and the BMR that was
  computed for him at the time (1,813). Ran the new module against those exact
  inputs (`node`'s built-in TS stripping, no new dependency installed):
  - **BMR: 1,813.18 → rounds to 1,813.** Exact match to the number on record.
  - **Protein 180g, fat 80g — exact match.** The bodyweight-anchored split
    (179 lb × 1.0 → round5 → 180; 179 × 0.45 → round5 → 80) reproduces his
    real macros precisely.
  - **Calories: 2,878 vs. the real 2,900 — 22 kcal off (0.8%).** Activity
    tiered as "very active" (his steps/lifting/cardio put him at 5.9 of the
    tier scale's 7-point "very" cutoff), giving TDEE 3,128; the -250 recomp
    adjustment lands at 2,878. **Carbs came out 360g vs. the real 365g** —
    entirely downstream of that same 22-calorie gap (22/4 ≈ 5g), not a
    separate error; the fill-the-rest formula is correct given its calorie
    input.
  - This is expected, not a bug to chase: the real 2,900 was never derived
    from a documented formula (no activity-multiplier or goal-delta logic
    exists anywhere in the repo or the plan doc), so there was nothing to
    reverse-engineer exactly. What matters is that the pieces that **are**
    fully specified (the Mifflin-St Jeor constant, the bodyweight macro
    split) reproduce his real numbers exactly, and the one piece that had to
    be designed from scratch (activity tier → TDEE → goal delta) lands within
    1% using standard, explainable constants rather than anything hand-fit to
    this one data point. Flagging rather than claiming an exact match the
    module doesn't actually produce.
  - Also checked: `ageYearsFromBirthDate()` against a same-year and
    not-yet-had-birthday date (both correct), and the floor warning fires
    with plain, non-alarming copy for a case built to trip it (110 lb,
    sedentary, cutting → 956 cal).
  - `tsc --noEmit` clean.
- **Not built this run**: the seven onboarding screens themselves, wiring this
  module into a screen that "shows the arithmetic," writes to
  `target_history`, or the goal-weight/BMI half of the safety floor (there's
  no goal-weight field on `profiles` yet — that's an onboarding-screen
  decision about what to ask, not something this module needed to guess at).
  ROADMAP.md's Phase 3 box for this item stays unchecked; only the module
  itself is done and verified.

**Next run:** check QUESTIONS.md first, as always. If still nothing's
answered, build the onboarding screens on top of `targets.ts` — screens 1-5
collect the inputs the module already takes (sex/age, height/weight, steps,
training, goal), screen 6 renders `calcTargets()`'s output with the BMR →
activity → goal arithmetic laid out line by line (the module's return shape
already separates `bmr`/`tdee`/`goalAdjustment`/`calories` for exactly this),
and screen 7 is the first natural-language log — which is Phase 4 work, so
stub it as a manual entry for now rather than pulling AI logging in early.
`target_history` writes and the goal-weight safety floor can follow once
there's a screen that asks for a goal weight at all.

---

## 2026-08-23 (later still) — one sign-in bug fixed, the other closed off from two directions

Unattended scheduled run. Picked up exactly where the last entry said to:
the two sign-in bugs Danny hit were the first item in QUESTIONS.md.

- **The 60s resend throttle no longer reads as a failure.** Both the "Send me
  a code" button and the "Resend code" link now disable for 60 seconds after
  a send and show a live countdown ("Resend in 43s"). If a 429 gets through
  anyway — the cooldown is client-side state, so a reload right after sending
  would lose it — the app parses the wait out of Supabase's own message
  (`/after (\d+) seconds?/i`) and starts the countdown from that exact number
  instead of guessing 60, with plain copy ("One code a minute. Try again in
  Ns.") replacing the raw wording. Built in `sign-in-screen.tsx`; no change
  needed to `auth-context.tsx` for this one.
  - Caught one bug in my own fix before it shipped: the countdown's
    `setInterval` never stopped itself at zero, so it would have kept firing
    a state update every second for the rest of the session once any cooldown
    had ever started. Fixed to clear itself once `Date.now() >= until`.
- **The session-restore bug got two defensive fixes, not a full diagnosis** —
  the root cause still needs Danny's one-question answer in QUESTIONS.md
  (same browser as the leftover preview tab, or not), which nothing here can
  substitute for. But both fixes are worth having regardless, per the queued
  "worth doing either way" note:
  - `signOut()` now passes `{ scope: 'global' }` explicitly. It turns out this
    was already the supabase-js default in this version — checked
    `GoTrueClient.js` directly rather than assuming — so behavior doesn't
    change, but intent is now explicit and it can't silently regress if a
    future supabase-js version flips its default.
  - **The sign-in screen is now authoritative.** `AuthProvider` tracks whether
    *this tab* just asked for a session (code verified, password submitted, a
    magic-link/OAuth redirect handled) via a ref set around each of those
    calls. If `onAuthStateChange` delivers a session this tab never asked for,
    while the tab currently holds no session, it's treated as stale litter —
    signed out again immediately instead of silently accepted. This is the
    exact shape of the leading theory: a stale tab's token-refresh timer
    rewriting the shared session and this tab picking it up.
  - **Caught a serious bug in this fix before shipping it, by reading the
    library instead of assuming its behavior.** The first version gated on
    "any session that appears while `hasSessionRef.current` is false," full
    stop. But `onAuthStateChange` always fires once synchronously on
    registration with whatever session Supabase already restored from
    storage — confirmed by grepping `GoTrueClient.js` for `_emitInitialSession`
    rather than trusting the docs' summary of it. That event carries a real,
    legitimate session on nearly every normal app reopen. Without an
    exemption, the fix would have signed every user out the instant they
    reopened the app — a bug far worse than the one being fixed, and one that
    would have shipped straight to Danny's phone the next time he opened it.
    Fixed by exempting the `'INITIAL_SESSION'` event by name; the guard now
    only fires on `SIGNED_IN`/`TOKEN_REFRESHED`-shaped events, which is what a
    cross-tab broadcast actually replays.
  - The two fixes reinforce each other: with `signOut()` now revoking
    server-side, a stale tab's next refresh attempt should fail outright
    rather than succeed and broadcast a new session — so the listener guard
    is now a backstop for a path that shouldn't be reachable at all, not the
    only line of defense.
- **Verified**: `tsc --noEmit` clean and `expo export --platform web` bundled
  clean (860 modules, no errors) after every change, including the two
  self-caught bugs above. **Not verified**: actually watching the countdown
  tick down or the stale-tab scenario in a running app — this is an
  unattended run and `preview_start` was refused for the same reason prior
  entries record (nobody present to approve a dev server). Traced through the
  code carefully instead, including reading the actual auth-js source rather
  than assuming its behavior, but this still needs eyes on a real session the
  next time someone's driving the app by hand.
- Did not touch the queued "drop `{{ .ConfirmationURL }}` from the Magic Link
  template" suggestion — that's a Supabase dashboard change, still Danny's.

**Next run:** if Danny's answered the one question in QUESTIONS.md, close out
that item. Either way, Phase 3 (onboarding, Mifflin-St Jeor targets) is the
next unblocked build work — nothing in Phase 1/2 is waiting on anything except
Danny opening the app on his phone.

---

## 2026-08-23 (night) — signed in for the first time, and three bugs that only showed up there

**The app has now been used, not just bundled.** Every prior entry carried the
same caveat — verified at the type/query level, never actually signed into.
That's finally gone. Full loop proved end to end: requested a code in the real
UI, it was delivered through Danny's newly-configured Gmail SMTP, read back out
of his inbox, typed into the app, and it landed on `/today` signed in with his
real targets (2200 / 165P / 220C / 70F) from the database.

Getting there took two fixes on Danny's side and turned up three of mine.

- **SMTP host mixup (his, and partly my fault).** Every send failed with a 500
  and the useless client message "Error sending magic link email". `auth_logs`
  had the truth: `dial tcp: lookup daniel.sheehan03@gmail.com: no such host` —
  his email address was in the **Host** field, so GoTrue was dialling a mail
  server named after his address. I'd handed him the settings as a table without
  flagging that Host is the only field that *isn't* his email. Fixed in
  QUESTIONS.md. **Rule learned: diagnose email failures from `auth_logs`, never
  from the client error.** Useful tell that custom SMTP is actually live —
  auth_logs prints `updating Email limiter from 2/1h to 30` on reload.
- **The OTP is 8 digits here, not 6 — and I'd hardcoded 6.** The first real
  email read `Your SNACK TRACK code is: 18027152`. My input did
  `.slice(0, 6)` and validated `/^\d{6}$/`, so it would have silently truncated
  a valid code to `180271` and rejected it. This is exactly the class of bug
  that only appears when you use the thing. Fixed to accept `\d{6,10}` and
  slice at 10 rather than swapping one hardcoded number for another, since the
  length is a configurable Supabase setting.
- **Search returned rows nobody could identify.** With 399,293 branded products
  now in `foods`, searching "quest bar" returned a row displaying only
  **"APPLE PIE"**. `lib/foods.ts` was selecting `brand` and the modal was
  throwing it away. Now renders `QUEST BAR · 300 cal / 100 g`. Every branded
  row has a brand (399,293/399,293), so this affects all of them.
- **Tab bar rendered as "⏷⏷Today ⏷⏷Week"**. No `tabBarIcon` was set, so React
  Navigation drew a placeholder that reads as a broken asset on web. Suppressed
  the icon slot explicitly rather than installing an icon font for two glyphs.
  Caught myself first "fixing" this by writing a comment explaining the
  behaviour was intentional, which changed nothing — the absent icon *was* the
  bug.
- **Verified working, by eye and by data**: Today (macro bars, water card at
  0/64 oz with the +8oz and custom controls, four meal sections), Week (streak
  empty-state, 7-day chart with the goal line, avg/total/on-target stats, and a
  per-day breakdown), and search across all 407,086 foods returning sensible
  branded matches for quest bar / starbucks / oreo / chobani / chicken breast.
  "starbucks" returned **zero** before the branded load; it returns real
  products now.
- **Tooling note**: the biometric lock correctly does not appear on web —
  `getBiometricKind()` returns `none` there — so the lock UI is still unverified
  by eye and still needs a device.

**Danny used it himself right after this, and found two sign-in bugs.** Both are
written up at the top of QUESTIONS.md and are the first work for the next run:

1. **A session restored without a code being entered.** Diagnosed from
   `auth_logs` rather than guessed, and the evidence *rules out* the obvious
   explanation: there is no `Login` event and no successful `/verify` after the
   agent's own 03:29:01 sign-in, so the still-present magic link in the email
   was not followed — that path always writes a `/verify` + `Login` pair.
   No new authentication happened at all; the app restored a session already in
   the browser. Leading theory is agent litter: **I left a signed-in preview tab
   open on localhost:8081**, and supabase-js refreshes its token on a timer and
   writes it back to the shared `localStorage`, so it could have rewritten the
   session moments after Danny's `signOut()` cleared it. One question to Danny
   (same browser? tab still open?) settles whether it's a real bug.
2. **The 60s resend throttle reads as a failure** — Supabase returns 429 "you
   can only request this after 19 seconds" and the app passes the raw message
   straight through with no countdown and no disabled state. Confirmed in the
   logs at 03:35:40. Straightforward to fix, no decisions needed.

**Next run:** clear those two first. After that the phone is the only thing
between this and Phase 2 being genuinely done, and Phase 3 (onboarding,
Mifflin-St Jeor targets) is the open build work. Google sign-in still needs a
free OAuth client from Danny; Apple still ties to the $99.

---

## 2026-08-23 (evening) — sign-in rebuilt around a code, plus a biometric lock

Danny asked what the redirect URLs were even for, and assumed he'd have to
build a redirect *page*. He doesn't — it's an allowlist, and the destination
(`auth-callback.tsx`, `snacktrack://`) already exists. But the question was a
good one, because it exposed that the magic link is the slow part of getting
in: leave app → inbox → tap → come back. He asked for sign-in to be fast, with
social logins and biometrics.

Built the three he picked:

- **Email code replaces the magic link as the default.** `signInWithOtp` without
  `emailRedirectTo`, then `verifyOtp({type: 'email'})`. Six digits typed where
  you already are. The important part is what this *removes*: with no redirect
  in the flow, the redirect-allowlist blocker that's been sitting at the top of
  QUESTIONS.md for two entries no longer applies to ordinary sign-in. It got
  downgraded from "blocking" to "still needed for OAuth and password-signup
  confirmation".
- **Email + password**, `signUp` / `signInWithPassword`, with a real
  `needsConfirmation` branch — with confirmation on, `signUp` returns a user but
  no session, so the screen has to say "check your email" rather than assume it
  worked.
- **Biometric lock** via `expo-local-authentication` (read the v57 docs first,
  per `mobile/AGENTS.md`; added the plugin's `faceIDPermission` to app.json).
  Framed correctly: biometrics are **not** a login provider — Face ID proves
  nothing to Supabase, it unlocks a session this device already holds. So it's a
  lock over an existing session, not a way in.
  - Applied in the **root layout**, not the index route. Gating `/` only would
    let a deep link or restored navigation state land on `/(tabs)/today` with
    the lock never shown.
  - Re-locks on `AppState` background, otherwise it only ever runs on cold start
    and is close to useless.
  - Enabling it requires passing the check once, so nobody can turn on a lock
    they can't open. Passcode fallback stays enabled — locking someone out of
    their own food log because Face ID misread them in bad light would be its
    own kind of judgement.

- **The thing that would have shipped broken.** Checked Supabase's docs instead
  of assuming: the default Magic Link template sends a link and **no code**, so
  "Send me a code" would have delivered an email with nothing to type. Needs
  `{{ .Token }}` added to the template — queued as the new top item in
  QUESTIONS.md. Also confirmed the real limits while there: one code per address
  per 60s, expiring after an hour, and the screen's copy now says the true hour.
- **Corrected same day, after Danny sent a screenshot.** I told him the template
  edit needed no custom SMTP, citing the docs' line about the built-in service
  being for "setting up and testing email templates". The dashboard disagrees:
  a banner reads *"Set up custom SMTP to edit templates"* and the Source editor
  is greyed out. He'd guessed SMTP was required and he was right. **When the
  product UI and the docs disagree, believe the UI** — and prefer a screenshot
  of the actual account over a docs page describing it.
  The unblock still costs nothing: Supabase accepts any SMTP provider and does
  not require a verified domain (that's a deliverability recommendation), so
  Gmail SMTP with an App Password works with no domain and no new address.
  Worth doing regardless of the code flow — the built-in mailer refuses to
  deliver to anyone who isn't a project team member, so **no one but Danny could
  ever have received a sign-in email**. That was always a prerequisite to a
  second user; it merely now also gates the template.
- **Verified in the browser**, which worked this time because the dev server was
  running: bundles clean (944 modules), `tsc --noEmit` clean, and drove the real
  UI — code ↔ password ↔ sign-up toggles all switch the right inputs and
  buttons, and the submit button stays at 0.5 opacity for an empty *and* an
  invalid email, going to 1.0 only on a valid one.
- **Tooling note that cost time twice now**: synthetic `PointerEvent` dispatch
  does *not* reliably trigger React Native Web `Pressable`. Inspecting the React
  props showed the handler is `onClick` on the middle of three nested divs, and
  a native **`el.click()`** works where the synthetic sequence silently does
  nothing. Also: the page re-renders between separate `javascript_tool` calls,
  so any interaction sequence has to run inside a single call with a
  wait-for-element helper rather than being split across calls.
- **Not verified**: an actual code arriving in an actual inbox, and the
  biometric prompt itself — the first needs the template change, the second
  needs a real device. Both are flagged rather than assumed working.

**Next run:** if the template line is in, sign in with a code and finally look
at Today, Week, and the 407k-food search in the real app — still the oldest
unverified thing here. Google sign-in needs a free OAuth client from Danny;
Apple ties to the $99 and probably has to ship alongside Google for App Store
4.8. Phase 3 remains the unblocked build work.

---

## 2026-08-23 (later) — 407k foods loaded, and the search that made them findable

Danny asked to load "all of the food data ... since I added the api key". Two
things worth recording about that framing: the key he meant was the
service_role key from 08-22, and **it had already done its job** — the 7,793 SR
Legacy whole foods went in that day. The actual gap was *branded* food.
"Quest protein bar" and "starbucks" both returned zero.

- **Sized it before loading anything.** Full USDA Branded is 1,981,655 products
  (440MB zipped, ~3GB of CSV). Measured against this schema that projected well
  past the free tier's 500MB, so Danny picked "curated subset, stay free" over
  a $25/mo Pro upgrade or a live-API-lookup architecture.
- **Then measured instead of trusting the projection, which changed the
  answer.** A 20k sample load came out at **358 bytes/row**, not the ~1,200 I'd
  estimated — branded names average 40 chars against SR Legacy's long
  descriptive ones, and the trigram index scales with name length. That put the
  *entire* deduplicated catalog inside the free tier, so there was no need to
  cap anything. Loaded all of it: **399,293 branded + 7,793 whole = 407,086
  foods, 165MB, 33% of the free tier, 335MB headroom.** Final size landed within
  1% of the projection from the sample.
- **What got dropped, and why.** From 1.98M down to 399k: US-only and not
  discontinued; all four macros present; calories physically possible
  (0–900/100g); deduped on (brand, name) keeping the most recent; deduped on
  barcode, because `foods.barcode` is UNIQUE and USDA records the same physical
  product repeatedly under different descriptions (this alone halved 796k→399k).
  Also dropped rows where all four macros are zero — that costs us genuinely
  zero-calorie condiments, a real loss, but USDA also records bottled Coca-Cola
  as 0 cal, and **a wrong zero is worse than a missing row**: a gap makes you
  search again, a false zero silently under-counts the day.
- **Two new scripts**, both stdlib, both idempotent:
  `scripts/stage_branded.py` streams the three CSVs straight out of the zip into
  a local SQLite file (never extracting 3GB), and `scripts/seed_foods_branded.py`
  picks the set with SQL and bulk-loads it. Separate `source='usda_branded'`
  means the two seeders can't clobber each other — each only clears its own
  source. Re-running the selection is seconds instead of an hour.
- **Loading the data exposed that search was about to get much worse, and
  fixing it was most of the work.** Three real bugs, each found by testing
  actual queries rather than assuming:
  1. `order by name limit 20` over 407k rows returns whichever brand sorts
     first, not the food you asked for. Moved ranking into a `search_foods`
     database function: exact name, then prefix, then whole foods ahead of
     packaged, then shortest name.
  2. `ilike '%whole phrase%'` needs the words adjacent, so "quest protein bar"
     matched **nothing** while "QUEST BAR / PROTEIN BAR" sat right there. Now
     every word must appear, in any order, with the first word kept as a plain
     ilike so the planner still drives the GIN index off it.
  3. The real one: SR Legacy bakes the brand into the name
     ("Yogurt, Greek, plain, CHOBANI") but branded data does **not** — a Quest
     bar is name "PROTEIN BAR, COOKIES & CREAM", brand "QUEST BAR". Name-only
     search could never find it. Added a stored generated column
     `search_text = name || ' ' || brand` with its own trigram index, replacing
     the name-only index rather than adding to it (net ~+28MB).
  I nearly mis-diagnosed #3 as "Quest isn't in the dataset" — a `limit 6`
  without an `order by` showed me "Buck Quest" and "CHEF'S REQUESTED" and I
  took it as absence. It wasn't; ~230 Quest products were loaded the whole time.
  **Don't read an unordered LIMIT as evidence of absence.**
- **Verified**: every previously-failing query now returns the right thing —
  "quest protein bar" → Quest bars, "great value peanut butter" → Great Value
  peanut butter, "starbucks latte" → Starbucks lattes, "chicken breast" →
  chicken breast. Ranked search runs 10.7ms typical; worst case is a broad
  single word like "chicken" (~10k matches, all sorted) at 147ms, which is fine
  behind the client's 300ms debounce but is the thing to optimise if search ever
  feels slow. RLS holds: `authenticated` can call `search_foods`, `anon` gets
  "permission denied for function". Security advisor clean.
- Also fixed the UTF-16 `.env.local` crash that QUESTIONS.md had queued — both
  seeders now sniff the BOM instead of dying with a `UnicodeDecodeError` that
  looks exactly like a missing key.
- **Not verified**: the client's `supabase.rpc('search_foods', ...)` call itself,
  same session blocker as the earlier entry. The function is proven from SQL;
  the round trip through PostgREST is not.
- Deliberately **not** changed: values stay per-100g with `serving_label
  "100 g"`, matching the SR Legacy convention. Real per-serving figures ("1 bar
  (60g)") are staged in the SQLite file and would be more useful, but switching
  has to happen for *both* sources at once — mixing per-serving and per-100g
  rows behind one column would show wrong numbers, which is the one thing a
  calorie tracker cannot do. Queued as a follow-up.

**Next run:** unchanged from below — the redirect URLs are still the top
blocker, and now they also gate seeing this search working in the actual app.
Phase 3 remains the next unblocked build work.

---

## 2026-08-23 — Water tracking; Phase 2's task list is done; a real auth blocker found

First interactive session in a while, so the thing the last two runs kept
deferring — actually looking at the UI — finally happened, and a blocker that
had only been a guess got confirmed as real.

- **The magic-link redirect allowlist is genuinely broken, and it's the reason
  the phone test will fail.** Probed the Supabase auth config directly by asking
  `admin/generate_link` for five different `redirect_to` values and seeing which
  came back intact. Only `http://localhost:3000` — the untouched default Site
  URL — survives. `http://localhost:8081/auth-callback` (what
  `Linking.createURL()` produces on web), `snacktrack://auth-callback` (the
  native scheme from `app.json`), and the `exp://…` form Expo Go uses were all
  **silently replaced** with `localhost:3000`. Supabase doesn't error on an
  unlisted redirect, it just swaps it, which is exactly why this went unnoticed
  while sign-in was called "verified end to end". Queued in QUESTIONS.md with
  the precise URLs to paste — it's a dashboard setting, not something the MCP
  or the service_role key can reach.
- **Water tracking built, closing the last open Phase 2 task.** Built to
  Danny's 2026-08-22 answer exactly: hydration, not calories.
  - Migration `add_water_log`: `water_log` (user_id, logged_on, ounces,
    `check (ounces > 0)`), a `(user_id, logged_on desc)` index, RLS matching
    `entries`, plus `profiles.target_water_oz numeric default 64`.
  - `lib/water.ts` — fetch/add/delete/sum plus `updateWaterTarget`. `user_id` is
    stamped inside `addWater()` from `getUser()` rather than trusted from the
    call site, the same trap `addEntry()` hit back on 08-21.
  - `components/water-card.tsx` — blue so it reads as its own thing beside the
    macro card. One big `+ 8 oz` button, a `custom` sheet for an arbitrary
    amount *and* the editable daily goal (Phase 3 has no settings screen yet, so
    the goal lives here for now), and `undo` when there's something to undo.
  - Wired into `TodayScreen` between the macro card and the meal sections.
    Adds are optimistic like `handleDelete`. `handleUndoWater` deliberately
    no-ops on a still-pending row: deleting by a `pending-` id would 404 and
    roll back a tap that actually did save.
- **RLS verified before building on it, not after.** Ran the real insert/select
  shapes inside a rolled-back transaction with impersonated JWTs: the owner saw
  their 2 rows / 20 oz, a second user querying explicitly by the owner's
  `user_id` got 0, `anon` got 0, and an attempt to insert a row owned by someone
  else was rejected by the `with check` clause. Confirmed 0 rows left behind
  afterward. Security advisor after the migration: clean, only the pre-existing
  `auth_leaked_password_protection` warning, which doesn't apply to a
  passwordless app.
- **The UI was actually looked at this time** — partly. `TodayScreen` needs a
  session and minting one was blocked by the harness (reasonably — the script
  handled auth tokens), and with the redirect allowlist broken there was no
  clean way in. So `WaterCard` was rendered on a temporary `_dev-water` route
  with local state and driven for real: `+ 8 oz` moved 24 → 32 with the copy
  following, the fill bar sat at 50% and clamped to 100% past goal instead of
  overflowing, a custom 20 oz add landed, changing the goal to 100 recomputed
  "8 oz to go", and the bar **stayed blue past the goal** with "Goal reached —
  nice." — no red, no scold, per PRODUCT.md. Route deleted afterward; it is not
  in the commit.
- **A scare that turned out to be the harness, not the app**: the sheet appeared
  not to close — Close, Add and Save all left it on screen. The React tree said
  otherwise (`sheetOpen=false`, `visible=false` all the way down), and
  `document.hidden` was `true` with the slide-out animation stuck at
  `currentTime: 0`. The Browser pane isn't displayed in this session, so the page
  composites no frames, so the CSS animation never ends, so React Native Web's
  `Modal` never reaches the `animationend` that unmounts it. Not a bug. Worth
  remembering before chasing the next one: **a hidden pane can't finish an
  animation, so anything that unmounts on animation end will look stuck.**
- Still **not** eyeballed by anyone: the tab bar, the Week screen, and the day
  view with real entries in it. Those need a session, which needs the redirect
  fix.
- `tsc --noEmit` clean; `expo export --platform web` bundles clean (1.5MB).

**Next run:** if Danny's added the redirect URLs, sign in normally and finally
look at Today + Week with real data — that's the last unverified thing in
Phase 2, and Phase 1's "done when" depends on the same fix. If the phone test
passed too, both phases close. Otherwise Phase 3 is the next unblocked work and
needs nothing from him: Mifflin-St Jeor + activity math, the onboarding screens,
`target_history` writes, and the safety floor. Note the goal-based nutrient
phase (sugar + fiber) sitting in QUESTIONS.md — it is **not** part of Phase 3
and shouldn't be folded into it.

---

## 2026-08-22 — Phase 2: tab navigation, Week view, a first take on streaks

Both QUESTIONS.md items are still unanswered — checked `.env.local` directly
(service_role key still blank) and the OPEN section's "Danny:" lines directly
(both still empty), not just skimmed the file. Nothing new is blocked; kept
building Phase 2's next unblocked item.

- **Real screen navigation, finally**: added `app/(tabs)/_layout.tsx` using
  expo-router's standard `Tabs` (not the `unstable-native-tabs` API — checked
  the versioned SDK 57 docs first per `mobile/AGENTS.md`, and the stable,
  cross-platform `Tabs` from `expo-router` itself is the better fit for an app
  that also needs to bundle for web). Today and Week are now separate routes;
  `/` redirects signed-in users into `/(tabs)/today` via `<Redirect>` instead
  of switching components in place, so the URL/back-stack actually reflects
  what's on screen.
- **Week view built and wired to real data**: `WeekScreen`
  (`components/week-screen.tsx`) ports the prototype's bar-chart-with-goal-line
  and week stats (avg cal/day, avg protein, week total, days within 10% of
  goal) from `../calorie-tracker/index.html`'s `renderWeek()` — same math,
  same thresholds. Tapping a bar shows that day's entries below (reused
  `EntryRow`, made its `onDelete` prop optional rather than forking a
  read-only copy).
- **Streaks: no prototype precedent, so this is a first design, not a port**.
  Unlike drinks (queued as a real product question below), a logging streak
  didn't seem worth blocking on Danny for — there's no calorie-math ambiguity,
  just "count consecutive logged days." Implemented as: walk backwards from
  today over a 30-day fetch window, don't break the streak just because today
  isn't over yet (a day with zero entries only breaks it if it's *not* the
  most recent day). Flagging the definition here in case Danny wants
  something different (e.g. counting only *on-target* days, not just *any*
  logging).
- **New query added and proved against the live database, not just read**:
  `fetchEntriesRange()` in `lib/entries.ts` (date-range `gte`/`lte` on
  `eaten_on`, ordered for day-bucketing) — ran the exact query/group-by shape
  through the Supabase MCP against Danny's real test user
  (`8c5c12bc-2c3a-4d2a-9499-6002c018d8d1`) inside a rolled-back transaction:
  inserted five dated test rows spanning the 30-day window, grouped sums came
  back bucketed on the right days (e.g. two same-day entries summed to one
  row), and a second impersonated user got zero rows for the identical query.
  No test rows were left behind (transaction rolled back, not deleted after
  the fact).
- **Verified the same way as last run, for the same reason**: this is another
  unattended scheduled-task session, so `expo start` can't be launched here —
  confirmed by trying `preview_start` against the existing
  `snack-track-mobile` launch config, which the harness correctly refused.
  Instead: `tsc --noEmit` clean, and `expo export --platform web` bundled
  clean (853 modules — up from before since `Tabs` pulls in
  `@react-navigation/bottom-tabs`, no errors). The new tab bar, the bar
  chart's visual layout, and tapping between days are **not** eyeballed —
  someone should open this on a phone or `npx expo start --web` before
  trusting the Week screen's look, same caveat as last time.
- Did not touch `foods` seeding or the drinks design question — both still
  sit on Danny, unchanged from last run.

**Next run:** check `.env.local` and QUESTIONS.md directly again before
assuming still blocked. If the service_role key landed, run
`scripts/seed_foods_usda.py`. If the phone test or drinks answer landed, act
on it. Otherwise: **open the app for real** (`npx expo start --web` from
`mobile/`, interactive session only) and actually look at the new tab bar and
Week screen before building further on top of it — this is the second run in
a row shipping UI that's only been proven at the query/type level, not by
eye. If that checks out, drinks is still the only clearly-scoped remaining
Phase 2 item once Danny answers it; short of that, look for smaller
Phase 2/3 prep (e.g. starting the Mifflin-St Jeor math for Phase 3, which
doesn't depend on any open question).

---

## 2026-08-21 — Phase 2: day view, entries, food search — all real, none of it live-tested

Both Phase 1 questions are still unanswered (checked `.env.local` directly for
the service_role key, not just QUESTIONS.md — still blank). Nothing new is
blocked on Danny; kept building Phase 2 work that doesn't need him.

- **Day view, add/delete entries, food search — the core of Phase 2 — built
  and wired to the real database**: `lib/meals.ts` (meal slots, colors ported
  from the prototype's palette, time-of-day guess), `lib/entries.ts` and
  `lib/foods.ts` (typed CRUD/search against `entries` and `foods`),
  `MacroBar`, `EntryRow`, `AddEntryModal` components, and `TodayScreen`
  rewritten to group real entries by meal, sum live totals against the
  profile's targets, and open a search-or-manual-entry modal per meal.
- **A real bug caught before it shipped, not after**: the first draft of
  `addEntry()` never set `user_id`, which would have failed outright —
  `entries.user_id` is `not null` and RLS requires `auth.uid() = user_id`.
  Fixed by stamping it from `supabase.auth.getUser()` inside `addEntry()`
  rather than trusting call sites to pass it.
- **No red states, per PRODUCT.md**: the calorie bar shades coral only past
  ~105% of target, same threshold and color as the prototype's bottle fill —
  informational, not a warning. The "X over" label is plain text, no scold
  copy anywhere in the new screens.
- **How this was verified, given the constraint below**: `tsc --noEmit` clean,
  `expo export --platform web` bundles clean (1.5MB single-file, no errors).
  More importantly, ran the *exact* insert/select/delete query shapes from
  `entries.ts` and the food search's `ilike` query from `foods.ts` directly
  against the live Supabase project via the MCP, impersonating Danny's real
  test user (`8c5c12bc-2c3a-4d2a-9499-6002c018d8d1`) with `set local
  request.jwt.claims`: insert succeeded and round-tripped through a
  `select ... where eaten_on = current_date` exactly matching `fetchEntries()`,
  a second (fake) user's `request.jwt.claims` saw zero rows for it, delete
  removed it cleanly, and `foods` search for "chicken" returned real USDA
  rows. Confirmed no test rows were left behind afterward. This is a real
  proof of the query/RLS shape, not a guess — but it is **not** the same as
  tapping through the actual app.
- **Could not open the app itself this run**: this was an unattended
  scheduled-task session, and dev servers can't be launched without someone
  present to approve the command — so no live Metro/Expo Go verification of
  the new screens, no screenshot. Everything above is real, but the UI itself
  is unverified by eye. Flagging this plainly rather than claiming a look I
  didn't get. Whoever runs this interactively next should open it and check
  the day view renders sanely before trusting it fully.
- **Found and did NOT fix a real environment problem**: `expo export
  --platform ios` and `--platform android` both failed at the Hermes
  bytecode step with `spawn UNKNOWN`. Traced it to a Windows Application
  Control policy blocking `node_modules/hermes-compiler/hermesc/win64-bin/
  hermesc.exe` outright (confirmed via PowerShell: "An Application Control
  policy has blocked this file") — not a code bug, not something in scope to
  route around. Doesn't block Phase 1/2 work: local Expo Go testing goes
  through Metro's dev bundle, not this production Hermes step, and Phase 8's
  eventual store builds will most likely run through EAS Build (cloud) rather
  than this machine. Worth knowing about before anyone tries a local
  `--platform ios/android` export or a local EAS build on this machine.
- **Accidentally triggered `expo lint`'s auto-install** (it silently added
  eslint + eslint-config-expo to `package.json`/`package-lock.json` and wrote
  an `eslint.config.js`, then failed anyway with "Cannot find module
  'eslint'"). Reverted the package.json/lock changes and deleted the config
  file rather than leave a half-working, unrequested lint setup in the repo.
- Did **not** start Week view/streaks or Drinks tracking. Week view has a
  prototype reference to port from (`../calorie-tracker/index.html`'s
  bottle-chart week logic) but needed real screen navigation, which the app
  doesn't have yet (only a single `/` route) — bigger than fitting in cleanly
  alongside today's work. Drinks has **no schema and no prototype precedent
  at all** — genuinely undesigned. Queued the design question in
  QUESTIONS.md rather than guess at whether water/coffee count toward
  calories.

**Next run:** if either QUESTIONS.md item is answered, act on it first
(service_role key → run `scripts/seed_foods_usda.py`; phone test result →
either fix the redirect issue reported or check Phase 1's box for real and
update the roadmap). Either way, **open the app for real this time** —
`npx expo start --web` (interactive session only — blocked in unattended
runs, see above) — and eyeball the new day view before building on top of it
further. Then either add tab/stack navigation and build Week view from the
prototype's logic, or get an answer on the drinks question and design that
table. `foods` search only has 800 rows to search against until the seed
finishes, so don't be alarmed if some obvious foods are missing yet.

---

## 2026-08-19 (night) — Phase 1: real app, real sign-in, real RLS proof

The Expo app exists now and email sign-in genuinely works end to end.

- **Scaffolded `mobile/`**: Expo SDK 57, TypeScript, expo-router, stripped down
  from the tabs template to a single auth-gated screen (sign in → today view).
  Stray template screens/components (`explore.tsx`, `app-tabs.*`, hint cards,
  etc.) removed rather than left dead.
- **Supabase wired up**: `@supabase/supabase-js` + AsyncStorage session
  persistence, config from `mobile/.env.local` (gitignored, `EXPO_PUBLIC_*`
  vars) copied from the root `.env.local`'s public values.
- **Email sign-in built and proved working for real**, not just "code looks
  right": clicked send in the running app, pulled the actual Supabase auth
  email out of Danny's Gmail, decoded the confirmation link, followed it
  through to a live session, and watched the app land on a Today screen
  showing his real profile targets (2200 cal / 165P / 220C / 70F) pulled live
  from Postgres through RLS. Also verified sign-out and that a reload keeps
  the session (AsyncStorage persistence working).
- **Two real bugs found and fixed along the way, both while testing, not left
  for Danny to hit**:
  1. `app.json`'s `web.output: "static"` tried to server-render the Supabase
     client during `expo export`, which touches `window` and crashed under
     Node. Switched to `"single"` (pure client SPA) — this app doesn't need
     static prerendering.
  2. The magic-link redirect landed on expo-router's "Unmatched Route" screen
     instead of the app, because there was no `/auth-callback` route and
     `Linking.getInitialURL()` didn't reliably surface the URL fragment in the
     web SPA. Added an explicit `auth-callback.tsx` route (redirects to `/`
     once the session lands) and read `window.location.hash` directly on web
     instead of trusting Linking's wrapper there.
- **Row level security verified rigorously**: rather than only the UI-level
  "sign in as user B" check, exercised the deployed policies directly via SQL
  with impersonated JWTs for a second user ID and for `anon` — zero rows
  returned from `entries`/`profiles` in every case, including an explicit
  query for the first user's `user_id`. Full method in `docs/supabase.md`.
- **Bundled clean for all three targets**: `expo export` succeeded for web,
  iOS, and Android with no errors (1167–1296 modules each). Ran `tsc --noEmit`
  clean too.
- **Light brand pass**: a `PRODUCT.md` landed mid-session (Danny working in
  parallel — see note below) with the app's actual visual identity. Swapped
  the generic Expo-template blue for the real palette (cream background, paper
  cards, green primary action) in `theme.ts` and the two screens. Did **not**
  attempt the full hand-drawn look (wobble borders, offset shadows, the
  cursive display font) — `PRODUCT.md` itself says that's deferred, real time,
  budget separately.
- **Noticed mid-session**: a commit (`c4f3a3a`, "Add PRODUCT.md...") landed on
  `build` and swept up my in-progress `mobile/` scaffold along with it — Danny
  was evidently working in this repo concurrently. No conflict, just flagging
  it so it's not a surprise reading history later.
- What's **not** verified: actually opening the app on a physical phone via
  Expo Go. I have no device here. Queued for Danny in QUESTIONS.md with exact
  steps. Everything short of that final tap is proven working.
- Found the default Supabase mailer is rate-limited to a couple emails/hour —
  hit it while testing. Not a blocker now, but flagged in `docs/supabase.md`
  as a pre-beta requirement (custom SMTP).

With Phase 1 genuinely done except the phone tap, and that being squarely
Danny's to do, moved to Phase 2 prep that doesn't need him:

- **Started seeding `public.foods`** from USDA FoodData Central's SR Legacy
  dataset (public domain, ~7,800 standard foods — the well-curated whole-foods
  set, not the 2GB+ user-submitted Branded Foods dump). Downloaded it, wrote
  the food.csv/food_nutrient.csv parsing (join on fdc_id, pull energy/protein/
  fat/carbs by nutrient ID, values are per-100g by USDA convention), and
  loaded 800 rows by hand through the Supabase MCP as a correctness check —
  verified the count and spot-checked values.
- **Hit a real constraint, and built the actual fix instead of finishing the
  same way**: `foods` is deliberately insert-blocked for every client role
  (RLS — see `docs/supabase.md`), so loading it needs the service_role key,
  which isn't in `.env.local` yet. Hand-relaying the remaining ~7,000 rows
  through tool calls would have worked but is a bad way to move bulk data —
  wrote `scripts/seed_foods_usda.py` instead: pure-stdlib Python, downloads
  the dataset itself, parses it the same way, and bulk-loads via the REST API
  with the service_role key once it's available. Idempotent (clears
  `source='usda'` rows before reloading, so re-running for a future USDA
  release, or after the manual 800, can't create duplicates). Dry-ran the
  parsing half against the cached dataset — 7,793 rows, matches the manual
  count exactly, values check out.
- Queued the service_role key in QUESTIONS.md with exact steps. This is the
  right long-term tool for any future bulk load too (Branded Foods later,
  when that's wanted, is 2GB+ — hand-relaying that really isn't an option).

**Next run:** if Danny's pasted the service_role key into QUESTIONS.md, move
it to `.env.local`, run `scripts/seed_foods_usda.py` to finish the food seed,
and check the phone-test answer while there. If the phone test passed, move
Phase 1's checkbox and start Phase 2 proper (day view, add/delete entries,
food search UI against the now-real `foods` table). If neither is answered,
keep finding Phase 2 prep that doesn't need Danny.

---

## 2026-08-19 (evening) — Phase 1 unblocked

Both blockers cleared. Nothing is waiting on Danny now.

- **GitHub connected:** https://github.com/dsheeha6/snack-track (private). `main`
  and `build` both pushed. Git Credential Manager already held his login, so
  pushes need no prompt — the daily run can push unattended. Verified only
  `.env.example` is tracked; the Supabase keys stayed out of the repo.
- **Node v24.19.0 / npm 11.17.0 installed**, verified by running both binaries.
- Noted a PATH gotcha: any process started before the install can't see `node`.
  Fall back to the absolute paths under `C:\Program Files\nodejs`.
- Fixed two of my own mistakes from earlier in the session: `QUESTIONS.md` had
  been written in the wrong encoding (mangled em dashes) and a Windows path had
  its backslash-n read as a newline. Both files rewritten cleanly.
- Found that two earlier build-log entries never actually saved. The markdown
  files use CRLF line endings, so Python string replacements anchored on `\n\n`
  matched nothing and silently wrote the file back unchanged. **Use the Edit and
  Write tools for these files, not line-anchored Python replacements.**

**Next run:** start Phase 1 properly — create the Expo project in the repo, wire
up the Supabase client from `.env.local`, and get email sign-in working end to
end. Then verify row level security by signing in as a second test user and
confirming they cannot see the first user's rows. If Expo scaffolding eats the
session, stop once the app runs on device and leave auth for the next run.

---

## 2026-08-19 (afternoon) — Supabase backend live, phases defined

Phase 0 done. There's a real database now.

- Created Supabase project `snack-track` (ref `grltvenoqmzhgkfasvlb`, us-east-1,
  free tier, $0/month).
- Applied the full schema: profiles, target_history, entries, foods,
  personal_foods, weights, suggestion_feedback, subscriptions, ai_usage.
- Row level security enabled on all nine tables with per-user policies. `foods` is
  read-only to signed-in users; `subscriptions` and `ai_usage` are read-only to
  their owner and written only by the server.
- Signup trigger creates a profile and a subscription row automatically.
- Ran the Supabase security advisor. It flagged pg_trgm sitting in the public
  schema and both trigger functions being callable over the REST API. Fixed both —
  moved the extension to `extensions`, revoked EXECUTE from anon and
  authenticated. Advisor now returns clean.
- `db/schema.sql` and `docs/supabase.md` committed. Keys in `.env.local`, which is
  gitignored — confirmed nothing secret is in the commit.
- Rewrote ROADMAP.md as eight phases, each with a goal and a "done when" line, so
  it's obvious what's being worked on at any moment.

---

## 2026-08-19 (morning) — repo set up

Created the project, the roadmap, and this log. No code yet.

- Repo initialised, `build` branch created. Daily work commits there; `main` stays
  clean until Danny merges.
- Roadmap seeded from the Build Facts plan.
- Opening questions queued in QUESTIONS.md — Node, GitHub, Apple.
- The prototype in `../calorie-tracker` put under version control too, so the
  daily agent can't break it without a way back.
