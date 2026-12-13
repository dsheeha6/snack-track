// The built-in foods suggestions are drawn from, next to the person's own past
// meals. Started from reference/prototype/suggest.py, with bigger plates added
// because nothing there went past 700 calories. Numbers are ordinary estimates
// for the portion named; evals/suggest_check.mjs checks they add up.

import type { Contains } from '@/lib/eating';
import type { MealSlot } from '@/lib/meals';

export type Effort = 'no cook' | '5 min' | '10 min' | '20 min' | '25 min' | '30 min' | '35 min' | 'reheat' | 'order';

export type LibraryFood = {
  name: string;
  qty: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  slots: MealSlot[];
  effort: Effort;
  /** Two foods of one family never share a set, so three cards are three ideas. */
  family: string;
  /**
   * What's in it, including what's often in it: a teriyaki plate is tagged for
   * gluten and sesame though some have neither.
   */
  contains: Contains[];
};

type Row = [string, string, number, number, number, number, MealSlot[], Effort, string, Contains[]];

const B: MealSlot = 'breakfast';
const L: MealSlot = 'lunch';
const D: MealSlot = 'dinner';
const S: MealSlot = 'snacks';

// name, amount, cal, protein, carbs, fat, meals, effort, family, contains
const ROWS: Row[] = [
  // breakfast
  ['Greek yogurt bowl with berries + honey', '1.5 cups nonfat', 300, 30, 40, 1, [B, S], 'no cook', 'dairy', ['dairy', 'honey']],
  ['Egg white scramble with 2 whole eggs + spinach', '1 big pan', 260, 30, 3, 14, [B, L], '10 min', 'eggs', ['egg', 'dairy']],
  ['Oatmeal with protein powder + banana', '1 cup dry oats', 430, 32, 62, 7, [B], '5 min', 'grains', ['gluten', 'dairy', 'soy']],
  ['Cottage cheese with pineapple', '1 cup', 220, 26, 20, 3, [B, S], 'no cook', 'dairy', ['dairy']],
  ['Protein shake with banana', '1 scoop + fruit', 280, 30, 32, 3, [B, S], 'no cook', 'shake', ['dairy', 'soy']],
  ['Avocado toast with 2 eggs', '2 slices', 480, 22, 34, 28, [B, L], '10 min', 'eggs', ['gluten', 'egg', 'sesame']],
  ['Overnight oats with peanut butter', '1 jar', 520, 20, 60, 22, [B], 'no cook', 'grains', ['gluten', 'dairy', 'peanut']],
  ['Turkey bacon + egg wrap', '1 wrap', 380, 28, 30, 16, [B, L], '10 min', 'eggs', ['poultry', 'egg', 'gluten', 'dairy']],
  ['Bagel with cream cheese + smoked salmon', '1 bagel', 480, 26, 56, 17, [B], '5 min', 'bagel', ['gluten', 'dairy', 'fish', 'sesame']],
  ['Breakfast burrito with egg, potato + cheese', '1 large', 680, 32, 66, 32, [B], 'order', 'mexican', ['egg', 'dairy', 'gluten']],
  ['Pancakes with 3 eggs on the side', '3 pancakes', 720, 31, 82, 29, [B], '20 min', 'pancakes', ['gluten', 'egg', 'dairy']],
  ['Peanut butter banana toast', '2 slices', 450, 15, 58, 18, [B, S], '5 min', 'toast', ['gluten', 'peanut']],
  ['Tofu scramble with potatoes', '1 big pan', 430, 26, 42, 18, [B], '20 min', 'tofu', ['soy']],
  ['Soy yogurt with berries + pumpkin seeds', '1.5 cups', 330, 18, 34, 14, [B, S], 'no cook', 'soy yogurt', ['soy']],
  ['Rice porridge with banana + maple', '1 big bowl', 390, 8, 82, 4, [B], '20 min', 'porridge', []],
  ['Sweet potato + black bean hash', '1 big pan', 440, 15, 70, 12, [B], '20 min', 'hash', []],
  ['Pea protein smoothie with mango', '1 large glass', 320, 27, 46, 4, [B, S], '5 min', 'smoothie', []],

  // lunch
  ['Chicken burrito bowl, no cheese', 'rice, beans, salsa', 620, 48, 72, 14, [L, D], 'order', 'mexican', ['poultry']],
  ['Turkey + provolone sandwich', '1 on sourdough', 520, 34, 52, 18, [L], '5 min', 'sandwich', ['poultry', 'gluten', 'dairy', 'egg']],
  ['Tuna and rice bowl', '2 packets + 1 cup rice', 480, 42, 55, 8, [L, D], '10 min', 'fish', ['fish', 'soy', 'gluten', 'sesame', 'egg']],
  ['Big chicken salad, vinaigrette', '8 oz chicken', 430, 40, 18, 22, [L, D], '10 min', 'salad', ['poultry']],
  ['Leftover chicken + sweet potato', '1 plate', 520, 45, 55, 10, [L, D], 'reheat', 'meat+starch', ['poultry']],
  ['Poke bowl', '1 regular', 560, 38, 68, 14, [L, D], 'order', 'fish', ['fish', 'soy', 'sesame', 'gluten', 'shellfish']],
  ['Chicken shawarma plate', 'with rice + salad', 700, 50, 60, 26, [L, D], 'order', 'mediterranean', ['poultry', 'sesame', 'dairy', 'gluten']],
  ['Egg salad on sourdough', '2 slices', 470, 24, 44, 22, [L], '10 min', 'eggs', ['egg', 'gluten']],
  ['Chicken caesar wrap', '1 large', 550, 38, 45, 24, [L], 'order', 'sandwich', ['poultry', 'gluten', 'dairy', 'egg', 'fish']],
  ['Burrito bowl with double chicken + guac', '1 bowl', 930, 72, 82, 36, [L, D], 'order', 'mexican', ['poultry', 'dairy']],
  ['Italian sub', '1 foot-long', 960, 48, 92, 44, [L], 'order', 'sandwich', ['pork', 'meat', 'beef', 'dairy', 'gluten']],
  ['Lentil soup with bread', '2 cups + 1 roll', 460, 24, 74, 8, [L, D], 'reheat', 'stew', ['gluten']],
  ['Falafel pita with hummus', '1 pita', 620, 20, 76, 26, [L, D], 'order', 'mediterranean', ['gluten', 'sesame']],
  ['Black bean burrito bowl with guac', 'rice, beans, salsa', 680, 21, 98, 23, [L, D], 'order', 'mexican bowl', []],
  ['Margherita pizza', '3 slices', 750, 33, 92, 28, [L, D], 'order', 'pizza', ['dairy', 'gluten']],
  ['Baked potato with beans + salsa', '1 large', 480, 18, 96, 3, [L, D], 'reheat', 'potato', []],
  ['Quinoa salad with chickpeas + avocado', '1 big bowl', 560, 19, 72, 22, [L, D], '20 min', 'grain salad', []],

  // dinner
  ['Salmon, rice + broccoli', '6 oz fillet', 620, 45, 55, 22, [D], '25 min', 'fish', ['fish']],
  ['Chicken breast, jasmine rice + green beans', '8 oz chicken', 560, 55, 60, 8, [D], '25 min', 'meat+starch', ['poultry']],
  ['Lean ground turkey chili', '2 cups', 480, 42, 40, 16, [D], '30 min', 'stew', ['poultry']],
  ['Steak, baked potato + side salad', '8 oz sirloin', 700, 50, 50, 30, [D], '25 min', 'meat+starch', ['beef', 'dairy']],
  ['Shrimp stir fry with rice', '8 oz shrimp', 540, 40, 62, 12, [D], '20 min', 'asian', ['shellfish', 'soy', 'gluten', 'sesame']],
  ['Chicken thighs + roasted vegetables', '3 thighs', 620, 45, 25, 38, [D], '35 min', 'meat+starch', ['poultry']],
  ['Turkey meatballs, marinara + pasta', '6 meatballs', 650, 45, 70, 18, [D], '25 min', 'pasta', ['poultry', 'gluten', 'egg', 'dairy']],
  ['Cod, couscous + asparagus', '7 oz cod', 480, 42, 45, 12, [D], '25 min', 'fish', ['fish', 'gluten']],
  ['Burger bowl, no bun', '8 oz lean beef', 520, 45, 20, 28, [D], '20 min', 'meat+starch', ['beef', 'dairy']],
  ['Tofu and vegetable rice bowl', '1 block tofu', 480, 24, 62, 15, [D, L], '25 min', 'asian', ['soy', 'gluten', 'sesame']],
  ['Chicken quesadilla', '1 large', 680, 42, 52, 32, [D], '20 min', 'mexican', ['poultry', 'dairy', 'gluten']],
  ['Sheet pan chicken sausage + peppers + potatoes', '2 sausages', 590, 34, 52, 26, [D], '35 min', 'meat+starch', ['poultry', 'pork']],
  ['Pasta with meat sauce + parmesan', '1 big bowl', 900, 50, 106, 30, [D], '25 min', 'pasta', ['beef', 'pork', 'meat', 'gluten', 'dairy']],
  ['Cheeseburger + oven fries', '1 burger', 920, 46, 78, 47, [D], '30 min', 'burger', ['beef', 'dairy', 'gluten', 'egg', 'sesame']],
  ['Chicken tikka masala with rice + naan', '1 plate', 980, 56, 104, 37, [D], 'order', 'curry', ['poultry', 'dairy', 'gluten', 'treenut', 'egg']],
  ['Steak fajitas with rice + beans', '3 tortillas', 890, 58, 92, 32, [D], '30 min', 'mexican', ['beef', 'gluten', 'dairy']],
  ['Teriyaki chicken with a double scoop of rice', '1 plate', 850, 54, 118, 17, [D, L], 'order', 'asian', ['poultry', 'soy', 'gluten', 'sesame', 'honey']],
  ['Chickpea curry with rice', '1 bowl', 610, 20, 88, 20, [D, L], '25 min', 'curry', []],
  ['Lentil pasta with marinara', '1 big bowl', 540, 33, 84, 9, [D, L], '20 min', 'lentil pasta', []],
  ['Tempeh stir fry with rice', '6 oz tempeh', 690, 41, 78, 24, [D], '20 min', 'tempeh', ['soy', 'gluten', 'sesame']],
  ['Paneer curry with rice', '1 plate', 780, 30, 82, 37, [D], 'order', 'paneer', ['dairy', 'treenut']],

  // snacks and small plates
  ['Nonfat Greek yogurt', '1 cup', 130, 22, 9, 0, [S, B], 'no cook', 'dairy', ['dairy']],
  ['Cottage cheese', '1 cup', 160, 25, 8, 3, [S], 'no cook', 'dairy', ['dairy']],
  ['Whey shake with water', '1 scoop', 130, 25, 4, 2, [S], 'no cook', 'shake', ['dairy', 'soy']],
  ['Beef jerky', '2 oz', 160, 26, 10, 2, [S], 'no cook', 'jerky', ['beef', 'meat', 'soy', 'gluten']],
  ['Turkey roll-ups', '6 slices', 150, 24, 2, 5, [S], 'no cook', 'deli', ['poultry']],
  ['Protein bar', '1 bar', 210, 20, 22, 7, [S], 'no cook', 'bar', ['dairy', 'soy', 'peanut', 'treenut', 'gluten', 'egg']],
  ['Apple with peanut butter', '1 apple + 1 tbsp', 190, 4, 28, 8, [S], 'no cook', 'fruit', ['peanut']],
  ['Banana', '1 medium', 105, 1, 27, 0, [S], 'no cook', 'fruit', []],
  ['Rice cakes with deli turkey', '3 cakes', 200, 20, 24, 3, [S], 'no cook', 'deli', ['poultry', 'meat']],
  ['Edamame', '1 cup shelled', 190, 17, 14, 8, [S], '5 min', 'veg', ['soy']],
  ['Skyr with honey', '1 cup', 200, 24, 24, 0, [S, B], 'no cook', 'dairy', ['dairy', 'honey']],
  ['Almonds', '1 oz', 170, 6, 6, 15, [S], 'no cook', 'nuts', ['treenut']],
  ['String cheese', '2 sticks', 160, 14, 2, 12, [S], 'no cook', 'cheese', ['dairy']],
  ['Chocolate milk', '2 cups', 300, 16, 50, 5, [S], 'no cook', 'drink', ['dairy', 'soy']],
  ['Popcorn', '4 cups air-popped', 120, 4, 24, 2, [S], '5 min', 'popcorn', []],
  ['Hard boiled eggs', '3 eggs', 210, 18, 2, 15, [S], 'no cook', 'eggs', ['egg']],
  ['Protein ice cream', '1 pint', 320, 32, 44, 6, [S], 'no cook', 'dessert', ['dairy', 'egg', 'soy']],
  ['Tuna packet + crackers', '1 packet', 250, 28, 20, 6, [S, L], 'no cook', 'fish', ['fish', 'gluten', 'soy']],
  ['Hummus with carrots + pita', '1/3 cup hummus', 290, 10, 36, 12, [S], 'no cook', 'dip', ['sesame', 'gluten']],
  ['Trail mix', '1/3 cup', 230, 7, 22, 13, [S], 'no cook', 'nuts', ['peanut', 'treenut', 'dairy', 'soy']],
  ['Roasted chickpeas', '1/2 cup', 190, 9, 27, 5, [S], 'no cook', 'chickpeas', []],
  ['Pea protein shake with water', '1 scoop', 120, 24, 3, 2, [S], 'no cook', 'pea shake', []],
  ['Guacamole with veggie sticks', '1/3 cup', 180, 3, 13, 14, [S], 'no cook', 'guac', []],
  ['Chips + salsa', '1.5 oz chips', 230, 3, 31, 10, [S], 'no cook', 'chips', []],
];

export const LIBRARY: LibraryFood[] = ROWS.map(
  ([name, qty, calories, protein, carbs, fat, slots, effort, family, contains]) => ({
    name,
    qty,
    calories,
    protein,
    carbs,
    fat,
    slots,
    effort,
    family,
    contains,
  })
);
