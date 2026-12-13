// Follow-up questions (2026-12-13): at most two taps, under the parsed meal,
// for food where the amount is a guess and the guess is worth a lot.
//
// PRODUCT.md calls a chattier sentence box the wrong trade, so these never sit
// in front of logging: the meal is already priced, the add button is live, and
// ignoring a question just keeps the parser's number. Worked out on the phone
// from the parse that already came back, so asking costs no API call or wait.
//
// Nothing here may ask about a number someone already gave us: a stated amount,
// a menu or label line, their own correction, or restaurant food (where the gap
// is knowing what the kitchen serves, not something the person could answer).

import { readAmount, writeAmount } from '@/lib/amount';
import type { ParsedItem } from '@/lib/parse-meal';

export const MAX_QUESTIONS = 2;
/** Smallest difference between the answers, in calories, worth asking about. */
const MIN_SWING = 150;
/** Add-ons are capped by what a spoonful is worth, so their bar is lower. */
const MIN_ADDON_SWING = 100;

export type Macros = { calories: number; protein: number; carbs: number; fat: number };

export type QuestionOption = {
  label: string;
  /** What the parser already assumed; picking it just confirms. */
  guess?: boolean;
  /** Amount questions: multiply the item by this and show this amount. */
  factor?: number;
  qty?: string;
  /** Add-on questions: the extra row this answer puts in the meal. */
  add?: { name: string; qty: string } & Macros;
};

export type Question = {
  /** Also the row id of whatever an add-on answer adds. */
  id: string;
  itemId: string;
  text: string;
  options: QuestionOption[];
  swing: number;
};

export type Reviewable = ParsedItem & { id: string; edited: boolean };

// ---------- which foods ----------

// Foods people pour, scoop or plate without measuring.
const LOOSE =
  /\b(pastas?|spaghetti|penne|noodles?|ramen|lasagna|mac and cheese|macaroni|pad thai|lo mein|rice|risotto|quinoa|couscous|oatmeal|cereal|granola|chili|curry|stew|stir[- ]?fry|casserole|fried rice|mashed potato(?:es)?|potatoes|fries|chips|popcorn|trail mix|nuts|almonds|cashews|peanuts|walnuts|pistachios|ice cream|gelato|salad|hummus|guacamole|peanut ?butter|almond butter|cheese cubes|smoothie|burrito bowl|rice bowl)\b/i;
const MEAT =
  /\b(chicken|turkey|steak|beef|pork|ham|lamb|salmon|tuna|cod|tilapia|fish|shrimp|brisket|ribs)\b/i;
// One thing in a wrapper: "bigger or smaller" isn't a guess anyone can improve.
const WHOLE = /\b(sandwich|burger|wrap|sub|burrito(?! bowl)|taco|hot ?dog|nuggets?|bar|shake|cake|crackers?|bites?|rolls?|egg)s?\b/i;

// Eating out, or a shared plate: see the note at the top.
const NOT_HOME =
  /\b(restaurant|take-?out|delivery|delivered|doordash|uber ?eats|grubhub|ordered|pub|bar|diner|cafe|bistro|food truck|truck|omakase|split|shared|sharing)\b|\bat an? (?:\w+ ){0,3}(?:place|spot|joint)\b|\b(?:breakfast|brunch|lunch|dinner) at (?!home\b|work\b|my\b|the office\b|noon\b|\d)/i;

// People give the count and not the size. Calories per piece: USDA, small to large.
const SIZED: { re: RegExp; said: RegExp; text: string; sizes: { label: string; calories: number }[] }[] = [
  {
    re: /\bpancakes?\b/i,
    said: /\b(small|medium|large|big|huge|giant|mini|silver dollar|inch)\b/i,
    text: 'how big were the pancakes?',
    sizes: [
      { label: 'palm-size', calories: 90 },
      { label: 'hand-size', calories: 175 },
      { label: 'plate-size', calories: 350 },
    ],
  },
  {
    re: /\bwaffles?\b/i,
    said: /\b(small|large|big|huge|giant|mini|belgian|frozen|eggos?|toaster|inch)\b/i,
    text: 'what kind of waffles?',
    sizes: [
      { label: 'toaster', calories: 95 },
      { label: 'homemade round', calories: 218 },
      { label: 'big belgian', calories: 370 },
    ],
  },
  {
    re: /\btortillas?\b(?! (?:chips?|soup))/i,
    said: /\b(small|medium|large|big|corn|street|burrito|taco|fajita|low[- ]carb|inch)\b/i,
    text: 'what size tortillas?',
    sizes: [
      { label: 'small, taco', calories: 95 },
      { label: 'medium', calories: 145 },
      { label: 'big, burrito', calories: 290 },
    ],
  },
];

