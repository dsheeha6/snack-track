import { requireUserId, supabase } from '@/lib/supabase';
import type { MealSlot } from '@/lib/meals';

export type Entry = {
  id: string;
  eaten_on: string;
  meal: MealSlot;
  name: string;
  qty: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Grams; null = unknown (manual entries, rows logged before 2026-09-25). */
  sugar: number | null;
  fiber: number | null;
  source: 'manual' | 'ai' | 'database' | 'history' | 'suggestion';
  /** Catalogue row this was matched to, when resolution was confident. Never affects the macros above. */
  food_id: string | null;
  created_at: string;
};

const ENTRY_COLUMNS =
  'id, eaten_on, meal, name, qty, calories, protein, carbs, fat, sugar, fiber, source, food_id, created_at';

export async function fetchEntries(eatenOn: string): Promise<Entry[]> {
  const { data, error } = await supabase
    .from('entries')
    .select(ENTRY_COLUMNS)
    .eq('eaten_on', eatenOn)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchEntriesRange(fromDate: string, toDate: string): Promise<Entry[]> {
  const { data, error } = await supabase
    .from('entries')
    .select(ENTRY_COLUMNS)
    .gte('eaten_on', fromDate)
    .lte('eaten_on', toDate)
    .order('eaten_on', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export type NewEntry = {
  eaten_on: string;
  meal: MealSlot;
  name: string;
  qty?: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number | null;
  fiber?: number | null;
  source: Entry['source'];
  food_id?: string | null;
};

export async function addEntry(entry: NewEntry): Promise<Entry> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('entries')
    .insert({ ...entry, user_id: userId })
    .select(ENTRY_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

/**
 * Insert several entries at once.
 *
 * One sentence usually becomes three or four rows, and inserting them
 * separately would mean a partially-logged meal whenever one call failed —
 * the user would see some of their food and have to work out which half to
 * re-enter. A single insert either takes the whole meal or none of it.
 */
export async function addEntries(entries: NewEntry[]): Promise<Entry[]> {
  if (entries.length === 0) return [];
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('entries')
    .insert(entries.map((e) => ({ ...e, user_id: userId })))
    .select(ENTRY_COLUMNS);
  if (error) throw error;
  return data;
}

export async function deleteEntry(id: string): Promise<void> {
  const { error } = await supabase.from('entries').delete().eq('id', id);
  if (error) throw error;
}

export type EntryChanges = Partial<
  Pick<Entry, 'meal' | 'name' | 'qty' | 'calories' | 'protein' | 'carbs' | 'fat' | 'sugar' | 'fiber' | 'source' | 'food_id'>
>;

// `.single()` also guards the silent no-op: an update that matched no row comes
// back as an error rather than looking saved.
export async function updateEntry(id: string, changes: EntryChanges): Promise<Entry> {
  const { data, error } = await supabase.from('entries').update(changes).eq('id', id).select(ENTRY_COLUMNS).single();
  if (error) throw error;
  return data;
}
