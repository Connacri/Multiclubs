import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APPEARANCE_PREFERENCES,
  loadAppearancePreferences,
  saveAppearancePreferences,
  type AdAppearanceId,
  type AppearancePreferences,
  type CardAppearanceId,
  type ProfileAppearanceId,
} from '../utils/appearancePresets';

interface AppearanceContextValue {
  prefs: AppearancePreferences;
  setProfileStyle: (style: ProfileAppearanceId) => void;
  setCardStyle: (style: CardAppearanceId) => void;
  setAdStyle: (style: AdAppearanceId) => void;
  setAnimatedBg: (enabled: boolean) => void;
  getClubStyle: (clubId?: string) => ProfileAppearanceId;
  setClubStyle: (clubId: string, style: ProfileAppearanceId | null) => void;
  getAdCardStyle: (adId?: string) => AdAppearanceId;
  setAdCardStyle: (adId: string, style: AdAppearanceId | null) => void;
  resetDefaults: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AppearancePreferences>(() => loadAppearancePreferences());

  useEffect(() => {
    saveAppearancePreferences(prefs);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.cardStyle = prefs.cardStyle;
      document.documentElement.dataset.profileStyle = prefs.profileStyle;
      document.documentElement.dataset.adStyle = prefs.adStyle;
      document.documentElement.dataset.animatedBg = prefs.animatedBg ? 'on' : 'off';
    }
  }, [prefs]);

  const setProfileStyle = useCallback((profileStyle: ProfileAppearanceId) => {
    setPrefs((prev) => ({ ...prev, profileStyle }));
  }, []);

  const setCardStyle = useCallback((cardStyle: CardAppearanceId) => {
    setPrefs((prev) => ({ ...prev, cardStyle }));
  }, []);

  const setAdStyle = useCallback((adStyle: AdAppearanceId) => {
    setPrefs((prev) => ({ ...prev, adStyle }));
  }, []);

  const setAnimatedBg = useCallback((animatedBg: boolean) => {
    setPrefs((prev) => ({ ...prev, animatedBg }));
  }, []);

  const getClubStyle = useCallback(
    (clubId?: string): ProfileAppearanceId => {
      if (clubId && prefs.clubStyles[clubId]) return prefs.clubStyles[clubId];
      return prefs.profileStyle;
    },
    [prefs.clubStyles, prefs.profileStyle]
  );

  const setClubStyle = useCallback((clubId: string, style: ProfileAppearanceId | null) => {
    setPrefs((prev) => {
      const next = { ...prev.clubStyles };
      if (!style) delete next[clubId];
      else next[clubId] = style;
      return { ...prev, clubStyles: next };
    });
  }, []);

  const getAdCardStyle = useCallback(
    (adId?: string): AdAppearanceId => {
      if (adId && prefs.adStyles[adId]) return prefs.adStyles[adId];
      return prefs.adStyle;
    },
    [prefs.adStyles, prefs.adStyle]
  );

  const setAdCardStyle = useCallback((adId: string, style: AdAppearanceId | null) => {
    setPrefs((prev) => {
      const next = { ...prev.adStyles };
      if (!style) delete next[adId];
      else next[adId] = style;
      return { ...prev, adStyles: next };
    });
  }, []);

  const resetDefaults = useCallback(() => {
    setPrefs({ ...DEFAULT_APPEARANCE_PREFERENCES, clubStyles: {}, adStyles: {} });
  }, []);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      prefs,
      setProfileStyle,
      setCardStyle,
      setAdStyle,
      setAnimatedBg,
      getClubStyle,
      setClubStyle,
      getAdCardStyle,
      setAdCardStyle,
      resetDefaults,
    }),
    [
      prefs,
      setProfileStyle,
      setCardStyle,
      setAdStyle,
      setAnimatedBg,
      getClubStyle,
      setClubStyle,
      getAdCardStyle,
      setAdCardStyle,
      resetDefaults,
    ]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    return {
      prefs: DEFAULT_APPEARANCE_PREFERENCES,
      setProfileStyle: () => {},
      setCardStyle: () => {},
      setAdStyle: () => {},
      setAnimatedBg: () => {},
      getClubStyle: () => DEFAULT_APPEARANCE_PREFERENCES.profileStyle,
      setClubStyle: () => {},
      getAdCardStyle: () => DEFAULT_APPEARANCE_PREFERENCES.adStyle,
      setAdCardStyle: () => {},
      resetDefaults: () => {},
    };
  }
  return ctx;
}
