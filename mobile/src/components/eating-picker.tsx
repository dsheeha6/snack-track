import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NumberField } from '@/components/onboarding/onboarding-ui';
import { TagRow } from '@/components/picnic/sheet';
import { TAG_RADII, usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { AVOIDS, DIETS, type Avoid, type EatingPrefs } from '@/lib/eating';

/**
 * Diet, things to leave out, and dislikes. Shared by onboarding and the You tab.
 * Changes go up as updaters: two quick taps before a redraw would otherwise
 * both start from the same value, and the first one would be lost.
 */
export function EatingPicker({
  value,
  onChange,
}: {
  value: EatingPrefs;
  onChange: (update: (prev: EatingPrefs) => EatingPrefs) => void;
}) {
  const p = usePicnic();
  const toggle = (a: Avoid) =>
    onChange((v) => ({ ...v, avoid: v.avoid.includes(a) ? v.avoid.filter((x) => x !== a) : [...v.avoid, a] }));

  return (
    <View style={styles.all}>
      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>i eat</Text>
        <TagRow
          label="What you eat"
          columns={2}
          options={DIETS}
          value={value.diet}
          onChange={(diet) => onChange((v) => ({ ...v, diet }))}
        />
      </View>

      <View style={styles.group}>
        <Text style={[styles.label, { color: p.ink }]}>leave out</Text>
        <View style={styles.chips}>
          {AVOIDS.map((a) => {
            const on = value.avoid.includes(a.value);
            return (
              <Pressable
                key={a.value}
                onPress={() => toggle(a.value)}
                accessibilityRole="checkbox"
                accessibilityLabel={`Leave out ${a.label}`}
                accessibilityState={{ checked: on }}
                style={[styles.chip, TAG_RADII, { backgroundColor: on ? p.calTint : p.card, borderColor: p.ink }]}
              >
                <Text style={[styles.chipText, { color: p.ink }]}>{on ? `✓ ${a.label}` : a.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <NumberField
        label="anything you just don’t like"
        value={value.dislikes}
        onChange={(dislikes) => onChange((v) => ({ ...v, dislikes }))}
        placeholder="mushrooms, olives"
        keyboardType="default"
        maxLength={200}
      />

      <Text style={[styles.small, { color: p.soft }]}>
        suggestions go by a food’s name and usual ingredients. if it’s an allergy, always check the label or ask.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 16 },
  group: { gap: 8 },
  label: { fontFamily: Type.displaySemi, fontSize: 15 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  chipText: { fontFamily: Type.displaySemi, fontSize: 14 },
  small: { fontFamily: Type.body, fontSize: 14, lineHeight: 20 },
});
