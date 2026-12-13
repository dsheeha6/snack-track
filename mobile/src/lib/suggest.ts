// "What should I eat": scores foods against the *shape* of what's left today,
// not just the calorie number. Pure functions, no network and no AI call, so a
// new set is instant and costs nothing. Reading and writing is in
// suggestions.ts; the checks are in evals/suggest_check.mjs.
//
// Two rules hold whatever the score says:
//   - under 200 calories left, suggest nothing (a push to eat isn't help)
//   - never suggest anything bigger than what's left

import { eatingFilter, type EatingPrefs } from '@/lib/eating';
import type { Entry } from '@/lib/entries';
import type { MealSlot } from '@/lib/meals';
import type { LibraryFood } from '@/lib/suggest-library';

export type Macros = { calories: number; protein: number; carbs: number; fat: number };

/** One food row to log if the card is picked. A past meal brings several. */
export type SuggestedItem = Macros & {
  name: string;
  qty: string | null;
  sugar: number | null;
  fiber: number | null;
  food_id: string | null;
};

export type Suggestion = Macros & {
  /** What feedback is stored against. */
  name: string;
  detail: string;
  /** True for a meal this person has logged before. */
  yours: boolean;
  family: string;
  items: SuggestedItem[];
  score: number;
  fit: string;
};

export type Feedback = { suggestion_name: string; action: 'shown' | 'skipped' | 'rejected' | 'logged'; created_at: string };

export type SuggestResult =
  | { kind: 'cards'; sets: Suggestion[][] }
  | { kind: 'done' } // at or past the target
  | { kind: 'small'; left: number } // too little left for a suggestion
  | { kind: 'none' }; // nothing fits these filters

export const MIN_LEFT = 200;
const SET_SIZE = 3;

const AXES = ['calories', 'protein', 'carbs', 'fat'] as const;
// Protein is the axis people actually miss, so it carries the most weight.
const WEIGHTS: Macros = { protein: 1.7, calories: 1, fat: 0.9, carbs: 0.8 };
// What going past the gap costs. Extra protein does no harm, so it only stops
// earning; the prototype charged it like the rest and turned down lean plates.
const OVER_PENALTY: Macros = { protein: 0.2, calories: 2.2, fat: 2.2, carbs: 2.2 };
const QUICK = new Set(['no cook', 'reheat', 'order', '5 min']);

// Roughly how a day splits, used to work out what one meal should cover.
const DAY_ORDER: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
const SHARE: Record<MealSlot, number> = { breakfast: 0.25, lunch: 0.3, dinner: 0.35, snacks: 0.1 };
const SNACK_CAP = 400;

/**
 * The part of what's left that this meal should cover. Scoring breakfast
 * against the whole day would just pick the biggest thing on the list.
 * Later meals only hold their share back if they haven't been logged yet.
 */
export function mealGap(left: Macros, meal: MealSlot, logged: ReadonlySet<MealSlot>): Macros {
  const later = DAY_ORDER.slice(DAY_ORDER.indexOf(meal) + 1).filter((m) => !logged.has(m));
  const held = later.reduce((sum, m) => sum + SHARE[m], 0);
  let part = SHARE[meal] / (SHARE[meal] + held);
  if (meal === 'snacks') part = Math.min(part, SNACK_CAP / Math.max(left.calories, 1));
  const of = (n: number) => Math.max(0, n) * part;
  return { calories: of(left.calories), protein: of(left.protein), carbs: of(left.carbs), fat: of(left.fat) };
}

/** How much of the gap this fills, per axis. Going past it counts against the food. */
function score(food: Macros, gap: Macros, target: Macros): number {
  let total = 0;
  for (const k of AXES) {
    const over = food[k] - gap[k];
    const gain = over <= 0 ? food[k] : gap[k] - OVER_PENALTY[k] * over;
    total += (WEIGHTS[k] * gain) / Math.max(target[k], 1);
  }
  return total;
}

/** One line on why it fits, in numbers the person can check. */
function fitLine(food: Macros, left: Macros, gap: Macros): string {
  const bits: string[] = [];
  if (food.protein >= 18 && left.protein >= 15) bits.push(`${Math.round(food.protein)} g protein`);
  if (gap.fat < 20 && food.fat <= 8) bits.push('easy on the fat');
  else if (gap.carbs >= 45 && food.carbs >= 45) bits.push(`${Math.round(food.carbs)} g carbs`);
  bits.push(`leaves ${Math.round(left.calories - food.calories).toLocaleString('en-US')} cal`);
  return bits.join(' · ');
}

/**
 * Turns logged rows back into the meals they were. Single rows make poor
 * suggestions ("pickles", "arugula"); the whole lunch is something to have again.
 */
