import { BagelFatOne_400Regular } from '@expo-google-fonts/bagel-fat-one';
import { Caveat_700Bold } from '@expo-google-fonts/caveat';
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { ShantellSans_600SemiBold, ShantellSans_700Bold } from '@expo-google-fonts/shantell-sans';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { LockScreen } from '@/components/lock-screen';
import { AuthProvider, useAuth } from '@/lib/auth-context';

// The lock is applied here rather than on the index route so it covers every
// route. Gating only `/` would let a deep link or a restored navigation state
// land straight on /(tabs)/today with the lock never shown.
function LockGate({ children }: { children: React.ReactNode }) {
  const { session, locked } = useAuth();
  if (session && locked) return <LockScreen />;
  return <>{children}</>;
}

// Same reasoning as LockGate: gating only `/` would let a deep link or a
// restored navigation state land on /(tabs)/today with onboarding never shown.
// This one redirects from an effect rather than rendering <Redirect>, because
// the navigator has to exist before anything can navigate.
function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { session, onboarded } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (session && onboarded === false && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [session, onboarded, pathname, router]);

  return <>{children}</>;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    ShantellSans_600SemiBold,
    ShantellSans_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    Caveat_700Bold,
    BagelFatOne_400Regular,
  });
  // Hold the splash until the fonts are in, so nothing flashes in the system
  // font first. A font that fails to load falls back to the system font
  // rather than blocking the app.
  if (!fontsLoaded && !fontError) return null;
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <LockGate>
          <OnboardingGate>
            <Stack screenOptions={{ headerShown: false }} />
          </OnboardingGate>
        </LockGate>
      </AuthProvider>
    </ThemeProvider>
  );
}
