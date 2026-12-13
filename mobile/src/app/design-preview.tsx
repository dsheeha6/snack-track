import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLocalSearchParams } from 'expo-router';

import { AddEntryModal } from '@/components/add-entry-modal';
import { EatingPicker } from '@/components/eating-picker';
import { ChoiceGroup, NumberField, StepShell } from '@/components/onboarding/onboarding-ui';
import { TonePicker } from '@/components/picnic/tone-picker';
import type { Tone } from '@/lib/tone';
import { DateStepper } from '@/components/date-stepper';
import { Bento, Gingham, InkCard, Knot, Logo, Plate, Twist } from '@/components/picnic/pieces';
import { usePicnic } from '@/components/picnic/tokens';
import { WaterCard } from '@/components/water-card';
import { EditPreview, SuggestPreview, YouPreview } from '@/components/you/you-preview';
import { Type } from '@/constants/theme';
import { EATS_ANYTHING, readEating } from '@/lib/eating';
import { localDateString } from '@/lib/meals';

/**
 * Dev-only page at /design-preview: the picnic pieces with sample numbers, so
 * the look can be checked without signing in. Renders nothing in a release build.
 */
export default function DesignPreview() {
  const p = usePicnic();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [goal, setGoal] = useState<string | null>('recomp');
  const [eating, setEating] = useState(EATS_ANYTHING);
  const [tone, setTone] = useState<Tone>('straight');
  const { show, left, avoid } = useLocalSearchParams<{ show?: string; left?: string; avoid?: string }>();
  if (!__DEV__) return null;
  // /design-preview?show=you (or you-empty): the You tab and all its sheets.
  if (show === 'you' || show === 'you-empty') return <YouPreview empty={show === 'you-empty'} />;
  // /design-preview?show=suggest&left=1285: "what should i eat?" with that many calories to go
  // (&avoid=dairy,egg to leave things out).
  if (show === 'suggest') return (
      <SuggestPreview
        left={Number(left ?? 1285)}
        eating={readEating({ eating: { avoid: avoid?.split(',') } })}
      />
    );
  // /design-preview?show=edit: fixing a logged food.
  if (show === 'edit') return <EditPreview />;
  // /design-preview?show=tone: the strictness step.
  if (show === 'tone') {
    return (
      <StepShell step={6} total={9} title="When you go over, how should we say it?" subtitle="Same day, three ways. The number always shows, and nothing ever stops you logging. Change it any time." onNext={() => {}} onBack={() => {}}>
        <TonePicker value={tone} onChange={setTone} />
      </StepShell>
    );
  }
  // /design-preview?show=eating: the "what don't you eat" step.
  if (show === 'eating') {
    return (
      <StepShell step={7} total={10} title="Anything you don't eat?" subtitle="Only used when you ask what to eat, so we don't pitch you something that's no good. You can log anything." onNext={() => {}} onBack={() => {}} onSkip={() => setEating(EATS_ANYTHING)}>
        <EatingPicker value={eating} onChange={setEating} />
      </StepShell>
    );
  }
  // /design-preview?show=onboarding: one onboarding step with sample answers.
  if (show === 'onboarding') {
    return (
      <StepShell step={5} total={8} title="What are you after?" subtitle="All four are equally valid, and you can switch whenever you like." onNext={() => {}} onBack={() => {}}>
        <ChoiceGroup
          value={goal}
          onChange={setGoal}
          options={[
            { value: 'cut', label: 'Lose weight', caption: 'A steady deficit, nothing drastic', color: p.water },
            { value: 'recomp', label: 'Stay about the same', caption: 'Recomp — a little under, plenty of protein', color: p.protein },
            { value: 'bulk', label: 'Gain weight', caption: 'A small surplus', color: p.fat },
            { value: 'track', label: 'Just curious', caption: 'No target to hit, just the numbers', color: p.carbs },
          ]}
        />
        <NumberField label="Goal weight, if you have one" value="" onChange={() => {}} placeholder="optional" suffix="lb" />
      </StepShell>
    );
  }
  const today = localDateString();
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Gingham />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content}>
          <Logo height={30} />
          <Pressable onPress={() => setSheetOpen(true)} accessibilityRole="button">
            <Text style={{ fontFamily: Type.display, color: p.ink, textDecorationLine: 'underline' }}>open the add sheet</Text>
          </Pressable>
          <View style={{ flexDirection: 'row' }}>
            <InkCard shape={2} shadow={2.5} borderWidth={2} style={{ paddingHorizontal: 6 }}>
              <DateStepper date={today} onChange={() => {}} max={today} />
            </InkCard>
          </View>
          <View style={{ alignSelf: 'center', marginTop: 18 }}>
            <Plate size={250} fraction={0.56}>
              <Text style={[styles.label, { color: p.ink }]}>on the plate</Text>
              <Text style={[styles.number, { color: p.ink }]}>1,615</Text>
              <Text style={[styles.of, { color: p.soft }]}>of 2,900 cal</Text>
              <Text style={[styles.left, { color: p.ink }]}>1,285 left</Text>
            </Plate>
            <View style={{ position: 'absolute', right: -22, top: -40 }}>
              <Twist size={78} pose="sit" />
            </View>
          </View>
          <Text style={[styles.note, { color: p.ink, backgroundColor: p.labelBg }]}>nice! 1,285 left on the plate.</Text>
          <Bento
            items={[
              { key: 'protein', label: 'protein', current: 118, target: 180, unit: ' g', color: p.protein },
              { key: 'carbs', label: 'carbs', current: 210, target: 365, unit: ' g', color: p.carbs },
              { key: 'fat', label: 'fat', current: 52, target: 80, unit: ' g', color: p.fat },
              { key: 'fiber', label: 'fiber', current: 22, target: 38, unit: ' g', color: p.fiber },
            ]}
          />
          <WaterCard ounces={48} target={100} onAdd={() => {}} onUndo={() => {}} onChangeTarget={() => {}} />
          <InkCard shape="tag" shadow={3} tilt={-0.8} style={styles.tag}>
            <Text style={[styles.meal, { color: p.ink }]}>lunch</Text>
            <Text style={{ fontFamily: Type.body, fontSize: 15, color: p.ink }}>chipotle chicken bowl, extra rice · 880</Text>
          </InkCard>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Knot />
            <Knot />
            <Knot />
            <Twist size={60} pose="dance" />
            <Twist size={60} pose="wave" />
          </View>
        </ScrollView>
      </SafeAreaView>
      <AddEntryModal
        visible={sheetOpen}
        defaultMeal="dinner"
        eatenOn={today}
        onClose={() => setSheetOpen(false)}
        onSave={async () => setSheetOpen(false)}
        onSaveMany={async () => setSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 60 },
  label: { fontFamily: Type.displaySemi, fontSize: 14 },
  number: { fontFamily: Type.bodyBold, fontSize: 42, lineHeight: 46, letterSpacing: -1 },
  of: { fontFamily: Type.body, fontSize: 14 },
  left: { fontFamily: Type.bodyBold, fontSize: 15, marginTop: 6 },
  note: { alignSelf: 'center', fontFamily: Type.note, fontSize: 23, paddingHorizontal: 10 },
  tag: { paddingTop: 10, paddingBottom: 12, paddingRight: 14, paddingLeft: 46, gap: 4 },
  meal: { fontFamily: Type.display, fontSize: 18 },
});
