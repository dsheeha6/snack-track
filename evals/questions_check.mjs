// Checks for follow-up questions. Free to run, no network:
//   node evals/questions_check.mjs          pass/fail
//   node evals/questions_check.mjs --show   also prints what each eval meal would be asked
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, ctx, next) =>
    next(name.startsWith('@/') ? new URL(`../mobile/src/${name.slice(2)}.ts`, import.meta.url).href : name, ctx),
});
const { MAX_QUESTIONS, answer, openQuestions, questionsFor, saidHowMuch } = await import(
  '../mobile/src/lib/questions.ts'
);

const item = (name, qty, calories, o = {}) => ({
  id: o.id ?? name, edited: false, name, qty, calories, protein: 10, carbs: 40, fat: 1, sugar: 2, fiber: null,
  source: 'estimate', confidence: 'medium', food_id: null, matched_name: null, note: '', phrase: name, ...o,
});
const test = (name, fn) => { fn(); console.log('ok  ', name); };
const total = (items) => items.reduce((s, i) => s + i.calories, 0);

const PASTA = item('Pasta', '2 cups', 440);

test('asks about a vague bowl, in amounts, with the guess in the middle', () => {
  const [q] = questionsFor('a big bowl of pasta', [PASTA]);
  assert.deepEqual(q.options.map((o) => o.label), ['1½ cups', '2 cups', '3 cups']);
  assert.equal(q.options[1].guess, true);
});
test('never asks when the amount, menu, label or own numbers are known', () => {
  assert.deepEqual(questionsFor('2 cups of pasta', [PASTA]), []);
  for (const o of [{ confidence: 'high' }, { source: 'restaurant' }, { source: 'package' }, { source: 'personal' }, { edited: true }])
    assert.deepEqual(questionsFor('a bowl of pasta', [{ ...PASTA, ...o }]), [], JSON.stringify(o));
});
test('never asks about restaurant or shared food', () => {
  for (const s of ['pasta at an italian place', 'split some pasta with my dad', 'dinner at marcel, pasta', 'pasta takeout'])
    assert.deepEqual(questionsFor(s, [PASTA]), [], s);
});
test('small differences are not worth a question', () => {
  assert.deepEqual(questionsFor('some rice', [item('Rice', '1/2 cup', 100)]), []);
});
test('two at most, biggest first, one per food', () => {
  const items = [item('Rice', '1 cup', 205), item('Chili', '2 cups', 600), item('Chicken', '6 oz', 280), item('Broccoli', '1 cup', 55)];
  const qs = questionsFor('chili, rice, chicken and broccoli', items);
  assert.equal(MAX_QUESTIONS, 2);
  assert.deepEqual(qs.map((q) => q.itemId), ['Chili', 'Chicken']);
});
test("one food's number does not vouch for another", () => {
  assert.equal(saidHowMuch('2 eggs and rice', 'Rice'), false);
  assert.equal(saidHowMuch('salmon 8 oz and rice', 'Salmon'), true);
});
test('a counted pancake is asked its size, unless it was said', () => {
  const p = item('Pancakes', '2 pancakes', 180);
  const [q] = questionsFor('2 pancakes', [p]);
  assert.deepEqual(q.options.map((o) => !!o.guess), [true, false, false]);
  assert.equal(answer([p], q, p, q.options[1])[0].qty, '2 pancakes (hand-size)');
  assert.deepEqual(questionsFor('2 large pancakes', [p]), []);
});
test('add-ons only when the fat is not already in the numbers', () => {
  const s = item('Garden salad', '1 bowl', 90);
  assert.equal(questionsFor('a garden salad', [s])[0].text, 'any dressing on the salad?');
  assert.deepEqual(questionsFor('a garden salad', [{ ...s, fat: 14 }]), []);
  assert.deepEqual(questionsFor('a garden salad with ranch', [s]), []);
});
test('changing an answer rescales from the original; un-answering restores it', () => {
  const [q] = questionsFor('a bowl of pasta', [PASTA]);
  let items = answer([PASTA], q, PASTA, q.options[2]);
  assert.equal(items[0].calories, 660);
  assert.equal(items[0].fiber, null);
  assert.equal(items[0].confidence, 'high');
  items = answer(items, q, PASTA, q.options[0]);
  assert.equal(items[0].calories, 330);
  assert.deepEqual(answer(items, q, PASTA, null), [PASTA]);
});
test('an add-on is one visible row, swapped not stacked', () => {
  const s = item('Garden salad', '1 bowl', 90);
  const [q] = questionsFor('a garden salad', [s]);
  let items = answer([s], q, s, q.options[2]);
  items = answer(items, q, s, q.options[1]);
  assert.deepEqual(items.map((i) => i.name), ['Garden salad', 'Salad dressing']);
  assert.equal(total(items), 155);
  assert.equal(answer(items, q, s, q.options[0]).length, 1);
  assert.equal(answer(items, q, s, null).length, 1);
});
test('a question goes away once its food is fixed or removed', () => {
  const qs = questionsFor('a bowl of pasta', [PASTA]);
  assert.equal(openQuestions(qs, [PASTA]).length, 1);
  assert.equal(openQuestions(qs, [{ ...PASTA, edited: true }]).length, 0);
  assert.equal(openQuestions(qs, []).length, 0);
});

// Replayed over saved parses of the 50 everyday and 20 hard meals: how often
// it asks, and what one best answer per question does to the calorie error.
const show = process.argv.includes('--show');
for (const [label, file] of [['everyday', 'live28_easy.json'], ['hard', 'px2_on_hard.json']]) {
  let saved;
  try { saved = JSON.parse(readFileSync(new URL(file, import.meta.url))).results; } catch { continue; } // not in git
  let asked = 0, before = 0, after = 0, n = 0;
  for (const r of saved) {
    const base = r.items.map((i, k) => ({ ...item('', '', 0), ...i, id: String(k) }));
    const qs = questionsFor(r.text, base);
    if (!qs.length) continue;
    asked++;
    if (show) console.log(`${r.id} ${r.text}\n     ` + qs.map((q) => `${q.text} [${q.options.map((o) => o.label + (o.guess ? '*' : '')).join(' | ')}]`).join('\n     '));
    const truth = r.expected?.calories;
    if (!truth) continue;
    let sets = [base];
    for (const q of qs) sets = sets.flatMap((s) => q.options.map((o) => answer(s, q, base.find((b) => b.id === q.itemId), o)));
    const err = (s) => Math.abs(total(s) - truth) / truth;
    n++; before += err(base); after += Math.min(...sets.map(err));
    if (show) console.log(`     truth ${truth}, parsed ${total(base)}, best answer ${total(sets.sort((a, b) => err(a) - err(b))[0])}`);
  }
  console.log(`${label}: asks on ${asked} of ${saved.length}` + (n ? `; error on those ${((before / n) * 100).toFixed(1)}% -> ${((after / n) * 100).toFixed(1)}% at best` : ''));
}
