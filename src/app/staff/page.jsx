"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useVendorSession from "@/lib/useVendorSession";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import BrandLogo from "@/components/BrandLogo";
import RoleSwitch from "@/components/RoleSwitch";
import ThemeToggle from "@/components/ThemeToggle";
import { DesktopSidebar } from "@/components/Desktop";
import { SettingsGroup, SettingsRow } from "@/components/SettingsList";
import {
  ArrowDownIcon,
  ClockIcon,
  FingerprintIcon,
  HelpCircleIcon,
  HomeIcon,
  LogoutIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
} from "@/components/Icons";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "success", label: "Successful" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
];

const PANEL =
  "rounded-3xl border border-line/80 bg-surface shadow-[0_8px_28px_rgba(31,35,40,0.04)] dark:shadow-none";

const money = (value) => `GHS ${Number(value || 0).toFixed(2)}`;

function QuickAction({ label, hint, Icon, href, onClick }) {
  const className =
    "group flex items-center gap-3 rounded-2xl border border-line/70 bg-page/60 p-3.5 text-left transition hover:border-brand/30 hover:bg-soft";

  const content = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

function SummaryCard({ label, value, hint }) {
  return (
    <div className={`${PANEL} min-w-0 p-4 sm:p-5`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-2 text-xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

function StatusTile({ label, value, tone }) {
  return (
    <div className="rounded-2xl bg-page/70 px-2 py-3 text-center">
      <span className={`mx-auto block h-2 w-2 rounded-full ${tone}`} />
      <p className="mt-2 text-lg font-bold tabular-nums">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold text-muted">{label}</p>
    </div>
  );
}

export default function StaffPage() {
  const session = useVendorSession("staff");
  const [active, setActive] = useState("home");
  const [filter, setFilter] = useState("all");
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!session.ready || !session.token) return;
    let activeLoad = true;
    async function load() {
      const res = await session.authFetch("/api/vendor/transactions", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (activeLoad && res.ok) {
        setToday(data.today || { count: 0, total: 0 });
        setItems(data.items || []);
      }
    }
    function visible() {
      if (document.visibilityState === "visible") load();
    }
    load();
    const interval = setInterval(load, 8000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      activeLoad = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [session.ready, session.token]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [active]);

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;
  const isManager = session.role === "manager";

  const greeting =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const average = today.count ? today.total / today.count : 0;

  const counts = items.reduce(
    (result, item) => {
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    },
    { success: 0, pending: 0, failed: 0 }
  );
  const recentTotal = items.length;

  const filteredItems =
    filter === "all" ? items : items.filter((item) => item.status === filter);

  const navItems = [
    { id: "home", label: "Overview", Icon: HomeIcon, onClick: () => goTo("home") },
    { id: "transactions", label: "Transactions", Icon: ReceiptIcon, onClick: () => goTo("transactions") },
    { id: "settings", label: "Settings", Icon: SettingsIcon, onClick: () => goTo("settings") },
  ];

  function goTo(id) {
    setActive(id);
  }

  const heading =
    active === "home"
      ? {
          eyebrow: greeting,
          title: profile.name,
          subtitle: profile.username
            ? `Signed in as @${profile.username} — staff access`
            : "Staff access",
        }
      : active === "transactions"
        ? {
            eyebrow: "Transactions",
            title: "Payment history",
            subtitle: "Every payment taken with your card, in one place.",
          }
        : {
            eyebrow: "Settings",
            title: "Settings",
            subtitle: "Manage how this account looks and works.",
          };

  return (
    <main className="min-h-screen bg-page pb-28 xl:ml-[264px] xl:pb-0">
      <DesktopSidebar active={active} items={navItems} />

      <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8 xl:px-12 xl:pt-10">
        <div className="flex items-center justify-between xl:hidden">
          <Link href="/staff" aria-label="Vendor Pay staff dashboard">
            <BrandLogo className="w-32" />
          </Link>
          <ThemeToggle />
        </div>

        <header className="mt-6 flex flex-wrap items-end justify-between gap-4 xl:mt-0">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
              {heading.eyebrow}
            </p>
            <h1 className="mt-2 truncate text-2xl font-bold tracking-tight xl:text-3xl">
              {heading.title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">{heading.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {active === "home" && (
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                Live updates
              </span>
            )}
            {isManager && <RoleSwitch />}
          </div>
        </header>

        {active === "home" && (
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)] xl:items-start">
            <div className="min-w-0 xl:col-start-1 xl:row-start-1">
              <SalesCard today={today} items={items} />
            </div>

            <section className={`${PANEL} min-w-0 p-5 xl:col-start-2 xl:row-start-1`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Today at a glance</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brand">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  Live
                </span>
              </div>

              <div className="mt-5 rounded-2xl bg-page/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Average sale
                </p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                  {money(average)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  From {today.count} successful payment{today.count === 1 ? "" : "s"} today
                </p>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">Recent payment mix</p>
                  <p className="text-xs text-muted">{recentTotal} latest</p>
                </div>

                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-soft">
                  {recentTotal > 0 && counts.success > 0 && (
                    <span
                      className="h-full bg-brand"
                      style={{ width: `${(counts.success / recentTotal) * 100}%` }}
                    />
                  )}
                  {recentTotal > 0 && counts.pending > 0 && (
                    <span
                      className="h-full bg-gold"
                      style={{ width: `${(counts.pending / recentTotal) * 100}%` }}
                    />
                  )}
                  {recentTotal > 0 && counts.failed > 0 && (
                    <span
                      className="h-full bg-danger"
                      style={{ width: `${(counts.failed / recentTotal) * 100}%` }}
                    />
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <StatusTile label="Successful" value={counts.success} tone="bg-brand" />
                  <StatusTile label="Pending" value={counts.pending} tone="bg-gold" />
                  <StatusTile label="Failed" value={counts.failed} tone="bg-danger" />
                </div>
              </div>
            </section>

            <section className={`${PANEL} min-w-0 p-5 xl:col-start-2 xl:row-start-2`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Quick actions</h2>
                <span className="text-xs font-semibold text-muted">Shortcuts</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <QuickAction
                  label="Transactions"
                  hint="View history"
                  Icon={ReceiptIcon}
                  onClick={() => goTo("transactions")}
                />
                <QuickAction
                  label="Face ID"
                  hint="Faster sign in"
                  Icon={FingerprintIcon}
                  href="/biometrics"
                />
                <QuickAction
                  label="Help"
                  hint="Get support"
                  Icon={HelpCircleIcon}
                  href="/help"
                />
                {isManager ? (
                  <QuickAction
                    label="Manager"
                    hint="Full controls"
                    Icon={ShieldIcon}
                    href="/profile"
                  />
                ) : (
                  <QuickAction
                    label="Manager"
                    hint="Unlock tools"
                    Icon={ShieldIcon}
                    href="/role?manager=1"
                  />
                )}
              </div>
            </section>

            <section className="min-w-0 xl:col-start-1 xl:row-start-2">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ClockIcon className="h-5 w-5 text-brand" />
                  <h2 className="text-base font-bold">Recent activity</h2>
                </div>
                <button
                  type="button"
                  onClick={() => goTo("transactions")}
                  className="text-sm font-semibold text-brand hover:underline"
                >
                  See all
                </button>
              </div>
              <TransactionList items={items.slice(0, 6)} />
            </section>
          </div>
        )}

        {active === "transactions" && (
          <div className="mt-8">
            <div className="grid gap-3 sm:grid-cols-3">
              <SummaryCard
                label="Today's sales"
                value={money(today.total)}
                hint="Successful payments today"
              />
              <SummaryCard
                label="Payments today"
                value={today.count}
                hint="Completed payments today"
              />
              <SummaryCard
                label="Average sale"
                value={money(average)}
                hint="Per successful payment"
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={filter === option.id}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      filter === option.id
                        ? "bg-brand text-on-brand"
                        : "border border-line bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                    {option.id !== "all" && (
                      <span className="ml-1.5 text-xs opacity-70">
                        {counts[option.id] || 0}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
                <ArrowDownIcon className="h-3.5 w-3.5 text-brand" />
                {counts.success} successful in recent
              </div>
            </div>

            <div className="mt-4">
              <TransactionList
                items={filteredItems}
                emptyLabel={
                  filter === "all"
                    ? "Payments taken with your card will show up here."
                    : `No ${FILTERS.find((option) => option.id === filter)?.label.toLowerCase()} payments yet.`
                }
              />
            </div>
          </div>
        )}

        {active === "settings" && (
          <div className="mx-auto mt-8 w-full max-w-3xl">
            <div className="flex flex-col gap-6">
              <SettingsGroup title="Appearance">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                      <SunIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Theme</p>
                      <p className="text-xs text-muted">Choose light or dark mode</p>
                    </div>
                  </div>
                  <ThemeToggle labels />
                </div>
              </SettingsGroup>

              <SettingsGroup title="Security">
                <SettingsRow
                  Icon={FingerprintIcon}
                  title="Fingerprint and Face ID"
                  subtitle="Sign in faster on this phone"
                  href="/biometrics"
                />
              </SettingsGroup>

              <SettingsGroup title="Support">
                <SettingsRow
                  Icon={HelpCircleIcon}
                  title="Help centre"
                  subtitle="Answers to common questions"
                  href="/help"
                />
              </SettingsGroup>

              <SettingsGroup title="Access">
                {isManager ? (
                  <SettingsRow
                    Icon={ShieldIcon}
                    title="Manager dashboard"
                    subtitle="Open the full shop controls"
                    href="/profile"
                  />
                ) : (
                  <SettingsRow
                    Icon={ShieldIcon}
                    title="Manager access"
                    subtitle="Unlock manager tools for this shop"
                    href="/role?manager=1"
                  />
                )}
              </SettingsGroup>

              <section className="rounded-2xl border border-line bg-surface p-4">
                <button
                  type="button"
                  onClick={session.signOut}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-danger/30 font-bold text-danger transition hover:bg-danger/10"
                >
                  <LogoutIcon className="h-5 w-5" />
                  Sign out
                </button>
                <p className="mt-3 text-center text-xs text-muted">
                  You are signed out automatically after 2 hours of inactivity.
                </p>
              </section>
            </div>
          </div>
        )}
      </div>

      <nav
        aria-label="Staff dashboard"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur xl:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {navItems.map(({ id, label, Icon }) => {
            const selected = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold transition ${
                  selected ? "text-brand" : "text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition ${
                    selected ? "bg-brand/10" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}
