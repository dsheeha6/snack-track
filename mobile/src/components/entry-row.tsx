import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Entry } from '@/lib/entries';

type EntryRowProps = {
  entry: Entry;
  onDelete?: (id: string) => void;
  /** Opens the row for fixing. Without it the row is read-only. */
  onPress?: (entry: Entry) => void;
};

export function EntryRow({ entry, onDelete, onPress }: EntryRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress && (() => onPress(entry))}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={onPress ? `Fix ${entry.name}, ${Math.round(entry.calories)} calories` : undefined}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.info}>
          <ThemedText>{entry.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {entry.qty ? `${entry.qty} · ` : ''}
            P {round1(entry.protein)} · C {round1(entry.carbs)} · F {round1(entry.fat)}
          </ThemedText>
        </View>
        <ThemedText type="smallBold">{Math.round(entry.calories)}</ThemedText>
      </Pressable>
      {onDelete && (
        <Pressable
          onPress={() => onDelete(entry.id)}
          hitSlop={10}
          style={styles.deleteButton}
          accessibilityLabel={`Delete ${entry.name}`}
        >
          <ThemedText themeColor="textSecondary">×</ThemedText>
        </Pressable>
      )}
    </View>
  );
}

function round1(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  deleteButton: {
    paddingHorizontal: Spacing.one,
  },
});
