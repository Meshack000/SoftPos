"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@/components/Icons";

export const THEME_KEY = "softpos_theme";

export default function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  function select(next) {
    if (next === theme) return;
    setTheme(next);
    const root = document.documentElement;
    root.classList.toggle("dark", next === "dark");
    root.style.colorScheme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // The theme still applies for this page if storage is unavailable.
    }
  }

  const buttonClass =
    "grid h-8 w-8 place-items-center rounded-full transition-colors";

  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-surface p-1 ${className}`}
    >
      <button
        type="button"
        aria-label="Light mode"
        aria-pressed={theme === "light"}
        title="Light mode"
        onClick={() => select("light")}
        className={`${buttonClass} ${
          theme === "light"
            ? "bg-soft text-ink"
            : "text-muted hover:text-ink"
        }`}
      >
        <SunIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Dark mode"
        aria-pressed={theme === "dark"}
        title="Dark mode"
        onClick={() => select("dark")}
        className={`${buttonClass} ${
          theme === "dark"
            ? "bg-soft text-brand"
            : "text-muted hover:text-ink"
        }`}
      >
        <MoonIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
