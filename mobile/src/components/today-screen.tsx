import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddEntryModal } from '@/components/add-entry-modal';
import { DateStepper } from '@/components/date-stepper';
import { EditEntrySheet } from '@/components/edit-entry-sheet';
import { EntryRow } from '@/components/entry-row';
import { NutrientSheet } from '@/components/nutrient-sheet';
import { InkButton } from '@/components/picnic/sheet';
import { SuggestSheet } from '@/components/suggest-sheet';
import { ThemedText } from '@/components/themed-text';
import { Bento, Gingham, InkCard, Logo, Plate, Twist, type BentoItem } from '@/components/picnic/pieces';
import { usePicnic } from '@/components/picnic/tokens';
import { WaterCard } from '@/components/water-card';
import { Spacing, Type } from '@/constants/theme';
import {
  addEntries,
  addEntry,
  deleteEntry,
  fetchEntries,
  updateEntry,
  type Entry,
  type EntryChanges,
  type NewEntry,
} from '@/lib/entries';
import { guessMealSlot, localDateString, MEAL_LABELS, MEAL_SLOTS, type MealSlot } from '@/lib/meals';
import {
  fiberTargetFor,
  NUTRIENT_INFO,
  readNutrientPrefs,
  saveNutrientPrefs,
  sugarTargetFor,
  type NutrientKey,
  type NutrientPrefs,
} from '@/lib/nutrients';
import { rememberFood } from '@/lib/personal-foods';
import {
  fetchTargetHistory,
  profileTargets,
  targetsOn,
  type MacroTargets,
  type TargetChange,
} from '@/lib/profile';
import { readEating } from '@/lib/eating';
import type { Feedback, Suggestion } from '@/lib/suggest';
import { fetchSuggestData, recordFeedback, toEntries, undoReject, type SuggestData } from '@/lib/suggestions';
import { supabase } from '@/lib/supabase';
import { overLabel, plateLine, readTone, type Tone } from '@/lib/tone';
import type { Goal } from '@/lib/targets';
import {
  addWater,
  deleteWater,
  DEFAULT_TARGET_OUNCES,
  fetchWater,
  sumOunces,
  updateWaterTarget,
  type WaterEntry,
} from '@/lib/water';

type Profile = {
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
  target_water_oz: number;
  goal: Goal | null;
  food_preferences: unknown;
};

type Totals = Record<NutrientKey, number>;

const EMPTY_TOTALS: Totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 };

// Sugar/fiber are null on manual rows and on anything logged before
// 2026-09-25; they count as 0 here, and `missing` says how many rows that was
// so the card can say so rather than quietly under-reporting.
function sumEntries(entries: Entry[]): Totals & { missingFiber: number; missingSugar: number } {
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + Number(e.calories),
      protein: acc.protein + Number(e.protein),
      carbs: acc.carbs + Number(e.carbs),
      fat: acc.fat + Number(e.fat),
      fiber: acc.fiber + Number(e.fiber ?? 0),
      sugar: acc.sugar + Number(e.sugar ?? 0),
      missingFiber: acc.missingFiber + (e.fiber == null ? 1 : 0),
      missingSugar: acc.missingSugar + (e.sugar == null ? 1 : 0),
    }),
    { ...EMPTY_TOTALS, missingFiber: 0, missingSugar: 0 }
  );
}

// Only mentioned when the nutrient is on screen and something was actually
// missing it — plain information, nothing for the user to fix.
function missingNote(shown: NutrientKey[], missingFiber: number, missingSugar: number): string | null {
  const names = [
    shown.includes('fiber') && missingFiber > 0 ? 'fiber' : null,
    shown.includes('sugar') && missingSugar > 0 ? 'sugar' : null,
  ].filter(Boolean);
  if (names.length === 0) return null;
  const n = Math.max(shown.includes('fiber') ? missingFiber : 0, shown.includes('sugar') ? missingSugar : 0);
  return `${n} ${n === 1 ? 'item has' : 'items have'} no ${names.join(' or ')} info, so ${names.length === 1 ? 'that total' : 'those totals'} may read a little low.`;
}

