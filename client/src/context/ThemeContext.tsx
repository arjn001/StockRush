import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light' | 'pink'| 'blue' | 'purple' | 'red' ;

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  applySettings: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  setTheme: () => {},
  applySettings: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.theme ?? 'dark';
    }
    return 'dark';
  });
  const [settingsVersion, setSettingsVersion] = useState(0);
  
  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark', 'pink', 'blue', 'purple', 'red');
    document.documentElement.classList.add(theme);
    const settings = JSON.parse(localStorage.getItem('settings') ?? '{}');
    document.documentElement.classList.remove('density-compact', 'density-comfortable');
    document.documentElement.classList.add(`density-${settings.density ?? 'comfortable'}`);
    document.documentElement.classList.remove('font-small', 'font-medium', 'font-large');
    document.documentElement.classList.add(`font-${settings.fontSize ?? 'medium'}`);
  }, [theme, settingsVersion]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, applySettings: () => setSettingsVersion(v => v + 1) }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}