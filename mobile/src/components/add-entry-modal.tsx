import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateStepper } from '@/components/date-stepper';
import { Gingham, InkCard } from '@/components/picnic/pieces';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import type { NewEntry } from '@/lib/entries';
import { searchFoods, type Food } from '@/lib/foods';
import { MEAL_LABELS, MEAL_SLOTS, type MealSlot } from '@/lib/meals';
import { confidenceNote, parseMeal } from '@/lib/parse-meal';
import { rememberFood, touchPersonalFood } from '@/lib/personal-foods';
import { answer, openQuestions, questionsFor, type Question, type Reviewable } from '@/lib/questions';
import type { Tone } from '@/lib/tone';

type AddEntryModalProps = {
  visible: boolean;
  defaultMeal: MealSlot;
  eatenOn: string;
  onClose: () => void;
  onSave: (entry: NewEntry) => Promise<void>;
  onSaveMany: (entries: NewEntry[]) => Promise<void>;
  /** For the "today after this" line and coach mode's heads-up. All optional. */
  tone?: Tone;
  /** Calories already logged on `eatenOn`. */
  dayCalories?: number;
  calorieTarget?: number;
};

type Field = 'name' | 'qty' | 'calories' | 'protein' | 'carbs' | 'fat';

const EMPTY_FORM = { name: '', qty: '', calories: '', protein: '', carbs: '', fat: '' };

/**
 * A parsed item plus whether the user has fixed it in this review.
 *
 * `edited` is what turns a row into a remembered correction when the meal is
 * logged, so it has to survive the row being re-rendered and cannot be inferred
 * by comparing numbers — someone re-typing 210 over 210 has still told us that
 * 210 is right.
 */
type ReviewItem = Reviewable;

export function AddEntryModal({ visible, ...formProps }: AddEntryModalProps) {
  // Every open starts from a blank form, and that reset is a remount rather
  // than an effect full of setters. The form holds a dozen pieces of state;
  // clearing them from an effect meant each open rendered the previous
  // session's form once and then threw it away on a second pass.
  //
  // The key advances on the way open and never on the way closed, so the sheet
  // animating away still shows what the user was looking at.
  const [openKey, setOpenKey] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setOpenKey((k) => k + 1);
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={formProps.onClose}
      presentationStyle="pageSheet"
    >
      <AddEntryForm key={openKey} {...formProps} />
    </Modal>
  );
}