export function TodayScreen() {
  const p = usePicnic();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  // Which day `entries` belongs to; null until a load has worked.
  const [entriesDay, setEntriesDay] = useState<string | null>(null);
  const [water, setWater] = useState<WaterEntry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalMeal, setModalMeal] = useState<MealSlot | null>(null);
  const [nutrientSheetKey, setNutrientSheetKey] = useState(0);
  const [nutrientSheetOpen, setNutrientSheetOpen] = useState(false);
  const [nutrientSaving, setNutrientSaving] = useState(false);
  const [nutrientError, setNutrientError] = useState<string | null>(null);
  const [history, setHistory] = useState<TargetChange[]>([]);
  // `key` remounts the sheet per opening; `open` goes false first so it can slide away.
  const [editing, setEditing] = useState<{ entry: Entry; open: boolean; key: number } | null>(null);

  const [suggesting, setSuggesting] = useState<{ open: boolean; key: number } | null>(null);
  const [suggestData, setSuggestData] = useState<SuggestData | null>(null);

  // null means "follow today", so leaving the app open past midnight still
  // rolls over to the new day. Only a day the user stepped back to is pinned.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const today = localDateString();
  const eatenOn = pickedDate ?? today;
  const viewDate = (date: string) => setPickedDate(date === today ? null : date);

  const loadEntries = useCallback(() => {
    fetchEntries(eatenOn)
      .then((rows) => {
        setEntries(rows);
        setEntriesDay(eatenOn);
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not load today.'));
  }, [eatenOn]);

  const loadWater = useCallback(() => {
    fetchWater(eatenOn)
      .then(setWater)
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not load your water.'));
  }, [eatenOn]);

  // On focus, not mount: tabs stay mounted, so a change made on the You tab
  // would otherwise not show here until the app restarted.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoadError(null);
      supabase
        .from('profiles')
        .select('target_calories, target_protein, target_carbs, target_fat, target_water_oz, goal, food_preferences')
        .single()
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error) setLoadError(error.message);
          else setProfile(data);
        });
      // Best effort: without it, past days just show the current target.
      fetchTargetHistory()
        .then((rows) => {
          if (!cancelled) setHistory(rows);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [])
  );

  useFocusEffect(
    useCallback(() => {
      loadEntries();
      loadWater();
    }, [loadEntries, loadWater])
  );

  const totals = sumEntries(entries);
  const loggedMeals = useMemo(() => new Set(entries.map((e) => e.meal)), [entries]);
  const eating = useMemo(() => readEating(profile?.food_preferences), [profile?.food_preferences]);
  const waterOunces = sumOunces(water);
  const waterTarget = Number(profile?.target_water_oz ?? DEFAULT_TARGET_OUNCES);

  const nutrientPrefs = profile ? readNutrientPrefs(profile.food_preferences, profile.goal) : null;

  // A past day keeps the target it had at the time.
  const dayTargets = profile ? targetsOn(eatenOn, today, profileTargets(profile), history) : null;

  const targetFor = (k: NutrientKey, t: MacroTargets, prefs: NutrientPrefs): number => {
    switch (k) {
      case 'calories':
        return t.calories;
      case 'protein':
        return t.protein;
      case 'carbs':
        return t.carbs;
      case 'fat':
        return t.fat;
      case 'fiber':
        return fiberTargetFor(prefs, t.calories);
      case 'sugar':
        return sugarTargetFor(prefs, t.calories);
    }
  };

  const openNutrientSheet = () => {
    setNutrientSheetKey((k) => k + 1);
    setNutrientError(null);
    setNutrientSheetOpen(true);
  };

  // Not optimistic: the sheet stays open with its own error if the save fails,
  // so nothing the user just chose is lost.
  const handleSaveNutrients = async (prefs: NutrientPrefs) => {
    if (!profile) return;
    setNutrientSaving(true);
    setNutrientError(null);
    try {
      const saved = await saveNutrientPrefs(prefs, profile.food_preferences);
      setProfile((p) => (p ? { ...p, food_preferences: saved } : p));
      setNutrientSheetOpen(false);
    } catch (e) {
      setNutrientError(e instanceof Error ? e.message : 'Could not save what you track.');
    } finally {
      setNutrientSaving(false);
    }
  };

  const handleSave = async (entry: NewEntry) => {
    const saved = await addEntry(entry);
    showSaved([saved]);
    setModalMeal(null);
  };

  // The sheet lets you pick a different day than the one on screen. Follow the
  // food there, so what you just logged is what you're looking at; otherwise
  // it would save to Thursday while Friday stays open and looks unchanged.
  const showSaved = (saved: Entry[]) => {
    const day = saved[0]?.eaten_on;
    if (day && day !== eatenOn) {
      setEntries([]);
      viewDate(day);
    } else {
      setEntries((prev) => [...prev, ...saved]);
    }
  };

  // One sentence usually becomes several rows. Not optimistic like water: these
  // rows carry real numbers the user is about to act on, and showing a meal as
  // logged before the insert lands would mean silently dropping food from the
  // day's totals if it failed.
  const handleSaveMany = async (newEntries: NewEntry[]) => {
    const saved = await addEntries(newEntries);
    showSaved(saved);
    setModalMeal(null);
  };

  const handleDelete = async (id: string) => {
    const previous = entries;
    setEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteEntry(id);
    } catch (e) {
      setEntries(previous);
      setLoadError(e instanceof Error ? e.message : 'Could not delete that entry.');
    }
  };

  const openSuggest = () => {
    setSuggestData(null);
    setSuggesting((prev) => ({ open: true, key: (prev?.key ?? 0) + 1 }));
    fetchSuggestData(today).then(setSuggestData);
  };
  const closeSuggest = () => setSuggesting((prev) => (prev ? { ...prev, open: false } : prev));

  const sendFeedback = useCallback((names: string[], action: Feedback['action']) => {
    recordFeedback(names, action).catch(() => {});
  }, []);

  // Throws on failure so the sheet can stay open with the reason.
  const handleLogSuggestion = async (s: Suggestion, meal: MealSlot) => {
    showSaved(await addEntries(toEntries(s, today, meal)));
    sendFeedback([s.name], 'logged');
    closeSuggest();
  };

  const openEdit = (entry: Entry) => setEditing((prev) => ({ entry, open: true, key: (prev?.key ?? 0) + 1 }));
  const closeEdit = () => setEditing((prev) => (prev ? { ...prev, open: false } : prev));

  // Throws on failure so the sheet can stay open with the reason.
  const handleEdit = async (changes: EntryChanges, remember: boolean) => {
    if (!editing) return;
    const before = editing.entry;
    const saved = await updateEntry(before.id, changes);
    setEntries((prev) => prev.map((e) => (e.id === saved.id ? saved : e)));
    closeEdit();
    if (remember) {
      // Keyed on the name it was logged under, since that's what the parser
      // will say next time. Their fix is saved either way, so a failure here
      // isn't worth interrupting them for.
      rememberFood(before.name, {
        name: saved.name,
        qty: saved.qty,
        calories: Number(saved.calories),
        protein: Number(saved.protein),
        carbs: Number(saved.carbs),
        fat: Number(saved.fat),
      }).catch(() => {});
    }
  };

  // Optimistic, like handleDelete: a water tap should feel instant, and the
  // row it writes is trivial to roll back if the insert fails.
  const handleAddWater = async (ounces: number) => {
    const pending: WaterEntry = {
      id: `pending-${Date.now()}`,
      logged_on: eatenOn,
      ounces,
      created_at: new Date().toISOString(),
    };
    setWater((prev) => [...prev, pending]);
    try {
      const saved = await addWater(eatenOn, ounces);
      setWater((prev) => prev.map((w) => (w.id === pending.id ? saved : w)));
    } catch (e) {
      setWater((prev) => prev.filter((w) => w.id !== pending.id));
      setLoadError(e instanceof Error ? e.message : 'Could not save that water.');
    }
  };

  const handleUndoWater = async () => {
    const last = water[water.length - 1];
    // Nothing to undo, or the last tap hasn't come back from the insert yet —
    // deleting by a pending id would 404 and roll back a tap that did save.
    if (!last || last.id.startsWith('pending-')) return;
    const previous = water;
    setWater((prev) => prev.filter((w) => w.id !== last.id));
    try {
      await deleteWater(last.id);
    } catch (e) {
      setWater(previous);
      setLoadError(e instanceof Error ? e.message : 'Could not undo that.');
    }
  };

  const handleWaterTarget = async (ounces: number) => {
    const previous = profile;
    setProfile((p) => (p ? { ...p, target_water_oz: ounces } : p));
    try {
      await updateWaterTarget(ounces);
    } catch (e) {
      setProfile(previous);
      setLoadError(e instanceof Error ? e.message : 'Could not save your water goal.');
    }
  };

  const calTarget = dayTargets?.calories ?? 0;
  const calLeft = calTarget - totals.calories;
  const tone: Tone = readTone(profile?.food_preferences);
  const coachOver = tone === 'coach' && calLeft < 0;

  const bentoItems: BentoItem[] =
    dayTargets && nutrientPrefs
      ? nutrientPrefs.shown
          .filter((k) => k !== 'calories')
          .map((k) => ({
            key: k,
            label: NUTRIENT_INFO[k].label,
            current: totals[k],
            target: targetFor(k, dayTargets, nutrientPrefs),
            unit: NUTRIENT_INFO[k].unit,
            color: p[BENTO_COLOR[k]],
          }))
      : [];

  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Gingham />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.headerRow}>
            <Logo height={30} />
          </View>

          <View style={styles.dateRow}>
            <InkCard shape={2} shadow={2.5} borderWidth={2} style={styles.datePill}>
              <DateStepper date={eatenOn} onChange={viewDate} max={today} />
            </InkCard>
          </View>

          {loadError && <ThemedText style={[styles.error, { color: p.cal }]}>{loadError}</ThemedText>}

          {profile && nutrientPrefs ? (
            <>
              <View style={styles.plateWrap}>
                <Plate size={250} fraction={calTarget > 0 ? totals.calories / calTarget : 0} color={coachOver ? p.over : undefined}>
                  <Text style={[styles.plateLabel, { color: p.ink }]}>on the plate</Text>
                  <Text style={[styles.plateNumber, { color: p.ink }]}>{fmt(totals.calories)}</Text>
                  <Text style={[styles.plateOf, { color: p.soft }]}>of {fmt(calTarget)} cal</Text>
                  <Text
                    style={[
                      styles.plateLeft,
                      { color: coachOver ? p.overText : tone === 'easygoing' && calLeft < 0 ? p.soft : p.ink },
                    ]}
                  >
                    {calLeft >= 0 ? `${fmt(calLeft)} left` : overLabel(tone, -calLeft)}
                  </Text>
                </Plate>
                <View style={[styles.twist, p.dark && Platform.OS !== 'web' && styles.twistSticker]} pointerEvents="none">
                  <Twist size={78} pose="sit" />
                </View>
              </View>

              <Text style={[styles.note, { color: p.ink, backgroundColor: p.labelBg }]}>
                {plateLine(tone, entries.length, totals.calories, calTarget)}
              </Text>

              {/* Only for today, and only once today's food is in: without it
                  "what's left" is wrong and a card could go past the target. */}
              {eatenOn === today && entriesDay === today && (
                <View style={styles.suggest}>
                  <InkButton label="what should i eat?" onPress={openSuggest} />
                </View>
              )}

              {bentoItems.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: p.ink, backgroundColor: p.labelBg }]}>macros</Text>
                    <Pressable onPress={openNutrientSheet} hitSlop={8}>
                      <Text style={[styles.link, { color: p.ink, backgroundColor: p.labelBg }]}>choose what you track</Text>
                    </Pressable>
                  </View>
                  <Bento items={bentoItems} />
                  {missingNote(nutrientPrefs.shown, totals.missingFiber, totals.missingSugar) && (
                    <ThemedText type="small" themeColor="textSecondary" style={{ backgroundColor: p.labelBg }}>
                      {missingNote(nutrientPrefs.shown, totals.missingFiber, totals.missingSugar)}
                    </ThemedText>
                  )}
                </View>
              )}
              {bentoItems.length === 0 && (
                <Pressable onPress={openNutrientSheet} hitSlop={8} style={styles.customize}>
                  <Text style={[styles.link, { color: p.ink, backgroundColor: p.labelBg }]}>choose what you track</Text>
                </Pressable>
              )}

              <WaterCard
                ounces={waterOunces}
                target={waterTarget}
                onAdd={handleAddWater}
                onUndo={water.length > 0 ? handleUndoWater : undefined}
                onChangeTarget={handleWaterTarget}
              />

              {MEAL_SLOTS.map((slot, i) => {
                const mealEntries = entries.filter((e) => e.meal === slot);
                const mealCal = mealEntries.reduce((a, e) => a + Number(e.calories), 0);
                return (
                  <InkCard key={slot} shape="tag" shadow={3} tilt={TILTS[i % TILTS.length]} style={styles.tag}>
                    <View style={styles.mealHeader}>
                      <Text style={[styles.mealTitle, { color: p.ink }]}>{MEAL_LABELS[slot].toLowerCase()}</Text>
                      {mealCal > 0 && <Text style={[styles.mealTotal, { color: p.soft }]}>{fmt(mealCal)}</Text>}
                      <Pressable onPress={() => setModalMeal(slot)} hitSlop={8}>
                        <Text style={[styles.addLink, { color: p.ink }]}>+ add</Text>
                      </Pressable>
                    </View>
                    {mealEntries.length === 0 ? (
                      <Text style={[styles.empty, { color: p.soft }]}>nothing yet. just say what you ate.</Text>
                    ) : (
                      mealEntries.map((entry) => (
                        <View key={entry.id} style={[styles.entryDivider, { borderTopColor: p.track }]}>
                          <EntryRow entry={entry} onDelete={handleDelete} onPress={openEdit} />
                        </View>
                      ))
                    )}
                  </InkCard>
                );
              })}
            </>
          ) : (
            <ThemedText themeColor="textSecondary">Loading your targets…</ThemedText>
          )}

        </ScrollView>

        <View style={[styles.dock, { backgroundColor: p.card, borderTopColor: p.ink }]}>
          <Pressable
            onPress={() => setModalMeal(guessMealSlot())}
            accessibilityRole="button"
            accessibilityLabel="Log something you ate"
            style={[styles.sayIt, { backgroundColor: p.bg, borderColor: p.ink, shadowColor: p.shadow }]}
          >
            <Text style={[styles.sayItText, { color: p.soft }]}>what did you eat?</Text>
            <View style={[styles.sendButton, { backgroundColor: p.cal, borderColor: p.ink }]}>
              <Text style={[styles.sendArrow, { color: p.onAccent }]}>↑</Text>
            </View>
          </Pressable>
        </View>
      </SafeAreaView>

      <AddEntryModal
        visible={modalMeal !== null}
        defaultMeal={modalMeal ?? guessMealSlot()}
        eatenOn={eatenOn}
        onClose={() => setModalMeal(null)}
        onSave={handleSave}
        onSaveMany={handleSaveMany}
        tone={tone}
        dayCalories={totals.calories}
        calorieTarget={calTarget}
      />

      {suggesting && dayTargets && (
        <SuggestSheet
          key={`suggest-${suggesting.key}`}
          visible={suggesting.open}
          data={suggestData}
          target={dayTargets}
          eaten={totals}
          loggedMeals={loggedMeals}
          eating={eating}
          today={today}
          onClose={closeSuggest}
          onLog={handleLogSuggestion}
          onFeedback={sendFeedback}
          onUndoReject={(name) => {
            undoReject(name).catch(() => {});
          }}
        />
      )}

      {editing && (
        <EditEntrySheet
          key={editing.key}
          entry={editing.entry}
          visible={editing.open}
          dayCalories={totals.calories}
          calorieTarget={calTarget}
          onClose={closeEdit}
          onSave={handleEdit}
          onDelete={() => {
            closeEdit();
            handleDelete(editing.entry.id);
          }}
        />
      )}

      {profile && nutrientPrefs && (
        <NutrientSheet
          key={nutrientSheetKey}
          visible={nutrientSheetOpen}
          prefs={nutrientPrefs}
          goal={profile.goal}
          calorieTarget={profile.target_calories}
          saving={nutrientSaving}
          error={nutrientError}
          onClose={() => setNutrientSheetOpen(false)}
          onSave={handleSaveNutrients}
        />
      )}
    </View>
  );
}

