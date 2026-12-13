// The smaller You-tab sheets: the basics, how you move, the water goal, and
// deleting the account.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EatingPicker } from '@/components/eating-picker';
import { ChoiceGroup, NumberField } from '@/components/onboarding/onboarding-ui';
import { NudgeButton, PicnicSheet, SheetButton, SheetError, SheetLink, TagRow } from '@/components/picnic/sheet';
import { usePicnic } from '@/components/picnic/tokens';
import { messageOf } from '@/components/you/weight-sheets';
import { Type } from '@/constants/theme';
import type { EatingPrefs } from '@/lib/eating';
import { birthDateFromDraft, EMPTY_DRAFT, heightCmFromDraft, type OnboardingDraft } from '@/lib/onboarding';
import type { Basics, FullProfile } from '@/lib/profile';
import type { ActivityInputs, LifestyleFallback, Sex } from '@/lib/targets';

const STAYS_PUT = 'your plate stays as it is. tap “change” on it if you want the math redone.';

/** Runs a save, keeping the sheet open with a reason if it fails. */
function useSave(fallback: string) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    setSaving(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e, fallback));
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, run };
}

const SEXES: { value: Sex; label: string }[] = [
  { value: 'female', label: 'female' },
  { value: 'male', label: 'male' },
  { value: 'other', label: 'something else' },
];

export function BasicsSheet({
  visible,
  profile,
  onClose,
  onSave,
}: {
  visible: boolean;
  profile: FullProfile;
  onClose: () => void;
  onSave: (basics: Basics) => Promise<void>;
}) {
  const p = usePicnic();
  const [draft, setDraft] = useState<OnboardingDraft>(() => draftFrom(profile));
  const { saving, error, run } = useSave('Could not save that. Try again?');
  const set = <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const birthDate = birthDateFromDraft(draft);
  const heightCm = heightCmFromDraft(draft);
  const ready = draft.sex !== null && birthDate !== null && heightCm !== null;

  const save = () =>
    run(async () => {
      if (!draft.sex || !birthDate || !heightCm) return;
      await onSave({
        display_name: draft.displayName.trim() || null,
        sex: draft.sex,
        birth_date: birthDate,
        height_cm: heightCm,
      });
    });

  return (
    <PicnicSheet visible={visible} title="about you" subtitle="only you see this" onClose={onClose}>
      <NumberField
        label="name"
        value={draft.displayName}
        onChange={(v) => set('displayName', v)}
        placeholder="optional"
        keyboardType="default"
        maxLength={40}
      />
      <View style={styles.group}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: p.ink }]}>height</Text>
          <SheetLink
            style={styles.noPad}
            label={draft.heightUnit === 'ftin' ? 'use cm' : 'use feet and inches'}
            onPress={() => setDraft(switchUnit)}
          />
        </View>
        {draft.heightUnit === 'ftin' ? (
          <View style={styles.row}>
            <NumberField value={draft.heightFeet} onChange={(v) => set('heightFeet', v)} suffix="ft" maxLength={1} />
            <NumberField value={draft.heightInches} onChange={(v) => set('heightInches', v)} suffix="in" maxLength={4} />
          </View>
        ) : (
          <NumberField value={draft.heightCm} onChange={(v) => set('heightCm', v)} suffix="cm" maxLength={5} />
        )}
      </View>
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>birthday</Text>
        <View style={styles.row}>
          <NumberField value={draft.birthMonth} onChange={(v) => set('birthMonth', v)} placeholder="MM" maxLength={2} />
          <NumberField value={draft.birthDay} onChange={(v) => set('birthDay', v)} placeholder="DD" maxLength={2} />
          <NumberField
            value={draft.birthYear}
            onChange={(v) => set('birthYear', v)}
            placeholder="YYYY"
            maxLength={4}
            flex={1.4}
          />
        </View>
      </View>
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>sex</Text>
        <TagRow label="Sex" options={SEXES} value={draft.sex} onChange={(v) => set('sex', v)} />
      </View>
      <Text style={[styles.small, { color: p.soft }]}>{STAYS_PUT}</Text>
      <SheetError message={error} />
      <SheetButton label="save" onPress={save} busy={saving} disabled={!ready} />
    </PicnicSheet>
  );
}

