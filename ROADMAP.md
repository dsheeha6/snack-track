# SNACK TRACK — roadmap

One phase at a time, in order. Each phase has a goal, a short task list, and a
**done when** line. Nothing moves to the next phase until the current one's
"done when" is genuinely true and verified by running it.

**CURRENT PHASE: 5 — Suggestions, built and waiting on a phone check**
(updated 2026-12-15). Phases 0-4 are built. On 2026-12-13 the You tab, weigh-ins,
editing logged foods, suggestions, food preferences and follow-up questions all
landed, checked in the browser only. **Next: Danny tries them on his phone**,
signed in to his real account, then Phase 5b (user-contributed foods) or Phase 6
(paywall). The app itself has run on his iPhone through Expo Go since 2026-09-14.

**Build order, Danny's call 2026-08-24: features first, auth last.** Phases 3-5
(onboarding/targets, AI logging, suggestions) come before Google sign-in, Apple,
and the Supabase redirect allowlist — those three move together, late. The $99
Apple membership is active (2026-12-16) and the app is set up for TestFlight.
Danny is holding the first TestFlight build until onboarding, the paywall and
analytics are further along; Expo Go covers testing on the iPhone until then.

Both sign-in bugs are closed (resend throttle fixed 2026-08-23; the
session-restore one closed by Danny 2026-08-24, with two defensive fixes already
in). Phase 2's last "done when" closed 2026-11-01, when Danny retired the prototype.

**Read `PRODUCT.md` before any decision about features, copy, or design.** The app
is simple, easy, and doesn't judge anyone. That's the differentiator, not a slogan —
it decides what gets built and what gets refused.

**Danny's direction 2026-09-17, and it outranks the phase order below when the
two conflict:** the way you log food is settled and he likes it — type what you
ate, it lands. The investment from here is **accuracy on vague, casual and
restaurant descriptions**, not a new input method. Photo logging is explicitly
not the priority. The full statement, with the eleven-item Marcel dinner that
is the working benchmark, is in `PRODUCT.md` → Easy → "The bet". **First win landed 2026-09-20:** the
20-meal hard set exists, it showed both models undercounting restaurant
portions on every meal they missed, and the prompt fix for that is shipped —
**18.09% → 14.90%** mean calorie error on hard meals (p=0.025), no regression
on the everyday 50. Details below, under **Accuracy work**.

**Danny's direction 2026-09-20, and it sets the order of everything below:**
he is starting to see visual work, features and bugs worth doing, but
**the backend, the database and the core parse function get solid first.**
The tiered plan and what's done against it is under **Backend first** below.

**Marketing is tracked in `marketing/MARKETING.md`, not here.** This file is what
gets built; that one is what gets said. Danny's plan as of 2026-09-17: 90-day
eating/fitness challenges with his own daily meal tracking as the long-term
content, heavy organic and word of mouth, **paid ads only after consistent
monthly profit**. The daily-tracking content can start now — it's the same
activity as Phase 2's outstanding "done when". Telling people to *download* it
waits on Phase 8, and converting them waits on Phase 6.

