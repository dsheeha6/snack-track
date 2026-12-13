// What someone does and doesn't eat, and whether a food fits that. Used to
// filter suggestions (suggest.ts); logging is never filtered or commented on.
//
// Built-in foods carry hand-written tags (suggest-library.ts). Someone's own
// past meals are only names, so those are read with the word lists below. Both
// lean towards leaving a food out: a missed suggestion costs nothing, and a
// wrong one can matter. Names still can't prove what's in a dish, which is why
// the sheet says to check.
//
// Stored at profiles.food_preferences.eating (jsonb), so no migration.

/** What a food contains, or often does. */
export type Contains =
  | 'poultry'
  | 'beef'
  | 'pork'
  | 'meat' // lamb, deli, unspecified
  | 'fish'
  | 'shellfish'
  | 'dairy'
  | 'egg'
  | 'gluten'
  | 'soy'
  | 'sesame'
  | 'peanut'
  | 'treenut'
  | 'honey';

export type Diet = 'anything' | 'pescatarian' | 'vegetarian' | 'vegan';
export type Avoid = Exclude<Contains, 'poultry' | 'meat' | 'honey'>;

export type EatingPrefs = {
  diet: Diet;
  avoid: Avoid[];
  /** As typed, separated by commas. */
  dislikes: string;
};

export const EATS_ANYTHING: EatingPrefs = { diet: 'anything', avoid: [], dislikes: '' };

export const DIETS: { value: Diet; label: string }[] = [
  { value: 'anything', label: 'anything' },
  { value: 'pescatarian', label: 'pescatarian' },
  { value: 'vegetarian', label: 'vegetarian' },
  { value: 'vegan', label: 'vegan' },
];

export const AVOIDS: { value: Avoid; label: string }[] = [
  { value: 'dairy', label: 'dairy' },
  { value: 'egg', label: 'eggs' },
  { value: 'gluten', label: 'gluten' },
  { value: 'peanut', label: 'peanuts' },
  { value: 'treenut', label: 'tree nuts' },
  { value: 'soy', label: 'soy' },
  { value: 'sesame', label: 'sesame' },
  { value: 'fish', label: 'fish' },
  { value: 'shellfish', label: 'shellfish' },
  { value: 'pork', label: 'pork' },
  { value: 'beef', label: 'beef' },
];

const LAND_MEAT: Contains[] = ['poultry', 'beef', 'pork', 'meat'];
const DIET_SKIPS: Record<Diet, Contains[]> = {
  anything: [],
  pescatarian: LAND_MEAT,
  vegetarian: [...LAND_MEAT, 'fish', 'shellfish'],
  vegan: [...LAND_MEAT, 'fish', 'shellfish', 'dairy', 'egg', 'honey'],
};

export function readEating(foodPreferences: unknown): EatingPrefs {
  const raw = (foodPreferences as { eating?: Partial<Record<keyof EatingPrefs, unknown>> } | null)?.eating;
  if (!raw || typeof raw !== 'object') return EATS_ANYTHING;
  const avoid = Array.isArray(raw.avoid) ? raw.avoid : [];
  return {
    diet: DIETS.find((d) => d.value === raw.diet)?.value ?? 'anything',
    avoid: AVOIDS.map((a) => a.value).filter((a) => avoid.includes(a)),
    dislikes: typeof raw.dislikes === 'string' ? raw.dislikes : '',
  };
}

