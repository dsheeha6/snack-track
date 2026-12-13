// Shared furniture for the onboarding steps: the page frame with its pretzel
// progress and Back/Next, a choice list, and a labelled number box. Kept in one
// place so every step looks identical and no step invents its own layout.
//
// Picnic look (design canvas, Direction v3 row 4): gingham behind, a napkin-
// hemmed sheet holding the step, Twist peeking over its edge with a line per step.

import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Gingham, Knot, Twist } from '@/components/picnic/pieces';
import { TAG_RADII, usePicnic } from '@/components/picnic/tokens';
import { MaxContentWidth, Type } from '@/constants/theme';

// One line per step, in step order. Warm and short; never about the numbers.
const TWIST_LINES = [
  'hi! i’m twist.',
  'quick math stuff, promise.',
  'nearly done with the boring bits.',
  'every bit counts.',
  'zero’s a fine answer.',
  'no wrong answers here.',
  'chill or coach-y. your call.',
  'no olives? no problem.',
  'that’s your plate!',
  'go on, what’d you have?',
];

export function ProgressDots({ step, total }: { step: number; total: number }) {
  const p = usePicnic();
  return (
    <View
      style={[styles.dots, { backgroundColor: p.labelBg, borderColor: p.ink }]}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step + 1} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <Knot
          key={i}
          size={24}
          fill={i < step ? '#C68A4A' : i === step ? '#E2B47A' : p.card}
          outline={i < step ? '#2A2521' : i === step ? p.cal : p.track}
        />
      ))}
    </View>
  );
}

type StepShellProps = {
  step: number;
  total: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  /** Shown under the button — a reason the person can act on, never a telling-off. */
  hint?: string | null;
  /** Optional third action, e.g. "Skip for now". */
  onSkip?: () => void;
  skipLabel?: string;
};