const BENTO_COLOR: Record<NutrientKey, 'cal' | 'protein' | 'carbs' | 'fat' | 'fiber' | 'sugar'> = {
  calories: 'cal',
  protein: 'protein',
  carbs: 'carbs',
  fat: 'fat',
  fiber: 'fiber',
  sugar: 'sugar',
};

// Tags sit a touch crooked, like they were hung by hand.
const TILTS = [-0.8, 0.6, -0.4, 0.9];

function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Spacing.three,
    paddingBottom: 110,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
  },
  suggest: {
    alignSelf: 'center',
    marginTop: -6,
  },
  datePill: {
    paddingHorizontal: 6,
  },
  plateWrap: {
    alignSelf: 'center',
    marginTop: 18,
  },
  twist: {
    position: 'absolute',
    right: -22,
    top: -40,
  },
  twistSticker: {
    // Cream "sticker" edge so his dark ink doesn't vanish on dark paper.
    shadowColor: '#EFE7D8',
    shadowOpacity: 1,
    shadowRadius: 1.5,
    shadowOffset: { width: 0, height: 0 },
  },
  plateLabel: {
    fontFamily: Type.displaySemi,
    fontSize: 14,
  },
  plateNumber: {
    fontFamily: Type.bodyBold,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1,
  },
  plateOf: {
    fontFamily: Type.body,
    fontSize: 14,
  },
  plateLeft: {
    fontFamily: Type.bodyBold,
    fontSize: 15,
    marginTop: 6,
  },
  note: {
    alignSelf: 'center',
    fontFamily: Type.note,
    fontSize: 23,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginTop: -4,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: Type.display,
    fontSize: 18,
    paddingHorizontal: 6,
  },
  link: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
    textDecorationLine: 'underline',
    paddingHorizontal: 6,
  },
  tag: {
    paddingTop: 10,
    paddingBottom: 12,
    paddingRight: 14,
    paddingLeft: 46,
    gap: 4,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
  },
  mealTitle: {
    flex: 1,
    fontFamily: Type.display,
    fontSize: 18,
  },
  mealTotal: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
  },
  addLink: {
    fontFamily: Type.display,
    fontSize: 15,
    textDecorationLine: 'underline',
    paddingLeft: 6,
  },
  empty: {
    fontFamily: Type.note,
    fontSize: 21,
  },
  entryDivider: {
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
  },
  error: {
    fontFamily: Type.bodyMedium,
  },
  customize: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
  },
  signOut: {
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 2.5,
    borderStyle: 'dashed',
  },
  sayIt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2.5,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 14,
    paddingVertical: 6,
    paddingRight: 6,
    paddingLeft: 16,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 3, height: 3 },
    elevation: 0,
  },
  sayItText: {
    flex: 1,
    fontFamily: Type.bodyMedium,
    fontSize: 17,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendArrow: {
    fontFamily: Type.bodyBold,
    fontSize: 22,
    lineHeight: 26,
  },
});
