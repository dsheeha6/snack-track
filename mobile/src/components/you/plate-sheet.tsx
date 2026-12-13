import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PicnicSheet, SheetButton, SheetError, TagRow } from '@/components/picnic/sheet';
import { usePicnic } from '@/components/picnic/tokens';
import { messageOf } from '@/components/you/weight-sheets';
import { Type } from '@/constants/theme';
import type { MacroTargets } from '@/lib/profile';
import { CALORIE_FLOOR, type Goal, type TargetResult } from '@/lib/targets';

const GOALS: { value: Goal; label: string }[] = [
  { value: 'cut', label: 'lose weight' },
  { value: 'recomp', label: 'stay the same' },
  { value: 'bulk', label: 'gain weight' },
  { value: 'track', label: 'just curious' },
];

type Mode = 'auto' | 'own';

/** Change the daily numbers: worked out from your stats, with the arithmetic shown, or typed in. */
export function PlateSheet({
  visible,
  current,
  goal: savedGoal,
  weightLb,
  workOut,
  onClose,
  onSave,
}: {
  visible: boolean;
  current: MacroTargets;
  goal: Goal;
  weightLb: number | null;
  /** Null when an answer the formula needs is missing. */
  workOut: (goal: Goal) => TargetResult | null;
  onClose: () => void;
  onSave: (targets: MacroTargets, how: 'calculated' | 'set by hand', goal: Goal | null) => Promise<void>;
}) {
  const p = usePicnic();
  const [mode, setMode] = useState<Mode>('auto');
  const [goal, setGoal] = useState<Goal>(savedGoal);
  const [own, setOwn] = useState({
    calories: String(current.calories),
    protein: String(current.protein),
    carbs: String(current.carbs),
    fat: String(current.fat),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const result = workOut(goal);
  const typed: MacroTargets = {
    calories: wholeNumber(own.calories),
    protein: wholeNumber(own.protein),
    carbs: wholeNumber(own.carbs),
    fat: wholeNumber(own.fat),
  };
  const typedValid = Object.values(typed).every((n) => Number.isFinite(n)) && typed.calories > 0;
  const fromMacros = typed.protein * 4 + typed.carbs * 4 + typed.fat * 9;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      if (mode === 'own') await onSave(typed, 'set by hand', null);
      else if (result)
        await onSave(
          { calories: result.calories, protein: result.protein, carbs: result.carbs, fat: result.fat },
          'calculated',
          goal
        );
    } catch (e) {
      setError(messageOf(e, 'Could not save your plate. Try again?'));
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof MacroTargets, label: string, big = false) => (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: p.soft }]}>{label}</Text>
      <TextInput
        value={own[key]}
        onChangeText={(v) => setOwn((o) => ({ ...o, [key]: v }))}
        keyboardType="number-pad"
        maxLength={6}
        accessibilityLabel={label}
        style={[
          styles.input,
          big && styles.inputBig,
          { color: p.ink, backgroundColor: p.field, borderColor: p.inkSoft },
        ]}
      />
    </View>
  );

  return (
    <PicnicSheet
      visible={visible}
      title="change your plate"
      subtitle={`right now: ${fmt(current.calories)} · ${current.protein} / ${current.carbs} / ${current.fat}`}
      onClose={onClose}
    >
      <TagRow
        label="How to set it"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'auto', label: 'work it out' },
          { value: 'own', label: 'my own numbers' },
        ]}
      />

      {mode === 'auto' ? (
        <>
          <TagRow label="Goal" columns={2} value={goal} onChange={setGoal} options={GOALS} />
          {result ? (
            <View style={[styles.math, { backgroundColor: p.mustardTint, borderColor: p.ink }]}>
              <MathRow label={`your body at rest (${trimWeight(weightLb)} lb)`} value={fmt(result.bmr)} />
              <MathRow label="with how you move" value={fmt(result.tdee)} />
              <MathRow label="for your goal" value={signed(result.goalAdjustment)} />
              <View style={[styles.total, { borderTopColor: p.ink }]}>
                <Text style={[styles.totalLabel, { color: p.ink }]}>a day</Text>
                <Text style={[styles.totalValue, { color: p.ink }]}>
                  {fmt(result.calories)}
                  <Text style={styles.totalUnit}> cal</Text>
                </Text>
              </View>
              <Text style={[styles.macros, { color: p.ink }]}>
                {result.protein} protein · {result.carbs} carbs · {result.fat} fat
              </Text>
            </View>
          ) : (
            <Text style={[styles.small, { color: p.ink }]}>
              The math needs your height, birthday and a weigh-in. Add those on the You tab, or type your own numbers.
            </Text>
          )}
          {result?.floorWarning ? <Text style={[styles.small, { color: p.ink }]}>{result.floorWarning}</Text> : null}
        </>
      ) : (
        <>
          {field('calories', 'calories a day', true)}
          <View style={styles.fields}>
            {field('protein', 'protein (g)')}
            {field('carbs', 'carbs (g)')}
            {field('fat', 'fat (g)')}
          </View>
          {typedValid ? (
            <Text style={[styles.small, { color: p.soft }]}>{macroNote(fromMacros, typed.calories)}</Text>
          ) : null}
          {typedValid && typed.calories < CALORIE_FLOOR ? (
            <Text style={[styles.small, { color: p.ink }]}>
              That&apos;s under {fmt(CALORIE_FLOOR)} calories a day, low enough that it&apos;s worth checking with a doctor or
              dietitian first.
            </Text>
          ) : null}
        </>
      )}

      <Text style={[styles.small, { color: p.soft }]}>starts today. past days keep the target they had.</Text>
      <SheetError message={error} />
      <SheetButton
        label={mode === 'own' ? 'save my numbers' : 'use these'}
        onPress={save}
        busy={saving}
        disabled={mode === 'own' ? !typedValid : !result}
      />
    </PicnicSheet>
  );
}

