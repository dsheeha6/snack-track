// Checks for the suggestion engine. Free to run, no network:
//   node evals/suggest_check.mjs
import assert from 'node:assert/strict';

import { LIBRARY } from '../mobile/src/lib/suggest-library.ts';
import { mealGap, pastMeals, suggest } from '../mobile/src/lib/suggest.ts';

const TARGET = { calories: 2900, protein: 180, carbs: 365, fat: 80 };
const TODAY = '2026-12-13';
const NONE = { calories: 0, protein: 0, carbs: 0, fat: 0 };
const left = (l) => Object.fromEntries(Object.keys(TARGET).map((k) => [k, TARGET[k] - l[k]]));
const run = (o) =>
  suggest({
    meal: 'dinner', target: TARGET, eaten: NONE, loggedMeals: new Set(), quickOnly: false,
    library: LIBRARY, history: [], feedback: [], today: TODAY, ...o,
  });
const all = (r) => (r.kind === 'cards' ? r.sets.flat() : []);
const row = (eaten_on, meal, name, calories, protein, carbs, fat) => ({
  id: name + eaten_on, eaten_on, meal, name, qty: '1', calories, protein, carbs, fat,
  sugar: null, fiber: 3, source: 'ai', food_id: 'f-' + name, created_at: '',
});
const test = (name, fn) => { fn(); console.log('ok  ', name); };

test('library: calories match the macros within 12%', () => {
  for (const f of LIBRARY) {
    const sum = f.protein * 4 + f.carbs * 4 + f.fat * 9;
    assert.ok(Math.abs(sum - f.calories) <= Math.max(f.calories * 0.12, 15), `${f.name}: ${f.calories} vs ${sum}`);
  }
  assert.equal(new Set(LIBRARY.map((f) => f.name.toLowerCase())).size, LIBRARY.length);
});

test('never past the target, at any calories left, for any meal', () => {
  for (const meal of ['breakfast', 'lunch', 'dinner', 'snacks'])
    for (let cal = 200; cal <= 2900; cal += 20)
      for (const f of [0.1, 0.5, 1]) {
        const r = run({ meal, eaten: left({ calories: cal, protein: 180 * f, carbs: 365 * f, fat: 80 * f }) });
        for (const c of all(r)) assert.ok(c.calories <= cal, `${c.name} ${c.calories} > ${cal}`);
      }
});

test('nothing under 200 left, nothing once past it', () => {
  assert.equal(run({ eaten: { ...NONE, calories: 2701 } }).kind, 'small');
  assert.equal(run({ eaten: { ...NONE, calories: 2900 } }).kind, 'done');
  assert.equal(run({ eaten: { ...NONE, calories: 3400 } }).kind, 'done');
});

test('follows the shape: same calories, different gap, different food', () => {
  const calories = 700;
  const lean = all(run({ eaten: left({ calories, protein: 60, carbs: 80, fat: 8 }) }))[0];
  const fatty = all(run({ eaten: left({ calories, protein: 45, carbs: 20, fat: 45 }) }))[0];
  assert.ok(lean.fat <= 12, lean.name);
  assert.ok(fatty.carbs <= 30, fatty.name);
  assert.notEqual(lean.name, fatty.name);
});

test('a meal covers its share, not the whole day', () => {
  const g = mealGap(TARGET, 'breakfast', new Set());
  assert.equal(Math.round(g.calories), 725);
  // Once lunch is logged, breakfast no longer saves room for it.
  assert.ok(mealGap(TARGET, 'breakfast', new Set(['lunch'])).calories > g.calories);
  assert.ok(Math.round(mealGap(TARGET, 'snacks', new Set()).calories) <= 400);
});

test('three different kinds per set while there is a choice', () => {
  const [first] = run({}).sets;
  assert.equal(first.length, 3);
  assert.equal(new Set(first.map((c) => c.family)).size, 3);
  const names = all(run({})).map((c) => c.name);
  assert.equal(new Set(names).size, names.length);
});

test('past meals come back whole, deduped, and not straight away', () => {
  const history = [
    row('2026-12-01', 'dinner', 'Salmon filet', 280, 34, 0, 15), row('2026-12-01', 'dinner', 'Rice', 400, 8, 88, 1),
    row('2026-12-05', 'dinner', 'Salmon filet', 300, 36, 0, 16), row('2026-12-05', 'dinner', 'Rice', 400, 8, 88, 1),
    row('2026-12-05', 'dinner', 'Arugula', 8, 1, 1, 0), row('2026-12-02', 'dinner', 'Pickles', 10, 0, 2, 0),
  ];
  const meals = pastMeals(history, 'dinner');
  assert.deepEqual(meals.map((m) => m.name), ['Rice + Salmon filet', 'Rice, Salmon filet + Arugula']);
  const card = all(run({ history })).find((c) => c.yours);
  assert.equal(card.items.reduce((t, i) => t + i.calories, 0), card.calories);
  assert.equal(card.items[0].food_id, 'f-Salmon filet');
  const score = (h) => all(run({ history: h })).find((c) => c.yours)?.score ?? -1;
  assert.ok(score([row('2026-12-12', 'dinner', 'Chili', 700, 45, 70, 20)]) < score([row('2026-12-01', 'dinner', 'Chili', 700, 45, 70, 20)]));
});

test('feedback: rejected never returns, skipped sinks, logged rises', () => {
  const top = all(run({}))[0];
  const fb = (action, n = 1) => Array.from({ length: n }, () => ({ suggestion_name: top.name.toUpperCase(), action, created_at: TODAY }));
  assert.ok(!all(run({ feedback: fb('rejected') })).some((c) => c.name === top.name));
  const s = (f) => all(run({ feedback: f })).find((c) => c.name === top.name).score;
  assert.ok(s(fb('skipped', 3)) < s([]) && s([]) < s(fb('logged')));
  assert.equal(s(fb('skipped', 50)), s(fb('skipped', 5)));
});

test('quick only leaves out anything that needs real cooking', () => {
  for (const c of all(run({ quickOnly: true }))) assert.match(c.detail, /no cook|5 min|reheat|order in/);
});

console.log('\nWhat it picks:');
for (const [label, meal, l, logged] of [
  ['morning, nothing eaten', 'breakfast', TARGET, []],
  ['lunch after a 500 breakfast', 'lunch', { calories: 2400, protein: 150, carbs: 305, fat: 62 }, ['breakfast']],
  ['dinner, 1,285 left', 'dinner', { calories: 1285, protein: 62, carbs: 155, fat: 28 }, ['breakfast', 'lunch']],
  ['dinner, 600 left, no fat left', 'dinner', { calories: 600, protein: 70, carbs: 60, fat: 4 }, ['breakfast', 'lunch', 'snacks']],
  ['late, 320 left', 'snacks', { calories: 320, protein: 30, carbs: 30, fat: 10 }, ['breakfast', 'lunch', 'dinner']],
]) {
  const r = run({ meal, eaten: left(l), loggedMeals: new Set(logged) });
  console.log(`  ${label} (${all(r).length} fit):`);
  for (const c of r.sets?.[0] ?? []) console.log(`    ${c.name} — ${c.calories} cal · ${c.fit}`);
}
