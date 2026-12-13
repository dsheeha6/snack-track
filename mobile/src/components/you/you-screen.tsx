import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { YouView, type YouActions } from '@/components/you/you-view';
import { useAuth } from '@/lib/auth-context';
import { biometricLabel } from '@/lib/biometrics';
import { saveNutrientPrefs } from '@/lib/nutrients';
import {
  fetchProfile,
  fetchTargetHistory,
  saveBasics,
  saveEating,
  saveMovement,
  saveTargets,
  type FullProfile,
  type TargetChange,
} from '@/lib/profile';
import { saveTone } from '@/lib/tone';
import { updateWaterTarget } from '@/lib/water';
import { deleteWeight, fetchWeights, saveWeight, type WeighIn } from '@/lib/weights';

export function YouScreen() {
  const { signOut, deleteAccount, biometricKind, biometricEnabled, setBiometricEnabled } = useAuth();
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [weights, setWeights] = useState<WeighIn[]>([]);
  const [history, setHistory] = useState<TargetChange[]>([]);
  const [error, setError] = useState<string | null>(null);

  // On focus, not mount: tabs stay mounted, and Today can change the water goal
  // and the tracked nutrients too.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([fetchProfile(), fetchWeights(), fetchTargetHistory()])
        .then(([nextProfile, nextWeights, nextHistory]) => {
          if (cancelled) return;
          setProfile(nextProfile);
          setWeights(nextWeights);
          setHistory(nextHistory);
          setError(null);
        })
        .catch((e) => {
          if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load your settings.');
        });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const setPreferences = (saved: unknown) => setProfile((p) => (p ? { ...p, food_preferences: saved } : p));

  const actions: YouActions = {
    saveWeight: async (lb) => {
      const saved = await saveWeight(lb);
      setWeights((prev) =>
        [saved, ...prev.filter((w) => w.measured_on !== saved.measured_on)].sort((a, b) =>
          b.measured_on.localeCompare(a.measured_on)
        )
      );
    },
    deleteWeight: async (id) => {
      await deleteWeight(id);
      setWeights((prev) => prev.filter((w) => w.id !== id));
    },
    saveTargets: async (targets, how, goal) => {
      if (!profile) return;
      setProfile(await saveTargets(targets, how, goal, profile.goal));
      setHistory(await fetchTargetHistory().catch(() => history));
    },
    saveBasics: async (basics) => setProfile(await saveBasics(basics)),
    saveMovement: async (activity) => setProfile(await saveMovement(activity, profile?.food_preferences)),
    saveEating: async (eating) => setProfile(await saveEating(eating)),
    saveTone: async (tone) => setPreferences(await saveTone(tone, profile?.food_preferences)),
    saveNutrients: async (prefs) => setPreferences(await saveNutrientPrefs(prefs, profile?.food_preferences)),
    saveWaterGoal: async (ounces) => {
      await updateWaterTarget(ounces);
      setProfile((p) => (p ? { ...p, target_water_oz: ounces } : p));
    },
    signOut,
    deleteAccount,
  };

  return (
    <YouView
      profile={profile}
      weights={weights}
      history={history}
      error={error}
      lock={
        biometricKind === 'none'
          ? null
          : { label: biometricLabel(biometricKind), on: biometricEnabled, onChange: setBiometricEnabled }
      }
      actions={actions}
    />
  );
}