/** "vegetarian, no soy + 2 more", or null when nothing is set. */
export function eatingLabel(prefs: EatingPrefs): string | null {
  const noes = [
    ...AVOIDS.filter((a) => prefs.avoid.includes(a.value)).map((a) => a.label),
    ...splitDislikes(prefs.dislikes),
  ];
  const shown = noes.slice(0, 2).join(' or ');
  const more = noes.length > 2 ? ` + ${noes.length - 2} more` : '';
  const parts = [prefs.diet === 'anything' ? '' : prefs.diet, shown && `no ${shown}${more}`].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function splitDislikes(typed: string): string[] {
  return typed
    .split(/[,;\n]/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length > 1);
}

// Typing a whole group ("seafood") should skip the group, not just foods with
// that word in the name.
const GROUPS: Record<string, Contains[]> = {
  seafood: ['fish', 'shellfish'],
  meat: LAND_MEAT,
  'red meat': ['beef', 'pork', 'meat'],
  poultry: ['poultry'],
  milk: ['dairy'],
  cheese: ['dairy'],
  lactose: ['dairy'],
  wheat: ['gluten'],
  nuts: ['peanut', 'treenut'],
  nut: ['peanut', 'treenut'],
  ...Object.fromEntries(AVOIDS.flatMap((a) => [[a.label, [a.value]], [a.value, [a.value]]])),
};

/** A check for one person's preferences: true when the food is fine to suggest. */
export function eatingFilter(prefs: EatingPrefs): (name: string, tags?: Contains[]) => boolean {
  const skips = new Set<Contains>([...DIET_SKIPS[prefs.diet], ...prefs.avoid]);
  const words: RegExp[] = [];
  for (const d of splitDislikes(prefs.dislikes)) {
    GROUPS[d]?.forEach((c) => skips.add(c));
    words.push(wordMatch(d));
  }
  return (name, tags) => {
    if (words.some((w) => w.test(name))) return false;
    if (skips.size === 0) return true;
    return !(tags ?? containsFromName(name)).some((c) => skips.has(c));
  };
}

/** "mushrooms" also finds "mushroom", and the other way round; "ham" doesn't find "hamburger". */
function wordMatch(typed: string): RegExp {
  const stem = typed
    .replace(/ies$/, 'y')
    .replace(/(o|sh|ch|x|ss)es$/, '$1')
    .replace(/([^s])s$/, '$1')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = stem.endsWith('y') ? `${stem.slice(0, -1)}(y|ies)` : `${stem}(s|es)?`;
  return new RegExp(`(^|[^a-z])${body}($|[^a-z])`, 'i');
}

// Word beginnings, so "cheese" also finds "cheeseburger". A trailing \b means
// the whole word only.
const WORDS: Record<Contains, string> = {
  poultry: 'chicken|turkey|duck|wings|nugget|shawarma',
  beef:
    'beef|steak|burger|cheeseburger|hamburger|brisket|meatball|meatloaf|bolognese|tartare|carne|barbacoa|birria|meat sauce|jerky|' +
    'chili\\b(?! (crisp|lime|oil|flake|pepper|sauce|powder))',
  pork:
    'pork|bacon|ham\\b|sausage|salami|pepperoni|prosciutto|chorizo|carnitas|al pastor|pastor|pancetta|ribs?\\b|brat|' +
    'hot dog|italian sub|dumpling|gyoza|carbonara|jambalaya|gumbo',
  meat: 'meat|lamb|gyro|goat|veal|bison|venison|deli\\b|pate\\b|kebab|lasagna|italian sub',
  fish:
    'fish|salmon|tuna|cod\\b|tilapia|halibut|trout|sardine|anchov|caesar|poke\\b|sushi|sashimi|mahi|lox\\b|snapper|' +
    'sea bass|seafood|pad thai|worcestershire',
  shellfish:
    'shellfish|shrimp|prawn|crab|lobster|scallop|clam|oyster|mussel|calamari|squid|octopus|crawfish|gumbo|paella|' +
    'jambalaya|sushi|seafood|pad thai',
  dairy:
    'milk|cheese|cheesy|cheddar|mozzarella|parm|feta|brie\\b|provolone|ricotta|gouda|queso|burrata|paneer|cream|butter|' +
    'yogurt|skyr|kefir|whey|latte|cappuccino|flat white|mocha|gelato|custard|pudding|pizza|quesadilla|lasagna|alfredo|' +
    'mac and|mac n|mac &|chocolate|kitkat|kit kat|caesar|ranch|tikka|ghee|pancake|waffle|muffin|cake|cookie|brownie|' +
    'croissant|biscuit|aligot|tzatziki|chowder|risotto|nacho|chilaquiles|burrito|protein (bar|shake|powder|ice)|shake\\b|' +
    'smoothie|dessert|uncrustable|mashed potato',
  egg:
    'eggs?\\b|omelet|frittata|quiche|mayo|aioli|hollandaise|caesar|pancake|waffle|cake|cookie|brownie|muffin|french toast|' +
    'custard|shakshuka|carbonara|fried rice|ramen|meatball|meatloaf|challah|pad thai|banana bread|zucchini bread|gelato|' +
    'ice cream|rx ?bar|breakfast burrito',
  gluten:
    'bread|toast|bagel|buns?\\b|rolls?\\b(?!-up)|sandwich|subs?\\b|wrap|pita|naan|pasta|spaghetti|penne|rigatoni|mac and|' +
    'mac n|mac &|noodle|ramen|udon|lasagna|couscous|pizza|burger|cheeseburger|hamburger|cracker|pancake|waffle|cake|' +
    'cookie|oreo|brownie|muffin|croissant|pastry|pie\\b|cereal|granola|oat|soy sauce|teriyaki|stir fry|dumpling|gyoza|' +
    'breaded|fried chicken|nugget|tortilla|burrito\\b(?! bowl)|quesadilla|fajita|beer|pretzel|flour|wheat|barley|seitan|' +
    'farro|bulgur|tabbouleh|uncrustable|kitkat|kit kat|donut|doughnut|hot dog|gyro|falafel|curds|baguette|biscuit|' +
    'schnitzel|nekot|sourdough|mock|meatball|meatloaf|ravioli|gnocchi|carbonara|bolognese|alfredo|quiche',
  soy:
    'soy|tofu|tempeh|edamame|miso|teriyaki|stir fry|sushi|poke\\b|ramen|dumpling|gyoza|mock|oreo|satay|pad thai|fried rice|' +
    'chocolate|protein bar',
  sesame:
    'sesame|tahini|hummus|falafel|bagel|halva|poke\\b|sushi|teriyaki|stir fry|dumpling|gyoza|buns?\\b|burger\\b(?! bowl)|' +
    'cheeseburger|hamburger|shawarma|ramen|everything',
  peanut: 'peanut|satay|pad thai|nekot|uncrustable|trail mix|granola|rx ?bar|protein bar|reese|snickers|pb\\b|pb&j|mixed nuts',
  treenut:
    'almond|cashew|walnut|pecan|pistachio|hazelnut|macadamia|nuts?\\b|nutella|granola|trail mix|pesto|praline|marzipan|' +
    'rx ?bar|protein bar|baklava|tikka|korma',
  honey: 'honey',
};
const MATCHERS = Object.entries(WORDS).map(([c, w]) => [c as Contains, new RegExp(`(^|[^a-z])(${w})`, 'i')] as const);

export function containsFromName(name: string): Contains[] {
  // Names that would trip the lists above while meaning something else.
  const text = name
    .toLowerCase()
    .replace(/\b(vegan|plant[- ]based|beyond|impossible|veggie|vegetarian|black bean) (burger|patty|sausage|hot dog|meatball)s?/g, 'mock')
    .replace(/\b(oat|soy|almond|cashew|coconut|rice) ?milk/g, '$1')
    .replace(/\b(peanut|almond|cashew|apple|nut|sunflower) butter/g, '$1')
    .replace(/\bcoconut cream/g, 'coconut')
    .replace(/\b(turkey|chicken) (bacon|sausage|burger|patty|ham|pepperoni|jerky|chili)/g, '$1')
    .replace(/\b(turkey|chicken) meatball/g, '$1 breaded egg')
    .replace(/\brice (noodle|cracker|cake)/g, 'rice')
    .replace(/\bgraham crackers?/g, 'wheat honey');
  return MATCHERS.filter(([, re]) => re.test(text)).map(([c]) => c);
}
