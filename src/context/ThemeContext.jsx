import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME_ID, getThemeById, THEME_STORAGE_KEY } from '../data/themes.js';

const ThemeContext = createContext(null);

function readInitialThemeId() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) || DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(readInitialThemeId);
  const theme = useMemo(() => getThemeById(themeId), [themeId]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.style.colorScheme = theme.mode;
    for (const [key, value] of Object.entries(theme.vars)) {
      root.style.setProperty(key, value);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      /* ignore private-mode storage errors */
    }
  }, [theme]);

  const value = useMemo(() => ({ theme, themeId: theme.id, setThemeId }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
