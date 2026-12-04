"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from "react";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type ThemeContextValue = {
  isDark: boolean;
  toggleTheme: () => void;
};
type Theme = "dark" | "light";

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem("theme", theme);
  document.cookie = `theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeProvider({
  children,
  initialTheme,
}: Readonly<{ children: React.ReactNode; initialTheme: Theme }>) {
  const [isDark, setIsDark] = useState(initialTheme === "dark");

  useIsomorphicLayoutEffect(() => {
    const savedTheme = window.localStorage.getItem("theme");
    const theme: Theme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : initialTheme;
    applyTheme(theme);
    setIsDark(theme === "dark");
  }, [initialTheme]);

  const toggleTheme = useCallback(() => {
    setIsDark((currentTheme) => {
      const nextTheme = !currentTheme;
      applyTheme(nextTheme ? "dark" : "light");
      return nextTheme;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
