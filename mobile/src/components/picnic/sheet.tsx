// The napkin-hemmed bottom sheet and the controls that live in it.

import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Type } from '@/constants/theme';

import { Gingham } from './pieces';
import { TAG_RADII, usePicnic } from './tokens';

export function PicnicSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const p = usePicnic();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <View style={styles.backdrop}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: p.dim }]}
            onPress={onClose}
            accessibilityLabel="Close"
          />
          <View
            style={[styles.sheet, { maxHeight: height * 0.9, backgroundColor: p.card, borderColor: p.ink }]}
            accessibilityViewIsModal
          >
            <View style={[styles.hem, { borderBottomColor: p.ink }]}>
              <Gingham />
            </View>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
                    {title}
                  </Text>
                  {subtitle ? <Text style={[styles.subtitle, { color: p.soft }]}>{subtitle}</Text> : null}
                </View>
                <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
                  <Text style={[styles.close, { color: p.soft }]}>close</Text>
                </Pressable>
              </View>
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** The big one at the bottom of a sheet. Presses down into its own shadow. */
export function SheetButton({
  label,
  onPress,
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const p = usePicnic();
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: p.cal, borderColor: p.ink, shadowColor: p.shadow },
        disabled && styles.disabled,
        pressed && styles.primaryPressed,
      ]}
    >
      {busy ? <ActivityIndicator color={p.onAccent} /> : <Text style={[styles.primaryText, { color: p.onAccent }]}>{label}</Text>}
    </Pressable>
  );
}

/** Small inked button, for actions that sit inside a card. */
export function InkButton({
  label,
  onPress,
  strong = false,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const p = usePicnic();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={[
        styles.small,
        { backgroundColor: strong ? p.cal : p.calTint, borderColor: p.ink, shadowColor: p.shadow },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.smallText, { color: strong ? p.onAccent : p.ink }]}>{label}</Text>
    </Pressable>
  );
}

/** Square − / + button. */
export function NudgeButton({
  sign,
  label,
  onPress,
  disabled = false,
}: {
  sign: '+' | '−';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const p = usePicnic();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.nudge,
        { backgroundColor: p.calTint, borderColor: p.ink, shadowColor: p.shadow },
        disabled && styles.disabled,
        pressed && styles.nudgePressed,
      ]}
    >
      <Text style={[styles.nudgeText, { color: p.ink }]}>{sign}</Text>
    </Pressable>
  );
}

/** Row of tags where one is picked. */
export function TagRow<T extends string>({
  options,
  value,
  onChange,
  columns,
  label,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  /** Wraps onto a grid this wide. Leave out to keep everything on one row. */
  columns?: number;
  label: string;
}) {
  const p = usePicnic();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.tags, columns ? styles.tagsWrap : null]}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[
              styles.tag,
              TAG_RADII,
              columns ? { flexBasis: `${92 / columns}%` } : null,
              { backgroundColor: on ? p.calTint : p.card, borderColor: p.ink },
            ]}
          >
            <Text style={[styles.tagText, { color: p.ink }]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SheetLink({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const p = usePicnic();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={[styles.link, style]}>
      <Text style={[styles.linkText, { color: p.soft }]}>{label}</Text>
    </Pressable>
  );
}

export function SheetError({ message }: { message: string | null }) {
  const p = usePicnic();
  if (!message) return null;
  return (
    <Text style={[styles.error, { color: p.ink, borderColor: p.cal }]} accessibilityRole="alert">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  hem: { height: 14, overflow: 'hidden', borderBottomWidth: 2, borderStyle: 'dashed' },
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerText: { flex: 1 },
  title: { fontFamily: Type.display, fontSize: 26, lineHeight: 32 },
  subtitle: { fontFamily: Type.body, fontSize: 14, lineHeight: 20 },
  close: { fontFamily: Type.bodyMedium, fontSize: 15, textDecorationLine: 'underline', paddingTop: 6 },
  primary: {
    minHeight: 54,
    marginRight: 4,
    marginBottom: 4,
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
  },
  primaryPressed: { transform: [{ translateX: 3 }, { translateY: 3 }], shadowOffset: { width: 1, height: 1 } },
  primaryText: { fontFamily: Type.display, fontSize: 19 },
  small: {
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderWidth: 2,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 9,
    borderBottomRightRadius: 13,
    borderBottomLeftRadius: 8,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 2.5, height: 2.5 },
  },
  smallText: { fontFamily: Type.display, fontSize: 15 },
  nudge: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 17,
    borderBottomLeftRadius: 11,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 3, height: 3 },
  },
  nudgePressed: { transform: [{ translateX: 2 }, { translateY: 2 }], shadowOffset: { width: 1, height: 1 } },
  nudgeText: { fontFamily: Type.bodyBold, fontSize: 26, lineHeight: 30 },
  disabled: { opacity: 0.4 },
  tags: { flexDirection: 'row', gap: 6 },
  tagsWrap: { flexWrap: 'wrap', gap: 8 },
  tag: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  tagText: { fontFamily: Type.displaySemi, fontSize: 14 },
  link: { alignSelf: 'center', paddingVertical: 8 },
  linkText: { fontFamily: Type.bodyMedium, fontSize: 15, textDecorationLine: 'underline' },
  error: { fontFamily: Type.bodyMedium, fontSize: 14, lineHeight: 20, borderWidth: 2, borderRadius: 10, padding: 10 },
});
