import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Type } from '@/constants/theme';
import { TONES, type Tone } from '@/lib/tone';

import { Gingham } from './pieces';
import { TAG_RADII, usePicnic } from './tokens';

/** A tiny over-target bar showing what each tone does with the same day. */
function SampleBar({ tone }: { tone: Tone }) {
  const p = usePicnic();
  const fill = tone === 'coach' ? p.over : p.cal;
  const extra = tone === 'straight' ? p.calTint : fill;
  return (
    <View style={[styles.bar, { borderColor: p.ink }]}>
      <View style={[styles.barFill, { backgroundColor: fill }]} />
      <View style={[styles.barExtra, { backgroundColor: extra }]} />
      {tone !== 'easygoing' && <View style={[styles.tick, { backgroundColor: p.ink }]} />}
    </View>
  );
}

const SAMPLE: Record<Tone, string> = {
  easygoing: '3,180',
  straight: '280 over',
  coach: '280 over',
};

/** The three tones as luggage tags. Same day in each: 3,180 against 2,900. */
export function TonePicker({ value, onChange }: { value: Tone; onChange: (t: Tone) => void }) {
  const p = usePicnic();
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {TONES.map((t) => {
        const on = t.value === value;
        return (
          <Pressable
            key={t.value}
            onPress={() => onChange(t.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${t.label}. ${t.caption}`}
            style={[
              styles.option,
              TAG_RADII,
              on
                ? { backgroundColor: p.calTint, borderColor: p.cal, borderWidth: 2.5, shadowColor: p.shadow }
                : { backgroundColor: p.card, borderColor: p.ink, borderWidth: 2 },
              on && styles.optionOn,
            ]}
          >
            <View style={[styles.hole, { borderColor: p.ink, backgroundColor: p.bg }]} />
            <View style={styles.head}>
              <Text style={[styles.label, { color: p.ink }]}>{t.label.toLowerCase()}</Text>
              <Text style={[styles.sample, { color: t.value === 'coach' ? p.overText : t.value === 'easygoing' ? p.soft : p.ink }]}>
                {SAMPLE[t.value]}
              </Text>
            </View>
            <SampleBar tone={t.value} />
            <Text style={[styles.caption, { color: p.soft }]}>{t.caption}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bottom sheet for changing the tone later, from Today. */
export function ToneSheet({
  visible,
  value,
  saving,
  error,
  onClose,
  onSave,
}: {
  visible: boolean;
  value: Tone;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (t: Tone) => void;
}) {
  const p = usePicnic();
  const [picked, setPicked] = useState<Tone>(value);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: p.dim }]} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: p.card, borderColor: p.ink }]} onPress={() => {}}>
          <View style={[styles.hem, { borderBottomColor: p.ink }]}>
            <Gingham />
          </View>
          <View style={styles.sheetBody}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.title, { color: p.ink }]}>when you go over</Text>
              <Pressable onPress={onClose} hitSlop={10}>
                <Text style={[styles.close, { color: p.soft }]}>close</Text>
              </Pressable>
            </View>
            <Text style={[styles.sub, { color: p.soft }]}>
              The number always shows, and nothing ever stops you logging.
            </Text>
            <TonePicker value={picked} onChange={setPicked} />
            {error && <Text style={[styles.error, { color: p.cal }]}>{error}</Text>}
            <Pressable
              onPress={() => onSave(picked)}
              disabled={saving}
              accessibilityRole="button"
              style={[styles.save, { backgroundColor: p.cal, borderColor: p.ink, shadowColor: p.shadow }, saving && styles.disabled]}
            >
              {saving ? <ActivityIndicator color={p.onAccent} /> : <Text style={[styles.saveText, { color: p.onAccent }]}>save</Text>}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  option: {
    paddingVertical: 10,
    paddingRight: 14,
    paddingLeft: 42,
    gap: 6,
    marginRight: 3,
  },
  optionOn: {
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 3, height: 3 },
  },
  hole: {
    position: 'absolute',
    left: 14,
    top: 18,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2.5,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  label: {
    fontFamily: Type.display,
    fontSize: 16,
  },
  sample: {
    fontFamily: Type.bodyBold,
    fontSize: 13,
  },
  caption: {
    fontFamily: Type.body,
    fontSize: 13,
  },
  bar: {
    height: 16,
    borderWidth: 2,
    borderRadius: 8,
    padding: 1.5,
    flexDirection: 'row',
    overflow: 'visible',
  },
  barFill: {
    width: '91%',
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
  },
  barExtra: {
    flex: 1,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
  },
  tick: {
    position: 'absolute',
    left: '91%',
    top: -5,
    bottom: -5,
    width: 2.5,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  hem: {
    height: 14,
    overflow: 'hidden',
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
  sheetBody: {
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Type.display,
    fontSize: 24,
  },
  close: {
    fontFamily: Type.bodyMedium,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  sub: {
    fontFamily: Type.body,
    fontSize: 14,
    marginTop: -6,
  },
  error: {
    fontFamily: Type.bodyMedium,
  },
  save: {
    minHeight: 52,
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
  saveText: {
    fontFamily: Type.display,
    fontSize: 19,
  },
  disabled: {
    opacity: 0.5,
  },
});
