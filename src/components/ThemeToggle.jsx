"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@/components/Icons";

export const THEME_KEY = "softpos_theme";

export default function ThemeToggle({ className = "", labels = false }) {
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

  const buttonClass = labels
    ? "flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors"
    : "grid h-8 w-8 place-items-center rounded-full transition-colors";

  const options = [
    { id: "light", label: "Light", Icon: SunIcon },
    { id: "dark", label: "Dark", Icon: MoonIcon },
  ];

  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-surface p-1 ${className}`}
    >
      {options.map(({ id, label, Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={`${label} mode`}
            aria-pressed={active}
            title={`${label} mode`}
            onClick={() => select(id)}
            className={`${buttonClass} ${
              active
                ? "bg-soft text-brand"
                : "text-muted hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" />
            {labels && label}
          </button>
        );
      })}
    </div>
  );
}
