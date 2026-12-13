import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Twist } from '@/components/picnic/pieces';
import { NudgeButton, PicnicSheet, SheetButton, SheetError } from '@/components/picnic/sheet';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { dayLabel } from '@/lib/meals';
import { MAX_WEIGHT_LB, MIN_WEIGHT_LB, type WeighIn } from '@/lib/weights';

export function WeighInSheet({
  visible,
  start,
  onClose,
  onSave,
}: {
  visible: boolean;
  /** Last known weight, so most days are a tap or two. Null for a first weigh-in. */
  start: number | null;
  onClose: () => void;
  onSave: (lb: number) => Promise<void>;
}) {
  const p = usePicnic();
  const [text, setText] = useState(start === null ? '' : start.toFixed(1));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = Number(text);
  const valid = text.trim() !== '' && Number.isFinite(value) && value >= MIN_WEIGHT_LB && value <= MAX_WEIGHT_LB;
  const nudge = (by: number) => {
    if (valid) setText(Math.min(MAX_WEIGHT_LB, Math.max(MIN_WEIGHT_LB, value + by)).toFixed(1));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(Math.round(value * 10) / 10);
    } catch (e) {
      setError(messageOf(e, 'Could not save that weight. Try again?'));
    } finally {
      setSaving(false);
    }
  };

  const now = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <PicnicSheet visible={visible} title="today's weight" subtitle={now} onClose={onClose}>
      <View style={styles.row}>
        <NudgeButton sign="−" label="Down 0.2 pounds" onPress={() => nudge(-0.2)} disabled={!valid} />
        <View style={[styles.field, { borderColor: p.inkSoft, backgroundColor: p.field }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            keyboardType="decimal-pad"
            maxLength={6}
            selectTextOnFocus
            placeholder="165"
            placeholderTextColor={p.soft}
            accessibilityLabel="Weight in pounds"
            style={[styles.big, { color: p.ink }]}
          />
          <Text style={[styles.unit, { color: p.soft }]}>lb</Text>
        </View>
        <NudgeButton sign="+" label="Up 0.2 pounds" onPress={() => nudge(0.2)} disabled={!valid} />
      </View>
      <View style={styles.twistRow}>
        <Twist size={54} pose="wave" />
        <Text style={[styles.note, { color: p.ink }]}>it wiggles day to day. the trend line is the real story.</Text>
      </View>
      <SheetError message={error} />
      <SheetButton label="save it" onPress={save} busy={saving} disabled={!valid} />
    </PicnicSheet>
  );
}

export function WeightListSheet({
  visible,
  weights,
  onClose,
  onDelete,
}: {
  visible: boolean;
  weights: WeighIn[];
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const p = usePicnic();
  const [error, setError] = useState<string | null>(null);
  const remove = (id: string) => {
    setError(null);
    onDelete(id).catch((e) => setError(messageOf(e, 'Could not remove that one.')));
  };
  return (
    <PicnicSheet visible={visible} title="every weigh-in" onClose={onClose}>
      <SheetError message={error} />
      <View>
        {weights.map((w, i) => (
          <View key={w.id} style={[styles.listRow, i > 0 && { borderTopWidth: 1.5, borderTopColor: p.track }]}>
            <Text style={[styles.listDate, { color: p.ink }]}>{dayLabel(w.measured_on).toLowerCase()}</Text>
            <Text style={[styles.listValue, { color: p.ink }]}>{w.weight_lb.toFixed(1)} lb</Text>
            <Pressable
              onPress={() => remove(w.id)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${w.weight_lb.toFixed(1)} pounds, ${dayLabel(w.measured_on)}`}
            >
              <Text style={[styles.remove, { color: p.soft }]}>×</Text>
            </Pressable>
          </View>
        ))}
        {weights.length === 0 && <Text style={[styles.listDate, { color: p.soft }]}>nothing here yet.</Text>}
      </View>
    </PicnicSheet>
  );
}

export function messageOf(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  field: {
    flex: 1,
    height: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 8,
  },
  big: { fontFamily: Type.bodyBold, fontSize: 42, textAlign: 'right', minWidth: 0, width: 112, padding: 0 },
  unit: { fontFamily: Type.bodyMedium, fontSize: 18 },
  twistRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  note: { flex: 1, fontFamily: Type.note, fontSize: 22, lineHeight: 24 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  listDate: { flex: 1, fontFamily: Type.displaySemi, fontSize: 16 },
  listValue: { fontFamily: Type.bodyBold, fontSize: 16 },
  remove: { fontFamily: Type.bodyBold, fontSize: 20, paddingHorizontal: 6 },
});
