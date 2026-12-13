// The You tab: weight, targets, and every setting, in one place. This file is
// the page and its sheets with no data access of its own, so /design-preview
// can drive it with sample numbers; you-screen.tsx does the loading and saving.

import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NutrientSheet } from '@/components/nutrient-sheet';
import { Gingham, InkCard, Twist } from '@/components/picnic/pieces';
import { InkButton } from '@/components/picnic/sheet';
import { ToneSheet } from '@/components/picnic/tone-picker';
import { usePicnic } from '@/components/picnic/tokens';
import { BasicsSheet, DeleteAccountSheet, EatingSheet, heightLabel, MovementSheet, WaterGoalSheet } from '@/components/you/about-sheets';
import { PlateSheet } from '@/components/you/plate-sheet';
import { ChartKey, WeightChart } from '@/components/you/weight-chart';
import { messageOf, WeighInSheet, WeightListSheet } from '@/components/you/weight-sheets';
import { Type } from '@/constants/theme';
import { eatingLabel, readEating, type EatingPrefs } from '@/lib/eating';
import { localDateString } from '@/lib/meals';
import { NUTRIENT_INFO, readNutrientPrefs, type NutrientPrefs } from '@/lib/nutrients';
import {
  activityFrom,
  activityLabel,
  profileTargets,
  targetsWereCalculated,
  workOutTargets,
  type Basics,
  type FullProfile,
  type MacroTargets,
  type TargetChange,
} from '@/lib/profile';
import { ageYearsFromBirthDate, type ActivityInputs, type Goal } from '@/lib/targets';
import { readTone, type Tone } from '@/lib/tone';
import { trendLine, weightTrend, type WeighIn } from '@/lib/weights';

export type YouActions = {
  saveWeight: (lb: number) => Promise<void>;
  deleteWeight: (id: string) => Promise<void>;
  saveTargets: (targets: MacroTargets, how: 'calculated' | 'set by hand', goal: Goal | null) => Promise<void>;
  saveBasics: (basics: Basics) => Promise<void>;
  saveMovement: (activity: ActivityInputs) => Promise<void>;
  saveEating: (eating: EatingPrefs) => Promise<void>;
  saveTone: (tone: Tone) => Promise<void>;
  saveNutrients: (prefs: NutrientPrefs) => Promise<void>;
  saveWaterGoal: (ounces: number) => Promise<void>;
  signOut: () => void;
  deleteAccount: () => Promise<void>;
};

type SheetName = 'weigh-in' | 'weights' | 'plate' | 'basics' | 'movement' | 'eating' | 'tone' | 'nutrients' | 'water' | 'delete';

const GOAL_LABEL: Record<Goal, string> = {
  cut: 'lose weight',
  recomp: 'stay about the same',
  bulk: 'gain weight',
  track: 'just curious',
};

const TONE_LABEL: Record<Tone, string> = { easygoing: 'easygoing', straight: 'straight-up', coach: 'coach mode' };

type Props = {
  profile: FullProfile | null;
  /** Newest first. */
  weights: WeighIn[];
  history: TargetChange[];
  error: string | null;
  /** Null when the device has no biometric to lock with. */
  lock: { label: string; on: boolean; onChange: (on: boolean) => void } | null;
  actions: YouActions;
};

