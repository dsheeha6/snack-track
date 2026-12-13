import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { NudgeButton, PicnicSheet, SheetButton, SheetError, SheetLink, TagRow } from '@/components/picnic/sheet';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { readAmount, stepAmount, writeAmount } from '@/lib/amount';
import type { Entry, EntryChanges } from '@/lib/entries';
import { dayLabel, MEAL_LABELS, MEAL_SLOTS, type MealSlot } from '@/lib/meals';

type Macro = 'calories' | 'protein' | 'carbs' | 'fat';
const MACROS: { key: Macro; label: string }[] = [
  { key: 'calories', label: 'cal' },
  { key: 'protein', label: 'protein' },
  { key: 'carbs', label: 'carbs' },
  { key: 'fat', label: 'fat' },
];
type Numbers = Record<Macro, number>;

/**
 * Fix something already logged: rename it, change how much, correct the
 * numbers, move it to another meal, or take it off. Changing the amount scales
 * the numbers with it, which is the fix people need most.
 */
export function EditEntrySheet({
  entry,
  visible,
  dayCalories,
  calorieTarget,
  onClose,
  onSave,
  onDelete,
}: {
  entry: Entry;
  visible: boolean;
  /** Calories logged that day, this entry included. */
  dayCalories: number;
  calorieTarget: number;
  onClose: () => void;
  onSave: (changes: EntryChanges, remember: boolean) => Promise<void>;
  onDelete: () => void;
}) {
  const p = usePicnic();
  const original = readAmount(entry.qty);

  const [name, setName] = useState(entry.name);
  const [meal, setMeal] = useState<MealSlot>(entry.meal);
  const [amount, setAmount] = useState(original.n);
  // What the numbers are measured against. Typing a correction moves it, so a
  // later amount change scales the corrected numbers, not the old ones.
  const [base, setBase] = useState<{ n: number; numbers: Numbers }>({ n: original.n, numbers: numbersOf(entry) });
  const [typed, setTyped] = useState<Record<Macro, string>>(() => asText(numbersOf(entry)));
  const [showNumbers, setShowNumbers] = useState(false);
  const [corrected, setCorrected] = useState(false);
  const [remember, setRemember] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const now = scale(base.numbers, amount / base.n);
  const valid = name.trim() !== '' && MACROS.every(({ key }) => parse(typed[key]) !== null);
  const changedAmount = Math.abs(amount - original.n) > 0.001;
  const qtyText = changedAmount ? writeAmount({ n: amount, unit: original.unit }) : entry.qty || writeAmount(original);

  const step = (direction: 1 | -1) => {
    const next = stepAmount(amount, original.unit, direction);
    if (next === null) return;
    setAmount(next);
    setTyped(asText(scale(base.numbers, next / base.n)));
  };

  const type = (key: Macro, value: string) => {
    const next = { ...typed, [key]: value };
    setTyped(next);
    setCorrected(true);
    const n = parse(value);
    if (n !== null) setBase({ n: amount, numbers: { ...now, [key]: n } });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    const newName = name.trim();
    const factor = amount / original.n;
    const changes: EntryChanges = {
      name: newName,
      meal,
      calories: round1(now.calories),
      protein: round1(now.protein),
      carbs: round1(now.carbs),
      fat: round1(now.fat),
    };
    if (changedAmount) {
      changes.qty = qtyText;
      changes.sugar = entry.sugar === null ? null : round1(Number(entry.sugar) * factor);
      changes.fiber = entry.fiber === null ? null : round1(Number(entry.fiber) * factor);
    }
    // A renamed row may be a different food, so it stops pointing at the old one.
    if (newName !== entry.name) changes.food_id = null;
    try {
      await onSave(changes, corrected && remember);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not save that fix. Try again?');
    } finally {
      setSaving(false);
    }
  };

  const day = dayLabel(entry.eaten_on).toLowerCase();
  const dayAfter = dayCalories - Number(entry.calories) + now.calories;

  return (
    <PicnicSheet visible={visible} title="fix this one" subtitle={`logged for ${day}`} onClose={onClose}>
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>what</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          accessibilityLabel="What it was"
          style={[styles.input, { color: p.ink, backgroundColor: p.field, borderColor: p.inkSoft }]}
        />
      </View>

      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>how much</Text>
        <View style={styles.amountRow}>
          <NudgeButton
            sign="−"
            label="Less"
            onPress={() => step(-1)}
            disabled={stepAmount(amount, original.unit, -1) === null}
          />
          <View style={[styles.amountBox, { backgroundColor: p.field, borderColor: p.inkSoft }]}>
            <Text style={[styles.amount, { color: p.ink }]} accessibilityLiveRegion="polite" numberOfLines={2}>
              {qtyText}
            </Text>
          </View>
          <NudgeButton sign="+" label="More" onPress={() => step(1)} />
        </View>
      </View>

      {showNumbers ? (
        <View style={[styles.numbers, { borderColor: p.cal }]}>
          <View style={styles.grid}>
            {MACROS.map(({ key, label }) => (
              <View key={key} style={[styles.gridCell, key === 'calories' && styles.gridWide]}>
                <Text style={[styles.smallLabel, { color: p.ink }]}>{label}</Text>
                <TextInput
                  value={typed[key]}
                  onChangeText={(v) => type(key, v)}
                  keyboardType="decimal-pad"
                  maxLength={7}
                  accessibilityLabel={label}
                  style={[styles.input, styles.number, { color: p.ink, backgroundColor: p.field, borderColor: p.inkSoft }]}
                />
              </View>
            ))}
          </View>
          <Pressable
            onPress={() => setRemember((r) => !r)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            style={styles.checkRow}
          >
            <View style={[styles.box, { borderColor: p.ink, backgroundColor: remember ? p.cal : p.field }]}>
              {remember && <Text style={[styles.tick, { color: p.onAccent }]}>✓</Text>}
            </View>
            <Text style={[styles.checkText, { color: p.ink }]}>use my numbers next time i log this</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.math, { backgroundColor: p.mustardTint, borderColor: p.ink }]}>
          <View style={styles.between}>
            <Text style={[styles.was, { color: p.ink }]}>{changedAmount ? `was ${fmt(Number(entry.calories))}` : ''}</Text>
            <Text style={[styles.calories, { color: p.ink }]}>
              {fmt(now.calories)}
              <Text style={styles.unit}> cal</Text>
            </Text>
          </View>
          <Text style={[styles.macros, { color: p.ink }]}>
            {fmt(now.protein)} protein · {fmt(now.carbs)} carbs · {fmt(now.fat)} fat
          </Text>
          <View style={styles.between}>
            <Text style={[styles.after, { color: p.ink }]}>
              {day} → {fmt(dayAfter)} / {fmt(calorieTarget)}
            </Text>
            <Pressable onPress={() => setShowNumbers(true)} hitSlop={12} accessibilityRole="button">
              <Text style={[styles.link, { color: p.ink }]}>numbers look off?</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>which meal</Text>
        <TagRow
          label="Which meal"
          value={meal}
          onChange={setMeal}
          options={MEAL_SLOTS.map((m) => ({ value: m, label: MEAL_LABELS[m] }))}
        />
      </View>

      <SheetError message={error} />
      <SheetButton label="save the fix" onPress={save} busy={saving} disabled={!valid} />
      <SheetLink label={`take it off ${day}`} onPress={onDelete} />
    </PicnicSheet>
  );
}

function numbersOf(e: Entry): Numbers {
  return { calories: Number(e.calories), protein: Number(e.protein), carbs: Number(e.carbs), fat: Number(e.fat) };
}

function scale(n: Numbers, by: number): Numbers {
  return { calories: n.calories * by, protein: n.protein * by, carbs: n.carbs * by, fat: n.fat * by };
}

function asText(n: Numbers): Record<Macro, string> {
  return {
    calories: String(Math.round(n.calories)),
    protein: String(round1(n.protein)),
    carbs: String(round1(n.carbs)),
    fat: String(round1(n.fat)),
  };
}

/** Null when it isn't a usable number. Blank counts as not filled in, not zero. */
function parse(s: string): number | null {
  const t = s.trim().replace(',', '.');
  const n = Number(t);
  return t !== '' && Number.isFinite(n) && n >= 0 ? n : null;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { fontFamily: Type.displaySemi, fontSize: 15 },
  smallLabel: { fontFamily: Type.displaySemi, fontSize: 14 },
  input: {
    minHeight: 48,
    minWidth: 0,
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontFamily: Type.bodyMedium,
    fontSize: 16,
  },
  number: { fontFamily: Type.bodyBold, fontSize: 16, paddingHorizontal: 8 },
  numbers: {
    borderWidth: 2.5,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 6,
  },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 3 },
  amountBox: { flex: 1, minHeight: 56, borderWidth: 2, borderRadius: 12, justifyContent: 'center', padding: 6 },
  amount: { textAlign: 'center', fontFamily: Type.bodyBold, fontSize: 20, lineHeight: 25 },
  grid: { flexDirection: 'row', gap: 8 },
  gridCell: { flex: 1, gap: 4 },
  gridWide: { flex: 1.25 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { width: 24, height: 24, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  tick: { fontFamily: Type.bodyBold, fontSize: 14, lineHeight: 18 },
  checkText: { flex: 1, fontFamily: Type.bodyMedium, fontSize: 14 },
  math: {
    borderWidth: 2.5,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 6,
  },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  was: { fontFamily: Type.body, fontSize: 14 },
  calories: { fontFamily: Type.bodyBold, fontSize: 30, lineHeight: 36 },
  unit: { fontFamily: Type.bodyMedium, fontSize: 14 },
  macros: { fontFamily: Type.bodyMedium, fontSize: 14, textAlign: 'right' },
  after: { flexShrink: 1, fontFamily: Type.bodyMedium, fontSize: 13 },
  link: { fontFamily: Type.bodyMedium, fontSize: 14, textDecorationLine: 'underline' },
});