function feetAndInches(cm: number): { feet: string; inches: string } {
  // Rounded to a tenth so a height saved as 177.8 cm reads back as 5'10", not 5'10.0000".
  const total = Math.round((cm / 2.54) * 10) / 10;
  const feet = Math.floor(total / 12);
  return { feet: String(feet), inches: String(Math.round((total - feet * 12) * 10) / 10) };
}

export function heightLabel(cm: number): string {
  const total = Math.round(cm / 2.54);
  return `${Math.floor(total / 12)}'${total % 12}"`;
}

function draftFrom(profile: FullProfile): OnboardingDraft {
  const [y = '', m = '', d = ''] = (profile.birth_date ?? '').split('-');
  const ft = profile.height_cm ? feetAndInches(profile.height_cm) : { feet: '', inches: '' };
  return {
    ...EMPTY_DRAFT,
    displayName: profile.display_name ?? '',
    sex: profile.sex,
    birthYear: y,
    birthMonth: m,
    birthDay: d,
    heightFeet: ft.feet,
    heightInches: ft.inches,
    heightCm: profile.height_cm ? String(profile.height_cm) : '',
  };
}

// Carries the typed height across, so switching units never blanks the answer.
function switchUnit(d: OnboardingDraft): OnboardingDraft {
  const cm = heightCmFromDraft(d);
  if (d.heightUnit === 'ftin') {
    return { ...d, heightUnit: 'cm', heightCm: cm ? String(Math.round(cm * 10) / 10) : '' };
  }
  const ft = cm ? feetAndInches(cm) : { feet: '', inches: '' };
  return { ...d, heightUnit: 'ftin', heightFeet: ft.feet, heightInches: ft.inches };
}

const LIFESTYLES: { value: LifestyleFallback; label: string; caption: string }[] = [
  { value: 'desk', label: 'Mostly sitting', caption: 'Desk job, driving, working from home' },
  { value: 'on_feet', label: 'On my feet a fair bit', caption: 'Teaching, retail, parenting, errands' },
  { value: 'physical', label: 'Moving all day', caption: 'Trades, nursing, warehouse, hospitality' },
];

const CARDIO = [
  { value: 0, label: 'None right now' },
  { value: 30, label: 'A bit', caption: 'Under an hour a week' },
  { value: 120, label: 'A few hours', caption: '1–3 hours a week' },
  { value: 240, label: 'A lot', caption: '3+ hours a week' },
];

export function MovementSheet({
  visible,
  activity,
  onClose,
  onSave,
}: {
  visible: boolean;
  activity: ActivityInputs;
  onClose: () => void;
  onSave: (activity: ActivityInputs) => Promise<void>;
}) {
  const p = usePicnic();
  const [stepsKnown, setStepsKnown] = useState(activity.dailySteps !== null);
  const [steps, setSteps] = useState(activity.dailySteps === null ? '' : String(activity.dailySteps));
  const [lifestyle, setLifestyle] = useState<LifestyleFallback>(activity.lifestyleFallback ?? 'desk');
  const [lifting, setLifting] = useState(activity.liftingDaysPerWeek);
  const [cardio, setCardio] = useState(activity.cardioMinutesPerWeek);
  const { saving, error, run } = useSave('Could not save that. Try again?');
  const stepCount = Number(steps.replace(/,/g, ''));
  const ready = !stepsKnown || (steps.trim() !== '' && Number.isFinite(stepCount) && stepCount >= 0);

  return (
    <PicnicSheet visible={visible} title="how you move" subtitle="rough is fine" onClose={onClose}>
      {stepsKnown ? (
        <NumberField label="steps on a typical day" value={steps} onChange={setSteps} placeholder="8000" maxLength={6} />
      ) : (
        <ChoiceGroup options={LIFESTYLES} value={lifestyle} onChange={setLifestyle} />
      )}
      <SheetLink
        style={styles.left}
        label={stepsKnown ? 'i don’t track my steps' : 'i know my step count'}
        onPress={() => setStepsKnown((k) => !k)}
      />
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>days a week you lift</Text>
        <ChoiceGroup
          columns={4}
          options={[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }))}
          value={lifting}
          onChange={setLifting}
        />
      </View>
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>cardio</Text>
        <ChoiceGroup options={CARDIO} value={cardio} onChange={setCardio} />
      </View>
      <Text style={[styles.small, { color: p.soft }]}>{STAYS_PUT}</Text>
      <SheetError message={error} />
      <SheetButton
        label="save"
        busy={saving}
        disabled={!ready}
        onPress={() =>
          run(() =>
            onSave({
              dailySteps: stepsKnown ? Math.round(stepCount) : null,
              lifestyleFallback: lifestyle,
              liftingDaysPerWeek: lifting,
              cardioMinutesPerWeek: cardio,
            })
          )
        }
      />
    </PicnicSheet>
  );
}