export function YouView({ profile, weights, history, error, lock, actions }: Props) {
  const p = usePicnic();
  // `key` remounts a sheet each time it opens, so it starts from what's saved.
  // It doesn't change on close, so the sheet sliding away is still the same one.
  const [sheet, setSheet] = useState<{ name: SheetName; open: boolean; key: number } | null>(null);
  const open = (name: SheetName) => setSheet((s) => ({ name, open: true, key: (s?.key ?? 0) + 1 }));
  const close = () => setSheet((s) => (s ? { ...s, open: false } : s));

  const latest = weights[0] ?? null;
  const points = weightTrend(weights);
  const loggedToday = latest?.measured_on === localDateString();

  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Gingham />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.name, { color: p.ink, backgroundColor: p.labelBg }]} accessibilityRole="header">
                {profile?.display_name || 'You'}
              </Text>
              <Text style={[styles.note, { color: p.ink, backgroundColor: p.labelBg }]}>all your stuff, in one spot.</Text>
            </View>
            <View style={p.dark && Platform.OS !== 'web' && styles.twistSticker}>
              <Twist size={70} pose="wave" />
            </View>
          </View>

          {error && (
            <Text style={[styles.error, { color: p.ink, backgroundColor: p.card, borderColor: p.cal }]}>{error}</Text>
          )}

          {profile ? (
            <>
              <InkCard shape={0} style={styles.weightCard}>
                <View style={styles.between}>
                  <Text style={[styles.cardTitle, { color: p.ink }]}>weight</Text>
                  <InkButton strong label={loggedToday ? 'change today’s' : 'log today’s'} onPress={() => open('weigh-in')} />
                </View>
                {latest && (
                  <View style={styles.weightRow}>
                    <Text style={[styles.weightValue, { color: p.ink }]}>
                      {latest.weight_lb.toFixed(1)}
                      <Text style={styles.weightUnit}> lb</Text>
                    </Text>
                    <Text style={[styles.soft, styles.shrink, { color: p.soft }]}>{trendLine(points) ?? ''}</Text>
                  </View>
                )}
                {points.length >= 2 ? (
                  <WeightChart points={points} />
                ) : (
                  <Text style={[styles.soft, { color: p.soft }]}>
                    {latest
                      ? 'one more weigh-in and a trend line shows up here.'
                      : 'only if you want to. nothing else depends on it.'}
                  </Text>
                )}
                {latest && (
                  <View style={styles.between}>
                    {points.length >= 2 ? <ChartKey /> : <View />}
                    <Pressable onPress={() => open('weights')} hitSlop={12} accessibilityRole="button">
                      <Text style={[styles.link, { color: p.ink }]}>see them all</Text>
                    </Pressable>
                  </View>
                )}
              </InkCard>

              <Section title="your plate">
                <InkCard shape={1} fill={p.tray} borderWidth={3} style={styles.plate}>
                  <View style={[styles.plateTop, { backgroundColor: p.card, borderColor: p.ink }]}>
                    <View style={styles.shrink}>
                      <Text style={[styles.plateValue, { color: p.ink }]}>
                        {profile.target_calories.toLocaleString('en-US')}
                        <Text style={styles.plateUnit}> cal a day</Text>
                      </Text>
                      <Text style={[styles.plateHow, { color: p.soft }]}>
                        {targetsWereCalculated(history) ? 'worked out from your stats' : 'your own numbers'}
                      </Text>
                    </View>
                    <InkButton label="change" onPress={() => open('plate')} />
                  </View>
                  <View style={styles.macros}>
                    <Macro label="protein" grams={profile.target_protein} color={p.protein} />
                    <Macro label="carbs" grams={profile.target_carbs} color={p.carbs} />
                    <Macro label="fat" grams={profile.target_fat} color={p.fat} />
                  </View>
                </InkCard>
              </Section>

              <Section title="about you">
                <InkCard shape={2} style={styles.rows}>
                  <Row first label="goal" value={GOAL_LABEL[profile.goal]} onPress={() => open('plate')} />
                  <Row label="height + birthday" value={basicsLabel(profile)} onPress={() => open('basics')} />
                  <Row
                    label="how you move"
                    value={activityLabel(activityFrom(profile, history))}
                    onPress={() => open('movement')}
                  />
                  <Row
                    label="what you eat"
                    value={eatingLabel(readEating(profile.food_preferences)) ?? 'anything'}
                    onPress={() => open('eating')}
                  />
                </InkCard>
              </Section>

              <Section title="how the app acts">
                <InkCard shape={3} style={styles.rows}>
                  <Row
                    first
                    label="going over"
                    value={TONE_LABEL[readTone(profile.food_preferences)]}
                    onPress={() => open('tone')}
                  />
                  <Row label="what you track" value={trackedLabel(profile)} onPress={() => open('nutrients')} />
                  <Row label="water goal" value={`${Math.round(profile.target_water_oz)} oz`} onPress={() => open('water')} />
                  {lock && <LockRow lock={lock} />}
                </InkCard>
              </Section>
            </>
          ) : (
            !error && (
              <Text style={[styles.note, { color: p.ink, backgroundColor: p.labelBg }]}>grabbing your stuff…</Text>
            )
          )}

          <View style={styles.footer}>
            <Pressable onPress={actions.signOut} hitSlop={10} accessibilityRole="button">
              <Text style={[styles.link, styles.footerLink, { color: p.ink, backgroundColor: p.labelBg }]}>sign out</Text>
            </Pressable>
            <Pressable onPress={() => open('delete')} hitSlop={10} accessibilityRole="button">
              <Text style={[styles.link, styles.footerLink, { color: p.soft, backgroundColor: p.labelBg }]}>
                delete account
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      {sheet && (
        <YouSheet
          key={sheet.key}
          name={sheet.name}
          visible={sheet.open}
          onClose={close}
          profile={profile}
          weights={weights}
          history={history}
          actions={actions}
        />
      )}
    </View>
  );
}