export function StepShell({
  step,
  total,
  title,
  subtitle,
  children,
  onBack,
  onNext,
  nextLabel = 'Next',
  nextDisabled = false,
  hint,
  onSkip,
  skipLabel = 'Skip for now',
}: StepShellProps) {
  const p = usePicnic();
  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Gingham />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            <ProgressDots step={step} total={total} />
          </View>

          <View style={styles.twistRow}>
            <Text style={[styles.twistLine, { color: p.ink, backgroundColor: p.labelBg }]}>
              {TWIST_LINES[Math.min(step, TWIST_LINES.length - 1)]}
            </Text>
            <Twist size={74} pose="wave" />
          </View>

          <View style={[styles.sheet, { backgroundColor: p.card, borderColor: p.ink }]}>
            <View style={[styles.hem, { borderBottomColor: p.ink }]}>
              <Gingham />
            </View>
            <View style={styles.inner}>
              <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
              {subtitle ? <Text style={[styles.subtitle, { color: p.soft }]}>{subtitle}</Text> : null}

              <View style={styles.body}>{children}</View>

              {hint ? <Text style={[styles.hint, { color: p.soft }]}>{hint}</Text> : null}

              <Pressable
                onPress={onNext}
                disabled={nextDisabled}
                accessibilityRole="button"
                accessibilityState={{ disabled: nextDisabled }}
                style={({ pressed }) => [
                  styles.primary,
                  { backgroundColor: p.cal, borderColor: p.ink, shadowColor: p.shadow },
                  nextDisabled && styles.disabled,
                  pressed && styles.primaryPressed,
                ]}
              >
                <Text style={[styles.primaryText, { color: p.onAccent }]}>{nextLabel.toLowerCase()}</Text>
              </Pressable>

              <View style={styles.footer}>
                {onBack ? (
                  <Pressable onPress={onBack} hitSlop={8} style={styles.footerButton}>
                    <Text style={[styles.footerText, { color: p.soft }]}>‹ back</Text>
                  </Pressable>
                ) : (
                  <View style={styles.footerButton} />
                )}
                {onSkip ? (
                  <Pressable onPress={onSkip} hitSlop={8} style={styles.footerButton}>
                    <Text style={[styles.footerText, styles.skip, { color: p.soft }]}>{skipLabel.toLowerCase()}</Text>
                  </Pressable>
                ) : (
                  <View style={styles.footerButton} />
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export type Choice<T> = { value: T; label: string; caption?: string; color?: string };

/** Choices as luggage tags; the picked one goes tangerine-tinted with a hard shadow. */
export function ChoiceGroup<T extends string | number>({
  options,
  value,
  onChange,
  columns = 1,
}: {
  options: Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: number;
}) {
  const p = usePicnic();
  return (
    <View style={[styles.choices, columns > 1 && styles.choicesGrid]} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[
              styles.choice,
              TAG_RADII,
              columns > 1 && { flexBasis: `${90 / columns}%`, flexGrow: 1 },
              selected
                ? { backgroundColor: p.calTint, borderColor: p.cal, borderWidth: 2.5, shadowColor: p.shadow }
                : { backgroundColor: p.card, borderColor: p.ink, borderWidth: 2 },
              selected && styles.choiceSelected,
            ]}
          >
            <View
              style={[
                styles.choiceHole,
                { borderColor: p.ink, backgroundColor: option.color ?? p.bg },
              ]}
            />
            <Text style={[styles.choiceLabel, { color: p.ink }]}>{option.label.toLowerCase()}</Text>
            {option.caption ? (
              <Text style={[styles.choiceCaption, { color: p.soft }]}>{option.caption}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function NumberField({
  value,
  onChange,
  placeholder,
  suffix,
  label,
  keyboardType = 'numeric',
  maxLength,
  flex = 1,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  suffix?: string;
  label?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  flex?: number;
}) {
  const p = usePicnic();
  return (
    <View style={[styles.fieldWrap, { flex }]}>
      {label ? <Text style={[styles.fieldLabel, { color: p.ink }]}>{label}</Text> : null}
      <View style={styles.fieldRow}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={p.soft}
          keyboardType={keyboardType}
          maxLength={maxLength}
          accessibilityLabel={label}
          style={[styles.input, { borderColor: p.inkSoft, backgroundColor: p.field, color: p.ink }]}
        />
        {suffix ? <Text style={[styles.suffix, { color: p.soft }]}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingTop: 12,
  },
  top: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 3,
    borderWidth: 2,
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  twistRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    marginTop: 6,
    marginBottom: -26,
    zIndex: 2,
  },
  twistLine: {
    flexShrink: 1,
    fontFamily: Type.note,
    fontSize: 22,
    paddingHorizontal: 6,
    textAlign: 'right',
  },
  sheet: {
    flexGrow: 1,
    borderTopWidth: 3,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  hem: {
    height: 14,
    overflow: 'hidden',
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
  inner: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 14,
  },
  title: {
    fontFamily: Type.display,
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: Type.body,
    fontSize: 15,
    lineHeight: 22,
    marginTop: -6,
  },
  body: {
    gap: 12,
    paddingTop: 2,
  },
  hint: {
    fontFamily: Type.bodyMedium,
    fontSize: 14,
    marginTop: -4,
  },
  primary: {
    marginTop: 'auto',
    minHeight: 56,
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
    opacity: 0.45,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerButton: {
    minWidth: 80,
    minHeight: 36,
    justifyContent: 'center',
  },
  footerText: {
    fontFamily: Type.bodyMedium,
    fontSize: 15,
  },
  skip: {
    textAlign: 'right',
    textDecorationLine: 'underline',
  },
  choices: {
    gap: 10,
  },
  choicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  choice: {
    paddingVertical: 10,
    paddingRight: 14,
    paddingLeft: 42,
    gap: 1,
    marginRight: 3,
  },
  choiceSelected: {
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 3, height: 3 },
  },
  choiceHole: {
    position: 'absolute',
    left: 13,
    top: '50%',
    marginTop: -7.5,
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2.5,
  },
  choiceLabel: {
    fontFamily: Type.display,
    fontSize: 16,
  },
  choiceCaption: {
    fontFamily: Type.body,
    fontSize: 13,
  },
  fieldWrap: {
    minWidth: 0,
    gap: 4,
  },
  fieldLabel: {
    fontFamily: Type.display,
    fontSize: 15,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    // A web text input refuses to shrink below its default width without this,
    // so side-by-side fields overlapped on a phone-width screen.
    minWidth: 0,
    flex: 1,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 18,
    fontFamily: Type.bodyBold,
  },
  suffix: {
    minWidth: 28,
    fontFamily: Type.bodyMedium,
    fontSize: 15,
  },
});