function AddEntryForm({
  defaultMeal,
  eatenOn,
  onClose,
  onSave,
  onSaveMany,
  tone,
  dayCalories,
  calorieTarget,
}: Omit<AddEntryModalProps, 'visible'>) {
  const p = usePicnic();
  const [meal, setMeal] = useState<MealSlot>(defaultMeal);
  // Starts on the day the screen behind is showing, and is the day the food
  // gets logged to. The form remounts on every open, so this never carries
  // over from a previous sheet.
  const [date, setDate] = useState(eatenOn);
  const [sentence, setSentence] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ReviewItem[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  // By id, not position: answering a question can add a row above the one open.
  const [editingId, setEditingId] = useState<string | null>(null);
  // Follow-ups for this parse, the rows as they first came back (answers
  // rescale from these), and which option is picked for each question.
  const [questions, setQuestions] = useState<{ asked: Question[]; base: ReviewItem[] }>({ asked: [], base: [] });
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [draft, setDraft] = useState(EMPTY_FORM);
  const [query, setQuery] = useState('');
  // Results are kept next to the query they came back for. Everything else --
  // whether the list on screen is still current, whether a search is
  // outstanding -- is read off that pair during render, so the effect below
  // never has to write state synchronously just to clear a stale list.
  const [search, setSearch] = useState<{ query: string; foods: Food[] }>({ query: '', foods: [] });
  const [source, setSource] = useState<NewEntry['source']>('manual');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const results = search.query === trimmedQuery ? search.foods : [];
  // Covers the debounce window as well as the request itself: from the first
  // keystroke until results for exactly this query land.
  const searching = trimmedQuery.length > 0 && search.query !== trimmedQuery;

  useEffect(() => {
    if (!trimmedQuery) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchFoods(trimmedQuery)
        .then((foods) => {
          if (!cancelled) setSearch({ query: trimmedQuery, foods });
        })
        .catch(() => {
          if (!cancelled) setSearch({ query: trimmedQuery, foods: [] });
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const handleParse = async () => {
    if (!sentence.trim() || parsing) return;
    setParsing(true);
    setParseError(null);
    try {
      const result = await parseMeal(sentence, meal);
      const items = result.items.map((item, i) => ({ ...item, id: String(i), edited: false }));
      setParsed(items);
      setQuestions({ asked: questionsFor(sentence, items), base: items });
      setAnswers({});
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Could not read that one.');
    } finally {
      setParsing(false);
    }
  };

  const pickAnswer = (question: Question, index: number) => {
    const base = questions.base.find((i) => i.id === question.itemId);
    if (!base) return;
    // Tapping the picked one again takes the answer back.
    const next = answers[question.id] === index ? null : index;
    setAnswers((prev) => ({ ...prev, [question.id]: next }));
    setParsed((prev) => prev && answer(prev, question, base, next === null ? null : question.options[next]));
  };

  const removeItem = (id: string) => {
    setEditingId(null);
    // An added row ("Butter, 1 tbsp") is an answer: it goes when its food goes,
    // and removing it on its own un-answers the question.
    setParsed((prev) => prev && prev.filter((i) => i.id !== id && !i.id.startsWith(`${id}:`)));
    setAnswers((prev) => ({ ...prev, [id]: null }));
  };

  const startEdit = (item: ReviewItem) => {
    setEditingId(item.id);
    setDraft({
      name: item.name,
      qty: item.qty,
      calories: String(item.calories),
      protein: String(item.protein),
      carbs: String(item.carbs),
      fat: String(item.fat),
    });
  };

  const commitEdit = () => {
    if (editingId === null || !parsed) return;
    const name = draft.name.trim();
    if (!name) return;
    setParsed(
      parsed.map((item) =>
        item.id === editingId
          ? {
              ...item,
              name,
              qty: draft.qty.trim(),
              calories: toNumber(draft.calories),
              protein: toNumber(draft.protein),
              carbs: toNumber(draft.carbs),
              fat: toNumber(draft.fat),
              // The edit form has no sugar/fiber fields, so the parser's figures
              // would describe a food they just told us was wrong: unknown.
              sugar: null,
              fiber: null,
              // Their numbers now. Not an estimate, so it stops being described
              // as one — see confidenceNote.
              source: 'personal' as const,
              confidence: 'high' as const,
              note: '',
              edited: true,
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleLogParsed = async () => {
    if (!parsed || parsed.length === 0 || saving) return;
    setSaving(true);
    setError(null);
    const items = parsed;
    try {
      await onSaveMany(
        items.map((item) => ({
          eaten_on: date,
          meal,
          name: item.name,
          qty: item.qty || null,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          sugar: item.sugar,
          fiber: item.fiber,
          // Where the numbers on this row actually came from, which after a
          // correction is no longer the parser: a row the user just typed over
          // is `manual`, and one that arrived already carrying their stored
          // correction is `history`.
          source: item.edited ? 'manual' : item.source === 'personal' ? 'history' : 'ai',
          // Provenance only. resolve_food returns nothing unless it is confident,
          // so this is null more often than not, and the macros above are Claude's
          // either way.
          food_id: item.food_id,
        }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save those.');
      setSaving(false);
      return;
    }
    // Only after the food is safely logged, and never awaited: remembering a
    // correction is a nicety for next time, and the user is already watching
    // this sheet close. A failure here must not surface as an error on a meal
    // that saved fine.
    void rememberCorrections(items);
  };

  const pickFood = (food: Food) => {
    setSource('database');
    setForm({
      name: food.name,
      qty: food.serving_label ?? '',
      calories: String(food.calories),
      protein: String(food.protein),
      carbs: String(food.carbs),
      fat: String(food.fat),
    });
    setQuery('');
  };

  const setField = (field: Field, value: string) => {
    if (field !== 'name' && field !== 'qty') setSource('manual');
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isValid = form.name.trim().length > 0 && form.calories.trim().length > 0;

  const handleSave = async () => {
    if (!isValid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({
        eaten_on: date,
        meal,
        name: form.name.trim(),
        qty: form.qty.trim() || null,
        calories: toNumber(form.calories),
        protein: toNumber(form.protein),
        carbs: toNumber(form.carbs),
        fat: toNumber(form.fat),
        source,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that.');
      setSaving(false);
    }
  };

  const reviewing = parsed !== null && parsed.length > 0;
  const open = parsed ? openQuestions(questions.asked, parsed) : [];
  const parsedTotals = (parsed ?? []).reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      protein: acc.protein + i.protein,
      carbs: acc.carbs + i.carbs,
      fat: acc.fat + i.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  // Only meaningful for the day the screen behind is showing; if the sheet's
  // date was changed, we don't know that day's total, so say nothing.
  const dayAfter =
    dayCalories !== undefined && calorieTarget && date === eatenOn ? dayCalories + parsedTotals.calories : null;
  const crossesTarget =
    dayAfter !== null && calorieTarget !== undefined && dayCalories !== undefined && dayCalories <= calorieTarget && dayAfter > calorieTarget;

  const inputStyle = [styles.input, { borderColor: p.inkSoft, backgroundColor: p.field, color: p.ink }];

  return (
    <View style={[styles.container, { backgroundColor: p.card }]}>
        <View style={[styles.hem, { borderBottomColor: p.ink }]}>
          <Gingham />
        </View>
        <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: p.ink }]}>{reviewing ? "here's what i got" : "what'd you eat?"}</Text>
              <Pressable onPress={onClose} hitSlop={10}>
                <Text style={[styles.quietLink, { color: p.soft }]}>close</Text>
              </Pressable>
            </View>

            <View style={styles.dateRow}>
              <InkCard shape={2} shadow={2.5} borderWidth={2} style={styles.datePill}>
                <DateStepper date={date} onChange={setDate} />
              </InkCard>
            </View>

            <View style={styles.mealPicker} accessibilityRole="radiogroup">
              {MEAL_SLOTS.map((slot) => {
                const on = meal === slot;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => setMeal(slot)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[
                      styles.mealChip,
                      on
                        ? { backgroundColor: p.calTint, borderColor: p.ink, borderWidth: 2.5 }
                        : { backgroundColor: p.card, borderColor: p.inkSoft, borderWidth: 2 },
                    ]}
                  >
                    <Text style={[styles.mealChipText, { color: on ? p.ink : p.soft }]}>
                      {MEAL_LABELS[slot].toLowerCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {reviewing ? (
              <>
                <Text style={[styles.hint, { color: p.soft }]}>tap anything to fix it</Text>

                {parsed.map((item) => {
                  const note = confidenceNote(item);

                  if (editingId === item.id) {
                    return (
                      <InkCard key={`edit-${item.id}`} shape="tag" shadow={3} borderColor={p.cal} fill={p.field} style={styles.tagBody}>
                        <View style={styles.editBox}>
                          <TextInput
                            value={draft.name}
                            onChangeText={(v) => setDraft((d) => ({ ...d, name: v }))}
                            placeholder="What is it?"
                            placeholderTextColor={p.soft}
                            style={inputStyle}
                          />
                          <TextInput
                            value={draft.qty}
                            onChangeText={(v) => setDraft((d) => ({ ...d, qty: v }))}
                            placeholder="How much? (e.g. 1 scoop)"
                            placeholderTextColor={p.soft}
                            style={inputStyle}
                          />
                          <View style={styles.macroRow}>
                            <NumberField
                              label="cal"
                              value={draft.calories}
                              onChangeText={(v) => setDraft((d) => ({ ...d, calories: v }))}
                            />
                            <NumberField
                              label="protein"
                              value={draft.protein}
                              onChangeText={(v) => setDraft((d) => ({ ...d, protein: v }))}
                            />
                            <NumberField
                              label="carbs"
                              value={draft.carbs}
                              onChangeText={(v) => setDraft((d) => ({ ...d, carbs: v }))}
                            />
                            <NumberField
                              label="fat"
                              value={draft.fat}
                              onChangeText={(v) => setDraft((d) => ({ ...d, fat: v }))}
                            />
                          </View>
                          {/* Said once, at the moment it's true, and never again:
                              the promise is that fixing this is worth the ten
                              seconds because it sticks. */}
                          <Text style={[styles.noteText, { color: p.soft }]}>i&apos;ll use these numbers next time too</Text>
                          <View style={styles.editActions}>
                            <Pressable onPress={() => setEditingId(null)} hitSlop={8}>
                              <Text style={[styles.quietLink, { color: p.soft }]}>cancel</Text>
                            </Pressable>
                            <Pressable
                              onPress={commitEdit}
                              hitSlop={8}
                              style={[styles.smallButton, { backgroundColor: p.proteinTint, borderColor: p.ink, shadowColor: p.shadow }]}
                            >
                              <Text style={[styles.smallButtonText, { color: p.onAccent }]}>done</Text>
                            </Pressable>
                          </View>
                        </View>
                      </InkCard>
                    );
                  }

                  return (
                    <InkCard key={item.id} shape="tag" shadow={3} fill={p.field} style={styles.tagBody}>
                      <View style={styles.parsedRow}>
                        <Pressable
                          style={styles.parsedMain}
                          onPress={() => startEdit(item)}
                          accessibilityLabel={`Edit ${item.name}`}
                        >
                          <Text style={[styles.itemName, { color: p.ink }]}>{item.name}</Text>
                          <Text style={[styles.itemMeta, { color: p.soft }]}>
                            {[item.qty, note].filter(Boolean).join(' · ')}
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => startEdit(item)} hitSlop={8}>
                          <Text style={[styles.itemCal, { color: p.ink }]}>{Math.round(item.calories)}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => removeItem(item.id)}
                          hitSlop={10}
                          accessibilityLabel={`Remove ${item.name}`}
                          style={styles.removeButton}
                        >
                          <Text style={[styles.remove, { color: p.soft }]}>×</Text>
                        </Pressable>
                      </View>
                    </InkCard>
                  );
                })}

                {open.length > 0 ? (
                  <InkCard shape={2} shadow={3} style={styles.questions}>
                    <Text style={[styles.noteText, { color: p.soft }]}>
                      {open.length === 1 ? 'one quick thing, if you know' : 'two quick things, if you know'}
                    </Text>
                    {open.map((q) => (
                      <QuestionRow key={q.id} question={q} picked={answers[q.id] ?? null} onPick={(i) => pickAnswer(q, i)} />
                    ))}
                  </InkCard>
                ) : null}

                <InkCard shape={1} shadow={0} fill={p.mustardTint} style={styles.totals}>
                  <View style={styles.totalsRow}>
                    <Text style={[styles.totalsLabel, { color: p.ink }]}>this meal</Text>
                    <Text style={[styles.totalsCal, { color: p.ink }]}>
                      {Math.round(parsedTotals.calories).toLocaleString('en-US')}
                      <Text style={styles.totalsUnit}> cal</Text>
                    </Text>
                  </View>
                  <Text style={[styles.totalsMacros, { color: p.ink }]}>
                    {round1(parsedTotals.protein)} protein · {round1(parsedTotals.carbs)} carbs · {round1(parsedTotals.fat)} fat
                  </Text>
                  {dayAfter !== null && calorieTarget ? (
                    <Text style={[styles.totalsMacros, { color: p.ink }]}>
                      today → {Math.round(dayAfter).toLocaleString('en-US')} / {Math.round(calorieTarget).toLocaleString('en-US')}
                    </Text>
                  ) : null}
                </InkCard>

                {/* Coach mode only, and only on the log that crosses the line.
                    It informs and never blocks: the add button is right below. */}
                {tone === 'coach' && crossesTarget && dayAfter !== null && calorieTarget ? (
                  <InkCard shape={3} shadow={3} fill={p.calTint} borderColor={p.over} style={styles.totals}>
                    <Text style={[styles.totalsLabel, { color: p.ink }]}>heads up before this one</Text>
                    <Text style={[styles.headsUp, { color: p.ink }]}>
                      This puts today at {Math.round(dayAfter).toLocaleString('en-US')}, which is{' '}
                      {Math.round(dayAfter - calorieTarget).toLocaleString('en-US')} past your{' '}
                      {Math.round(calorieTarget).toLocaleString('en-US')}. Log it as is, or change an amount above.
                    </Text>
                  </InkCard>
                ) : null}

                {error && <Text style={[styles.error, { color: p.cal }]}>{error}</Text>}

                <PrimaryButton
                  onPress={handleLogParsed}
                  // Editing blocks the log button on purpose: a half-typed
                  // correction that vanished because the user reached for the
                  // main button instead of "done" would lose the one number
                  // they cared enough to fix.
                  disabled={saving || editingId !== null}
                  busy={saving}
                  label={`add ${parsed.length === 1 ? 'it' : `all ${parsed.length}`} to ${MEAL_LABELS[meal].toLowerCase()}`}
                />
                {editingId !== null && (
                  <Text style={[styles.noteText, { color: p.soft, textAlign: 'center' }]}>tap done to finish your edit first</Text>
                )}

                <Pressable
                  onPress={() => {
                    setEditingId(null);
                    setParsed(null);
                  }}
                  style={styles.startOver}
                  hitSlop={8}
                >
                  <Text style={[styles.quietLink, { color: p.soft }]}>type it again</Text>
                </Pressable>
              </>
            ) : (
              <>
                {/* The sentence box leads, per PRODUCT.md: "typing a sentence is
                    the fastest path and stays the primary one". Search and the
                    manual form stay below it as the fallbacks they are. */}
                <InkCard shape={0} fill={p.field} style={styles.sentenceCard}>
                  <TextInput
                    value={sentence}
                    onChangeText={setSentence}
                    placeholder="chicken burrito bowl and a latte"
                    placeholderTextColor={p.soft}
                    style={[styles.sentenceInput, { color: p.ink }]}
                    accessibilityLabel="What did you eat?"
                    multiline
                    autoCorrect
                    onSubmitEditing={handleParse}
                    editable={!parsing}
                  />
                  <Text style={[styles.noteText, { color: p.soft }]}>
                    {parsing ? 'reading your order…' : "say it however you'd say it"}
                  </Text>
                </InkCard>
                <PrimaryButton
                  onPress={handleParse}
                  disabled={!sentence.trim() || parsing}
                  busy={parsing}
                  label="log it"
                />
                {parseError && <Text style={[styles.error, { color: p.cal }]}>{parseError}</Text>}

                <Text style={[styles.orLabel, { color: p.soft }]}>or look it up</Text>

                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="search foods…"
                  placeholderTextColor={p.soft}
                  style={inputStyle}
                  autoCorrect={false}
                />
                {searching && <ActivityIndicator color={p.cal} style={styles.searchSpinner} />}
                {results.length > 0 && (
                  <InkCard shape={3} shadow={3} style={styles.resultsBox}>
                    {results.map((food, i) => (
                      <Pressable
                        key={food.id}
                        onPress={() => pickFood(food)}
                        style={[styles.resultRow, i > 0 && { borderTopWidth: 1.5, borderStyle: 'dashed', borderTopColor: p.track }]}
                      >
                        <Text style={[styles.itemName, { color: p.ink }]}>{food.name}</Text>
                        <Text style={[styles.itemMeta, { color: p.soft }]}>
                          {/* The brand is the whole point once branded products are in
                              the table: searching "quest bar" surfaces a row named only
                              "APPLE PIE", which is unidentifiable without it. */}
                          {food.brand ? `${food.brand} · ` : ''}
                          {Math.round(food.calories)} cal / {food.serving_label}
                        </Text>
                      </Pressable>
                    ))}
                  </InkCard>
                )}

                <InkCard shape={1} style={styles.form}>
                  <Text style={[styles.formTitle, { color: p.ink }]}>or enter it by hand</Text>
                  <TextInput
                    value={form.name}
                    onChangeText={(v) => setField('name', v)}
                    placeholder="What did you eat?"
                    placeholderTextColor={p.soft}
                    style={inputStyle}
                  />
                  <TextInput
                    value={form.qty}
                    onChangeText={(v) => setField('qty', v)}
                    placeholder="Quantity (optional, e.g. 1 cup)"
                    placeholderTextColor={p.soft}
                    style={inputStyle}
                  />
                  <View style={styles.macroRow}>
                    <NumberField label="cal" value={form.calories} onChangeText={(v) => setField('calories', v)} />
                    <NumberField label="protein" value={form.protein} onChangeText={(v) => setField('protein', v)} />
                    <NumberField label="carbs" value={form.carbs} onChangeText={(v) => setField('carbs', v)} />
                    <NumberField label="fat" value={form.fat} onChangeText={(v) => setField('fat', v)} />
                  </View>
                </InkCard>

                {error && <Text style={[styles.error, { color: p.cal }]}>{error}</Text>}

                <PrimaryButton
                  onPress={handleSave}
                  disabled={!isValid || saving}
                  busy={saving}
                  label={`add to ${MEAL_LABELS[meal].toLowerCase()}`}
                />
              </>
            )}
          </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/**
 * One follow-up, as a row of taps. Nothing is picked to begin with and nothing
 * waits on it; the option the numbers already assume says so.
 */
function QuestionRow({
  question,
  picked,
  onPick,
}: {
  question: Question;
  picked: number | null;
  onPick: (index: number) => void;
}) {
  const p = usePicnic();
  return (
    <View style={styles.question}>
      <Text style={[styles.itemName, { color: p.ink }]}>{question.text}</Text>
      <View style={styles.mealPicker} accessibilityRole="radiogroup" accessibilityLabel={question.text}>
        {question.options.map((o, i) => {
          const on = picked === i;
          return (
            <Pressable
              key={o.label}
              onPress={() => onPick(i)}
              accessibilityRole="radio"
              aria-checked={on}
              accessibilityLabel={o.guess ? `${o.label}, my guess` : o.label}
              style={[
                styles.answerChip,
                { backgroundColor: on ? p.calTint : p.field, borderColor: on ? p.ink : p.inkSoft },
              ]}
            >
              <Text style={[styles.answerText, { color: on ? p.ink : p.soft }]}>{o.label}</Text>
              {o.guess ? <Text style={[styles.guessText, { color: on ? p.ink : p.soft }]}>my guess</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The big tangerine button with the hard ink shadow. */
function PrimaryButton({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const p = usePicnic();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: p.cal, borderColor: p.ink, shadowColor: p.shadow },
        disabled && styles.disabled,
        // Pressing pushes it into the paper: it moves onto its own shadow.
        pressed && styles.primaryPressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={p.onAccent} />
      ) : (
        <Text style={[styles.primaryText, { color: p.onAccent }]}>{label}</Text>
      )}
    </Pressable>
  );
}

function NumberField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
}) {
  const p = usePicnic();
  return (
    <View style={styles.numberField}>
      <Text style={[styles.numberLabel, { color: p.soft }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="0"
        placeholderTextColor={p.soft}
        keyboardType="numeric"
        accessibilityLabel={label}
        style={[styles.numberInput, { borderColor: p.inkSoft, backgroundColor: p.field, color: p.ink }]}
      />
    </View>
  );
}

/**
 * Store what the user fixed, and count what they reused.
 *
 * Both halves matter. The edits are the corrections themselves; the untouched
 * rows that arrived as `personal` are a stored correction being used again,
 * which is what `times_used` will rank on when favourites and "same as
 * yesterday" get built.
 *
 * Note `item.phrase` is the name the *parser* produced, captured before any
 * edit, while `item.name` is whatever the user renamed it to. That is the point:
 * the rule being stored is "when the parser says this, use my numbers", so
 * renaming "Protein bar" to "My bar" must not file the correction under a phrase
 * the parser will never say again.
 */
async function rememberCorrections(items: ReviewItem[]): Promise<void> {
  for (const item of items) {
    try {
      if (item.edited) {
        await rememberFood(item.phrase, {
          name: item.name,
          qty: item.qty || null,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
        });
      } else if (item.source === 'personal') {
        await touchPersonalFood(item.phrase);
      }
    } catch {
      // Nothing to tell the user: their food is logged either way.
    }
  }
}

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hem: {
    height: 16,
    overflow: 'hidden',
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Type.display,
    fontSize: 26,
  },
  quietLink: {
    fontFamily: Type.bodyMedium,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  dateRow: {
    flexDirection: 'row',
  },
  datePill: {
    paddingHorizontal: 6,
  },
  mealPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mealChip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderTopLeftRadius: 19,
    borderBottomLeftRadius: 19,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  mealChipText: {
    fontFamily: Type.display,
    fontSize: 14,
  },
  hint: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
    marginTop: -6,
  },
  input: {
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: Type.bodyMedium,
  },
  sentenceCard: {
    padding: 14,
    gap: 6,
  },
  sentenceInput: {
    minHeight: 84,
    textAlignVertical: 'top',
    fontFamily: Type.bodyMedium,
    fontSize: 18,
    lineHeight: 25,
  },
  noteText: {
    fontFamily: Type.note,
    fontSize: 19,
  },
  orLabel: {
    textAlign: 'center',
    fontFamily: Type.note,
    fontSize: 21,
    marginTop: 4,
  },
  tagBody: {
    paddingVertical: 10,
    paddingRight: 8,
    paddingLeft: 42,
  },
  parsedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  parsedMain: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontFamily: Type.bodyBold,
    fontSize: 15,
  },
  itemMeta: {
    fontFamily: Type.body,
    fontSize: 13,
  },
  itemCal: {
    fontFamily: Type.bodyBold,
    fontSize: 16,
  },
  removeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    fontFamily: Type.bodyBold,
    fontSize: 22,
    lineHeight: 26,
  },
  editBox: {
    gap: 8,
    paddingRight: 6,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 16,
  },
  smallButton: {
    borderWidth: 2,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 9,
    borderBottomRightRadius: 13,
    borderBottomLeftRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 6,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 2, height: 2 },
  },
  smallButtonText: {
    fontFamily: Type.display,
    fontSize: 15,
  },
  questions: {
    padding: 14,
    gap: 12,
  },
  question: {
    gap: 8,
  },
  answerChip: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderWidth: 2,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 15,
    borderBottomLeftRadius: 9,
  },
  answerText: {
    fontFamily: Type.bodyBold,
    fontSize: 14,
  },
  guessText: {
    fontFamily: Type.body,
    fontSize: 12,
  },
  totals: {
    padding: 12,
    gap: 4,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  totalsLabel: {
    fontFamily: Type.display,
    fontSize: 16,
  },
  totalsCal: {
    fontFamily: Type.bodyBold,
    fontSize: 26,
  },
  totalsUnit: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
  },
  totalsMacros: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
    textAlign: 'right',
  },
  headsUp: {
    fontFamily: Type.body,
    fontSize: 15,
    lineHeight: 21,
  },
  startOver: {
    alignItems: 'center',
  },
  searchSpinner: {
    marginTop: -6,
  },
  resultsBox: {
    overflow: 'hidden',
  },
  resultRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  form: {
    padding: 16,
    gap: 8,
  },
  formTitle: {
    fontFamily: Type.display,
    fontSize: 16,
  },
  macroRow: {
    flexDirection: 'row',
    gap: 6,
  },
  numberField: {
    flex: 1,
    gap: 3,
  },
  numberLabel: {
    fontFamily: Type.bodyBold,
    fontSize: 12,
  },
  numberInput: {
    borderWidth: 2,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 15,
    fontFamily: Type.bodyBold,
  },
  error: {
    fontFamily: Type.bodyMedium,
  },
  primary: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 17,
    borderBottomLeftRadius: 11,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 4, height: 4 },
    marginRight: 4,
    marginBottom: 4,
  },
  primaryPressed: {
    transform: [{ translateX: 3 }, { translateY: 3 }],
    shadowOffset: { width: 1, height: 1 },
  },
  primaryText: {
    fontFamily: Type.display,
    fontSize: 20,
  },
  disabled: {
    opacity: 0.5,
  },
});
