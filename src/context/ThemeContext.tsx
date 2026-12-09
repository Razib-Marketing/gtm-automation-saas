'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

const STORAGE_KEY = 'gtm_theme_mode';

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  resolvedTheme: 'dark',
  setMode: () => {},
});

export const useTheme = () => useContext(ThemeContext);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function readCookieMode(): ThemeMode | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(/(?:^|;\s*)gtm_theme_mode=(light|dark|system)(?:;|$)/);
    if (match && (match[1] === 'light' || match[1] === 'dark' || match[1] === 'system')) {
      return match[1];
    }
  } catch (_) {}
  return null;
}

function writeCookieMode(mode: ThemeMode) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const host = window.location.hostname;
    const isProdDomain = host === 'gtmobserver.com' || host.endsWith('.gtmobserver.com');
    const domainAttr = isProdDomain ? '; domain=.gtmobserver.com' : '';
    const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${STORAGE_KEY}=${mode}; path=/; max-age=31536000; SameSite=Lax${domainAttr}${secureAttr}`;
  } catch (_) {}
}

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const cookieMode = readCookieMode();
  if (cookieMode) return cookieMode;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch (_) {}
  return 'system';
}

function applyThemeAttributes(mode: ThemeMode, resolved: ResolvedTheme, animate = false) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (animate) {
    root.classList.add('theme-transitioning');
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 280);
  }
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-theme-mode', mode);
  root.style.colorScheme = resolved;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'light' ? '#F8FAFC' : '#0B0F19');
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');

  useEffect(() => {
    const initialMode = readStoredMode();
    const initialResolved = initialMode === 'system' ? getSystemTheme() : initialMode;
    setModeState(initialMode);
    setResolvedTheme(initialResolved);
    applyThemeAttributes(initialMode, initialResolved, false);
    try {
      window.localStorage.setItem(STORAGE_KEY, initialMode);
    } catch (_) {}
    writeCookieMode(initialMode);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = () => {
      if (mode === 'system') {
        const nextResolved = mql.matches ? 'light' : 'dark';
        setResolvedTheme(nextResolved);
        applyThemeAttributes('system', nextResolved, true);
      }
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [mode]);

  const setMode = useCallback((nextMode: ThemeMode) => {
    const nextResolved = nextMode === 'system' ? getSystemTheme() : nextMode;
    setModeState(nextMode);
    setResolvedTheme(nextResolved);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextMode);
    } catch (_) {}
    writeCookieMode(nextMode);
    applyThemeAttributes(nextMode, nextResolved, true);
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, resolvedTheme, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
};