function MathRow({ label, value }: { label: string; value: string }) {
  const p = usePicnic();
  return (
    <View style={styles.mathRow}>
      <Text style={[styles.mathLabel, { color: p.ink }]}>{label}</Text>
      <Text style={[styles.mathValue, { color: p.ink }]}>{value}</Text>
    </View>
  );
}

function macroNote(fromMacros: number, calories: number): string {
  const gap = fromMacros - calories;
  if (Math.abs(gap) <= 25) return `your macros add up to ${fmt(fromMacros)} calories. spot on.`;
  return `your macros add up to ${fmt(fromMacros)} calories, ${fmt(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than the number above.`;
}

function wholeNumber(s: string): number {
  const t = s.replace(/,/g, '').trim();
  return /^\d+$/.test(t) ? Number(t) : NaN;
}

function trimWeight(lb: number | null): string {
  return lb === null ? '' : String(Math.round(lb * 10) / 10);
}

function signed(n: number): string {
  return n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : '0';
}

function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

const styles = StyleSheet.create({
  math: {
    borderWidth: 2.5,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  mathRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  mathLabel: { flex: 1, fontFamily: Type.body, fontSize: 14 },
  mathValue: { fontFamily: Type.bodyBold, fontSize: 14 },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderTopWidth: 2,
    borderStyle: 'dashed',
    marginTop: 6,
    paddingTop: 8,
  },
  totalLabel: { fontFamily: Type.display, fontSize: 17 },
  totalValue: { fontFamily: Type.bodyBold, fontSize: 30 },
  totalUnit: { fontFamily: Type.bodyMedium, fontSize: 14 },
  macros: { fontFamily: Type.bodyMedium, fontSize: 14, textAlign: 'right', paddingTop: 4 },
  small: { fontFamily: Type.body, fontSize: 14, lineHeight: 20 },
  fields: { flexDirection: 'row', gap: 10 },
  fieldWrap: { flex: 1, gap: 4 },
  label: { fontFamily: Type.bodyMedium, fontSize: 13 },
  input: {
    minHeight: 46,
    minWidth: 0,
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: Type.bodyBold,
    fontSize: 17,
  },
  inputBig: { minHeight: 56, fontSize: 26 },
});
