// Sample data for /design-preview?show=you, ?show=edit and ?show=suggest. Dev only: nothing
// here reads or writes the database, so every button is safe to press.

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { EditEntrySheet } from '@/components/edit-entry-sheet';
import { SuggestSheet } from '@/components/suggest-sheet';
import { YouView } from '@/components/you/you-view';
import type { EatingPrefs } from '@/lib/eating';
import type { Entry } from '@/lib/entries';
import { localDateString, shiftDate } from '@/lib/meals';
import type { FullProfile, TargetChange } from '@/lib/profile';
import type { WeighIn } from '@/lib/weights';

const READINGS = [179.4, 178.6, 180.2, 179.0, 178.2, 179.8, 180.4, 179.2, 178.4, 179.6, 178.8];
const DAYS_AGO = [42, 38, 34, 30, 26, 22, 17, 13, 9, 5, 1];

export function YouPreview({ empty }: { empty: boolean }) {
  const today = localDateString();
  const [weights, setWeights] = useState<WeighIn[]>(() =>
    empty
      ? []
      : READINGS.map((lb, i) => ({ id: String(i), measured_on: shiftDate(today, -DAYS_AGO[i]), weight_lb: lb })).reverse()
  );
  const [lock, setLock] = useState(true);
  const [history, setHistory] = useState<TargetChange[]>([]);
  const [profile, setProfile] = useState<FullProfile>({
    display_name: empty ? null : 'Sam',
    sex: 'male',
    birth_date: '2002-06-15',
    height_cm: 177.8,
    daily_steps: 9000,
    lifting_days_per_week: 4,
    cardio_minutes_per_week: 30,
    goal: 'recomp',
    target_calories: 2900,
    target_protein: 180,
    target_carbs: 365,
    target_fat: 80,
    target_water_oz: 100,
    food_preferences: { tone: 'straight' },
  });
  const patch = (change: Partial<FullProfile>) => setProfile((p) => ({ ...p, ...change }));
  const prefs = (change: object) => patch({ food_preferences: { ...(profile.food_preferences as object), ...change } });

  return (
    <YouView
      profile={profile}
      weights={weights}
      history={history}
      error={null}
      lock={{ label: 'Face ID', on: lock, onChange: setLock }}
      actions={{
        saveWeight: async (lb) =>
          setWeights((w) => [
            { id: 'new', measured_on: today, weight_lb: lb },
            ...w.filter((x) => x.measured_on !== today),
          ]),
        deleteWeight: async (id) => setWeights((w) => w.filter((x) => x.id !== id)),
        saveTargets: async (t, how, goal) => {
          setHistory([{ ...t, effective_on: today, reason: how }]);
          patch({
            goal: goal ?? profile.goal,
            target_calories: t.calories,
            target_protein: t.protein,
            target_carbs: t.carbs,
            target_fat: t.fat,
          });
        },
        saveBasics: async (b) => patch(b),
        saveMovement: async (a) =>
          patch({
            daily_steps: a.dailySteps,
            lifting_days_per_week: a.liftingDaysPerWeek,
            cardio_minutes_per_week: a.cardioMinutesPerWeek,
          }),
        saveEating: async (eating) => prefs({ eating }),
        saveTone: async (tone) => prefs({ tone }),
        saveNutrients: async (n) =>
          prefs({ nutrients: { shown: n.shown, fiber_target: n.fiberTarget, sugar_target: n.sugarTarget } }),
        saveWaterGoal: async (oz) => patch({ target_water_oz: oz }),
        signOut: () => {},
        deleteAccount: async () => {
          throw new Error('This is the preview, so nothing was deleted.');
        },
      }}
    />
  );
}

export function EditPreview() {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState('');
  const entry: Entry = {
    id: 'sample',
    eaten_on: localDateString(),
    meal: 'dinner',
    name: 'chicken shawarma plate',
    qty: '1 plate',
    calories: 850,
    protein: 44,
    carbs: 96,
    fat: 32,
    sugar: null,
    fiber: 8,
    source: 'ai',
    food_id: null,
    created_at: new Date().toISOString(),
  };
  return (
    <View style={{ flex: 1, padding: 40, gap: 20 }}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button">
        <Text>open the fix sheet</Text>
      </Pressable>
      <Text testID="result">{result}</Text>
      <EditEntrySheet
        entry={entry}
        visible={open}
        dayCalories={2645}
        calorieTarget={2900}
        onClose={() => setOpen(false)}
        onSave={async (changes, remember) => {
          setResult(JSON.stringify({ changes, remember }));
          setOpen(false);
        }}
        onDelete={() => {
          setResult('deleted');
          setOpen(false);
        }}
      />
    </View>
  );
}

const SUGGEST_DATA = {
  history: [
    ['salmon filet', '6 oz', 280, 34, 0, 15],
    ['jasmine rice', '1 1/2 cups', 310, 6, 68, 1],
    ['roasted broccoli', '1 cup', 90, 4, 10, 4],
  ].map(([name, qty, calories, protein, carbs, fat], i) => ({
    id: `h${i}`,
    eaten_on: shiftDate(localDateString(), -6),
    meal: 'dinner',
    name,
    qty,
    calories,
    protein,
    carbs,
    fat,
    sugar: null,
    fiber: null,
    source: 'ai',
    food_id: null,
    created_at: '',
  })) as Entry[],
  feedback: [],
};
const DAY_TARGET = { calories: 2900, protein: 180, carbs: 365, fat: 80 };
const LOGGED = new Set(['breakfast', 'lunch'] as const);

/** `left` is the calories still to go; the macros follow in proportion. */
export function SuggestPreview({ left, eating }: { left: number; eating: EatingPrefs }) {
  const [result, setResult] = useState<string[]>([]);
  const [eaten] = useState(() => {
    const part = 1 - left / DAY_TARGET.calories;
    return { calories: 2900 * part, protein: 180 * part, carbs: 365 * part, fat: 80 * part };
  });
  const [note] = useState(() => (line: string) => setResult((r) => [...r, line]));
  const [onFeedback] = useState(() => (names: string[], action: string) => note(`${action}: ${names.join(' | ')}`));
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text testID="result">{result.join('\n')}</Text>
      <SuggestSheet
        visible
        data={SUGGEST_DATA}
        target={DAY_TARGET}
        eaten={eaten}
        loggedMeals={LOGGED}
        eating={eating}
        today={localDateString()}
        onClose={() => {}}
        onLog={async (s) => note(`log ${s.items.length}: ${s.name}`)}
        onFeedback={onFeedback}
        onUndoReject={(name) => note(`undo: ${name}`)}
      />
    </View>
  );
}
