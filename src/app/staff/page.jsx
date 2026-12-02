"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useVendorSession from "@/lib/useVendorSession";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import BackButton from "@/components/BackButton";
import { BackIcon, ClockIcon, FingerprintIcon, HelpCircleIcon, LogoutIcon, ShieldIcon, SunIcon, ChevronRightIcon } from "@/components/Icons";
import RoleSwitch from "@/components/RoleSwitch";
import ThemeToggle from "@/components/ThemeToggle";

export default function StaffPage() {
  const session = useVendorSession("staff");
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!session.ready || !session.token) return;
    let active = true;
    async function load() {
      const res = await session.authFetch("/api/vendor/transactions", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (active && res.ok) {
        setToday(data.today || { count: 0, total: 0 });
        setItems(data.items || []);
      }
    }
    function visible() { if (document.visibilityState === "visible") load(); }
    load();
    const interval = setInterval(load, 8000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [session.ready, session.token]);

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;
  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/" />
        <RoleSwitch />
      </div>
      <header className="flex items-center gap-3">
        {profile.logo ? (
          <img src={profile.logo} alt="" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-xl font-bold text-on-brand">
            {profile.name?.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{profile.name}</h1>
          {profile.username && <p className="text-sm text-muted">@{profile.username}</p>}
        </div>
        <span className="rounded-full border border-line px-2.5 py-1 text-xs font-bold text-muted">Staff</span>
      </header>
      {session.role === "manager" && (
        <Link href="/profile" className="mt-5 flex items-center gap-2 rounded-2xl border border-line p-4 text-sm font-bold">
          <BackIcon className="h-5 w-5" /> Back to manager dashboard
        </Link>
      )}
      <div className="mt-6 flex flex-col gap-6">
        <SalesCard today={today} items={items} />
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><ClockIcon className="h-5 w-5 text-brand" />Recent transactions</h2>
          <TransactionList items={items} />
        </section>
        <section className="rounded-2xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                <SunIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-bold">Appearance</p>
                <p className="text-sm text-muted">Choose light or dark mode</p>
              </div>
            </div>
            <ThemeToggle labels />
          </div>
        </section>
        <section className="mt-2 border-t border-line pt-4 text-muted">
          <Link href="/biometrics" className="mb-3 flex items-center gap-3 rounded-2xl border border-line p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand"><FingerprintIcon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block font-bold">Fingerprint and Face ID</span><span className="block text-sm">Sign in faster on this phone</span></span>
            <ChevronRightIcon className="h-5 w-5" />
          </Link>
          <Link href="/help" className="flex min-h-12 items-center gap-3 border-b border-line">
            <HelpCircleIcon className="h-5 w-5" /><span className="font-bold">Help</span>
          </Link>
          {session.role !== "manager" && (
            <Link href="/role?manager=1" className="flex min-h-12 items-center gap-3 border-b border-line">
              <ShieldIcon className="h-5 w-5" /><span className="font-bold">Manager access</span>
            </Link>
          )}
          <button type="button" onClick={session.signOut} className="flex min-h-12 w-full items-center gap-3">
            <LogoutIcon className="h-5 w-5" /><span className="font-bold">Sign out</span>
          </button>
        </section>
      </div>
    </main>
  );
}