export function WaterGoalSheet({
  visible,
  ounces,
  onClose,
  onSave,
}: {
  visible: boolean;
  ounces: number;
  onClose: () => void;
  onSave: (ounces: number) => Promise<void>;
}) {
  const p = usePicnic();
  const [value, setValue] = useState(Math.round(ounces));
  const { saving, error, run } = useSave('Could not save your water goal.');
  return (
    <PicnicSheet visible={visible} title="water goal" subtitle="ounces a day" onClose={onClose}>
      <View style={styles.nudgeRow}>
        <NudgeButton sign="−" label="8 ounces less" disabled={value <= 8} onPress={() => setValue((v) => Math.max(8, v - 8))} />
        <Text style={[styles.big, { color: p.ink }]}>
          {value}
          <Text style={styles.bigUnit}> oz</Text>
        </Text>
        <NudgeButton sign="+" label="8 ounces more" disabled={value >= 400} onPress={() => setValue((v) => v + 8)} />
      </View>
      <SheetError message={error} />
      <SheetButton label="save" busy={saving} onPress={() => run(() => onSave(value))} />
    </PicnicSheet>
  );
}

export function EatingSheet({
  visible,
  eating,
  onClose,
  onSave,
}: {
  visible: boolean;
  eating: EatingPrefs;
  onClose: () => void;
  onSave: (eating: EatingPrefs) => Promise<void>;
}) {
  const [value, setValue] = useState(eating);
  const { saving, error, run } = useSave('Could not save what you eat.');
  return (
    <PicnicSheet visible={visible} title="what you eat" subtitle="only changes what gets suggested" onClose={onClose}>
      <EatingPicker value={value} onChange={setValue} />
      <SheetError message={error} />
      <SheetButton label="save" busy={saving} onPress={() => run(() => onSave(value))} />
    </PicnicSheet>
  );
}

export function DeleteAccountSheet({
  visible,
  onClose,
  onDelete,
}: {
  visible: boolean;
  onClose: () => void;
  onDelete: () => Promise<void>;
}) {
  const p = usePicnic();
  const [typed, setTyped] = useState('');
  const { saving, error, run } = useSave('Could not delete your account. Nothing was removed.');
  return (
    <PicnicSheet visible={visible} title="delete your account?" onClose={onClose}>
      <Text style={[styles.body, { color: p.ink }]}>
        This removes your account, every meal, weigh-in and setting. It happens right away and can&apos;t be undone.
      </Text>
      <NumberField
        label="type “delete” to go ahead"
        value={typed}
        onChange={setTyped}
        placeholder="delete"
        keyboardType="default"
        maxLength={10}
      />
      <SheetError message={error} />
      <SheetButton
        label="delete everything"
        busy={saving}
        disabled={typed.trim().toLowerCase() !== 'delete'}
        onPress={() => run(onDelete)}
      />
      <SheetLink label="keep my account" onPress={onClose} />
    </PicnicSheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  row: { flexDirection: 'row', gap: 10 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  noPad: { paddingVertical: 0 },
  left: { alignSelf: 'flex-start', paddingVertical: 0 },
  label: { fontFamily: Type.displaySemi, fontSize: 15 },
  small: { fontFamily: Type.body, fontSize: 14, lineHeight: 20 },
  body: { fontFamily: Type.body, fontSize: 16, lineHeight: 23 },
  nudgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 3 },
  big: { fontFamily: Type.bodyBold, fontSize: 42 },
  bigUnit: { fontFamily: Type.bodyMedium, fontSize: 18 },
});
