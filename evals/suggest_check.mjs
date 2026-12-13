// Checks for the suggestion engine. Free to run, no network:
//   node evals/suggest_check.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The app's "@/lib/x" imports, which node doesn't know.
registerHooks({
  resolve: (name, ctx, next) =>
    next(name.startsWith('@/') ? new URL(`../mobile/src/${name.slice(2)}.ts`, import.meta.url).href : name, ctx),
});
const { LIBRARY } = await import('../mobile/src/lib/suggest-library.ts');
const { mealGap, pastMeals, suggest } = await import('../mobile/src/lib/suggest.ts');
const { AVOIDS, DIETS, EATS_ANYTHING, containsFromName, eatingFilter, eatingLabel, readEating } = await import(
  '../mobile/src/lib/eating.ts'
);

const TARGET = { calories: 2900, protein: 180, carbs: 365, fat: 80 };
const TODAY = '2026-12-13';
const NONE = { calories: 0, protein: 0, carbs: 0, fat: 0 };
const left = (l) => Object.fromEntries(Object.keys(TARGET).map((k) => [k, TARGET[k] - l[k]]));
const run = (o) =>
  suggest({
    meal: 'dinner', target: TARGET, eaten: NONE, loggedMeals: new Set(), quickOnly: false, eating: EATS_ANYTHING,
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

const eats = (o) => ({ ...EATS_ANYTHING, ...o });

test('built-in foods: nothing the name gives away is missing from the tags', () => {
  // Names that sound like something they aren't.
  const fine = {
    'Burger bowl, no bun': ['gluten', 'sesame'],
    'Pea protein shake with water': ['dairy'],
    'Pea protein smoothie with mango': ['dairy'],
    'Soy yogurt with berries + pumpkin seeds': ['dairy'],
    'Lentil pasta with marinara': ['gluten'],
    'Black bean burrito bowl with guac': ['dairy'],
    'Chicken burrito bowl, no cheese': ['dairy'],
  };
  for (const f of LIBRARY)
    for (const c of containsFromName(f.name))
      assert.ok(f.contains.includes(c) || fine[f.name]?.includes(c), `${f.name}: name says ${c}`);
});

test('a diet or allergy never lets a tagged food through, for any meal', () => {
  const meats = ['poultry', 'beef', 'pork', 'meat'];
  const banned = {
    pescatarian: meats,
    vegetarian: [...meats, 'fish', 'shellfish'],
    vegan: [...meats, 'fish', 'shellfish', 'dairy', 'egg', 'honey'],
    anything: [],
  };
  const tags = new Map(LIBRARY.map((f) => [f.name, f.contains]));
  for (const { value: diet } of DIETS)
    for (const { value: avoid } of AVOIDS)
      for (const meal of ['breakfast', 'lunch', 'dinner', 'snacks'])
        for (const c of all(run({ meal, eating: eats({ diet, avoid: [avoid] }) })))
          for (const t of [...banned[diet], avoid]) assert.ok(!tags.get(c.name).includes(t), `${diet} no ${avoid}: ${c.name}`);
});

test('every diet, and every single allergy, still fills three cards at each meal', () => {
  const cases = [...DIETS.map((d) => eats({ diet: d.value })), ...AVOIDS.map((a) => eats({ avoid: [a.value] }))];
  for (const eating of cases)
    for (const [meal, cal, logged] of [['breakfast', 2900, []], ['lunch', 2400, ['breakfast']], ['dinner', 1285, ['breakfast', 'lunch']], ['snacks', 350, ['breakfast', 'lunch', 'dinner']]]) {
      const f = cal / 2900;
      const r = run({ meal, eating, loggedMeals: new Set(logged), eaten: left({ calories: cal, protein: 180 * f, carbs: 365 * f, fat: 80 * f }) });
      assert.ok(all(r).length >= 3, `${eatingLabel(eating)} ${meal}: ${all(r).length}`);
    }
});

test('past meals are read by name, every food in them', () => {
  const ok = (eating, name) => eatingFilter(eats(eating))(name);
  const no = [
    [{ avoid: ['gluten'] }, ['Pan fried dumplings with chili crisp', 'Rigatoni with 3 cheese pasta sauce', 'Publix Italian sub', 'Blonde Oreos', 'Falafel', 'Al pastor tortilla']],
    [{ avoid: ['dairy'] }, ['Flat white with olive oil steamed in milk', 'Brie', 'Chocolate gelato', 'Cheeseburger (The Varsity)', 'Pommes aligot', 'Muscle Milk Pro Series 42 Chocolate']],
    [{ avoid: ['peanut'] }, ['Nekot peanut butter crackers', 'Peanut Butter and Honey Uncrustable', 'RX Bar Chocolate', "Trader Joe's peanut satay meal"]],
    [{ avoid: ['treenut'] }, ['Salted cashews', 'Almond butter toast', 'Mixed nuts']],
    [{ avoid: ['egg'] }, ['Fried eggs', 'Caesar salad', 'Egg salad']],
    [{ avoid: ['shellfish'] }, ['Shrimp tacos', 'Seafood pasta', 'Pad Thai']],
    [{ diet: 'vegetarian' }, ['Chili', 'Steak tartare', 'Bacon', 'Al pastor tacos', 'Chili Cheese Hot Dog (The Varsity)', 'Salmon filet', 'Caesar salad']],
    [{ diet: 'vegan' }, ['Honey wheat bread', 'Brie', 'Eggs', 'Homemade granola bar with honey']],
  ];
  for (const [eating, names] of no) for (const n of names) assert.ok(!ok(eating, n), `${JSON.stringify(eating)} let in ${n}`);
  const yes = [
    [{ avoid: ['dairy'] }, ['Peanut butter', 'Oat milk', 'Eggplant', 'Hummus']],
    [{ avoid: ['egg'] }, ['Eggplant', 'Salmon filet']],
    [{ avoid: ['treenut'] }, ['Coconut water', 'Butternut squash', 'Donut']],
    [{ diet: 'vegetarian' }, ['Veggie burger', 'Chili crisp', 'Eggs with Cheese', 'Graham crackers']],
    [{ avoid: ['pork'] }, ['Turkey bacon', 'Hamburger', 'Champagne']],
  ];
  for (const [eating, names] of yes) for (const n of names) assert.ok(ok(eating, n), `${JSON.stringify(eating)} blocked ${n}`);

  // The fourth food isn't in the card's name, and still counts.
  const history = [['Rice', 400], ['Beans', 300], ['Salad', 200], ['Shrimp', 90]].map(([n, c]) => row('2026-12-01', 'dinner', n, c, 10, 20, 5));
  assert.ok(all(run({ history })).some((c) => c.yours));
  assert.ok(!all(run({ history, eating: eats({ avoid: ['shellfish'] }) })).some((c) => c.yours));
});

test('dislikes: plurals, groups, whole words only', () => {
  const ok = (dislikes, name) => eatingFilter(eats({ dislikes }))(name);
  for (const [d, n] of [['tomatoes', 'Tomato soup'], ['mushroom', 'Stuffed mushrooms'], ['Berries', 'berry bowl'], ['olives, tuna', 'Tuna and rice'], ['seafood', 'Shrimp tacos'], ['nuts', 'Almonds'], ['radishes', 'radish salad'], ['cottage cheese', 'Cottage cheese with pineapple'], ['c++ (hot', 'x c++ (hot y']])
    assert.ok(!ok(d, n), `${d} / ${n}`);
  for (const [d, n] of [['ham', 'Hamburger'], ['', 'Tuna'], [' , ,', 'Tuna'], ['corn', 'Peppercorn steak']]) assert.ok(ok(d, n), `${d} / ${n}`);
  assert.ok(!all(run({ eating: eats({ dislikes: 'fish' }) })).some((c) => /salmon|cod|tuna/i.test(c.name)));
});

test('saved settings: odd or missing values read as "anything"', () => {
  for (const x of [null, undefined, {}, 'x', { eating: null }, { eating: { diet: 'keto', avoid: 'milk', dislikes: 4 } }])
    assert.deepEqual(readEating(x), EATS_ANYTHING);
  assert.deepEqual(readEating({ eating: { diet: 'vegan', avoid: ['soy', 'zzz', 'egg'], dislikes: 'olives' } }), { diet: 'vegan', avoid: ['egg', 'soy'], dislikes: 'olives' });
  assert.equal(eatingLabel(EATS_ANYTHING), null);
  assert.equal(eatingLabel(eats({ diet: 'vegetarian', avoid: ['soy', 'egg'], dislikes: 'olives' })), 'vegetarian, no eggs or soy + 1 more');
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
