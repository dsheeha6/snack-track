// The built-in foods suggestions are drawn from, next to the person's own past
// meals. Started from reference/prototype/suggest.py, with bigger plates added
// because nothing there went past 700 calories. Numbers are ordinary estimates
// for the portion named; evals/suggest_check.mjs checks they add up.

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
};

type Row = [string, string, number, number, number, number, MealSlot[], Effort, string];

const B: MealSlot = 'breakfast';
const L: MealSlot = 'lunch';
const D: MealSlot = 'dinner';
const S: MealSlot = 'snacks';

// name, amount, cal, protein, carbs, fat, meals, effort, family
const ROWS: Row[] = [
  // breakfast
  ['Greek yogurt bowl with berries + honey', '1.5 cups nonfat', 300, 30, 40, 1, [B, S], 'no cook', 'dairy'],
  ['Egg white scramble with 2 whole eggs + spinach', '1 big pan', 260, 30, 3, 14, [B, L], '10 min', 'eggs'],
  ['Oatmeal with protein powder + banana', '1 cup dry oats', 430, 32, 62, 7, [B], '5 min', 'grains'],
  ['Cottage cheese with pineapple', '1 cup', 220, 26, 20, 3, [B, S], 'no cook', 'dairy'],
  ['Protein shake with banana', '1 scoop + fruit', 280, 30, 32, 3, [B, S], 'no cook', 'shake'],
  ['Avocado toast with 2 eggs', '2 slices', 480, 22, 34, 28, [B, L], '10 min', 'eggs'],
  ['Overnight oats with peanut butter', '1 jar', 520, 20, 60, 22, [B], 'no cook', 'grains'],
  ['Turkey bacon + egg wrap', '1 wrap', 380, 28, 30, 16, [B, L], '10 min', 'eggs'],
  ['Bagel with cream cheese + smoked salmon', '1 bagel', 480, 26, 56, 17, [B], '5 min', 'bagel'],
  ['Breakfast burrito with egg, potato + cheese', '1 large', 680, 32, 66, 32, [B], 'order', 'mexican'],
  ['Pancakes with 3 eggs on the side', '3 pancakes', 720, 31, 82, 29, [B], '20 min', 'pancakes'],
  ['Peanut butter banana toast', '2 slices', 450, 15, 58, 18, [B, S], '5 min', 'toast'],

  // lunch
  ['Chicken burrito bowl, no cheese', 'rice, beans, salsa', 620, 48, 72, 14, [L, D], 'order', 'mexican'],
  ['Turkey + provolone sandwich', '1 on sourdough', 520, 34, 52, 18, [L], '5 min', 'sandwich'],
  ['Tuna and rice bowl', '2 packets + 1 cup rice', 480, 42, 55, 8, [L, D], '10 min', 'fish'],
  ['Big chicken salad, vinaigrette', '8 oz chicken', 430, 40, 18, 22, [L, D], '10 min', 'salad'],
  ['Leftover chicken + sweet potato', '1 plate', 520, 45, 55, 10, [L, D], 'reheat', 'meat+starch'],
  ['Poke bowl', '1 regular', 560, 38, 68, 14, [L, D], 'order', 'fish'],
  ['Chicken shawarma plate', 'with rice + salad', 700, 50, 60, 26, [L, D], 'order', 'mediterranean'],
  ['Egg salad on sourdough', '2 slices', 470, 24, 44, 22, [L], '10 min', 'eggs'],
  ['Chicken caesar wrap', '1 large', 550, 38, 45, 24, [L], 'order', 'sandwich'],
  ['Burrito bowl with double chicken + guac', '1 bowl', 930, 72, 82, 36, [L, D], 'order', 'mexican'],
  ['Italian sub', '1 foot-long', 960, 48, 92, 44, [L], 'order', 'sandwich'],
  ['Lentil soup with bread', '2 cups + 1 roll', 460, 24, 74, 8, [L, D], 'reheat', 'stew'],
  ['Falafel pita with hummus', '1 pita', 620, 20, 76, 26, [L, D], 'order', 'mediterranean'],

  // dinner
  ['Salmon, rice + broccoli', '6 oz fillet', 620, 45, 55, 22, [D], '25 min', 'fish'],
  ['Chicken breast, jasmine rice + green beans', '8 oz chicken', 560, 55, 60, 8, [D], '25 min', 'meat+starch'],
  ['Lean ground turkey chili', '2 cups', 480, 42, 40, 16, [D], '30 min', 'stew'],
  ['Steak, baked potato + side salad', '8 oz sirloin', 700, 50, 50, 30, [D], '25 min', 'meat+starch'],
  ['Shrimp stir fry with rice', '8 oz shrimp', 540, 40, 62, 12, [D], '20 min', 'asian'],
  ['Chicken thighs + roasted vegetables', '3 thighs', 620, 45, 25, 38, [D], '35 min', 'meat+starch'],
  ['Turkey meatballs, marinara + pasta', '6 meatballs', 650, 45, 70, 18, [D], '25 min', 'pasta'],
  ['Cod, couscous + asparagus', '7 oz cod', 480, 42, 45, 12, [D], '25 min', 'fish'],
  ['Burger bowl, no bun', '8 oz lean beef', 520, 45, 20, 28, [D], '20 min', 'meat+starch'],
  ['Tofu and vegetable rice bowl', '1 block tofu', 480, 24, 62, 15, [D, L], '25 min', 'asian'],
  ['Chicken quesadilla', '1 large', 680, 42, 52, 32, [D], '20 min', 'mexican'],
  ['Sheet pan chicken sausage + peppers + potatoes', '2 sausages', 590, 34, 52, 26, [D], '35 min', 'meat+starch'],
  ['Pasta with meat sauce + parmesan', '1 big bowl', 900, 50, 106, 30, [D], '25 min', 'pasta'],
  ['Cheeseburger + oven fries', '1 burger', 920, 46, 78, 47, [D], '30 min', 'burger'],
  ['Chicken tikka masala with rice + naan', '1 plate', 980, 56, 104, 37, [D], 'order', 'curry'],
  ['Steak fajitas with rice + beans', '3 tortillas', 890, 58, 92, 32, [D], '30 min', 'mexican'],
  ['Teriyaki chicken with a double scoop of rice', '1 plate', 850, 54, 118, 17, [D, L], 'order', 'asian'],
  ['Chickpea curry with rice', '1 bowl', 610, 20, 88, 20, [D, L], '25 min', 'curry'],

  // snacks and small plates
  ['Nonfat Greek yogurt', '1 cup', 130, 22, 9, 0, [S, B], 'no cook', 'dairy'],
  ['Cottage cheese', '1 cup', 160, 25, 8, 3, [S], 'no cook', 'dairy'],
  ['Whey shake with water', '1 scoop', 130, 25, 4, 2, [S], 'no cook', 'shake'],
  ['Beef jerky', '2 oz', 160, 26, 10, 2, [S], 'no cook', 'jerky'],
  ['Turkey roll-ups', '6 slices', 150, 24, 2, 5, [S], 'no cook', 'deli'],
  ['Protein bar', '1 bar', 210, 20, 22, 7, [S], 'no cook', 'bar'],
  ['Apple with peanut butter', '1 apple + 1 tbsp', 190, 4, 28, 8, [S], 'no cook', 'fruit'],
  ['Banana', '1 medium', 105, 1, 27, 0, [S], 'no cook', 'fruit'],
  ['Rice cakes with deli turkey', '3 cakes', 200, 20, 24, 3, [S], 'no cook', 'deli'],
  ['Edamame', '1 cup shelled', 190, 17, 14, 8, [S], '5 min', 'veg'],
  ['Skyr with honey', '1 cup', 200, 24, 24, 0, [S, B], 'no cook', 'dairy'],
  ['Almonds', '1 oz', 170, 6, 6, 15, [S], 'no cook', 'nuts'],
  ['String cheese', '2 sticks', 160, 14, 2, 12, [S], 'no cook', 'cheese'],
  ['Chocolate milk', '2 cups', 300, 16, 50, 5, [S], 'no cook', 'drink'],
  ['Popcorn', '4 cups air-popped', 120, 4, 24, 2, [S], '5 min', 'popcorn'],
  ['Hard boiled eggs', '3 eggs', 210, 18, 2, 15, [S], 'no cook', 'eggs'],
  ['Protein ice cream', '1 pint', 320, 32, 44, 6, [S], 'no cook', 'dessert'],
  ['Tuna packet + crackers', '1 packet', 250, 28, 20, 6, [S, L], 'no cook', 'fish'],
  ['Hummus with carrots + pita', '1/3 cup hummus', 290, 10, 36, 12, [S], 'no cook', 'dip'],
  ['Trail mix', '1/3 cup', 230, 7, 22, 13, [S], 'no cook', 'nuts'],
];

export const LIBRARY: LibraryFood[] = ROWS.map(
  ([name, qty, calories, protein, carbs, fat, slots, effort, family]) => ({
    name,
    qty,
    calories,
    protein,
    carbs,
    fat,
    slots,
    effort,
    family,
  })
);
