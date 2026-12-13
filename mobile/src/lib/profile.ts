// Everything the You tab reads and writes about a person, after onboarding.

import type { EatingPrefs } from '@/lib/eating';
import { localDateString } from '@/lib/meals';
import { requireUserId, supabase } from '@/lib/supabase';
import {
  ageYearsFromBirthDate,
  calcActivityTier,
  calcTargets,
  type ActivityInputs,
  type ActivityTier,
  type Goal,
  type LifestyleFallback,
  type Sex,
  type TargetResult,
} from '@/lib/targets';

export type FullProfile = {
  display_name: string | null;
  sex: Sex | null;
  birth_date: string | null;
  height_cm: number | null;
  daily_steps: number | null;
  lifting_days_per_week: number | null;
  cardio_minutes_per_week: number | null;
  goal: Goal;
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
  target_water_oz: number;
  food_preferences: unknown;
};

const COLUMNS =
  'display_name, sex, birth_date, height_cm, daily_steps, lifting_days_per_week, cardio_minutes_per_week, goal, ' +
  'target_calories, target_protein, target_carbs, target_fat, target_water_oz, food_preferences';

export async function fetchProfile(): Promise<FullProfile> {
  const { data, error } = await supabase.from('profiles').select(COLUMNS).single<FullProfile>();
  if (error) throw error;
  return cleaned(data);
}

// Postgres numerics can arrive as strings.
function cleaned(row: FullProfile): FullProfile {
  return {
    ...row,
    height_cm: row.height_cm == null ? null : Number(row.height_cm),
    target_water_oz: Number(row.target_water_oz),
  };
}

// Reads the column fresh before merging: it also holds tone and nutrients, and
// an allergy is the wrong thing to lose to an out-of-date copy.
export async function saveEating(eating: EatingPrefs): Promise<FullProfile> {
  const { food_preferences: saved } = await fetchProfile();
  const base = saved && typeof saved === 'object' ? saved : {};
  return updateProfile({ food_preferences: { ...base, eating } });
}

// The row comes back from every update on purpose: PostgREST answers an update
// that matched nothing with a silent success (see updateWaterTarget in water.ts).
async function updateProfile(patch: Partial<FullProfile>): Promise<FullProfile> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select(COLUMNS)
    .single<FullProfile>();
  if (error) throw error;
  return cleaned(data);
}

export type Basics = { display_name: string | null; sex: Sex; birth_date: string; height_cm: number };

export function saveBasics(basics: Basics): Promise<FullProfile> {
  return updateProfile({ ...basics, height_cm: Math.round(basics.height_cm * 10) / 10 });
}

/** `lifestyle` stands in for steps when someone doesn't know their count. */
export function saveMovement(activity: ActivityInputs, currentFoodPreferences: unknown): Promise<FullProfile> {
  const base =
    currentFoodPreferences && typeof currentFoodPreferences === 'object'
      ? (currentFoodPreferences as Record<string, unknown>)
      : {};
  return updateProfile({
    daily_steps: activity.dailySteps,
    lifting_days_per_week: activity.liftingDaysPerWeek,
    cardio_minutes_per_week: activity.cardioMinutesPerWeek,
    food_preferences: activity.lifestyleFallback ? { ...base, lifestyle: activity.lifestyleFallback } : base,
  });
}

// ---------- targets ----------

export type MacroTargets = { calories: number; protein: number; carbs: number; fat: number };

export type TargetChange = MacroTargets & { effective_on: string; reason: string | null };

/** Oldest first. */
export async function fetchTargetHistory(): Promise<TargetChange[]> {
  const { data, error } = await supabase
    .from('target_history')
    .select('effective_on, calories, protein, carbs, fat, reason')
    .order('effective_on', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

/**
 * The target a given day had. Today always uses the live profile; an earlier
 * day uses the last change made on or before it, so changing your plate
 * doesn't rewrite how last week looks.
 */
export function targetsOn(date: string, today: string, current: MacroTargets, history: TargetChange[]): MacroTargets {
  if (date >= today || history.length === 0) return current;
  let found = history[0];
  for (const change of history) {
    if (change.effective_on <= date) found = change;
  }
  return found;
}

export function profileTargets(p: {
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
}): MacroTargets {
  return { calories: p.target_calories, protein: p.target_protein, carbs: p.target_carbs, fat: p.target_fat };
}

export async function saveTargets(
  targets: MacroTargets,
  how: 'calculated' | 'set by hand',
  goal: Goal | null,
  previousGoal: Goal
): Promise<FullProfile> {
  const userId = await requireUserId();
  const goalPatch =
    // A goal weight picked for one goal means nothing for another.
    goal && goal !== previousGoal ? { goal, goal_weight_lb: null } : {};
  // History first: if the second write fails, retrying just adds the same row
  // again, while the other order could change a target with no record of it.
  const { error } = await supabase.from('target_history').insert({
    user_id: userId,
    effective_on: localDateString(),
    ...targets,
    reason: `you tab — ${how}`,
  });
  if (error) throw error;
  return updateProfile({
    ...goalPatch,
    target_calories: targets.calories,
    target_protein: targets.protein,
    target_carbs: targets.carbs,
    target_fat: targets.fat,
  } as Partial<FullProfile>);
}

export function targetsWereCalculated(history: TargetChange[]): boolean {
  return history[history.length - 1]?.reason?.includes('calculated') ?? false;
}

// ---------- the math ----------

const LIFESTYLES: LifestyleFallback[] = ['desk', 'on_feet', 'physical'];

/**
 * Accounts made before the You tab only recorded a lifestyle answer in the
 * onboarding history note, so that's the fallback.
 */
export function readLifestyle(foodPreferences: unknown, history: TargetChange[]): LifestyleFallback {
  const saved = (foodPreferences as { lifestyle?: unknown } | null)?.lifestyle;
  const match = LIFESTYLES.find((l) => l === saved);
  if (match) return match;
  const noted = history.map((h) => h.reason?.match(/"(\w+)" lifestyle/)?.[1]).find(Boolean);
  return LIFESTYLES.find((l) => l === noted) ?? 'desk';
}

export function activityFrom(p: FullProfile, history: TargetChange[]): ActivityInputs {
  return {
    dailySteps: p.daily_steps,
    lifestyleFallback: readLifestyle(p.food_preferences, history),
    liftingDaysPerWeek: p.lifting_days_per_week ?? 0,
    cardioMinutesPerWeek: p.cardio_minutes_per_week ?? 0,
  };
}

const TIER_LABEL: Record<ActivityTier, string> = {
  sedentary: 'mostly sitting',
  light: 'a little active',
  moderate: 'fairly active',
  very: 'very active',
  extra: 'extra active',
};

export function activityLabel(activity: ActivityInputs): string {
  return TIER_LABEL[calcActivityTier(activity)];
}

/** Null when an answer the formula needs is missing. */
export function workOutTargets(
  p: FullProfile,
  weightLb: number | null,
  activity: ActivityInputs,
  goal: Goal
): TargetResult | null {
  if (!p.sex || !p.birth_date || !p.height_cm || !weightLb) return null;
  return calcTargets(
    { sex: p.sex, ageYears: ageYearsFromBirthDate(p.birth_date), heightCm: p.height_cm, weightLb },
    activity,
    goal
  );
}

/** Removes the account and everything logged under it. There is no undo. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}
