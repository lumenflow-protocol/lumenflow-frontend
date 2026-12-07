import { useSyncExternalStore, useEffect, useCallback } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'birkinlabs-theme';

function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function readTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : getSystemTheme();
}

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener('themechange', listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener('themechange', listener);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'light' as const);
  useEffect(() => applyTheme(theme), [theme]);
  const toggle = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, readTheme() === 'light' ? 'dark' : 'light');
    window.dispatchEvent(new Event('themechange'));
  }, []);
  return { theme, toggle };
}