// Fat that gets left out of the sentence. `missing` reads the parsed numbers,
// so nobody is asked about dressing the parser already counted.
const FAT = { protein: 0, carbs: 0 };
const ADDONS: {
  re: RegExp;
  not: RegExp;
  /** Anything in the sentence that already answers it. */
  said: RegExp;
  missing: (item: ParsedItem) => boolean;
  text: (food: string) => string;
  options: QuestionOption[];
}[] = [
  {
    re: /\bsalad\b/i,
    not: /\b(potato|pasta|macaroni|tuna|egg|chicken|fruit|caesar)\b/i,
    said: /\b(dress(?:ing|ed)|ranch|vinaigrette|caesar|oil|balsamic|plain|dry)\b/i,
    missing: (i) => i.fat < 6,
    text: () => 'any dressing on the salad?',
    options: [
      { label: 'none' },
      { label: 'a drizzle', add: { name: 'Salad dressing', qty: '1 tbsp', calories: 65, protein: 0.2, carbs: 1.5, fat: 6.5 } },
      { label: 'plenty', add: { name: 'Salad dressing', qty: '3 tbsp', calories: 195, protein: 0.6, carbs: 4.5, fat: 19.5 } },
    ],
  },
  {
    re: /\b(broccoli|green beans|asparagus|brussels sprouts|zucchini|cauliflower|mushrooms|spinach|kale|peppers|vegetables|veggies)\b/i,
    not: /\b(salad|soup|raw|steamed|smoothie|platter|stir[- ]?fry|pasta|pizza|sandwich|wrap|bowl)\b/i,
    said: /\b(oil|butter|steamed|raw|plain|boiled|air[- ]?fried|microwaved?|smoothie|salad|soup)\b/i,
    missing: (i) => i.fat < 3,
    text: (food) => `any oil or butter on the ${food}?`,
    options: [
      { label: 'none' },
      { label: 'a little', add: { name: 'Oil or butter', qty: '1 tsp', calories: 37, ...FAT, fat: 4.2 } },
      { label: 'a good glug', add: { name: 'Oil or butter', qty: '1 tbsp', calories: 112, ...FAT, fat: 12.5 } },
    ],
  },
  {
    re: /\b(bagel|baked potato|sweet potato)\b/i,
    not: /\b(sandwich|fries|chips|everything bagel with)\b/i,
    said: /\b(butter|oil|cream cheese|jam|jelly|lox|egg|eggs|avocado|sour cream|cheese|hummus|honey|plain|dry|with)\b/i,
    missing: (i) => i.fat < 4,
    text: (food) => `any butter on the ${food}?`,
    options: [
      { label: 'none' },
      { label: 'a little', add: { name: 'Butter', qty: '1 tsp', calories: 34, ...FAT, fat: 3.8 } },
      { label: 'plenty', add: { name: 'Butter', qty: '1 tbsp', calories: 102, protein: 0.1, carbs: 0, fat: 11.5 } },
    ],
  },
];

// ---------- did they already say? ----------

const PHRASE_BREAK = /[,;&+()]|\b(?:and|with|on|then|plus|in|over|or)\b/;
const COUNTS =
  /^(?:x?\d[\d./]*[a-z]*|[½¼¾⅓⅔]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|couple|dozen|half|quarter|thirds?|cups?|oz|ounces?|lbs?|pounds?|grams?|tbsps?|tablespoons?|tsps?|teaspoons?|spoonfuls?|slices?|handfuls?|scoops?|pieces?|cans?|fillets?)$/;

/**
 * Whether the sentence gives an amount for this food. "a bowl", "some" and
 * "a plate of" don't count: those are the cases worth asking about. The same
 * phrase rule as parse-meal's amount.ts, so "2 eggs and rice" doesn't vouch
 * for the rice.
 */
