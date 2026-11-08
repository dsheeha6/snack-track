// Does the sentence state an amount of this food? (2026-11-08)
//
// A locked plain-food line is only used when it does. The prompt says the same
// thing, but the model locks "some walnuts" and "a big bowl of pasta" anyway,
// and a fixed number on a guessed amount looks more certain than it is.
//
// The sentence is cut into phrases at words like "and" and "with", so the "2" in
// "2 eggs and toast" can't vouch for the toast. Then the few words before the
// food are read for a number or a measure.

const SEPARATORS = /[,;&+()]|\b(?:and|with|on|then|plus|in|over|or)\b/;
const WINDOW = 5;
const NUMBER_WORDS = new Set([
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "couple", "dozen", "half", "quarter", "third",
]);
const MEASURES = new Set([
  "cup", "cups", "oz", "ounce", "ounces", "lb", "lbs", "pound", "pounds", "gram", "grams",
  "tbsp", "tbs", "tablespoon", "tablespoons", "tsp", "teaspoon", "teaspoons",
  "spoon", "spoons", "spoonful", "spoonfuls", "slice", "slices", "handful", "handfuls",
  "stick", "sticks", "piece", "pieces",
]);
const VAGUE = new Set([
  "some", "few", "little", "bit", "bunch", "lots", "lot", "bowl", "bowls", "plate", "plates",
  "side", "big", "huge", "giant",
]);
const SIZES = new Set(["small", "medium", "large"]);

function isNumber(word: string) {
  return NUMBER_WORDS.has(word) || (/\d/.test(word) && !word.endsWith("%"));
}

function matches(word: string, key: string) {
  if (word.includes(key)) return true;
  if (key.length < 5 || Math.abs(word.length - key.length) > 1) return false;
  let i = 0;
  while (i < word.length && i < key.length && word[i] === key[i]) i++;
  return word.slice(i + 1) === key.slice(i + 1) || word.slice(i) === key.slice(i + 1) ||
    word.slice(i + 1) === key.slice(i);
}

/** True when a food sold as one whole piece can be counted by "a" or "an". */
function comesWhole(unit: string) {
  return /^1 (medium|large|whole|muffin|tortilla|pancake|date)$/.test(unit);
}

function phraseStatesAmount(words: string[], at: number, unit: string) {
  const before = words.slice(Math.max(0, at - WINDOW), at);
  const unitWords = unit.toLowerCase().split(/[^a-z]+/);
  for (const w of before) {
    if (VAGUE.has(w)) return false;
    if (SIZES.has(w) && !unitWords.includes(w)) return false;
  }
  if (before.some((w) => isNumber(w) || MEASURES.has(w))) return true;
  // "eggs x3", "salmon 8 oz"
  if (words.slice(at + 1, at + 3).some((w) => /^x?\d/.test(w) && !w.endsWith("%"))) return true;
  // "a banana", "a fried egg": the article has to sit right by the food.
  return comesWhole(unit) && before.slice(-2).some((w) => w === "a" || w === "an");
}

export function statesAmount(sentence: string, keys: readonly string[], unit: string) {
  const phrases = sentence.toLowerCase().replace(/[’‘`]/g, "'").split(SEPARATORS);
  for (const phrase of phrases) {
    const words = phrase.split(/[^a-z0-9%.']+/).filter(Boolean);
    for (let at = 0; at < words.length; at++) {
      if (keys.some((k) => matches(words[at], k)) && phraseStatesAmount(words, at, unit)) return true;
    }
  }
  return false;
}
