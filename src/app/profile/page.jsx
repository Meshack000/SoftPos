"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import BackButton from "@/components/BackButton";
import ThemeToggle from "@/components/ThemeToggle";
import { DesktopSidebar } from "@/components/Desktop";
import {
  ArrowDownIcon, CameraIcon, ChevronRightIcon, CopyIcon, CrownIcon, FingerprintIcon,
  HelpCircleIcon, HomeIcon, KeyIcon, LogoutIcon, MailIcon, ReceiptIcon, SettingsIcon,
  ShieldIcon, SunIcon, UserIcon, UsersIcon, WalletIcon,
} from "@/components/Icons";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";
import { NETWORKS } from "@/lib/phone";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "success", label: "Successful" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
];

function SettingsGroup({ title, children }) {
  return (
    <section>
      <h2 className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">{title}</h2>
      <div className="mt-2 divide-y divide-line/70 overflow-hidden rounded-2xl border border-line bg-surface">
        {children}
      </div>
    </section>
  );
}

function SettingsRow({ href, onClick, Icon, title, subtitle, danger = false, right }) {
  const content = (
    <>
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
          danger ? "bg-danger/10 text-danger" : "bg-soft text-brand"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${danger ? "text-danger" : ""}`}>
          {title}
        </span>
        {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
      </span>
      {right ?? <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />}
    </>
  );

  const className =
    "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-soft/60";

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    );
  }

  return <div className="flex w-full items-center gap-3 px-4 py-3.5 text-left">{content}</div>;
}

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

export default function ProfilePage() {
  const session = useVendorSession("manager");
  const [active, setActive] = useState("home");
  const [items, setItems] = useState([]);
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [plan, setPlan] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [confirmPhone, setConfirmPhone] = useState("");
  const [network, setNetwork] = useState("mtn");
  const [shopPin, setShopPin] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoError, setLogoError] = useState("");
  const [cardLink, setCardLink] = useState("");
  const [copied, setCopied] = useState(false);
  const logoInput = useRef(null);

  useEffect(() => {
    if (!session.ready) return;
    let activeLoad = true;
    async function load() {
      const res = await session.authFetch("/api/vendor/transactions", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (activeLoad && res.ok) {
        setItems(data.items || []);
        setToday(data.today || { count: 0, total: 0 });
        setPlan(data.plan || "");
      }
    }
    load();
    const interval = setInterval(load, 8000);
    return () => { activeLoad = false; clearInterval(interval); };
  }, [session.ready]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [active]);

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;
  const isPremium = (plan || profile.plan) === "premium";
  const networkLabel = NETWORKS[profile.payoutNetwork]?.label || profile.payoutNetwork || "Mobile money";

  const greeting =
    new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";

  const filteredItems =
    filter === "all" ? items : items.filter((item) => item.status === filter);

  const counts = items.reduce(
    (result, item) => {
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    },
    { success: 0, pending: 0, failed: 0 }
  );

  const navItems = [
    { id: "home", label: "Home", Icon: HomeIcon, onClick: () => setActive("home") },
    { id: "transactions", label: "Transactions", Icon: ReceiptIcon, onClick: () => setActive("transactions") },
    { id: "settings", label: "Settings", Icon: SettingsIcon, onClick: () => setActive("settings") },
  ];

  async function savePayout(event) {
    event.preventDefault();
    setFormError("");
    setSuccess("");
    try {
      const res = await session.authFetch("/api/vendor/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, confirmPhone, network, pin: shopPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setFormError(data.error || "Could not update payout number."); return; }
      await session.refreshProfile();
      setEditing(false);
      setSuccess("Payout number updated");
    } catch {
      setFormError("Could not reach the server. Check your connection.");
    }
  }

  async function uploadLogo(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoError("");
    try {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = objectUrl; });
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const size = Math.min(image.naturalWidth, image.naturalHeight);
      canvas.getContext("2d").drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size, 0, 0, 256, 256);
      const logo = canvas.toDataURL("image/jpeg", 0.8);
      URL.revokeObjectURL(objectUrl);
      const res = await session.authFetch("/api/vendor/logo", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ logo }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setLogoError(data.error || "Could not update logo."); return; }
      session.setProfile({ ...profile, logo: data.logo });
    } catch {
      setLogoError("Could not update your logo.");
    } finally {
      event.target.value = "";
    }
  }

  function openPayout() {
    setActive("settings");
    setEditing(true);
  }

  function openSettings() {
    setEditing(false);
    setActive("settings");
  }

  function generateCardLink() {
    setCardLink(`${window.location.origin}/v/${profile.slug}`);
  }

  async function copyCardLink() {
    await navigator.clipboard.writeText(cardLink).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-page pb-28 xl:ml-[264px] xl:pb-0">
      <DesktopSidebar active={active} items={navItems} showTheme={false} />

      <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8 xl:px-12 xl:pt-10">
        <div className="flex items-center justify-between gap-3">
          <BackButton fallbackHref="/terminal" label="Back" variant="icon" />
          <RoleSwitch />
        </div>

        <header className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => logoInput.current?.click()}
              className="group relative h-16 w-16 shrink-0 rounded-2xl"
              aria-label="Change shop logo"
            >
              {profile.logo ? (
                <img src={profile.logo} alt="" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand text-2xl font-bold text-on-brand">
                  {profile.name?.charAt(0).toUpperCase() || "V"}
                </span>
              )}
              <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border border-line bg-surface text-brand shadow-sm transition group-hover:border-brand/40">
                <CameraIcon className="h-3.5 w-3.5" />
              </span>
            </button>
            <input ref={logoInput} type="file" accept="image/*" onChange={uploadLogo} className="hidden" />

            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                {greeting}
              </p>
              <h1 className="truncate text-2xl font-bold tracking-tight xl:text-3xl">
                {profile.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                {profile.username && <span className="truncate">@{profile.username}</span>}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isPremium ? "bg-gold/10 text-gold" : "bg-soft text-muted"
                  }`}
                >
                  {isPremium && <CrownIcon className="h-3 w-3" />}
                  {isPremium ? "Premium" : "Free plan"}
                </span>
              </div>
            </div>
          </div>
        </header>

        {logoError && <p className="mt-4 text-sm text-danger">{logoError}</p>}

        {active === "home" && (
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)] xl:items-start">
            <div className="xl:col-start-1 xl:row-start-1">
              <SalesCard today={today} items={items} />
            </div>

            <section className="rounded-3xl border border-line bg-surface p-5 xl:col-start-2 xl:row-start-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Quick actions</h2>
                <span className="text-xs font-semibold text-muted">Shortcuts</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <QuickAction label="Staff page" hint="Manage access" Icon={UsersIcon} href="/staff" />
                <QuickAction label="History" hint="All payments" Icon={ReceiptIcon} onClick={() => setActive("transactions")} />
                <QuickAction label="Payout" hint="Edit number" Icon={WalletIcon} onClick={openPayout} />
                <QuickAction label="Plans" hint={isPremium ? "Manage plan" : "Upgrade"} Icon={CrownIcon} href="/premium" />
              </div>
            </section>

            <section className="xl:col-start-1 xl:row-start-2">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Recent activity</h2>
                <button
                  type="button"
                  onClick={() => setActive("transactions")}
                  className="text-sm font-semibold text-brand hover:underline"
                >
                  See all
                </button>
              </div>
              <TransactionList items={items.slice(0, 6)} />
            </section>

            <section className="rounded-3xl border border-line bg-surface p-5 xl:col-start-2 xl:row-start-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                    Payout number
                  </p>
                  <p className="mt-2 truncate text-xl font-bold tracking-tight">
                    {profile.payoutMasked || "Not set"}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-soft px-2.5 py-1 text-xs font-semibold text-brand">
                    {networkLabel}
                  </span>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft text-brand">
                  <WalletIcon className="h-5 w-5" />
                </span>
              </div>
              <button
                type="button"
                onClick={openPayout}
                className="mt-4 flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-sm font-semibold transition hover:bg-soft"
              >
                Edit payout details
                <ChevronRightIcon className="h-4 w-4 text-muted" />
              </button>
            </section>

            <section className="rounded-3xl border border-line bg-surface p-5 xl:col-start-2 xl:row-start-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/10 text-gold">
                  <CrownIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    Vendor Pay {isPremium ? "Premium" : "Free"}
                  </p>
                  <p className="text-xs text-muted">
                    {isPremium ? "All tools are unlocked." : "Unlock more tools for your shop."}
                  </p>
                </div>
              </div>
              <Link
                href="/premium"
                className="mt-4 flex h-11 w-full items-center justify-center rounded-xl border border-line text-sm font-semibold transition hover:bg-soft"
              >
                {isPremium ? "Manage plan" : "See plans"}
              </Link>
            </section>
          </div>
        )}

        {active === "transactions" && (
          <div className="mx-auto mt-8 w-full max-w-4xl">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
                <p className="mt-1 text-sm text-muted">
                  Every payment taken with your card, in one place.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
                <ArrowDownIcon className="h-3.5 w-3.5 text-brand" />
                {counts.success} successful
              </div>
            </div>

            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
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
                    <span className="ml-1.5 text-xs opacity-70">{counts[option.id] || 0}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-5">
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
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
              <p className="mt-1 text-sm text-muted">
                Manage your shop, security and preferences.
              </p>
            </div>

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

              <SettingsGroup title="Shop">
                <SettingsRow
                  Icon={WalletIcon}
                  title="Payout number"
                  subtitle={profile.payoutMasked ? `${profile.payoutMasked} · ${networkLabel}` : "Add where you get paid"}
                  onClick={() => setEditing(true)}
                />
                <SettingsRow
                  Icon={CameraIcon}
                  title="Shop logo"
                  subtitle={profile.logo ? "Tap to replace your logo" : "Add a logo to your profile"}
                  onClick={() => logoInput.current?.click()}
                />
                <SettingsRow
                  Icon={UserIcon}
                  title="Shop name and username"
                  subtitle="How your shop appears and how staff sign in"
                  href="/profile/identity"
                />
              </SettingsGroup>

              {editing && (
                <section className="rounded-2xl border border-line bg-surface">
                  <div className="flex items-center justify-between gap-3 px-4 pt-4">
                    <h2 className="text-sm font-bold">Payout details</h2>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="text-sm font-semibold text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                  <form onSubmit={savePayout} className="grid gap-3 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5 text-sm font-semibold">
                        New MoMo number
                        <input
                          inputMode="tel"
                          className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm font-normal"
                          placeholder="024 000 0000"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                        />
                      </label>
                      <label className="flex flex-col gap-1.5 text-sm font-semibold">
                        Type it again
                        <input
                          inputMode="tel"
                          className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm font-normal"
                          placeholder="024 000 0000"
                          value={confirmPhone}
                          onChange={(event) => setConfirmPhone(event.target.value)}
                        />
                      </label>
                    </div>
                    <label className="flex flex-col gap-1.5 text-sm font-semibold">
                      Network
                      <select
                        className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm font-normal"
                        value={network}
                        onChange={(event) => setNetwork(event.target.value)}
                      >
                        {Object.entries(NETWORKS).map(([key, item]) => (
                          <option key={key} value={key}>{item.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm font-semibold">
                      Manager PIN
                      <PasswordInput
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="4-digit PIN"
                        value={shopPin}
                        onChange={(event) => setShopPin(event.target.value)}
                      />
                    </label>
                    {formError && <p className="text-sm text-danger">{formError}</p>}
                    {success && <p className="text-sm text-brand">{success}</p>}
                    <button type="submit" className="h-11 rounded-xl bg-brand font-bold text-on-brand">
                      Save payout details
                    </button>
                  </form>
                </section>
              )}

              <SettingsGroup title="Card">
                <div className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                      <ReceiptIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Payment card link</p>
                      <p className="text-xs text-muted">
                        Share this link with customers — it never changes.
                      </p>
                    </div>
                  </div>

                  {!cardLink ? (
                    <button
                      type="button"
                      onClick={generateCardLink}
                      className="mt-3 h-11 w-full rounded-xl bg-brand font-bold text-on-brand"
                    >
                      Generate card link
                    </button>
                  ) : (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-page p-2 pl-3.5">
                      <p className="min-w-0 flex-1 break-all text-sm">{cardLink}</p>
                      <button
                        type="button"
                        onClick={copyCardLink}
                        aria-label="Copy card link"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-brand transition hover:bg-soft"
                      >
                        <CopyIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  {copied && <p className="mt-2 text-xs font-semibold text-brand">Link copied</p>}
                </div>
              </SettingsGroup>

              <SettingsGroup title="Team">
                <SettingsRow
                  Icon={UsersIcon}
                  title="Staff page"
                  subtitle="See what your staff can access"
                  href="/staff"
                />
              </SettingsGroup>

              <SettingsGroup title="Security">
                <SettingsRow Icon={ShieldIcon} title="Change password" subtitle="Staff sign in with this password" href="/profile/pin" />
                <SettingsRow Icon={KeyIcon} title="Change manager PIN" subtitle="Only you should know it" href="/profile/manager-code" />
                <SettingsRow Icon={MailIcon} title="Recovery contact" subtitle="Used to confirm it is you" href="/profile/recovery" />
                <SettingsRow Icon={FingerprintIcon} title="Fingerprint and Face ID" subtitle="Sign in faster on this phone" href="/biometrics" />
              </SettingsGroup>

              <SettingsGroup title="Support">
                <SettingsRow Icon={HelpCircleIcon} title="Help centre" subtitle="Answers to common questions" href="/help" />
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
          {[
            ["home", "Home", HomeIcon],
            ["transactions", "Transactions", ReceiptIcon],
            ["settings", "Settings", SettingsIcon],
          ].map(([id, label, Icon]) => {
            const selected = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { setEditing(false); setActive(id); }}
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
