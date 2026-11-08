// Runs parse-meal/amount.ts itself against sentences with known answers.
// usage (from mobile/, for its typescript): node ../evals/variants/test_amount.mjs
import { createRequire } from "module";
import fs from "fs";
import path from "path";
const require = createRequire(path.resolve("package.json"));
const ts = require("typescript");
const src = fs.readFileSync("../supabase/functions/parse-meal/amount.ts", "utf8");
const js = ts.transpileModule(src, { compilerOptions: { target: "ES2022", module: "ESNext" } }).outputText;
const { statesAmount } = await import("data:text/javascript," + encodeURIComponent(js));

const F = {
  egg: [["egg"], "1 large"], toast: [["bread", "toast"], "1 slice"], butter: [["butter"], "1 tbsp"],
  pasta: [["pasta", "noodle"], "1 cup"], walnut: [["walnut"], "1 oz (a handful)"], almond: [["almond"], "1 oz (a handful)"],
  cashew: [["cashew"], "1 oz (a handful)"], oat: [["oat"], "1 cup"], salmon: [["salmon"], "1 oz"], rice: [["rice"], "1 cup"],
  banana: [["banana"], "1 medium"], apple: [["apple"], "1 medium"], bagel: [["bagel"], "1 medium"], milk: [["milk"], "1 cup"],
  pb: [["peanut"], "1 tbsp"], chicken: [["chicken"], "1 oz"], avocado: [["avocado"], "1 whole"], pancake: [["pancake"], "1 pancake"],
  syrup: [["syrup", "maple"], "1 tbsp"], cream: [["cream"], "1 tbsp"], yogurt: [["yogurt"], "1 cup"], blue: [["blueberr"], "1 cup"],
  string: [["string"], "1 stick or 1 oz"], beans: [["bean"], "1 cup"], turkey: [["turkey"], "1 oz"],
};
const T = [
  // locks
  ["3 eggs", "egg", true], ["3 eggz", "egg", true], ["i just had 3 eggz and toast", "egg", true],
  ["half a dozen eggs scrambled", "egg", true], ["3 large eggs", "egg", true], ["a fried egg", "egg", true],
  ["eggs x3", "egg", true], ["8 oz salmon", "salmon", true], ["salmon 8 oz", "salmon", true],
  ["2 slices of wheat toast", "toast", true], ["a slice of toast with butter", "toast", true],
  ["1 tbsp peanut butter", "pb", true], ["2 tbsp peanutbutter", "pb", true], ["a spoonful of peanut butter", "pb", true],
  ["a handful of cashews", "cashew", true], ["a couple handfuls of almonds", "almond", true],
  ["1 cup of white rice", "rice", true], ["1 cup 2% milk", "milk", true], ["6 oz chicken breast", "chicken", true],
  ["a banana", "banana", true], ["i had a banana", "banana", true], ["an apple and 1 tbsp almond butter", "apple", true],
  ["a bagel with 2 tbsp cream cheese", "bagel", true], ["a bagel with 2 tbsp cream cheese", "cream", true],
  ["half an avocado", "avocado", true], ["2 pancakes with a tablespoon of maple syrup", "pancake", true],
  ["2 pancakes with a tablespoon of maple syrup", "syrup", true], ["1 cup greek yogurt with a cup of blueberries", "blue", true],
  ["a piece of string cheese", "string", true], ["2 slices of turkey and a slice of cheese", "turkey", true],
  // no lock
  ["a slice of toast with butter", "butter", false], ["a big bowl of pasta", "pasta", false],
  ["a big bowl of pasta with chicken", "chicken", false], ["some walnuts", "walnut", false], ["a few almonds", "almond", false],
  ["a bowl of oatmeal", "oat", false], ["scrambled eggs and toast", "egg", false], ["scrambled eggs and toast", "toast", false],
  ["dinner was salmon, rice, and broccoli", "salmon", false], ["dinner was salmon, rice, and broccoli", "rice", false],
  ["2 eggs and toast", "toast", false], ["3 eggs on sourdough", "toast", false], ["cereal with milk for breakfast", "milk", false],
  ["2% milk", "milk", false], ["a huge banana", "banana", false], ["a small apple", "apple", false],
  ["a chicken sandwich", "chicken", false], ["6 oz chicken with a chipotle-style rice bowl base", "rice", false],
  ["2 tacos and a side of black beans", "beans", false], ["a little butter", "butter", false], ["a glass of milk", "milk", false],
  ["for breakfast i had oatmeal with peanutbutter", "oat", false], ["for breakfast i had oatmeal with peanutbutter", "pb", false],
];
let bad = 0;
for (const [s, f, want] of T) {
  const got = statesAmount(s, F[f][0], F[f][1]);
  if (got !== want) { bad++; console.log(`FAIL want ${want} got ${got}: "${s}" [${f}]`); }
}
console.log(`${T.length - bad} of ${T.length} pass`);
process.exit(bad ? 1 : 0);