Plan behind all of this: https://claude.ai/code/artifact/098c2efa-faa4-4f9c-a5e4-d4783dc9b4c9
Prototype: retired 2026-11-01 (Danny's call). Style reference, eval baseline and
suggestion scoring are archived in `reference/prototype/`.

---

## Phase 0 — Groundwork ✅ done 2026-08-19

**Goal:** somewhere to build, and a database to build against.

- [x] Repo, `build` branch, roadmap / build log / questions files
- [x] Prototype put under version control
- [x] Supabase project created (`snack-track`, free tier)
- [x] Full schema applied with row level security on every table
- [x] Security advisor clean
- [x] `db/schema.sql` and `docs/supabase.md` in git, keys in gitignored `.env.local`

---

## Phase 1 — Foundation

**Goal:** a real app that opens on Danny's phone and signs him in.

- [x] Node.js installed (v24.19.0, npm 11.17.0)
- [x] GitHub repo connected and both branches pushed
- [x] Expo project created (`mobile/`, SDK 57, expo-router). Bundles clean for
      web, iOS, and Android, and **runs on the Android emulator** — Danny had it
      up 2026-08-24. A physical iPhone waits on the $99 Apple membership,
      declined for now.
- [x] Supabase client wired up, reading config from env (`mobile/.env.local`,
      gitignored, `EXPO_PUBLIC_*`)
- [x] Email sign-in working end to end — verified for real: requested a magic
      link, read it out of Gmail, followed it, landed signed in on the Today
      screen. Only the physical-device leg (tap the link on an iPhone) is unverified.
- [x] Sign-in reworked for speed (2026-08-23, Danny's ask): a 6-digit **email
      code** typed in the app is now the default, which never leaves the app and
      so needs no redirect at all; **email+password** is there for people who
      expect it; and a **biometric lock** (Face ID / fingerprint) re-opens an
      existing session. Google and Apple are scoped in QUESTIONS.md.
- [x] Email delivery working for real (2026-08-23): Danny added `{{ .Token }}`
      to the Magic Link template and configured Gmail SMTP (no domain needed).
      Proved end to end — code requested in the app, delivered, read back,
      signed in. Note the OTP here is **8 digits**, not Supabase's default 6.
- [x] The 60s resend throttle no longer surfaces as a raw error (2026-08-23):
      both the send and resend buttons disable with a live countdown, and a
      429 that gets through anyway is phrased plainly. Traced through the
      code but not eyeballed — no dev server in this unattended run.
- [x] **Both sign-in bugs closed.** The resend throttle was fixed 2026-08-23.
      The session-restore one Danny closed 2026-08-24 ("no longer an issue")
      without a root cause — acceptable because the two defensive fixes that
      landed anyway (`signOut()` uses global scope; the sign-in screen rejects
      any session arriving while it believes it's signed out) were built to make
      it structurally impossible either way. Reopen it if it ever recurs.
- [ ] Biometric lock still unverified — `expo-local-authentication` reports no
      hardware on web, so the lock screen has never rendered. Now testable on
      the emulator if a fingerprint is enrolled (Extended controls → Fingerprint).
- [x] Row level security verified: exercised the deployed policies directly
      with impersonated JWTs for two different user IDs — a second user gets
      zero rows from `entries` and `profiles`, even when explicitly querying by
      the first user's ID. Anon gets zero rows too.

**Done when:** Danny opens the app on his phone, signs in, and lands on an empty
day view backed by the real database.
*(Met 2026-08-24. Signing in and landing on the real day view was proven on web
2026-08-23 with an emailed code, and the app now runs on the Android emulator.
A physical iPhone waits on the Apple membership, deferred by choice.)*

---

## Phase 2 — Core tracker

**Goal:** everything the prototype does, but multi-user and on a phone.

- [x] Day view: calories, macro bars, meals — grouped by breakfast/lunch/
      dinner/snacks with meal-colored dots matching the prototype's palette.
      No red/scold state on the calorie bar, per PRODUCT.md — over-target
      shows coral only as information, same as the prototype's bottle fill.
- [x] Add and delete entries — modal with a food search box and a manual
      cal/P/C/F form, meal picker defaulting to the time-of-day guess. Delete
      is optimistic (removes from the list immediately, rolls back on error).
- [x] Food search against the `foods` table — debounced query using the
      trigram index. Driven by hand in the running app 2026-08-23 across all
      407,086 rows: "starbucks", "quest bar", "oreo", "chobani" and "chicken
      breast" all return sensible branded matches ("starbucks" returned zero
      before the branded load). Result rows show the brand — without it a Quest
      bar displays as just "APPLE PIE".
- [x] Seed `foods` from USDA FoodData Central — two sources, two seeders,
      each idempotent on its own `source` value so they never clobber each
      other:
      - `source='usda'` — 7,793 SR Legacy whole foods, loaded 2026-08-22 by
        `scripts/seed_foods_usda.py`.
      - `source='usda_branded'` — ~399k packaged products, loaded 2026-08-23 by
        `scripts/stage_branded.py` + `scripts/seed_foods_branded.py`. The full
        2.0M-product dataset doesn't fit the free tier; this is every
        *distinct* product after deduping on (brand, name) and on barcode,
        with implausible and all-zero rows dropped. Danny's call was to stay
        on the free tier.
- [x] Week view and streaks — bottom tabs (Today/Week), 7-day bar chart with
      goal line ported from the prototype, tap a day to see its entries, plus
      a simple "days logged in a row" streak (no prototype precedent for
      streaks specifically, so this is a first design — see BUILD_LOG)
- [x] **Log to a different day (2026-09-25, Danny's ask: forgot Thursday, it's
      Friday).** `‹ Yesterday ›` stepper under the Today title and inside the
      Add food sheet; the sheet's day is the day the food is saved to, and the
      screen follows it there afterwards. Can't step past today. Water follows
      the day being viewed. Typechecked and bundled; not yet tried on a phone.
      Not built: a calendar jump for going back many days (tap the label to
      return to today) — add it if one-day steps prove too slow.
- [ ] Sign-in code step: the keyboard covered the button (the iOS number pad has
      no Return key). Sign-in screen now scrolls and lifts above the keyboard
      (2026-09-25) — **needs eyes on a real phone**; typechecked only.
- [x] **Water write bug fixed 2026-09-13** (Danny: "the water doesnt work
      well"). The goal wouldn't save and the count reset — one cause, and not a
      water bug: every write in the app called `supabase.auth.getUser()` first,
      which is a *network* round trip, so a stalled auth request meant the write
      never happened, nothing threw, and the optimistic UI showed water that was
      never saved. Now `requireUserId()` off the cached session. Details and the
      reproduction in BUILD_LOG.
- [x] Drinks — answered by Danny 2026-08-22 and built to that answer. Water is
      a *hydration* feature, not a calorie one: its own `water_log` table and a
      blue ounces widget on the day view, one tap = 8 oz, editable daily goal
      (default 64 oz). It never touches calorie/macro totals and never appears
      as a row in a meal section. Calorie-bearing drinks, alcohol included, go
      through the normal food flow with no special casing.

**Done when:** Danny can stop using the localhost prototype for a full day without
missing anything.
*(Met 2026-11-01: Danny retired the prototype and logs in the real app.)*

---

## Phase 3 — Onboarding and targets ✅ done 2026-08-24

**Goal:** a stranger can install it and get correct targets without help.

- [x] The onboarding screens — **eight**, not the plan's seven: name,
      sex/date of birth, height/weight, movement, training, goal, the numbers,
      and an optional first log. `mobile/src/components/onboarding/`, routed at
      `/onboarding`, gated on `profiles.onboarded_at` in both `index.tsx` and
      the root layout so a deep link can't skip it.
- [x] The optional food-preferences screen: diet, things to leave out, and
      dislikes. Built with Phase 5's suggestions, 2026-12-13.
- [x] Mifflin-St Jeor + activity math, with the arithmetic shown to the user —
      `mobile/src/lib/targets.ts` (built 2026-08-24), now rendered line by line
      on the review screen: BMR → × activity multiplier → TDEE → goal
      adjustment → calories, then each macro's rule. Verified in the running
      app for Danny's own stats: 1,813 → ×1.725 → 3,128 → −250 → **2,878 cal,
      180P / 360C / 80F**.
- [x] Editable targets, written to `target_history` — "Set my own numbers
      instead" on the review screen, and every finish writes a `target_history`
      row whose `reason` records whether the numbers were calculated or
      adjusted by hand. Today's weight goes to `weights` in the same save.
- [x] The safety floor, **both halves**. Under ~1,200 cal warns plainly and
      still lets you continue — and it re-checks the hand-edited number, not
      just the calculated one. The goal-weight half is now built too: a
      `goal_weight_lb` column was added to `profiles` (migration
      `add_goal_weight_to_profiles`), the question is only asked for cut/bulk
      goals, it's skippable, and a goal below BMI 18.5 is refused with the
      actual pound figure for that height rather than a scold.

**Done when:** a fresh account reaches a personalised target screen and the numbers
match the plan's worked example for Danny's own stats.
*(Met 2026-08-24, with the same caveat recorded when the math was built: BMR,
protein and fat reproduce his real numbers exactly, and calories land at 2,878
against the 2,900 on record — 0.8% — because that 2,900 was never derived from
a documented activity/goal formula there was anything to reverse-engineer.)*

---

## Finishing the screens ✅ built 2026-12-13, phone check pending

- [x] You tab: weigh-ins with a trend, targets, body stats, every setting
- [x] Edit a logged food (amount, numbers, name, meal)
- [x] Past days keep the target they had
- [x] Delete account (App Review requires it)
- [ ] Try all of it on the phone: keyboard over the sheets, Face ID switch, tab bar

## Phase 4 — AI logging

**Goal:** the feature the whole product exists for.

- [x] `evals/meals.jsonl` — 50 meal sentences with hand-checked calorie/
      protein/carb/fat ground truth, tagged by what they test (simple,
      ambiguous quantity, typo, restaurant/not-in-table, etc).
- [x] `evals/run.py` — accuracy harness; **baseline established from the
      prototype's `parse.py`** before any Claude call: 19.8% mean calorie
      error, 56% of meals within 15%, 12/50 meals with an unresolved item.
      Full numbers and what a Claude pipeline needs to beat in BUILD_LOG.
- [x] Edge function holding the Anthropic key, never called from the client —
      `supabase/functions/parse-meal/index.ts`, built 2026-09-13 on
      **`claude-haiku-4-5`** (Danny's pick). Strict tool use for schema-valid
      JSON; returns the prototype's `{items, totals}` shape. Hardened past
      `verify_jwt`, which by itself accepts the **anon key that ships in the app
      bundle** — the function reads the role claim and takes only
      `authenticated` / `service_role`. Danny set the `ANTHROPIC_API_KEY`
      *function secret* the same day and it has been running on it since.
- [x] `--pipeline claude` in `evals/run.py`, with `--model` and `--resolve`,
      calling the deployed function rather than a Python copy of the prompt.
      Reports tokens and dollars per run and per meal.
- [x] **Run it** — done 2026-09-13. **Haiku beats the baseline: 14.2% mean
      calorie error vs 19.8%, 35/50 within 15% vs 28/50, and 1 meal with an
      unresolved item vs 12.** $0.106 a run, $0.0021 a meal. Full per-tag
      breakdown in BUILD_LOG — the short version is that Claude fixed every
      reading-comprehension failure (typos −53.7, word-numbers −35.1,
      restaurant −32.7) and gave back accuracy on the easy meals the ingredient
      table already knew (simple +10.7, multi-item +16.5).
- [x] Structured-output parse → resolve against `foods` → confidence flags.
      All three modes built and two scored. **`db` lost and will not ship:**
      protein 16.3% → 32.4%, carbs 24.4% → 35.3%, fat 33.2% → 39.7%. Cause is
      match quality, not scaling — generic words hit the 399k branded rows
      first (`wine` → red wine *vinegar*, `banana` → banana *pepper*, `oatmeal`
      → oatmeal raisin *cookies*). **`estimate` is the shipping mode**: Claude's
      numbers, database only for the `food_id` link.
- [x] **Fix single-best food resolution** — done 2026-09-14. There were *two*
      defects, not the one recorded here: the ranking, and `search_foods`
      matching with `ILIKE '%apple%'`, which matches **inside** words (`apple`
      in pine*apple* → PINEAPPLE SALSA, `beans` in soy*beans*). New
      `resolve_food(q)` function, deliberately separate from `search_foods` so
      the hand-verified search UX is untouched: word-boundary matching, the
      query's head noun must head the food (no more `chicken` → `Fat, chicken`
      at 900 cal), whole foods before branded, and a branded row only when its
      own name carries every word the user said. **Returns nothing when unsure,
      by design** — `almond milk`, `wine`, `oatmeal` and `beer` now resolve to
      no link at all rather than to something close-but-wrong. 44-54ms.
      Full reasoning, the three rejected versions of the brand rule, and the
      four-attempt performance story in BUILD_LOG.
- [x] `entries.food_id` and the client flipped to `resolve:'estimate'` —
      2026-09-14. The column the link had nowhere to go into (nullable,
      `on delete set null` so a re-seed of `foods` can never delete a food log),
      and `RESOLVE_MODE` in `mobile/src/lib/parse-meal.ts` moved off `'none'`.
      Verified against the deployed function: 10 of 13 items across five
      sentences linked, every link correct, calories untouched by resolution.
- [x] **Wire `parse-meal` into the app** — done 2026-09-13 and **driven by hand
      in the running app**, not just bundled. The sentence box is now the first
      thing in the add-food modal per PRODUCT.md ("typing a sentence is the
      fastest path and stays the primary one"); search and the manual form moved
      below it. Type → review what came back → remove anything wrong → one
      button logs the lot as `source='ai'`. Also wired into onboarding's last
      step, so the first thing a new user is shown is the primary interaction.
- [x] Follow-up questions: high-variance foods only, capped at two — built
      2026-12-13. Optional taps under the parsed meal, worked out on the phone
      (`mobile/src/lib/questions.ts`), so no API cost and no wait. Never in
      front of the add button, and never about a stated amount, menu, label or
      restaurant food. Needs a try on Danny's phone.
- [x] **Corrections captured into `personal_foods`** — done 2026-09-17. The
      review list is editable: tap any row, fix the name, amount or numbers, and
      the fix is stored against *the name the parser produced* (not the sentence,
      so "2 eggz" and "some eggs" share one correction) via a new
      `remember_food` function. Every later parse of that food comes back
      carrying the user's own numbers, scaled by amount, labelled "your
      numbers" instead of "estimated portion". A stored correction that can't be
      scaled honestly — "1 scoop" against "a cup" — is declined rather than
      guessed at, the same principle as `resolve_food` returning nothing.
      Logged entries now record where the numbers came from: `manual` for a row
      just corrected, `history` for one that arrived carrying a stored
      correction, `ai` for the parser's own.
- [x] **Token metering into `ai_usage`** — done 2026-09-17. The edge function
      writes the row itself with the service_role key, because a client that
      reports its own usage is a client that can decline to, and Phase 6's free
      tier (5 AI logs/week) has to count something unforgeable. Verified in the
      running app: three parses, three rows, token counts matching what the
      function reported, and a hand-rolled insert from a signed-in client
      refused by RLS. Eval runs are deliberately not metered.

**Done when:** the harness reports the Claude pipeline beating the prototype's
baseline on the 50-meal set, and Danny can log a day by typing sentences.
*(**Both halves met 2026-09-13.** The harness reports 14.2% vs 19.8%, and
typing a sentence into the running app logs a meal — driven by hand against a
throwaway account: "2 eggz on sourdough and a grande latte from starbucks"
came back as Eggs / Sourdough bread / Starbucks grande caffe latte, and the two
kept rows landed under lunch as `source='ai'` with the macro bars updating.
Still open in this phase: follow-up questions, `personal_foods` corrections and
`ai_usage` metering. Danny has not yet used it for a real day — that is what
closes Phase 2's outstanding "done when" too.)*

*(2026-09-14: resolution and the `food_id` link are now done too, so what
remains in Phase 4 is the three items above and nothing structural.)*

*(2026-09-17: corrections and metering are both done and both driven by hand in
the running app.)*

*(2026-12-13: follow-up questions are built, so every Phase 4 item is done. What's
left is trying the questions on a phone.)*

---

## Backend first (Danny's direction 2026-09-20)

Runs ahead of new features, and ahead of the design pass and retention work
below. Visual and feature ideas are not lost — they are queued behind this.

### Tier 0 — database hygiene ✅ done 2026-09-20 (bar one dashboard click)

- [x] **RLS initplan fixed on all nine tables.** Every policy wrapped
      `auth.uid()` in a scalar subquery via `ALTER POLICY` (never DROP +
      CREATE, so no table is ever policy-less mid-migration). `foods` excluded
      — `using (true)` calls nothing. Verified by impersonating the owner, a
      second user and anon: 31 / 0 / 0 / 0 entries visible. Advisor clear.
- [x] **Covering indexes for the two unindexed foreign keys** —
      `entries.food_id` (added 9/14, never indexed) and
      `target_history (user_id, effective_on desc)`. Matters most during the
      sugar/fiber re-seed, which churns 407k `foods` rows.
- [x] **The database can be rebuilt from the repo.** All 24 migrations are now
      in `supabase/migrations/` — before this they existed *only* inside the
      Supabase project. `scripts/check_migrations.py` compares applied-vs-repo
      both ways and checks every live table and function appears in
      `db/schema.sql`; exit code gates a commit. Run it after any schema change.
      Note the constraint it works around: **no Supabase CLI on this machine and
      no database password, only API keys** — so `pg_dump` is not available and
      the check is inventory-level, not column-level.
- [ ] **Leaked password protection — waits for the Pro plan.** It isn't available
      on the free tier, so it goes on with the Pro upgrade at launch (Phase 8).
      Nothing to do now. Details in QUESTIONS.md.

### Tier 1 — the core function

The parse function is where the product lives, and the hard eval set gave it a
target. Details under **Accuracy work** below.

- [x] **The eval can now measure its own noise** — `run.py --repeat N`, added
      2026-09-20 after two prompt revisions were compared on single runs and the
      comparison turned out to be meaningless. **Same prompt, three runs of the
      hard 20: 22.8% / 16.7% / 19.4% — spread 6.1 points, sd 3.1.** The easy 50
      scored 14.2% on 09-13 and 16.8% on 09-20 with nothing changed.
      **Nothing below is decided on a single run again.** Ten runs puts the
      standard error near 1 point and costs ~$0.60 a variant on the hard set,
      ~$1.00 on the easy 50. Spend it.
- [x] **Restaurant-portion prompt shipped** — 2026-09-20, deployed as
      **parse-meal v19**. Measured at `--repeat 10` per variant: hard 20 goes
      **18.09% → 14.90%** mean calorie error (p=0.025, 95% CI [0.53, 5.85]) with
      **no regression on the easy 50** (16.72% → 17.28%, p=0.73). It is also
      about half as variable run to run (sd 1.91 vs 3.52).
      The rules added: a restaurant serving is not a home serving; a named dish
      is that dish and not its category; count what the dish arrives with; and
      the same food named twice in one sentence is one item, while a second
      helping adds. The feared non-restaurant regression was itself noise — the
      easy 50 is almost entirely everyday food and shows none at n=10.
- [x] **Haiku vs Sonnet 5, settled 2026-09-22 at 10 runs a side:** hard 20
      16.1% -> 5.0%; easy 50 ties once m28's broken truth is excluded
      (BUILD_LOG). **Switched 2026-09-22, live as parse-meal v22.**
- [x] **Database-first parse (`resolve: "foods"`)**, built 2026-09-22 at
      Danny's request. Not a win live (easy 15.0% -> 15.7%, hard 4.3% ->
      4.6%, +25% cost), so the app stays on `estimate`. Kept as the lookup
      path Phase 5b's community foods will plug into.
- [x] **Home food no longer gets restaurant portions** — 2026-09-25, live as
      **parse-meal v23**. The v19 restaurant-sizing rule was leaking into meals
      with no restaurant in them (pancakes 402 vs 232, chicken and rice 650 vs
      487). One rule: restaurant sizing only when the sentence says restaurant,
      takeout, a venue or a chain. 10 runs a side locally: easy 50 **13.50% ->
      11.65%** (t=4.6), hard 20 4.58% -> 4.65% (flat). Live, 3 runs: **12.5% ->
      11.0%**, all 7 chain meals exact in 21 of 21 parses. Sonnet 5 rejects
      `temperature`, so run-to-run wobble can only be cut through the prompt.
- [x] **Three easy-set answers corrected** (Danny's OK, 2026-09-25): m47 beans
      227 -> 114, m14 half avocado 240 -> 160, m49 hot dog 150 -> 270 with bun.
      Rescored on the corrected set: live v22 **11.4%**, live v23 **9.9%**.
- [x] **Chains named only by an item** — 2026-09-25. "a big mac", "2
      mcchickens", "caniac combo" now load the chain's menu. `ITEM_ALIASES` in
      `scripts/restaurants/load.py` (only trademarks nobody uses for anything
      else), applied to `restaurant_chains`. New `evals/meals_items.jsonl` (11
      meals, chain published numbers): **7.1% -> 0.0%, 33 of 33 exact**.
- [ ] **Packaged products: measured, and mostly already right.** New
      `evals/meals_branded.jsonl` (16 meals, label numbers): live v23 **5.5%**,
      9 of 16 exact. The RX bar in Danny's 2026-09-24 log was exact (210); the
      miss was Muscle Milk Pro Series 42 (310 vs 250), which **isn't in the
      USDA branded data at all**, so a lookup wouldn't have caught it. The
      misses that remain are less common products (Larabar -17%, ONE bar -15%,
      KIND/siggi's/Chobani +11-12%). A branded lookup would need per-package
      size, and `foods` only has per-100 g. **The sizes are already staged**
      (`scripts/.cache/branded.sqlite`, `serving_size` + `household`), so the
      plan is: add `package_grams` / `package_label` columns in the Tier 2
      sugar+fiber migration and load them in the same re-seed, then a
      menu-style branded lookup. Don't do the re-seed twice.
- [x] **Contamination check + leak-free prompt** — `scripts/check_contamination.py`
      found eval answers taught in the prompt; the reworded prompt (v24) was
      approved by Danny and deployed 2026-09-25 (easy 9.7%, chains exact).
      Run the check before any prompt deploy.
- [x] **Locked numbers for plain foods — live as parse-meal v31, 2026-11-08.**
      64 USDA foods in `parse-meal/staples.ts`; the model picks a line and a count,
      code multiplies, and only when `amount.ts` finds an amount in the sentence.
      Standard (Danny): a stated amount lands within 20 calories every run;
      `evals/meals_consistency.jsonl` measures it. Everyday calories 11.70% ->
      10.34% live. Still open: carb error up about 1.4 points. See BUILD_LOG.
- [ ] **Remaining error is portion, not food identity.** The worst easy-set
      meals (tortillas + beans, waffles, pancakes, "a big bowl of pasta")
      have the right food and the wrong amount. This is the next accuracy
      target.
      *Original note:* The 15.1% vs 10.2% gap recorded
      earlier on 09-20 is 4.9 points against a 6.1-point spread — it is not a
      result. Re-run both at `--repeat 10` before spending anything on the tier.
- [x] **The baguette / bread-service dedupe bug — closed 2026-09-25, no
      change needed.** Checked offline against 25 saved Sonnet runs of h01
      (no new API spend): bread + butter lands **in the 260-450 kcal truth
      band in 22 of 25** (the other three 470-500). The two-line form is now
      "Baguette" + "Bread service butter", i.e. bread plus its butter, not two
      breads. A code merge would now only risk collapsing real items (the
      butter; h15's genuine second helping of chips) and push h01, already
      ~1,100 kcal under on its burger and plates, further down. Reopen only if
      a run shows two *breads* summing well over 450.
- [x] **Never put eval-set dishes in the prompt.** The first v14 draft named
      pommes aligot, adjaruli khachapuri and the baguette/bread-service pair —
      caught before deploying. `scripts/check_contamination.py` now checks it
      (2026-09-25); run it before deploying any prompt change.

### Tier 2 — the schema change that gets costlier the longer it waits

- [x] **Sugar + fiber + package size — done 2026-09-25** (Danny's go-ahead).
      Migration `add_sugar_fiber_package`: `sugar`, `fiber` on `foods`,
      `entries`, `personal_foods`; `package_size` / `package_unit` /
      `package_label` on `foods`. **Filled in place, not re-seeded** — the
      seeders delete and reinsert, and `entries.food_id` is ON DELETE SET NULL,
      so a re-seed would have unlinked all 27 matched entries.
      `scripts/add_sugar_fiber.py` staged the two nutrients, rebuilt the
      seeder's exact keys, and a join updated all **407,086 rows 1:1**. Coverage:
      branded sugar 96%, fiber 87%, package 99%; SR Legacy sugar 77%, fiber 93%.
      NULL = unknown, never 0. Spot checks: RXBAR 52 g = 210 kcal / 13 g sugar /
      5 g fiber (label); banana 12.2 / 2.6 per 100 g. 27 entries still linked.
- [x] **Sugar/fiber reach the entry — parse-meal v25, 2026-09-25.** `sugar`
      and `fiber` on the log_meal tool; chain menu picks use the chain's
      published sugar/fiber when every picked line has them. App saves them on
      parsed rows; a hand-edited row saves NULL (the parser's figure would
      describe the food they just corrected away), manual/search rows NULL.
      A/B at 10 runs: calories 11.61% -> 10.82% easy, hard flat, protein/
      carbs/fat all equal or better. Live on packaged foods
      (`meals_branded.jsonl`, now with label sugar/fiber; `evals/score_extras.py`):
      **sugar 1.9 g mean abs error, fiber 0.7 g.** Worst: ONE birthday cake bar,
      label 1 g sugar, model 9-17 g. Not yet displayed anywhere: which
      nutrients show is the goal-based question in QUESTIONS.md.
- [x] **Packaged-product lookup — parse-meal v27/v28, 2026-09-25.** When a
      sentence names a brand we hold, `product_candidates()` returns that
      brand's matching products and parse-meal lists them per package ("one
      package: 1 bar, 60 g | 220 cal"), picked through the same `menu` field
      as chain lines; code multiplies the label. Guards: a brand counts only
      with a sentence word in the product name, and brands that are food
      words (`food_head_words`: GELATO, PISTACHIO, BREAD) need two; skipped
      entirely when a chain matched. Measured at 5 runs on/off: **packaged
      4.82% -> 1.94%** (se 0.30), sugar 1.6 -> 0.9 g; everyday and hard sets
      got zero product lines, so their prompts were unchanged. Live v28:
      packaged 1.9%, items 0.0%, everyday 9.3%. The ONE bar is now 1 g sugar
      (label) instead of 9-17. App shows these as "from the label".
- [x] **USDA FNDDS loaded — 2026-09-25** (Danny's idea: "have the most
      popular foods/meals/combinations in the DB"). 5,431 foods as eaten
      (`source='usda_fndds'`: "Peanut butter and jelly sandwich", "Grilled
      cheese sandwich", "Lasagna with meat, home recipe" / "..., from
      restaurant"), all with sugar/fiber, 99% with a standard portion ("1
      sandwich" = 112 g) in `package_size`/`package_label`. Insert-only loader
      `scripts/seed_foods_fndds.py`. **Search** now ranks generic foods (SR +
      FNDDS) first and prefers the fewest extra words: "lasagna" was "IGA
      LASAGNA", now "Lasagna"; "banana" was a branded "BANANA", now "Banana,
      raw"; "white rice" -> "Rice, white, cooked". Brand queries unchanged.
      Plurals fixed the same night (`search_foods_plurals`): "eggs",
      "apples", "blueberries" now match their singular USDA names, and
      "chips" no longer returns "Chipotle dip" first.
- [ ] **FNDDS in the parser: measured, not adopted.** Opt-in
      `resolve: "fndds"` (parse-meal v26, `food_candidates_fndds`): model picks
      an FNDDS/SR row + grams and sees its standard portion. Live, 5 runs:
      easy 9.80% -> 10.26% (noise), **hard 4.92% -> 7.10%** (worse). Cause:
      a restaurant bibimbap priced at FNDDS's "1 cup = 162 g" -> 123 kcal.
      Survey portions are home/single-cup units and drag restaurant food
      back into the undercount v19 fixed. Same verdict as 09-22's `foods`
      mode: identity isn't the error, portion is. Would need to be offered
      only for home dishes, with portions shown as a floor, before retrying.
- [ ] **Space.** The in-place update left `foods` at 291 MB (was 154) until
      autovacuum reuses the dead rows; database 309 MB of 500. `VACUUM FULL
      foods` would reclaim it but needs ~160 MB free while it runs, so only
      when there's headroom.

### Goal-based nutrients ✅ built 2026-09-28
Each goal gets a preset of what shows on Today (cut: calories/protein/fiber;
bulk: calories/protein/carbs; recomp: the four; maintain: the four plus
fiber), and "choose what you track" adds or drops anything, sugar included.
Needs a look on Danny's phone. Data sourcing for launch is in
`docs/food-data-sourcing.md` (replace the 57 Nutritionix chains with per-chain
fetchers before Phase 8).

### Tier 3 — only after the above

- [x] Close out Phase 4 (follow-up questions, built 2026-12-13 — see the recommendation under
      Accuracy work) and start Phase 5.

---

## Accuracy work (started 2026-09-20)

Danny's 2026-09-17 direction, written down so it isn't re-derived later.
**Started 2026-09-20 at his call — the measuring instrument is built and the
first numbers are in.** This is a track, not a phase — it runs alongside
whatever phase is current, and the statement it serves is in `PRODUCT.md` →
Easy → "The bet".

**The goal in one line:** a vague, casual, real-world description — an eleven-item
restaurant dinner, a dish nobody has published nutrition for — comes back right,
measurably and repeatably.

- [x] **The instrument exists** — done 2026-09-20. `evals/meals_hard.jsonl`, 20
      meals covering exactly the case that matters, with **range ground truth**
      because a point would be a fabrication (pommes aligot spans 267-932 kcal
      across published recipes). `evals/meals.jsonl` is untouched and stays the
      frozen regression set, so the 19.8%/14.2% numbers stay comparable. The
      derivation lives in `evals/hard_source.json` — a `[low, high]` band per
      *item* with a `why` beside it — and `build_hard.py` rolls those up into
      the scored file. `run.py` scores either set. **Read `evals/HARD_MEALS.md`
      before touching any of it**; the one convention that decides every number
      is that a sentence with no sharing language means one full portion of
      each named item.

**First results, 2026-09-20.** The set separates pipelines the easy 50 rates as
similar: prototype **67.7%** mean calorie error, Haiku 4.5 **15.1%**, Sonnet 5
**10.2%**. (Same prototype scores 19.8% on the easy set.)

**The finding, and it reorders the levers below: every miss is an undercount.**
27 out-of-band misses across both models, 27 of them low, none high. Both models
estimate restaurant portions as home portions — on the Marcel dinner, Haiku put
the one-pound dry-aged Reserve Burger at 750 kcal against a defensible 2,100,
and every other item on the plate was low too. That is a bias, and a bias is a
prompt problem before it is a model problem.

**The levers, re-ranked by what the run showed:**

- **The prompt, and it is now aimed at something specific.** Restaurant portions
  are not home portions; a named dish served with something (steak tartare and
  its focaccia) includes the something; "bread service" and "baguette" in one
  sentence are one bread. This is the cheap lever and it targets the measured
  bias directly.
- **Model tier — real, but second.** Sonnet 5 cuts mean error by a third for
  2.2x the cost ($0.0058/meal vs $0.0026). It does not fix the bias: Sonnet
  undercounts on 14 of 20 meals too, just by less. Worth revisiting after the
  prompt work, when the remaining error isn't something a sentence could fix.
- **Giving the model the restaurant.** Looking up the actual menu changes the
  architecture and the cost per parse, so it needs the numbers to justify it,
  not enthusiasm. Still unjustified.
- **Follow-up questions would not have helped any of these** and the run says so
  in numbers — every sentence was complete, nobody needed to be asked anything,
  and the gap was knowledge of what a restaurant serves. That is the strongest
  argument yet for PRODUCT.md's refusal to buy accuracy with interrogation.

**Two things that are already helping and should be counted before anything new
is built:** `resolve_food` returns nothing rather than a bad match, and as of
2026-09-17 a corrected food stays corrected — so the meals a person actually
repeats get more accurate without anyone being asked anything.

**Two things this must not become.** Follow-up questions as an accuracy crutch,
and photo input as a substitute for getting the sentence right. Both trade away
the thing Danny says already works.

---

## The design pass (before Phase 6) ✅ built 2026-11-29

**The "picnic" look, picked by Danny 2026-11-29 and built across the whole app.**
Gingham background, calories as a plate whose rim fills, macros as a bento box,
meals as luggage tags, Twist the pretzel as mascot, a pretzel-dough logo and a
pretzel-knot app icon, in the muted palette, light and dark.

- Designs: https://claude.ai/artifact/3wFj1FdF1vKqtujifkyvtA ("Direction v3", and
  "v4: you + edit food" for the later screens)
- Code: `mobile/src/components/picnic/`; check the pieces at `/design-preview`
- The strictness setting (easygoing / straight-up / coach) shipped with it. Red
  only ever shows in coach mode.
- React Native has no four-value `border-radius`, so each card gets four different
  corner sizes from a rotating set of presets.

One constraint worth carrying in from the new references: the imperfection has
to vary, or it reads as a texture rather than a hand — and none of it may cost
legibility of the numbers.

---

## Retention, incentives, and the Duolingo question (not scheduled)

Danny, 2026-09-17: design that draws people in, onboarding that sets them up
properly, **creative incentives**, high retention and daily usage, low churn,
heavy inspiration from **Duolingo**. **Not started.**

The full position — what to take from Duolingo (onboarding that reaches value
fast, a legible daily loop, character and humour, celebration that lands) and
what to refuse (streak guilt, loss-framed notifications, leaderboards, a mascot
that performs disappointment) — is in `PRODUCT.md` → "Getting people in, and
keeping them". Read it before scoping anything here; the refusals are the
product's differentiator, not taste.

Where it already touches the plan:

- **Phase 7** is the nearest scheduled work: notifications with quiet hours,
  cancelled on log, timed to when someone actually eats. That is a retention
  feature already, and it is the one most at risk of drifting into nagging.
- **Onboarding exists** (Phase 3, eight screens) and has never been watched over
  the shoulder of someone who isn't Danny. That observation is worth more than
  any new mechanic and costs nothing but a TestFlight build (Phase 8).
- **Incentives overlap `marketing/MARKETING.md`** — challenges and referrals are
  the same idea seen from two sides. Scope them together.
- **The one hard rule for any mechanic:** it has to work on someone coming back
  after two weeks off. If it needs them to feel bad about the gap, it's out.

---

## Phase 5 — Suggestions

**Goal:** "what should I eat" on real data.

- [x] Port the macro-shape scoring from `reference/prototype/suggest.py` —
      `mobile/src/lib/suggest.ts` (2026-12-13), over a built-in food list plus
      the person's own past meals
- [x] Three cards shown, "show me others" for the next three. The
      nine-at-a-time batching and background refill were for a paid AI call;
      scoring runs on the phone, so every set is ready at once and there is
      nothing to refill
- [x] One-tap accept-to-log
- [x] Skip and reject feedback into `suggestion_feedback`
- [x] The two guardrails: nothing under 200 cal left, never suggest past the target
- [ ] Tried on a phone, signed in
- [x] Food preferences (diet, allergies, dislikes) filter the cards, 2026-12-13:
      a skippable onboarding step and "what you eat" on the You tab

**Done when:** the cards fit the shape of the remaining macros, not just the calories.

---

## Phase 5b — User-contributed foods (Danny's call 2026-09-22)

**Goal:** what users log makes the database better for everyone, without
turning it into MyFitnessPal's 40 bananas. Danny's constraint, in his words:
no "ton of dupes or inaccurate things or weird items that aren't food."

**The model: private first, shared only when earned.** Every user already has
`personal_foods` (their corrections, used ahead of any estimate). A food moves
from someone's private list to the shared database only after it passes every
gate below. Nobody writes to `foods` directly.

- [ ] **Submissions table**, not writes to `foods`: `food_submissions` (user,
      name, brand, barcode, serving label + grams, macros, source phrase,
      status `pending | promoted | merged | rejected`). RLS: a user sees and
      edits only their own; promotion runs as service_role.
- [ ] **Gate 1, the numbers add up.** Calories within ~15% of 4P + 4C + 9F
      (alcohol exempt, same check as `scripts/restaurants/common.py`); per-100 g
      calories between 0 and 900; no negative or absurd macros.
- [ ] **Gate 2, it's food.** One cheap model check per new name: is this a
      food or drink, is the name clean (no jokes, slurs, "asdf"), and are the
      numbers plausible for it? Rejects are silent to the user, and the item
      stays in their private list.
- [ ] **Gate 3, not a duplicate.** Before anything is created, match against
      `foods` and pending submissions by barcode first (exact), then
      normalised name + brand with trigram similarity, then macros within ~10%.
      A match **adds a vote** to the existing row instead of creating one.
- [ ] **Gate 4, independent agreement.** A new shared row needs 3+ distinct
      users whose numbers agree (median, outliers dropped). One person's entry
      never reaches anyone else.
- [ ] **Trust order in lookups:** USDA / official chain numbers > promoted
      community rows > estimate. Community rows carry `source = 'community'`
      and are labeled that way in the app. `food_candidates` and
      `resolve_food` learn to include them *after* the verified sources.
- [ ] **Review queue for Danny:** anything that passes the gates but sits near
      a threshold, plus anything reported, lands in a small admin list to
      approve, merge or reject.
- [ ] **Barcode scanning is the multiplier.** A scanned barcode is the one
      duplicate check that can't be fooled, and the 399k branded rows already
      carry barcodes. Scope it with this phase, not after.

**Depends on:** the database-first parse (Accuracy work, 2026-09-22), which is
what lets a promoted row actually change the numbers people get.

**Done when:** a food three test accounts log with matching numbers shows up in
a fourth account's parse as `community`, a joke entry from one account never
leaves that account, and a near-duplicate merges instead of creating a row.

---

## Phase 6 — Paywall

**Goal:** it can take money.

**Waits on the design pass** (Danny, 2026-11-01).

- [ ] RevenueCat wired to App Store and Play products
- [ ] Webhook → `subscriptions` table
- [ ] Free tier limits enforced server-side: 5 AI logs/week, 1 suggestion set/day
- [ ] Trial, restore purchases, visible cancel

**Done when:** a test purchase flips the account to paid and unlocks the gated features.

---

## Phase 7 — Health and nudges

**Goal:** it keeps people coming back.

- [ ] HealthKit read: steps and active energy *(needs a physical iPhone)*
- [ ] Activity-adjusted targets
- [ ] Habit model: rolling median log time per meal slot
- [ ] Local notifications with quiet hours, cancelled on log
- [ ] The dinner nudge carries suggestions
- [ ] Fitness connectors, long term (Danny, 2026-11-08): Apple Health, Google
      Health Connect (Google Fit's replacement), Strava, Garmin
- [ ] **iPhone widgets** (Danny, 2026-12-17). Suggested set, not final:
      - Today: calories left on the plate, with protein, carbs and fat
      - Water: ounces so far, one tap adds 8 oz
      - Log a meal: one tap opens the logging screen
      - Must respect the tone setting (no red outside coach mode) and the
        hide-calorie-numbers setting (Phase 8), since anyone can see a Home or
        Lock Screen
      - Widgets don't run in Expo Go, so they need a TestFlight build. Plenty's
        widgets (`plenty/app/targets/widget`) are the starting point for the code

**Done when:** the app reminds Danny at the times he actually eats, and stops when
he's already logged.

---

## Phase 8 — Ship

**Goal:** in the App Store.

- [ ] Empty states, offline behaviour, real error copy
- [ ] Hide-calorie-numbers setting, disclaimer, App Review health compliance
- [ ] Icon, screenshots, listing copy
- [ ] TestFlight with a handful of real people
- [ ] **Google and Apple sign-in** (Danny asked again 2026-09-25). Deferred by his
      2026-08-24 build order: these move together with the Supabase redirect
      allowlist, late. The $99 membership Apple needs is active, and App Review
      requires Sign in with Apple if Google sign-in is offered. Scope is in
      QUESTIONS.md -> "Build order".
- [ ] Submit
- [ ] Launch content ready to go — see `marketing/MARKETING.md`. The first 90-day
      challenge can't ask anyone to install until this phase is done.

**Done when:** it's live and someone who isn't Danny has installed it.
