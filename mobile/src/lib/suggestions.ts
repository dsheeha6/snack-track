// What suggestions read and write. The picking itself is in suggest.ts.

import { fetchEntriesRange, type Entry, type NewEntry } from '@/lib/entries';
import { shiftDate, type MealSlot } from '@/lib/meals';
import type { Feedback, Suggestion } from '@/lib/suggest';
import { requireUserId, supabase } from '@/lib/supabase';

/** How far back past meals and skips count. "Not for me" never expires. */
const DAYS_BACK = 60;

export type SuggestData = { history: Entry[]; feedback: Feedback[] };

/**
 * Never throws: with no history or feedback the built-in list still works, and
 * that beats an error on a screen someone opened because they're hungry.
 */
export async function fetchSuggestData(today: string): Promise<SuggestData> {
  const since = shiftDate(today, -DAYS_BACK);
  const [history, feedback] = await Promise.all([
    fetchEntriesRange(since, shiftDate(today, -1)).catch((): Entry[] => []),
    fetchFeedback(since).catch((): Feedback[] => []),
  ]);
  return { history, feedback };
}

async function fetchFeedback(since: string): Promise<Feedback[]> {
  const { data, error } = await supabase
    .from('suggestion_feedback')
    .select('suggestion_name, action, created_at')
    .or(`action.eq.rejected,and(action.in.(skipped,logged),created_at.gte.${since})`)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return data as Feedback[];
}

export async function recordFeedback(names: string[], action: Feedback['action']): Promise<void> {
  if (names.length === 0) return;
  const userId = await requireUserId();
  const { error } = await supabase
    .from('suggestion_feedback')
    .insert(names.map((suggestion_name) => ({ user_id: userId, suggestion_name, action })));
  if (error) throw error;
}

/** Takes back a "not for me". */
export async function undoReject(name: string): Promise<void> {
  const { error } = await supabase
    .from('suggestion_feedback')
    .delete()
    .eq('suggestion_name', name)
    .eq('action', 'rejected');
  if (error) throw error;
}

export function toEntries(s: Suggestion, eatenOn: string, meal: MealSlot): NewEntry[] {
  return s.items.map((i) => ({ ...i, eaten_on: eatenOn, meal, source: 'suggestion' }));
}