export function saidHowMuch(sentence: string, food: string): boolean {
  const phrases = sentence
    .toLowerCase()
    .split(PHRASE_BREAK)
    .map((s) => s.split(/[^a-z0-9./½¼¾⅓⅔]+/).filter(Boolean));
  const keys = food.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2).map(stem);
  const mine = phrases.filter((words) => words.some((w) => keys.includes(stem(w))));
  // A typo we can't line up: any number at all gets the benefit of the doubt.
  return (mine.length ? mine : phrases).some((words) => words.some((w) => COUNTS.test(w)));
}

function stem(w: string): string {
  return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
}

// ---------- amounts ----------

const CUP_STOPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
const OZ_STOPS = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24];
const SPOON_STOPS = [0.5, 1, 2, 3, 4, 6, 8];

function stopsFor(unit: string): number[] | null {
  if (/^cups?\b/i.test(unit)) return CUP_STOPS;
  if (/^(oz|ounces?)\b/i.test(unit)) return OZ_STOPS;
  if (/^(tbsps?|tablespoons?)\b/i.test(unit)) return SPOON_STOPS;
  return null;
}

/** "1 fillet (6 oz)" and "1 big bowl (~2.5 cups)" hold the useful amount in the brackets. */
function measured(qty: string): { n: number; unit: string; stops: number[] } | null {
  const inner = qty.match(/\((?:about |around |~)?\s*([^)]*)\)/i)?.[1];
  for (const part of [inner, qty.replace(/\([^)]*\)/g, '').replace(/\b(cooked|dry)\b/gi, '')]) {
    if (!part || !/^\s*[\d.½¼¾⅓⅔]/.test(part)) continue;
    const { n, unit } = readAmount(part);
    const stops = stopsFor(unit);
    if (stops) return { n, unit: unit.split(/\s/)[0], stops };
  }
  return null;
}

function nearest(stops: number[], want: number): number {
  return stops.reduce((best, s) => (Math.abs(Math.log(s / want)) < Math.abs(Math.log(best / want)) ? s : best));
}

function amountOptions(item: ParsedItem): QuestionOption[] {
  const m = measured(item.qty);
  if (m) {
    const below = m.stops.filter((s) => s < m.n * 0.9);
    const above = m.stops.filter((s) => s > m.n * 1.1);
    if (below.length && above.length) {
      const label = (n: number) => writeAmount({ n, unit: m.unit });
      const low = nearest(below, (m.n * 2) / 3);
      const high = nearest(above, m.n * 1.5);
      return [
        { label: label(low), factor: low / m.n, qty: label(low) },
        { label: label(m.n), guess: true, factor: 1 },
        { label: label(high), factor: high / m.n, qty: label(high) },
      ];
    }
  }
  const was = item.qty || '1 serving';
  return [
    { label: 'smaller', factor: 2 / 3, qty: `${was}, small` },
    { label: 'about average', guess: true, factor: 1 },
    { label: 'bigger', factor: 1.5, qty: `${was}, big` },
  ];
}

// ---------- building the questions ----------

/** Two at most, one per food, biggest difference first. Usually none. */
export function questionsFor(sentence: string, items: Reviewable[]): Question[] {
  if (NOT_HOME.test(sentence)) return [];
  const found: Question[] = [];
  for (const item of items) {
    const unsure = item.confidence !== 'high' && (item.source === 'estimate' || item.source === 'database');
    if (!unsure || item.edited || !(item.calories > 0)) continue;
    const best = [sizeQuestion(sentence, item), amountQuestion(sentence, item), addonQuestion(sentence, item)]
      .filter((q) => q !== null)
      .sort((a, b) => b.swing - a.swing)[0];
    if (best) found.push(best);
  }
  return found
    .sort((a, b) => b.swing - a.swing)
    // "chips, then more chips" is two rows; asking the same thing twice is one too many.
    .filter((q, i, all) => all.findIndex((o) => o.text === q.text) === i)
    .slice(0, MAX_QUESTIONS);
}