function YouSheet({
  name,
  visible,
  onClose,
  profile,
  weights,
  history,
  actions,
}: Pick<Props, 'profile' | 'weights' | 'history' | 'actions'> & {
  name: SheetName;
  visible: boolean;
  onClose: () => void;
}) {
  /** Close once the save lands. A failed save throws past this and the sheet stays open. */
  const thenClose =
    <A extends unknown[]>(work: (...args: A) => Promise<void>) =>
    async (...args: A) => {
      await work(...args);
      onClose();
    };
  const shared = { visible, onClose };

  if (name === 'delete') return <DeleteAccountSheet {...shared} onDelete={actions.deleteAccount} />;
  if (!profile) return null;

  const lastWeight = weights[0]?.weight_lb ?? null;
  const activity = activityFrom(profile, history);

  switch (name) {
    case 'weigh-in':
      return <WeighInSheet {...shared} start={lastWeight} onSave={thenClose(actions.saveWeight)} />;
    case 'weights':
      return <WeightListSheet {...shared} weights={weights} onDelete={actions.deleteWeight} />;
    case 'plate':
      return (
        <PlateSheet
          {...shared}
          current={profileTargets(profile)}
          goal={profile.goal}
          weightLb={lastWeight}
          workOut={(goal) => workOutTargets(profile, lastWeight, activity, goal)}
          onSave={thenClose(actions.saveTargets)}
        />
      );
    case 'basics':
      return <BasicsSheet {...shared} profile={profile} onSave={thenClose(actions.saveBasics)} />;
    case 'movement':
      return <MovementSheet {...shared} activity={activity} onSave={thenClose(actions.saveMovement)} />;
    case 'eating':
      return (
        <EatingSheet {...shared} eating={readEating(profile.food_preferences)} onSave={thenClose(actions.saveEating)} />
      );
    case 'water':
      return <WaterGoalSheet {...shared} ounces={profile.target_water_oz} onSave={thenClose(actions.saveWaterGoal)} />;
    case 'tone':
      return (
        <Saving fallback="Could not save that setting.">
          {(s) => (
            <ToneSheet
              {...shared}
              value={readTone(profile.food_preferences)}
              saving={s.saving}
              error={s.error}
              onSave={(t) => s.run(() => thenClose(actions.saveTone)(t))}
            />
          )}
        </Saving>
      );
    case 'nutrients':
      return (
        <Saving fallback="Could not save what you track.">
          {(s) => (
            <NutrientSheet
              {...shared}
              prefs={readNutrientPrefs(profile.food_preferences, profile.goal)}
              goal={profile.goal}
              calorieTarget={profile.target_calories}
              saving={s.saving}
              error={s.error}
              onSave={(prefs) => s.run(() => thenClose(actions.saveNutrients)(prefs))}
            />
          )}
        </Saving>
      );
  }
}

type SaveState = { saving: boolean; error: string | null; run: (work: () => Promise<void>) => void };

/** Saving/error state for the two older sheets, which expect their parent to hold it. */
function Saving({ fallback, children }: { fallback: string; children: (s: SaveState) => ReactNode }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = (work: () => Promise<void>) => {
    setSaving(true);
    setError(null);
    work()
      .catch((e) => setError(messageOf(e, fallback)))
      .finally(() => setSaving(false));
  };
  return <>{children({ saving, error, run })}</>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const p = usePicnic();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: p.ink, backgroundColor: p.labelBg }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Macro({ label, grams, color }: { label: string; grams: number; color: string }) {
  const p = usePicnic();
  return (
    <View style={[styles.macro, { backgroundColor: p.card, borderColor: p.ink }]}>
      <View style={[styles.macroBand, { backgroundColor: color, borderBottomColor: p.ink }]} />
      <View style={styles.macroBody}>
        <Text style={[styles.macroLabel, { color: p.ink }]}>{label}</Text>
        <Text style={[styles.macroValue, { color: p.ink }]}>
          {grams}
          <Text style={styles.macroUnit}> g</Text>
        </Text>
      </View>
    </View>
  );
}

function Row({
  label,
  value,
  onPress,
  first = false,
}: {
  label: string;
  value: string;
  onPress: () => void;
  first?: boolean;
}) {
  const p = usePicnic();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.row, !first && [styles.rowLine, { borderTopColor: p.track }]]}
    >
      <Text style={[styles.rowLabel, { color: p.ink }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: p.soft }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.chevron, { color: p.ink }]}>›</Text>
    </Pressable>
  );
}

