import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Gingham, InkCard, Logo, Twist } from '@/components/picnic/pieces';
import { usePicnic } from '@/components/picnic/tokens';
import { Brand, Spacing, Type } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { biometricLabel } from '@/lib/biometrics';

// Shown over a signed-in session when the biometric lock is on. It prompts
// once automatically -- the whole point is that reopening the app is one glance,
// not a tap then a glance -- and leaves a manual button if that's dismissed.
export function LockScreen() {
  const p = usePicnic();
  const { unlock, biometricKind, signOut } = useAuth();
  const [failed, setFailed] = useState(false);
  const prompted = useRef(false);

  useEffect(() => {
    // Guard against StrictMode/remount firing two overlapping native prompts,
    // which on iOS makes the second one fail immediately.
    if (prompted.current) return;
    prompted.current = true;
    unlock().then((ok) => setFailed(!ok));
  }, [unlock]);

  const label = biometricLabel(biometricKind);

  const retry = async () => {
    setFailed(false);
    const ok = await unlock();
    setFailed(!ok);
  };

  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Gingham />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.title}>
          <Twist size={84} pose="sit" />
          <Logo height={40} />
        </View>
        <InkCard shape={2} style={styles.card}>
          <ThemedText type="subtitle">Locked</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {failed ? `Unlock with ${label} to pick up where you left off.` : `Waiting for ${label}…`}
          </ThemedText>
          <Pressable onPress={retry} style={styles.button}>
            <ThemedText style={styles.buttonText}>Unlock</ThemedText>
          </Pressable>
          <Pressable onPress={signOut} hitSlop={8} style={styles.signOut}>
            <ThemedText type="linkPrimary">Sign out instead</ThemedText>
          </Pressable>
        </InkCard>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  title: { alignItems: 'center', gap: Spacing.one },
  card: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  button: {
    backgroundColor: Brand.coral,
    borderWidth: 2.5,
    borderColor: Brand.ink,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 17,
    borderBottomLeftRadius: 11,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  buttonText: {
    color: Brand.ink,
    fontFamily: Type.display,
    fontSize: 18,
  },
  signOut: {
    alignItems: 'center',
  },
});
