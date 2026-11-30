// How strict the app is about going over the calorie target. Picked during
// onboarding, changeable any time from Today. PRODUCT.md (No judgement) has the
// rules: the number always shows, logging is never blocked, copy never shames,
// and red only ever appears in coach mode, which nobody gets by default.
//
// Stored at profiles.food_preferences.tone (jsonb) next to `nutrients`, so it
// needed no migration; a missing key means the default.

import { requireUserId, supabase } from '@/lib/supabase';

export type Tone = 'easygoing' | 'straight' | 'coach';

export const DEFAULT_TONE: Tone = 'straight';

export const TONES: { value: Tone; label: string; caption: string }[] = [
  { value: 'easygoing', label: 'Easygoing', caption: 'Just the number. No colors, no comments.' },
  { value: 'straight', label: 'Straight-up', caption: 'Says "280 over" once, plainly, and moves on.' },
  { value: 'coach', label: 'Coach mode', caption: 'Red when you’re over, and a heads-up before a log that crosses.' },
];

export function readTone(foodPreferences: unknown): Tone {
  const t = (foodPreferences as { tone?: unknown } | null)?.tone;
  return t === 'easygoing' || t === 'straight' || t === 'coach' ? t : DEFAULT_TONE;
}

/** Merges into food_preferences (shared with `nutrients`) and returns the saved column. */
export async function saveTone(tone: Tone, currentFoodPreferences: unknown): Promise<unknown> {
  const userId = await requireUserId();
  const base =
    currentFoodPreferences && typeof currentFoodPreferences === 'object'
      ? (currentFoodPreferences as Record<string, unknown>)
      : {};
  const { data, error } = await supabase
    .from('profiles')
    .update({ food_preferences: { ...base, tone } })
    .eq('id', userId)
    .select('food_preferences');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Could not save that setting.');
  return data[0].food_preferences;
}

/** Twist's line under the plate. Warm in every tone; only the bluntness changes. */
export function plateLine(tone: Tone, count: number, eaten: number, target: number): string {
  const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
  if (count === 0) return 'fresh plate. just say what you ate.';
  if (target <= 0) return 'nice! keep it coming.';
  const left = target - eaten;
  if (left < 0) {
    if (tone === 'easygoing') return "big day! tomorrow's a fresh page.";
    if (tone === 'coach') return "over today. let's aim for steady tomorrow.";
    return `${fmt(-left)} over today. no biggie.`;
  }
  if (left < target * 0.15) return 'almost a full plate. nice one!';
  return `nice! ${fmt(left)} left on the plate.`;
}

/** The small line under the plate number when over. */
export function overLabel(tone: Tone, over: number): string {
  const n = Math.round(over).toLocaleString('en-US');
  return tone === 'easygoing' ? `${n} past your target` : `${n} over`;
}
