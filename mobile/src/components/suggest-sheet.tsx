import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { InkCard, Twist } from '@/components/picnic/pieces';
import { InkButton, PicnicSheet, SheetError, SheetLink, TagRow } from '@/components/picnic/sheet';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { eatingLabel, type EatingPrefs } from '@/lib/eating';
import { guessMealSlot, MEAL_LABELS, MEAL_SLOTS, type MealSlot } from '@/lib/meals';
import { suggest, type Feedback, type Macros, type Suggestion } from '@/lib/suggest';
import { LIBRARY } from '@/lib/suggest-library';
import type { SuggestData } from '@/lib/suggestions';

/**
 * "What should I eat?": three cards that fit what's left, one tap to log.
 * No data access of its own; Today passes it in and does the saving.
 */
export function SuggestSheet({
  visible,
  data,
  target,
  eaten,
  loggedMeals,
  eating,
  today,
  onClose,
  onLog,
  onFeedback,
  onUndoReject,
}: {
  visible: boolean;
  /** Null while it loads. */
  data: SuggestData | null;
  target: Macros;
  eaten: Macros;
  loggedMeals: ReadonlySet<MealSlot>;
  eating: EatingPrefs;
  today: string;
  onClose: () => void;
  onLog: (s: Suggestion, meal: MealSlot) => Promise<void>;
  /** Fire and forget: losing one of these isn't worth interrupting anyone. */
  onFeedback: (names: string[], action: Feedback['action']) => void;
  onUndoReject: (name: string) => void;
}) {
  const p = usePicnic();
  const [meal, setMeal] = useState<MealSlot>(guessMealSlot());
  const [quickOnly, setQuickOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [rejected, setRejected] = useState<string[]>([]);
  const [logging, setLogging] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const result = useMemo(() => {
    if (!data) return null;
    const justNow = rejected.map((name): Feedback => ({ suggestion_name: name, action: 'rejected', created_at: today }));
    return suggest({
      meal,
      target,
      eaten,
      loggedMeals,
      quickOnly,
      eating,
      library: LIBRARY,
      history: data.history,
      feedback: [...data.feedback, ...justNow],
      today,
    });
  }, [data, rejected, meal, target, eaten, loggedMeals, quickOnly, eating, today]);

  const sets = result?.kind === 'cards' ? result.sets : [];
  const cards = sets.length ? sets[page % sets.length] : [];
  const skipping = eatingLabel(eating);
  const lastRejected = rejected[rejected.length - 1];

  // Each card counts as shown once per opening, however it got on screen.
  const shown = useRef(new Set<string>());
  const names = visible ? cards.map((c) => c.name).join('\n') : '';
  useEffect(() => {
    const fresh = names.split('\n').filter((n) => n && !shown.current.has(n));
    if (fresh.length === 0) return;
    fresh.forEach((n) => shown.current.add(n));
    onFeedback(fresh, 'shown');
  }, [names, onFeedback]);

  const log = async (s: Suggestion) => {
    setLogging(s.name);
    setError(null);
    try {
      await onLog(s, meal);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not log that. Try again?');
    } finally {
      setLogging(null);
    }
  };

  const left = { calories: target.calories - eaten.calories, protein: target.protein - eaten.protein };

  return (
    <PicnicSheet visible={visible} title="what should i eat?" subtitle={leftLine(left)} onClose={onClose}>
      {result?.kind !== 'done' && result?.kind !== 'small' && (
        <View style={styles.filters}>
          <TagRow
            label="Which meal"
            value={meal}
            onChange={(m) => {
              setMeal(m);
              setPage(0);
            }}
            options={MEAL_SLOTS.map((m) => ({ value: m, label: MEAL_LABELS[m] }))}
          />
          <Pressable
            onPress={() => {
              setQuickOnly((q) => !q);
              setPage(0);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: quickOnly }}
            style={styles.checkRow}
          >
            <View style={[styles.box, { borderColor: p.ink, backgroundColor: quickOnly ? p.cal : p.field }]}>
              {quickOnly && <Text style={[styles.tick, { color: p.onAccent }]}>✓</Text>}
            </View>
            <Text style={[styles.checkText, { color: p.ink }]}>i don’t feel like cooking</Text>
          </Pressable>
        </View>
      )}

      {result === null && <TwistSays line="having a look…" />}
      {result?.kind === 'done' && <TwistSays line="that’s today’s target covered. still hungry? have something, and just log it." />}
      {result?.kind === 'small' && (
        <TwistSays line={`about ${Math.round(result.left)} cal left, so no meal to pitch. something small if you’re hungry.`} />
      )}
      {result?.kind === 'none' && <TwistSays line="nothing on my list fits that. try another meal?" />}

      {cards.map((c) => (
        <InkCard key={c.name} shape="tag" shadow={3} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={[styles.name, { color: p.ink }]}>{c.name}</Text>
            <Text style={[styles.calories, { color: p.ink }]}>
              {Math.round(c.calories)}
              <Text style={styles.unit}> cal</Text>
            </Text>
          </View>
          <Text style={[styles.detail, { color: p.soft }]}>
            {c.yours ? ['you’ve had this', c.detail].filter(Boolean).join(' · ') : c.detail}
          </Text>
          <Text style={[styles.detail, { color: p.soft }]}>
            P {Math.round(c.protein)} · C {Math.round(c.carbs)} · F {Math.round(c.fat)}
          </Text>
          <Text style={[styles.fit, { color: p.ink, backgroundColor: p.mustardTint }]}>{c.fit}</Text>
          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                setRejected((r) => [...r, c.name]);
                onFeedback([c.name], 'rejected');
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Not for me: ${c.name}`}
            >
              <Text style={[styles.link, { color: p.soft }]}>not for me</Text>
            </Pressable>
            <InkButton
              strong
              label={logging === c.name ? 'logging…' : 'log it'}
              accessibilityLabel={`Log ${c.name}`}
              disabled={logging !== null}
              onPress={() => log(c)}
            />
          </View>
        </InkCard>
      ))}

      <SheetError message={error} />

      {lastRejected && (
        <SheetLink
          label={`won’t suggest ${lastRejected} again · undo`}
          onPress={() => {
            setRejected((r) => r.filter((n) => n !== lastRejected));
            onUndoReject(lastRejected);
          }}
        />
      )}
      {sets.length > 1 && (
        <SheetLink
          label={page % sets.length === sets.length - 1 ? 'that’s all of them · start over' : 'show me others'}
          onPress={() => {
            onFeedback(cards.map((c) => c.name), 'skipped');
            setPage((n) => (n + 1) % sets.length);
          }}
        />
      )}
      {cards.length > 0 && (
        <Text style={[styles.estimate, { color: p.soft }]}>numbers are estimates. tap it on today to fix the amount.</Text>
      )}
      {skipping && cards.length > 0 && (
        <Text style={[styles.estimate, { color: p.soft }]}>
          picked for: {skipping}. recipes vary, so check if it’s an allergy.
        </Text>
      )}
    </PicnicSheet>
  );
}

function TwistSays({ line }: { line: string }) {
  const p = usePicnic();
  return (
    <View style={styles.twistRow}>
      <Twist size={60} pose="wave" />
      <Text style={[styles.twistLine, { color: p.ink }]}>{line}</Text>
    </View>
  );
}

function leftLine(left: { calories: number; protein: number }): string | undefined {
  if (left.calories <= 0) return undefined;
  const cal = `${Math.round(left.calories).toLocaleString('en-US')} cal`;
  return left.protein >= 1 ? `${cal} and ${Math.round(left.protein)} g protein left` : `${cal} left`;
}

const styles = StyleSheet.create({
  filters: { gap: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { width: 24, height: 24, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  tick: { fontFamily: Type.bodyBold, fontSize: 14, lineHeight: 18 },
  checkText: { fontFamily: Type.bodyMedium, fontSize: 15 },
  card: { paddingTop: 12, paddingBottom: 12, paddingRight: 14, paddingLeft: 46, marginRight: 3, gap: 3 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  name: { flex: 1, fontFamily: Type.display, fontSize: 17, lineHeight: 22 },
  calories: { fontFamily: Type.bodyBold, fontSize: 21 },
  unit: { fontFamily: Type.bodyMedium, fontSize: 13 },
  detail: { fontFamily: Type.body, fontSize: 14, lineHeight: 19 },
  fit: {
    alignSelf: 'flex-start',
    fontFamily: Type.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  link: { fontFamily: Type.bodyMedium, fontSize: 14, textDecorationLine: 'underline' },
  twistRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  twistLine: { flex: 1, fontFamily: Type.note, fontSize: 23, lineHeight: 26 },
  estimate: { fontFamily: Type.body, fontSize: 13, textAlign: 'center' },
});