function LockRow({ lock }: { lock: NonNullable<Props['lock']> }) {
  const p = usePicnic();
  return (
    <Pressable
      onPress={() => lock.onChange(!lock.on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: lock.on }}
      accessibilityLabel={`Lock with ${lock.label}`}
      style={[styles.row, styles.rowLine, { borderTopColor: p.track }]}
    >
      <Text style={[styles.rowLabel, { color: p.ink }]}>lock with {lock.label}</Text>
      <View
        style={[
          styles.switch,
          {
            borderColor: p.ink,
            backgroundColor: lock.on ? p.protein : p.track,
            alignItems: lock.on ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <View style={[styles.knob, { backgroundColor: p.card, borderColor: p.ink }]} />
      </View>
    </Pressable>
  );
}

function basicsLabel(profile: FullProfile): string {
  const parts = [
    profile.height_cm ? heightLabel(profile.height_cm) : null,
    profile.birth_date ? String(ageYearsFromBirthDate(profile.birth_date)) : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'not set';
}

function trackedLabel(profile: FullProfile): string {
  const shown = readNutrientPrefs(profile.food_preferences, profile.goal).shown.filter((k) => k !== 'calories');
  return shown.length ? shown.map((k) => NUTRIENT_INFO[k].label.toLowerCase()).join(', ') : 'just calories';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 14, paddingBottom: 36, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  headerText: { flexShrink: 1, alignItems: 'flex-start', gap: 4 },
  name: { fontFamily: Type.display, fontSize: 34, lineHeight: 42, paddingHorizontal: 6 },
  note: { fontFamily: Type.note, fontSize: 23, lineHeight: 28, paddingHorizontal: 8, alignSelf: 'flex-start' },
  twistSticker: { shadowColor: '#EFE7D8', shadowOpacity: 1, shadowRadius: 2, shadowOffset: { width: 0, height: 0 } },
  error: { fontFamily: Type.bodyMedium, fontSize: 14, borderWidth: 2, borderRadius: 10, padding: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  shrink: { flexShrink: 1 },
  weightCard: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, gap: 10 },
  cardTitle: { fontFamily: Type.display, fontSize: 18 },
  weightRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  weightValue: { fontFamily: Type.bodyBold, fontSize: 36, lineHeight: 42 },
  weightUnit: { fontFamily: Type.bodyMedium, fontSize: 16 },
  soft: { fontFamily: Type.body, fontSize: 14, lineHeight: 19 },
  link: { fontFamily: Type.bodyMedium, fontSize: 14, textDecorationLine: 'underline' },
  section: { gap: 8 },
  sectionTitle: { fontFamily: Type.display, fontSize: 18, alignSelf: 'flex-start', paddingHorizontal: 6 },
  plate: { padding: 10, gap: 10 },
  plateTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2.5,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 9,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  plateValue: { fontFamily: Type.bodyBold, fontSize: 28, lineHeight: 34 },
  plateUnit: { fontFamily: Type.bodyMedium, fontSize: 14 },
  plateHow: { fontFamily: Type.body, fontSize: 13 },
  macros: { flexDirection: 'row', gap: 10 },
  macro: {
    flex: 1,
    borderWidth: 2.5,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 9,
    borderBottomLeftRadius: 12,
    overflow: 'hidden',
  },
  macroBand: { height: 11, borderBottomWidth: 2 },
  macroBody: { paddingHorizontal: 10, paddingTop: 5, paddingBottom: 8 },
  macroLabel: { fontFamily: Type.displaySemi, fontSize: 14 },
  macroValue: { fontFamily: Type.bodyBold, fontSize: 20 },
  macroUnit: { fontFamily: Type.bodyMedium, fontSize: 13 },
  rows: { paddingHorizontal: 16, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  rowLine: { borderTopWidth: 1.5 },
  rowLabel: { flexGrow: 1, fontFamily: Type.displaySemi, fontSize: 16 },
  rowValue: { flexShrink: 1, fontFamily: Type.body, fontSize: 14, textAlign: 'right' },
  chevron: { fontFamily: Type.bodyBold, fontSize: 18 },
  switch: { width: 54, height: 30, borderWidth: 2.5, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 3 },
  knob: { width: 19, height: 19, borderRadius: 10, borderWidth: 2 },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 28, paddingTop: 4 },
  footerLink: { fontSize: 15, paddingHorizontal: 8, paddingVertical: 6 },
});
