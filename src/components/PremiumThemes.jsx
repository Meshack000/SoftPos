"use client";

import { useEffect, useState } from "react";
import { CheckIcon, LockIcon } from "@/components/Icons";

export const PREMIUM_THEME_KEY = "softpos_premium_theme";

const THEMES = [
  { id: "aurora", name: "Aurora", description: "Glowing mint and violet", swatches: ["#79f2c0", "#7c63e6", "#17243b"] },
  { id: "sunset", name: "Sunset", description: "Warm coral and gold", swatches: ["#ff8a65", "#ffd166", "#4a274f"] },
  { id: "midnight", name: "Midnight", description: "Deep blue and cyan", swatches: ["#58d8ff", "#536dfe", "#071426"] },
  { id: "candy", name: "Candy", description: "Pink, peach and cream", swatches: ["#ff77b7", "#ffc2a8", "#fff4ec"] },
  { id: "forest", name: "Forest", description: "Lush green and lime", swatches: ["#54d68b", "#c5df62", "#12352a"] },
  { id: "mono", name: "Monochrome", description: "Silver and graphite", swatches: ["#f4f4f5", "#a1a1aa", "#18181b"] },
];

export default function PremiumThemes() {
  const [selected, setSelected] = useState("aurora");
  const [premiumPreview, setPremiumPreview] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(PREMIUM_THEME_KEY);
    if (THEMES.some((theme) => theme.id === saved)) {
      setSelected(saved);
      document.documentElement.dataset.premiumTheme = saved;
    }
  }, []);

  function applyTheme(id) {
    if (!premiumPreview) return;
    setSelected(id);
    document.documentElement.dataset.premiumTheme = id;
    try {
      localStorage.setItem(PREMIUM_THEME_KEY, id);
    } catch {
      // The theme still applies for this page if storage is unavailable.
    }
  }

  return (
    <section className="mt-10 rounded-ui border border-line bg-surface p-5 xl:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold uppercase tracking-wide text-brand">Premium</p>
            <span className="rounded-full bg-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-brand">Exclusive</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold xl:text-3xl">Make it yours</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Premium themes for a shop experience that feels uniquely yours.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={premiumPreview}
          onClick={() => setPremiumPreview((value) => !value)}
          className="h-10 shrink-0 rounded-full border border-line px-4 text-sm font-bold text-ink hover:bg-soft"
        >
          {premiumPreview ? "Exit premium preview" : "Preview premium"}
        </button>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((theme) => {
            const active = selected === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyTheme(theme.id)}
                className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition ${
                  active ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-brand/60"
                } ${premiumPreview ? "" : "cursor-not-allowed"}`}
              >
                <div
                  className="h-24 rounded-xl"
                  style={{ background: `linear-gradient(135deg, ${theme.swatches[0]} 0%, ${theme.swatches[1]} 55%, ${theme.swatches[2]} 100%)` }}
                >
                  <div className="flex h-full items-end justify-end p-2">
                    {!premiumPreview ? (
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white">
                        <LockIcon className="h-3.5 w-3.5" />
                      </span>
                    ) : active ? (
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-zinc-900">
                        <CheckIcon className="h-4 w-4" />
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="mt-3 font-bold">{theme.name}</p>
                <p className="mt-0.5 text-xs text-muted">{theme.description}</p>
              </button>
            );
          })}
        </div>

        <div className="premium-theme-preview rounded-2xl border border-line p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Live preview</p>
          <div className="mx-auto mt-3 max-w-[220px] rounded-[26px] border-[6px] border-zinc-950 bg-white p-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="h-7 w-7 rounded-full bg-[var(--premium-accent)]" />
              <div className="h-2 w-16 rounded-full bg-zinc-200" />
            </div>
            <div className="mt-4 rounded-2xl p-4 text-white" style={{ background: "var(--premium-preview)" }}>
              <p className="text-xs opacity-80">Today</p>
              <p className="mt-1 text-xl font-bold">GHS 1,240</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-[var(--premium-soft)]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
