"use client";

import { useCallback, useEffect, useState } from "react";

const THEME_KEY = "sync-admin-theme";

type Theme = "light" | "dark";

function systemTheme(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/**
 * The editor's light or dark look. It follows the device until someone picks
 * one with the switch, and then remembers that choice in this browser. The
 * choice sits on <html> as data-admin-theme, which admin.css reads.
 */
export function useAdminTheme() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {}
    const start: Theme = saved === "light" || saved === "dark" ? saved : systemTheme();
    setTheme(start);
    if (saved) document.documentElement.dataset.adminTheme = saved;

    // While nothing is picked, keep following the device.
    const media = window.matchMedia?.("(prefers-color-scheme: light)");
    const onChange = () => {
      let picked: string | null = null;
      try {
        picked = localStorage.getItem(THEME_KEY);
      } catch {}
      if (!picked) setTheme(systemTheme());
    };
    media?.addEventListener("change", onChange);
    return () => {
      media?.removeEventListener("change", onChange);
      delete document.documentElement.dataset.adminTheme;
    };
  }, []);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.adminTheme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  return { theme, toggle };
}

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const toLight = theme === "dark";
  return (
    <button
      type="button"
      className="a-btn a-btn-quiet a-btn-icon a-theme-btn"
      onClick={onToggle}
      data-tour="theme"
      aria-label={toLight ? "Switch to light mode" : "Switch to dark mode"}
      title={toLight ? "Light mode" : "Dark mode"}
    >
      {toLight ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}