function sizeQuestion(sentence: string, item: Reviewable): Question | null {
  const kind = SIZED.find((k) => k.re.test(item.name));
  if (!kind || kind.said.test(sentence)) return null;
  const { n, unit } = readAmount(item.qty);
  // "1 stack" or "1 serving" isn't a count of pancakes.
  if (unit.startsWith('×') || !(kind.re.test(unit) || /^(small|medium|large|whole|round)?$/i.test(unit))) return null;
  const each = item.calories / n;
  const guess = kind.sizes.reduce((a, b) =>
    Math.abs(Math.log(b.calories / each)) < Math.abs(Math.log(a.calories / each)) ? b : a
  );
  const food = kind.re.exec(item.name)![0].toLowerCase();
  const options = kind.sizes.map((s) =>
    s === guess
      ? { label: s.label, guess: true, factor: 1 }
      : {
          label: s.label,
          factor: s.calories / guess.calories,
          qty: `${writeAmount({ n, unit: food })} (${s.label})`,
        }
  );
  return ask(item, 'size', kind.text, options, MIN_SWING);
}

function amountQuestion(sentence: string, item: Reviewable): Question | null {
  if (SIZED.some((k) => k.re.test(item.name))) return null;
  if (WHOLE.test(item.name) || !(LOOSE.test(item.name) || MEAT.test(item.name))) return null;
  if (saidHowMuch(sentence, item.name)) return null;
  const options = amountOptions(item);
  const dish = item.qty.match(/\b(bowl|plate)\b/i)?.[1].toLowerCase();
  const text =
    options[1].label === 'about average' && dish
      ? `how big was the ${dish}?`
      : `${item.name.replace(/\s*\([^)]*\)/g, '').toLowerCase()}: about how much?`;
  return ask(item, 'amount', text, options, MIN_SWING);
}

function addonQuestion(sentence: string, item: Reviewable): Question | null {
  const kind = ADDONS.find((k) => k.re.test(item.name) && !k.not.test(item.name));
  if (!kind || kind.said.test(sentence) || !kind.missing(item)) return null;
  const food = kind.re.exec(item.name)![0].toLowerCase();
  return ask(item, 'addon', kind.text(food), kind.options, MIN_ADDON_SWING);
}

function ask(item: Reviewable, kind: string, text: string, options: QuestionOption[], min: number): Question | null {
  const values = options.map((o) => (o.add ? o.add.calories : item.calories * (o.factor ?? 0)));
  const swing = Math.max(...values) - Math.min(...values);
  return swing >= min ? { id: `${item.id}:${kind}`, itemId: item.id, text, options, swing } : null;
}

// ---------- answering ----------

/**
 * The meal with a question answered. `base` is the item as parsed, so changing
 * an answer rescales from the original and never compounds; `null` un-answers.
 */
export function answer(
  items: Reviewable[],
  question: Question,
  base: Reviewable,
  option: QuestionOption | null
): Reviewable[] {
  const rest = items.filter((i) => i.id !== question.id);
  return rest.flatMap((item) => {
    if (item.id !== question.itemId) return [item];
    if (option?.add) return [item, addedRow(question.id, option.add)];
    if (option?.factor === undefined) return question.options.some((o) => o.factor !== undefined) ? [base] : [item];
    const f = option.factor;
    return [
      {
        ...base,
        qty: option.qty ?? base.qty,
        calories: round1(base.calories * f),
        protein: round1(base.protein * f),
        carbs: round1(base.carbs * f),
        fat: round1(base.fat * f),
        sugar: base.sugar === null ? null : round1(base.sugar * f),
        fiber: base.fiber === null ? null : round1(base.fiber * f),
        // The portion isn't a guess any more. A "low" stays: an unspecified
        // homemade dish is still a rough estimate at any size.
        confidence: base.confidence === 'medium' ? ('high' as const) : base.confidence,
      },
    ];
  });
}

function addedRow(id: string, add: NonNullable<QuestionOption['add']>): Reviewable {
  return {
    id,
    edited: false,
    ...add,
    sugar: null,
    fiber: null,
    source: 'estimate',
    confidence: 'high',
    food_id: null,
    matched_name: null,
    note: '',
    phrase: add.name.toLowerCase(),
  };
}

/** Questions still worth showing: not once their food, or the row they added, was removed or fixed by hand. */
export function openQuestions(questions: Question[], items: Reviewable[]): Question[] {
  return questions.filter((q) => {
    const item = items.find((i) => i.id === q.itemId);
    return !!item && !item.edited && !items.some((i) => i.id === q.id && i.edited);
  });
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
