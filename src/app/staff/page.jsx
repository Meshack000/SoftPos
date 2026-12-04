"use client";

import { useEffect, useState } from "react";
import useVendorSession from "@/lib/useVendorSession";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import RoleSwitch from "@/components/RoleSwitch";
import ThemeToggle from "@/components/ThemeToggle";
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
import { NETWORKS } from "@/lib/phone";

export default function StaffPage() {
  const session = useVendorSession("staff");
  const [active, setActive] = useState("home");
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [items, setItems] = useState([]);
  const [phoneUSSD, setPhoneUSSD] = useState("");
  const [amountUSSD, setAmountUSSD] = useState("");
  const [networkUSSD, setNetworkUSSD] = useState("");
  const [busyUSSD, setBusyUSSD] = useState(false);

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

  async function handleUSSDPayment(event) {
    event.preventDefault();
    setBusyUSSD(true);

    try {
      const res = await fetch("/api/vendor/ussd-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phoneUSSD,
          amount: Number(amountUSSD),
          network: networkUSSD,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setBusyUSSD(false);
        // Show error from server
        return;
      }

      // Reload transactions to see the new payment
      const res2 = await session.authFetch("/api/vendor/transactions", { cache: "no-store" });
      const data2 = await res2.json().catch(() => ({}));
      if (res2.ok) {
        setToday(data2.today || { count: 0, total: 0 });
        setItems(data2.items || []);
      }

      // Reset form
      setPhoneUSSD("");
      setAmountUSSD("");
      setNetworkUSSD("");
    } catch (err) {
      setBusyUSSD(false);
    }
  }

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;
  const isManager = session.role === "manager";

  const navItems = [
    { id: "home", label: "Home", Icon: HomeIcon, onClick: () => goTo("home") },
    { id: "transactions", label: "Transactions", Icon: ReceiptIcon, onClick: () => goTo("transactions") },
    { id: "ussd", label: "USSD Payment", Icon: PhoneIcon, onClick: () => goTo("ussd") },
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
          <div className="mt-8 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">USSD Payment</h2>
            <p className="mt-1 text-sm text-muted">
              Request a USSD payment from customer. Customer will receive prompt on their phone.
            </p>

            <form
              className="mt-6 flex flex-col gap-3.5 max-w-md"
              onSubmit={handleUSSDPayment}
            >
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Customer MoMo Number</span>
                <input
                  type="tel"
                  value={phoneUSSD}
                  onChange={(e) => setPhoneUSSD(e.target.value)}
                  inputMode="tel"
                  autoComplete="off"
                  placeholder="0241234567"
                  className="h-12 w-full rounded-ui border border-line bg-surface px-4 py-3 text-lg"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Amount (GHS)</span>
                <input
                  type="number"
                  value={amountUSSD}
                  onChange={(e) => setAmountUSSD(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="50.00"
                  className="h-12 w-full rounded-ui border border-line bg-surface px-4 py-3 text-lg"
                />
                <p className="text-xs text-muted">Enter the amount to charge</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Network</span>
                <div
                  className="grid grid-cols-3 gap-1 rounded-ui bg-soft p-1"
                  role="group"
                  aria-label="Network"
                >
                  {Object.entries(NETWORKS).map(([key]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={networkUSSD === key}
                      onClick={() => setNetworkUSSD(key)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-[6px] text-xs font-semibold transition ${
                        networkUSSD === key
                          ? "bg-surface text-ink shadow-sm"
                          : "text-muted hover:text-ink"
                        }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            key === "mtn" ? "#FFCC00" : key === "vod" ? "#E60000" : "#0057B8",
                        }}
                      />
                      {key === "mtn" ? "MTN" : key === "vod" ? "Telecel" : "AirtelTigo"}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busyUSSD}
                className="mt-4 h-12 w-full rounded-ui bg-brand font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyUSSD ? "Processing…" : "Request USSD Payment"}
              </button>
            </form>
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
