import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { EntryRow } from '@/components/entry-row';
import { Gingham, InkCard, Knot, Logo } from '@/components/picnic/pieces';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { fetchEntriesRange, type Entry } from '@/lib/entries';
import { localDateString, shiftDate } from '@/lib/meals';
import { fetchTargetHistory, profileTargets, targetsOn, type MacroTargets, type TargetChange } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { DEFAULT_TONE, readTone, type Tone } from '@/lib/tone';

const HISTORY_DAYS = 30; // wide enough window to compute a real streak, not just the 7-day chart
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type DayTotal = { date: string; calories: number; protein: number };

function sumByDay(entries: Entry[], dates: string[]): DayTotal[] {
  return dates.map((date) => {
    const dayEntries = entries.filter((e) => e.eaten_on === date);
    return {
      date,
      calories: dayEntries.reduce((a, e) => a + Number(e.calories), 0),
      protein: dayEntries.reduce((a, e) => a + Number(e.protein), 0),
    };
  });
}

// A day counts if it's logged. Today doesn't break the streak just because
// it isn't over yet — same grace the prototype would need if it had this.
function computeStreak(days: DayTotal[]): number {
  let idx = days.length - 1;
  if (days[idx] && days[idx].calories === 0) idx--;
  let streak = 0;
  for (; idx >= 0; idx--) {
    if (days[idx].calories > 0) streak++;
    else break;
  }
  return streak;
}

function prettyDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function WeekScreen() {
  const p = usePicnic();
  const today = localDateString();
  const [targets, setTargets] = useState<MacroTargets | null>(null);
  const [history, setHistory] = useState<TargetChange[]>([]);
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE);
  const [allDays, setAllDays] = useState<DayTotal[]>([]);
  const [entriesByDate, setEntriesByDate] = useState<Map<string, Entry[]>>(new Map());
  const [selected, setSelected] = useState(today);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    const from = shiftDate(today, -(HISTORY_DAYS - 1));
    fetchEntriesRange(from, today)
      .then((entries) => {
        const dates = Array.from({ length: HISTORY_DAYS }, (_, i) => shiftDate(from, i));
        setAllDays(sumByDay(entries, dates));
        const byDate = new Map<string, Entry[]>();
        for (const e of entries) {
          const list = byDate.get(e.eaten_on) ?? [];
          list.push(e);
          byDate.set(e.eaten_on, list);
        }
        setEntriesByDate(byDate);
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not load the week.'));
  }, [today]);

  // On focus, so food fixed on Today and targets changed on You both show up here.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoadError(null);
      supabase
        .from('profiles')
        .select('target_calories, target_protein, target_carbs, target_fat, food_preferences')
        .single()
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error) setLoadError(error.message);
          else {
            setTargets(profileTargets(data));
            setTone(readTone(data.food_preferences));
          }
        });
      // Best effort: without it every day is measured against the current target.
      fetchTargetHistory()
        .then((rows) => {
          if (!cancelled) setHistory(rows);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [])
  );

  useFocusEffect(load);

  const week = allDays.slice(-7);
  const streak = computeStreak(allDays);
  // Each day is measured against the target it had then, not today's.
  const goalOn = (date: string) => (targets ? targetsOn(date, today, targets, history).calories : 2000);
  const weekGoals = new Set(week.map((d) => goalOn(d.date)));

  const logged = week.filter((d) => d.calories > 0);
  const avgCalories = logged.length ? logged.reduce((a, d) => a + d.calories, 0) / logged.length : 0;
  const avgProtein = logged.length ? logged.reduce((a, d) => a + d.protein, 0) / logged.length : 0;
  const onTarget = logged.filter((d) => Math.abs(d.calories - goalOn(d.date)) <= goalOn(d.date) * 0.1).length;
  const weekTotal = week.reduce((a, d) => a + d.calories, 0);

  const selectedEntries = entriesByDate.get(selected) ?? [];

  const recent14 = allDays.slice(-14);
  const loggedOf14 = recent14.filter((d) => d.calories > 0).length;
  const selectedTotal = selectedEntries.reduce((a, e) => a + Number(e.calories), 0);

  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Gingham />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Logo height={30} />
          <Text style={[styles.title, { color: p.ink, backgroundColor: p.labelBg }]}>Week</Text>

          {loadError && <Text style={[styles.error, { color: p.cal }]}>{loadError}</Text>}

          <InkCard shape={0} style={styles.streakCard}>
            {streak > 0 && (
              <View style={styles.knots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {Array.from({ length: Math.min(streak, 5) }, (_, i) => (
                  <Knot key={i} size={26} />
                ))}
              </View>
            )}
            <View style={styles.streakText}>
              <Text style={[styles.streakTitle, { color: p.ink }]}>
                {streak > 0 ? `${streak} ${streak === 1 ? 'day' : 'days'} logged in a row` : 'no streak going right now'}
              </Text>
              <Text style={[styles.streakSub, { color: p.soft }]}>
                {streak > 0 ? `${loggedOf14} of the last 14 days` : 'log today to start one'}
              </Text>
            </View>
          </InkCard>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: p.ink, backgroundColor: p.labelBg }]}>this week&apos;s table</Text>
            <InkCard shape={1} fill={p.tray} borderWidth={3} style={styles.runnerOuter}>
              <View style={[styles.runner, { borderColor: p.stitch }]}>
                {week.map((day) => {
                  const isSelected = day.date === selected;
                  const isToday = day.date === today;
                  const empty = day.calories === 0;
                  const goalValue = goalOn(day.date);
                  const over = Math.round(day.calories - goalValue);
                  const [y, m, d] = day.date.split('-').map(Number);
                  const dow = DOW[new Date(y, m - 1, d).getDay()];
                  return (
                    <Pressable
                      key={day.date}
                      onPress={() => setSelected(day.date)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${prettyDate(day.date)}, ${empty ? 'nothing logged' : `${Math.round(day.calories)} calories`}`}
                      style={[styles.day, isSelected && styles.dayLifted]}
                    >
                      <Text style={[isSelected || isToday ? styles.dowOn : styles.dow, { color: p.ink }]}>
                        {isToday ? 'today' : dow}
                      </Text>
                      <MiniPlate
                        fraction={goalValue > 0 ? day.calories / goalValue : 0}
                        selected={isSelected}
                        empty={empty}
                        color={tone === 'coach' && over > 0 ? p.over : undefined}
                      />
                      <Text style={[styles.dayCal, { color: empty ? p.soft : p.ink }]}>
                        {empty ? '—' : Math.round(day.calories).toLocaleString('en-US')}
                      </Text>
                      <Text style={[styles.dayNote, { color: tone === 'coach' && over > 0 ? p.overText : p.soft }]}>
                        {empty ? (isToday ? '' : 'day off') : over > 0 && tone !== 'easygoing' ? `+${over}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </InkCard>
            <Text style={[styles.caption, { color: p.ink, backgroundColor: p.labelBg }]}>
              {weekGoals.size > 1
                ? `full rim = that day’s target (${Math.round(goalOn(selected)).toLocaleString('en-US')}) · tap a plate`
                : `full rim = ${Math.round(goalOn(today)).toLocaleString('en-US')} target · tap a plate`}
            </Text>
          </View>

          <Text style={[styles.note, { color: p.ink, backgroundColor: p.labelBg }]}>{weekLine(logged.length)}</Text>

          <InkCard shape={2} fill={p.tray} borderWidth={3} style={styles.stats}>
            <Stat value={Math.round(avgCalories).toLocaleString('en-US')} unit=" cal" label="average a day" />
            <Stat value={String(Math.round(avgProtein))} unit=" g" label="average protein" />
            <Stat value={Math.round(weekTotal).toLocaleString('en-US')} unit=" cal" label="week total" />
            <Stat value={String(onTarget)} unit={` of ${logged.length}`} label="days near target" />
          </InkCard>

          <InkCard shape="tag" shadow={3} borderColor={p.cal} style={styles.dayTag}>
            <View style={styles.dayTagHeader}>
              <Text style={[styles.dayTagTitle, { color: p.ink }]}>{prettyDate(selected)}</Text>
              {selectedTotal > 0 && (
                <Text style={[styles.dayTagTotal, { color: p.ink }]}>{Math.round(selectedTotal).toLocaleString('en-US')}</Text>
              )}
            </View>
            {selectedEntries.length === 0 ? (
              <Text style={[styles.empty, { color: p.soft }]}>nothing logged that day.</Text>
            ) : (
              selectedEntries.map((entry) => (
                <View key={entry.id} style={[styles.entryDivider, { borderTopColor: p.track }]}>
                  <EntryRow entry={entry} />
                </View>
              ))
            )}
          </InkCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// Plain and warm whatever the week looked like: a gap is just a gap.
function weekLine(loggedDays: number): string {
  if (loggedDays === 0) return "nothing logged this week yet. today's a fine place to start.";
  if (loggedDays === 7) return 'every day this week. steady!';
  return `${loggedDays} of 7 days logged. a day off here and there is fine.`;
}

function MiniPlate({ fraction, selected, empty, color }: { fraction: number; selected: boolean; empty: boolean; color?: string }) {
  const p = usePicnic();
  const r = 15;
  const circ = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, fraction)) * circ;
  return (
    <Svg width={46} height={46} viewBox="0 0 46 46">
      <Circle cx={24} cy={24} r={20} fill={p.shadow} />
      <Circle
        cx={22}
        cy={22}
        r={20}
        fill={p.card}
        stroke={selected ? p.cal : p.ink}
        strokeWidth={selected ? 3 : 2}
        strokeDasharray={empty ? '4 3' : undefined}
      />
      <Circle cx={22} cy={22} r={r} fill="none" stroke={p.track} strokeWidth={5} />
      {filled > 0 && (
        <Circle
          cx={22}
          cy={22}
          r={r}
          fill="none"
          stroke={color ?? p.cal}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circ}`}
          transform="rotate(-90 22 22)"
        />
      )}
      <Circle cx={22} cy={22} r={9} fill={p.card} stroke={empty ? p.track : p.ink} strokeWidth={1.5} />
    </Svg>
  );
}

function Stat({ value, unit, label }: { value: string; unit: string; label: string }) {
  const p = usePicnic();
  return (
    <View style={[styles.stat, { backgroundColor: p.card, borderColor: p.ink }]}>
      <Text style={[styles.statValue, { color: p.ink }]}>
        {value}
        <Text style={styles.statUnit}>{unit}</Text>
      </Text>
      <Text style={[styles.statLabel, { color: p.soft }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },
  title: {
    alignSelf: 'flex-start',
    fontFamily: Type.display,
    fontSize: 36,
    lineHeight: 42,
    paddingHorizontal: 6,
  },
  error: {
    fontFamily: Type.bodyMedium,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  knots: {
    flexDirection: 'row',
    gap: 2,
  },
  streakText: {
    flex: 1,
  },
  streakTitle: {
    fontFamily: Type.display,
    fontSize: 17,
  },
  streakSub: {
    fontFamily: Type.body,
    fontSize: 14,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    alignSelf: 'flex-start',
    fontFamily: Type.display,
    fontSize: 18,
    paddingHorizontal: 6,
  },
  runnerOuter: {
    padding: 6,
  },
  runner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  day: {
    alignItems: 'center',
    gap: 4,
    minWidth: 44,
  },
  dayLifted: {
    transform: [{ translateY: -4 }],
  },
  dow: {
    fontFamily: Type.bodyMedium,
    fontSize: 13,
  },
  dowOn: {
    fontFamily: Type.display,
    fontSize: 13,
  },
  dayCal: {
    fontFamily: Type.bodyBold,
    fontSize: 12,
  },
  dayNote: {
    fontFamily: Type.bodyMedium,
    fontSize: 11,
    minHeight: 14,
  },
  caption: {
    alignSelf: 'flex-start',
    fontFamily: Type.body,
    fontSize: 13,
    paddingHorizontal: 6,
  },
  note: {
    alignSelf: 'flex-start',
    fontFamily: Type.note,
    fontSize: 22,
    paddingHorizontal: 8,
  },
  stats: {
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  stat: {
    flexBasis: '46%',
    flexGrow: 1,
    borderWidth: 2.5,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statValue: {
    fontFamily: Type.bodyBold,
    fontSize: 23,
  },
  statUnit: {
    fontFamily: Type.bodyMedium,
    fontSize: 13,
  },
  statLabel: {
    fontFamily: Type.displaySemi,
    fontSize: 14,
  },
  dayTag: {
    paddingTop: 12,
    paddingBottom: 12,
    paddingRight: 14,
    paddingLeft: 46,
    gap: 4,
  },
  dayTagHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  dayTagTitle: {
    fontFamily: Type.display,
    fontSize: 18,
  },
  dayTagTotal: {
    fontFamily: Type.bodyBold,
    fontSize: 18,
  },
  empty: {
    fontFamily: Type.note,
    fontSize: 21,
  },
  entryDivider: {
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
  },
});
