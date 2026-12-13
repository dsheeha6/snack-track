import { Redirect, Tabs } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { TodayIcon, WeekIcon, YouIcon } from '@/components/picnic/tab-icons';
import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';

export default function TabsLayout() {
  const p = usePicnic();
  const { session, loading } = useAuth();

  // index.tsx is the only other gate, and it only runs on a cold start at "/".
  // Without this, landing on /today directly (a web reload, or the phone
  // resuming on the tab) after the session ended -- e.g. a global sign-out
  // from another device -- rendered Today with no user: every query went out
  // as anon, RLS returned no profile row, and .single() surfaced "Cannot
  // coerce the result to a single JSON object" (2026-09-22).
  if (loading) return null;
  if (!session) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.ink,
        tabBarInactiveTintColor: p.soft,
        tabBarStyle: { backgroundColor: p.card, borderTopWidth: 2.5, borderTopColor: p.ink },
        tabBarLabelPosition: 'beside-icon',
        tabBarLabelStyle: { fontFamily: Type.display, fontSize: 16 },
        // The stock button can only tint a plain rectangle; the picked tab is an
        // inked pill like the tags everywhere else.
        tabBarButton: ({ children, onPress, onLongPress, 'aria-selected': selected, 'aria-label': label }) => (
          <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            style={[styles.tab, selected && { backgroundColor: p.calTint, borderColor: p.ink }]}
          >
            {children}
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: TodayIcon }} />
      <Tabs.Screen name="week" options={{ title: 'Week', tabBarIcon: WeekIcon }} />
      <Tabs.Screen name="you" options={{ title: 'You', tabBarIcon: YouIcon }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
    marginVertical: 3,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 24,
    borderBottomLeftRadius: 16,
  },
});
