import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export type CustomerTheme = 'dark' | 'light';

const STORAGE_KEY = 'maidanlive_viewer_theme';

interface CustomerThemeContextValue {
  theme: CustomerTheme;
  isDarkArena: boolean;
  setTheme: (next: CustomerTheme) => void;
  toggleTheme: () => void;
}

const CustomerThemeContext = createContext<CustomerThemeContextValue>({
  theme: 'light',
  isDarkArena: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function readStoredCustomerTheme(): CustomerTheme {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function CustomerThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<CustomerTheme>(readStoredCustomerTheme);

  const setTheme = useCallback((next: CustomerTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: CustomerTheme = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  return (
    <CustomerThemeContext.Provider
      value={{
        theme,
        isDarkArena: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </CustomerThemeContext.Provider>
  );
}

export function useCustomerTheme() {
  return useContext(CustomerThemeContext);
}
