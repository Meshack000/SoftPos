"use client";

import { useCallback, useEffect, useState } from "react";
import useVendorSession from "@/lib/useVendorSession";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import RoleSwitch from "@/components/RoleSwitch";
import ThemeToggle from "@/components/ThemeToggle";
import UssdPayment from "@/components/UssdPayment";
import { DesktopSidebar } from "@/components/Desktop";
import { SettingsGroup, SettingsRow } from "@/components/SettingsList";
import {
  HelpCircleIcon,
  KeyIcon,
  HomeIcon,
  LogoutIcon,
  PhoneIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
} from "@/components/Icons";

export default function StaffPage() {
  const session = useVendorSession("staff");
  const [active, setActive] = useState("home");
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [items, setItems] = useState([]);

  const refreshTransactions = useCallback(async () => {
    if (!session.ready || !session.token) return;
    const res = await session.authFetch("/api/vendor/transactions", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setToday(data.today || { count: 0, total: 0 });
      setItems(data.items || []);
    }
  }, [session.ready, session.token, session.authFetch]);

  useEffect(() => {
    if (!session.ready || !session.token) return;
    function visible() {
      if (document.visibilityState === "visible") refreshTransactions();
    }
    refreshTransactions();
    const interval = setInterval(refreshTransactions, 8000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [session.ready, session.token, refreshTransactions]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [active]);

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;
  const isManager = session.role === "manager";

  const navItems = [
    { id: "home", label: "Home", Icon: HomeIcon, onClick: () => goTo("home") },
    { id: "transactions", label: "Transactions", Icon: ReceiptIcon, onClick: () => goTo("transactions") },
    { id: "ussd", label: "MoMo Payment", Icon: PhoneIcon, onClick: () => goTo("ussd") },
    { id: "settings", label: "Settings", Icon: SettingsIcon, onClick: () => goTo("settings") },
  ];

  function goTo(id) {
    setActive(id);
  }

  return (
    <main className="min-h-screen bg-page pb-28 xl:ml-[264px] xl:pb-0">
      <DesktopSidebar active={active} items={navItems} showTheme={false} />

      <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8 xl:px-12 xl:pt-10">
        {active === "home" && (
          <header className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              {profile.logo ? (
                <img
                  src={profile.logo}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-line"
                />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand text-2xl font-bold text-on-brand">
                  {(profile.username || profile.name || "V").charAt(0).toUpperCase()}
                </span>
              )}

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  {profile.name}
                </p>
                <h1 className="mt-1 truncate text-2xl font-bold tracking-tight xl:text-3xl">
                  @{profile.username || profile.slug}
                </h1>
              </div>
            </div>

            {isManager && <RoleSwitch />}
          </header>
        )}

        {active === "home" && (
          <div className="mt-8 max-w-3xl">
            <SalesCard today={today} items={items} />
          </div>
        )}

        {active === "ussd" && (
          <div className="mt-8">
            <UssdPayment
              authFetch={session.authFetch}
              onPaid={refreshTransactions}
              onViewTransactions={() => goTo("transactions")}
            />
          </div>
        )}

        {active === "transactions" && (
          <div className="mt-2">
            <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
            <p className="mt-1 text-sm text-muted">
              Every payment taken with your card, in one place.
            </p>
            <div className="mt-6">
              <TransactionList items={items} />
            </div>
          </div>
        )}

        {active === "settings" && (
          <div className="mx-auto mt-2 w-full max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
            <p className="mt-1 text-sm text-muted">
              Manage your preferences, security and access.
            </p>

            <div className="mt-6 flex flex-col gap-6">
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
                  Icon={KeyIcon}
                  title="Passkey sign-in"
                  subtitle="Face ID, Windows Hello or a security key"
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
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur xl:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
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
