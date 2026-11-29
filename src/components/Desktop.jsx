"use client";

import Link from "next/link";
import {
  CrownIcon,
  HelpCircleIcon,
  HomeIcon,
  LockIcon,
  NfcIcon,
  ShieldIcon,
} from "@/components/Icons";

const DEFAULT_NAV = [
  { id: "home", label: "Overview", href: "/", Icon: HomeIcon },
  { id: "terminal", label: "Vendor sign in", href: "/terminal", Icon: LockIcon },
  { id: "program", label: "Set up a card", href: "/program", Icon: NfcIcon },
  { id: "premium", label: "Plans", href: "/premium", Icon: CrownIcon },
  { id: "help", label: "Help", href: "/help", Icon: HelpCircleIcon },
];

export function DesktopSidebar({ items = DEFAULT_NAV, active }) {
  return (
    <aside className="hidden xl:fixed xl:inset-y-0 xl:left-0 xl:z-20 xl:flex xl:w-[264px] xl:flex-col xl:border-r xl:border-line xl:bg-white xl:px-6 xl:py-8">
      <Link
        href="/"
        className="flex items-center gap-3 rounded-xl focus-visible:outline-offset-4"
      >
        <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand text-lg font-bold text-white shadow-sm shadow-brand/20">
          <span className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-white/15" />
          <span className="relative">S</span>
        </span>
        <span>
          <span className="block font-bold leading-tight tracking-tight text-ink">
            SoftPOS
          </span>
          <span className="mt-0.5 block text-[11px] font-medium leading-tight text-muted">
            Payments, made simple
          </span>
        </span>
      </Link>

      <nav className="mt-10 flex flex-col gap-1" aria-label="Main navigation">
        {items.map(({ id, label, href, onClick, Icon }) => {
          const className = `flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors ${
            active === id
              ? "bg-brand text-white shadow-sm shadow-brand/20"
              : "text-muted hover:bg-soft hover:text-ink"
          }`;

          return href ? (
            <Link key={id} href={href} className={className}>
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </Link>
          ) : (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className={`w-full text-left ${className}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-line bg-soft p-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-brand">
          <ShieldIcon className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-bold">Built for busy counters</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Take a payment in seconds. No card machine needed.
        </p>
      </div>
    </aside>
  );
}

export function DesktopPageIntro({ eyebrow, title, description, children }) {
  return (
    <header className="hidden xl:flex xl:items-end xl:justify-between xl:gap-10">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {children && <div className="flex shrink-0 items-center gap-3">{children}</div>}
    </header>
  );
}

export function DesktopPanel({ children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-7 ${className}`}>
      {children}
    </section>
  );
}
