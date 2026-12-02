import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Appearance, useColorScheme } from "nitro-ui-renderer";
import { createContext, use, useEffect, useMemo, type ReactNode } from "react";
import {
  DEFAULT_MOBILE_THEME_ID,
  getMobileThemeVariables,
  normalizeMobileThemeMode,
  resolveMobileThemeIds,
  type MobileThemeAppearance,
  type MobileThemeVariables,
} from "../../../mobile/src/lib/mobileTheme";
import { mobilePreferencesAtom } from "../../../mobile/src/state/preferences";

interface Theme {
  readonly appearance: MobileThemeAppearance;
  readonly colors: MobileThemeVariables;
}

const ThemeContext = createContext<Theme | null>(null);

/** The same palettes and theme preferences as apps/mobile, as plain color values. */
export function ThemeProvider(props: { readonly children: ReactNode }) {
  const preferences = useAtomValue(mobilePreferencesAtom);
  const stored = AsyncResult.isSuccess(preferences) ? preferences.value : null;
  const themeMode = normalizeMobileThemeMode(stored?.themeMode);
  const systemScheme = useColorScheme();
  const appearance = themeMode === "system" ? systemScheme : themeMode;
  const themeId = resolveMobileThemeIds(stored ?? {})[appearance];
  // Material You needs the wallpaper palette, which NitroUI can't read yet.
  const paletteId = themeId === "material-you" ? DEFAULT_MOBILE_THEME_ID : themeId;
  const theme = useMemo(
    () => ({ appearance, colors: getMobileThemeVariables(paletteId, appearance) }),
    [appearance, paletteId],
  );

  // Native bars and system controls follow the chosen appearance.
  useEffect(() => {
    Appearance.setColorScheme(themeMode === "system" ? "auto" : themeMode);
  }, [themeMode]);

  return <ThemeContext value={theme}>{props.children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (theme === null) throw new Error("useTheme needs a ThemeProvider.");
  return theme;
}
