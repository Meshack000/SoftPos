"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";
import SalesCard from "@/components/SalesCard";
import TransactionList from "@/components/TransactionList";
import { DesktopSidebar } from "@/components/Desktop";
import {
  CameraIcon, ChevronRightIcon, CopyIcon, CrownIcon, HelpCircleIcon,
  HomeIcon, KeyIcon, LogoutIcon, MailIcon, ReceiptIcon, SettingsIcon,
  ShieldIcon, UsersIcon, WalletIcon, CheckIcon,
} from "@/components/Icons";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";
import { NETWORKS } from "@/lib/phone";

export default function ProfilePage() {
  const session = useVendorSession("manager");
  const [active, setActive] = useState("home");
  const [items, setItems] = useState([]);
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [plan, setPlan] = useState("");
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
  const [setupError, setSetupError] = useState("");
  const [setupBusy, setSetupBusy] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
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

  if (!session.ready || !session.profile) return null;
  const profile = session.profile;

  async function saveSetup(event) {
    event.preventEvent?.();
    event.preventDefault();
    setSetupBusy(true);
    setSetupError("");
    try {
      const res = await session.authFetch("/api/vendor/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newCode, confirmCode, newPin, confirmPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSetupError(data.error || "Could not secure your shop.");
        return;
      }
      await session.refreshProfile();
    } catch {
      setSetupError("Could not reach the server. Check your connection.");
    } finally {
      setSetupBusy(false);
    }
  }

  if (profile.mustSetup) {
    return (
      <main className="min-h-screen px-5 py-8">
        <div className="mb-4 flex justify-end"><RoleSwitch /></div>
        <section className="mx-auto max-w-md rounded-2xl border border-line p-5">
          <h1 className="text-2xl font-bold">Secure your shop</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Choose your own manager code and a new shop PIN. The shop PIN is what your staff use to sign in, so tell them the new one.
          </p>
          <form onSubmit={saveSetup} className="mt-6 flex flex-col gap-4">
            {[
              ["New manager code", newCode, setNewCode],
              ["Confirm manager code", confirmCode, setConfirmCode],
              ["New shop PIN", newPin, setNewPin],
              ["Confirm shop PIN", confirmPin, setConfirmPin],
            ].map(([label, value, setValue]) => (
              <label key={label} className="block">
                <span className="font-bold">{label}</span>
                <PasswordInput inputMode="numeric" maxLength={6} value={value} onChange={(event) => setValue(event.target.value)} />
              </label>
            ))}
            {setupError && <p className="text-sm text-danger">{setupError}</p>}
            <button type="submit" disabled={setupBusy} className="h-14 rounded-ui bg-brand font-bold text-white disabled:bg-line">
              {setupBusy ? "Saving..." : "Save"}
            </button>
          </form>
        </section>
      </main>
    );
  }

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

  const networkLabel = NETWORKS[profile.payoutNetwork]?.label || profile.payoutNetwork;

  return (
    <main className="min-h-screen px-5 pb-24 pt-5 xl:ml-[264px] xl:px-12 xl:pb-12 xl:pt-10">
      <div className="mb-4 flex justify-end"><RoleSwitch /></div>
      <DesktopSidebar active={active} items={[
        { id: "home", label: "Home", Icon: HomeIcon, onClick: () => setActive("home") },
        { id: "transactions", label: "Transactions", Icon: ReceiptIcon, onClick: () => setActive("transactions") },
        { id: "settings", label: "Settings", Icon: SettingsIcon, onClick: () => setActive("settings") },
      ]} />
      <header className="flex items-center gap-3">
        <button type="button" onClick={() => logoInput.current?.click()} className="relative h-14 w-14 rounded-full" aria-label="Change shop logo">
          {profile.logo ? <img src={profile.logo} alt="" className="h-14 w-14 rounded-full object-cover" /> :
            <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-xl font-bold text-white">{profile.name?.charAt(0).toUpperCase()}</span>}
          <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-brand"><CameraIcon className="h-4 w-4" /></span>
        </button>
        <input ref={logoInput} type="file" accept="image/*" onChange={uploadLogo} className="hidden" />
        <div>
          <h1 className="text-lg font-bold">{profile.name}</h1>
          <span className="mt-1 inline-block rounded-full border border-line px-2 py-0.5 text-xs font-bold">{profile.plan === "premium" ? "Premium" : "Free"}</span>
        </div>
      </header>
      {logoError && <p className="mt-4 text-sm text-danger">{logoError}</p>}

      {active === "home" && (
        <div className="mt-6 flex flex-col gap-6">
          <section className="rounded-2xl bg-brand p-5 text-white">
            <p className="text-sm text-white/80">Payout number</p>
            <p className="mt-2 text-2xl font-bold">{profile.payoutMasked}</p>
            <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-xs">{networkLabel}</span>
          </section>
          <SalesCard today={today} items={items} />
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Recent transactions</h2>
              <button type="button" onClick={() => setActive("transactions")} className="rounded-full bg-soft px-3 py-1 text-sm font-bold text-brand">See all</button>
            </div>
            <TransactionList items={items} />
          </section>
          <section>
            <h2 className="mb-3 text-lg font-bold">Quick actions</h2>
            <div className="grid grid-cols-4 gap-3">
              {[
                ["Staff page", "/staff", UsersIcon],
                ["History", null, ReceiptIcon],
                ["Payout", null, WalletIcon],
                ["Premium", "/premium", CrownIcon],
              ].map(([label, href, Icon]) => href ? (
                <Link key={label} href={href} className="flex flex-col items-center gap-2 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand"><Icon className="h-6 w-6" /></span>
                  <span className="text-xs">{label}</span>
                </Link>
              ) : (
                <button key={label} type="button" onClick={label === "Payout" ? openPayout : () => setActive("transactions")} className="flex flex-col items-center gap-2 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand"><Icon className="h-6 w-6" /></span>
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {active === "transactions" && (
        <section className="mt-6">
          <h2 className="mb-4 text-xl font-bold">Transactions</h2>
          <TransactionList items={items} />
        </section>
      )}

      {active === "settings" && (
        <div className="mt-6 flex flex-col gap-4">
          <section className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-bold">Shop</h2>
            <p className="mt-3 text-sm text-muted">Payout number</p>
            <p className="font-bold">{profile.payoutMasked}</p>
            {editing ? (
              <form onSubmit={savePayout} className="mt-4 flex flex-col gap-3">
                <input className="rounded-2xl border border-line px-4 py-3" placeholder="New MoMo number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <input className="rounded-2xl border border-line px-4 py-3" placeholder="Type it again" value={confirmPhone} onChange={(e) => setConfirmPhone(e.target.value)} />
                <select className="rounded-2xl border border-line px-4 py-3" value={network} onChange={(e) => setNetwork(e.target.value)}>
                  {Object.entries(NETWORKS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
                </select>
                <PasswordInput inputMode="numeric" maxLength={6} placeholder="Shop PIN" value={shopPin} onChange={(e) => setShopPin(e.target.value)} />
                {formError && <p className="text-sm text-danger">{formError}</p>}
                <button type="submit" className="h-12 rounded-ui bg-brand font-bold text-white">Save</button>
              </form>
            ) : <button type="button" onClick={() => setEditing(true)} className="mt-3 text-sm font-bold text-brand">Edit payout number</button>}
            {success && <p className="mt-3 text-sm text-brand">{success}</p>}
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-sm text-muted">Logo</p>
              <button type="button" onClick={() => logoInput.current?.click()} className="mt-2 font-bold text-brand">Change logo</button>
            </div>
          </section>

          <section className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-bold">Card</h2>
            {!cardLink ? (
              <button type="button" onClick={() => setCardLink(`${window.location.origin}/v/${profile.slug}`)} className="mt-4 h-12 w-full rounded-ui bg-brand font-bold text-white">Generate link</button>
            ) : (
              <>
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-line p-3">
                  <p className="min-w-0 flex-1 break-all">{cardLink}</p>
                  <button type="button" onClick={async () => { await navigator.clipboard.writeText(cardLink).catch(() => {}); setCopied(true); }} className="shrink-0 text-brand"><CopyIcon className="h-5 w-5" /></button>
                </div>
                {copied && <p className="mt-2 text-sm text-brand">Copied</p>}
                <p className="mt-3 text-sm text-muted">This link never changes. If you change your payout number, the same card keeps working.</p>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-bold">Staff</h2>
            <Link href="/staff" className="mt-3 flex items-center gap-3 rounded-2xl border border-line p-4">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand"><UsersIcon className="h-5 w-5" /></span>
              <span className="flex-1 font-bold">View staff page</span><ChevronRightIcon className="h-5 w-5" />
            </Link>
          </section>

          <section className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-bold">Security</h2>
            {[
              ["/profile/pin", ShieldIcon, "Change shop PIN", "Staff sign in with this PIN"],
              ["/profile/manager-code", KeyIcon, "Change manager code", "Only you should know it"],
              ["/profile/recovery", MailIcon, "Recovery contact", "Used to confirm it is you"],
            ].map(([href, Icon, title, subtitle]) => (
              <Link key={href} href={href} className="mt-3 flex items-center gap-3 rounded-2xl border border-line p-4">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="block text-sm text-muted">{subtitle}</span></span>
                <ChevronRightIcon className="h-5 w-5" />
              </Link>
            ))}
            <p className="mt-4 text-sm text-muted">You are signed out automatically after 2 hours of inactivity.</p>
            <Link href="/help" className="mt-3 flex items-center gap-3 rounded-2xl border border-line p-4">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand"><HelpCircleIcon className="h-5 w-5" /></span>
              <span className="flex-1 font-bold">Help</span><ChevronRightIcon className="h-5 w-5" />
            </Link>
          </section>

          <section className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-bold">Account</h2>
            <button type="button" onClick={session.signOut} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line font-bold">
              <LogoutIcon className="h-5 w-5" /> Sign out
            </button>
          </section>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 grid grid-cols-3 border-t border-line bg-white p-2 xl:hidden">
        {[["home", "Home", HomeIcon], ["transactions", "Transactions", ReceiptIcon], ["settings", "Settings", SettingsIcon]].map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => setActive(id)} className={`flex min-h-14 flex-col items-center justify-center rounded-2xl ${active === id ? "font-bold text-brand" : "text-muted"}`}>
            <Icon className="h-5 w-5" /><span className="text-xs">{label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