export function pastMeals(entries: Entry[], meal: MealSlot): (Omit<Suggestion, 'score' | 'fit'> & { lastEaten: string })[] {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    if (e.meal !== meal) continue;
    const list = groups.get(e.eaten_on);
    if (list) list.push(e);
    else groups.set(e.eaten_on, [e]);
  }
  const byName = new Map<string, Omit<Suggestion, 'score' | 'fit'> & { lastEaten: string }>();
  // Oldest first, so a repeated meal ends up with its latest numbers.
  for (const [day, rows] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const biggest = [...rows].sort((a, b) => Number(b.calories) - Number(a.calories));
    const names = [...new Set(biggest.map((r) => r.name))];
    const shown = names.slice(0, 3);
    const extra = names.length - shown.length;
    const name = (extra > 0 ? `${shown.join(', ')} + ${extra} more` : joinNames(shown)).trim();
    const sum = (k: (typeof AXES)[number]) => rows.reduce((t, r) => t + Number(r[k]), 0);
    byName.set(name.toLowerCase(), {
      name,
      detail: rows.length === 1 ? (rows[0].qty ?? '') : `${rows.length} things`,
      yours: true,
      family: 'yours',
      calories: sum('calories'),
      protein: sum('protein'),
      carbs: sum('carbs'),
      fat: sum('fat'),
      items: rows.map((r) => ({
        name: r.name,
        qty: r.qty,
        calories: Number(r.calories),
        protein: Number(r.protein),
        carbs: Number(r.carbs),
        fat: Number(r.fat),
        sugar: r.sugar == null ? null : Number(r.sugar),
        fiber: r.fiber == null ? null : Number(r.fiber),
        food_id: r.food_id,
      })),
      lastEaten: day,
    });
  }
  // A couple of bites isn't a meal worth suggesting.
  return [...byName.values()].filter((m) => m.calories >= (meal === 'snacks' ? 80 : 250));
}

function joinNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} + ${names[names.length - 1]}`;
}

export function suggest({
  meal,
  target,
  eaten,
  loggedMeals,
  quickOnly,
  eating,
  library,
  history,
  feedback,
  today,
}: {
  meal: MealSlot;
  target: Macros;
  eaten: Macros;
  loggedMeals: ReadonlySet<MealSlot>;
  quickOnly: boolean;
  eating: EatingPrefs;
  library: LibraryFood[];
  /** Earlier days only. */
  history: Entry[];
  feedback: Feedback[];
  today: string;
}): SuggestResult {
  const left: Macros = {
    calories: target.calories - eaten.calories,
    protein: target.protein - eaten.protein,
    carbs: target.carbs - eaten.carbs,
    fat: target.fat - eaten.fat,
  };
  if (left.calories <= 0) return { kind: 'done' };
  if (left.calories < MIN_LEFT) return { kind: 'small', left: left.calories };

  const rejected = new Set<string>();
  const nudge = new Map<string, number>();
  for (const f of feedback) {
    const key = f.suggestion_name.toLowerCase();
    if (f.action === 'rejected') rejected.add(key);
    else if (f.action === 'logged') nudge.set(key, (nudge.get(key) ?? 0) + 0.03);
    else if (f.action === 'skipped') nudge.set(key, (nudge.get(key) ?? 0) - 0.03);
  }

  const fits = eatingFilter(eating);
  const gap = mealGap(left, meal, loggedMeals);
  const ranked: Suggestion[] = [];
  const consider = (c: Omit<Suggestion, 'score' | 'fit'>, adjust: number) => {
    const key = c.name.toLowerCase();
    if (rejected.has(key) || c.calories > left.calories) return;
    const learned = Math.max(-0.15, Math.min(0.15, nudge.get(key) ?? 0));
    ranked.push({ ...c, score: score(c, gap, target) + learned + adjust, fit: fitLine(c, left, gap) });
  };

  for (const f of library) {
    if (!f.slots.includes(meal) || (quickOnly && !QUICK.has(f.effort)) || !fits(f.name, f.contains)) continue;
    const { name, qty, calories, protein, carbs, fat, effort, family } = f;
    const macros = { calories, protein, carbs, fat };
    consider(
      {
        ...macros,
        name,
        detail: `${qty} · ${effort === 'order' ? 'order in' : effort}`,
        yours: false,
        family,
        items: [{ ...macros, name, qty, sugar: null, fiber: null, food_id: null }],
      },
      0
    );
  }
  // How long a past meal took isn't known, so it sits out when only quick things are wanted.
  if (!quickOnly) {
    for (const { lastEaten, ...m } of pastMeals(history, meal)) {
      // Every food in it, not the card's name, which stops at three.
      if (!m.items.every((i) => fits(i.name))) continue;
      // Familiar is a plus, but not the same thing two days running.
      consider(m, daysBetween(lastEaten, today) <= 2 ? -0.3 : 0.05);
    }
  }

  ranked.sort((a, b) => b.score - a.score);
  // Anything that fills less than it overshoots doesn't fit, so it isn't offered.
  const sets = intoSets(ranked.filter((r) => r.score > 0));
  return sets.length ? { kind: 'cards', sets } : { kind: 'none' };
}

/** Threes, best first, with no two from one family in a set while there's a choice. */
function intoSets(ranked: Suggestion[]): Suggestion[][] {
  let pool = ranked;
  const sets: Suggestion[][] = [];
  while (pool.length > 0) {
    const set: Suggestion[] = [];
    for (const c of pool) {
      if (set.length < SET_SIZE && !set.some((s) => s.family === c.family)) set.push(c);
    }
    for (const c of pool) {
      if (set.length < SET_SIZE && !set.includes(c)) set.push(c);
    }
    pool = pool.filter((c) => !set.includes(c));
    sets.push(set);
  }
  return sets;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}
