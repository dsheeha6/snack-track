// Weigh-ins: one per day, and logging the same day again replaces it.
// Nothing here judges a direction. The trend exists because single weigh-ins
// bounce around by a couple of pounds of water and mean very little alone.

import { localDateString } from '@/lib/meals';
import { requireUserId, supabase } from '@/lib/supabase';

export type WeighIn = { id: string; measured_on: string; weight_lb: number };

const COLUMNS = 'id, measured_on, weight_lb';

/** Same range onboarding accepts. */
export const MIN_WEIGHT_LB = 50;
export const MAX_WEIGHT_LB = 1000;

/** Newest first. */
export async function fetchWeights(): Promise<WeighIn[]> {
  const { data, error } = await supabase
    .from('weights')
    .select(COLUMNS)
    .order('measured_on', { ascending: false })
    .limit(400);
  if (error) throw error;
  return data.map((w) => ({ ...w, weight_lb: Number(w.weight_lb) }));
}

export async function saveWeight(weightLb: number, measuredOn: string = localDateString()): Promise<WeighIn> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('weights')
    .upsert({ user_id: userId, measured_on: measuredOn, weight_lb: weightLb }, { onConflict: 'user_id,measured_on' })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return { ...data, weight_lb: Number(data.weight_lb) };
}

export async function deleteWeight(id: string): Promise<void> {
  const { error } = await supabase.from('weights').delete().eq('id', id);
  if (error) throw error;
}

const DAY_MS = 86_400_000;

function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export type TrendPoint = { date: string; day: number; weight: number; trend: number };

/**
 * The last six weeks, oldest first, each with a smoothed trend value. Falls
 * back to the last ten weigh-ins when someone weighs in less often than that,
 * so a monthly weigher still gets a line.
 */
export function weightTrend(newestFirst: WeighIn[], today: string = localDateString()): TrendPoint[] {
  const recent = newestFirst.filter((w) => dayNumber(today) - dayNumber(w.measured_on) <= 42);
  const picked = (recent.length >= 2 ? recent : newestFirst.slice(0, 10)).slice().reverse();
  let trend = 0;
  return picked.map((w, i) => {
    trend = i === 0 ? w.weight_lb : trend + 0.35 * (w.weight_lb - trend);
    return { date: w.measured_on, day: dayNumber(w.measured_on), weight: w.weight_lb, trend };
  });
}

export function shortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Plain direction, off the trend rather than the raw numbers. Never praise, never alarm. */
export function trendLine(points: TrendPoint[]): string | null {
  if (points.length < 2) return null;
  const change = points[points.length - 1].trend - points[0].trend;
  const since = `since ${shortDate(points[0].date)}`;
  if (Math.abs(change) < 1) return `about steady ${since}`;
  return `${change > 0 ? 'up' : 'down'} about ${Math.abs(change).toFixed(1)} lb ${since}`;
}
