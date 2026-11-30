"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { DesktopSidebar } from "@/components/Desktop";
import {
  ArrowDownIcon,
  CameraIcon,
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  CopyIcon,
  CrownIcon,
  EditIcon,
  HelpCircleIcon,
  HomeIcon,
  LinkIcon,
  LogoutIcon,
  MailIcon,
  ReceiptIcon,
  ShieldIcon,
  SettingsIcon,
  WalletIcon,
} from "@/components/Icons";
import { NETWORKS } from "@/lib/phone";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";
const SESSION_MS = 2 * 60 * 60 * 1000;
const inputClass = "mt-1 w-full rounded-2xl border border-line bg-white px-4 py-3";
const tileClass =
  "flex min-w-0 flex-col items-center gap-2 text-center xl:gap-3 xl:rounded-2xl xl:border xl:border-line xl:bg-white xl:p-4 xl:shadow-sm xl:transition xl:hover:border-brand/30";

function clearVendorStorage() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(LAST_ACTIVE_KEY);
  sessionStorage.removeItem(STORE_KEY);
}

function transactionDate(transaction) {
  const date = new Date(transaction.createdAt);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString();
}

function TransactionList({ transactions }) {
  if (!transactions.length) {
    return (
      <div className="rounded-2xl border border-line p-5 text-sm text-muted xl:p-7">
        No transactions yet. Payments will show here.
      </div>
    );
  }

  const groups = [...transactions]
    .sort((a, b) => b.createdAt - a.createdAt)
    .reduce((result, transaction) => {
      const date = transactionDate(transaction);
      if (!result[date]) result[date] = [];
      result[date].push(transaction);
      return result;
    }, {});

  return (
    <div className="flex flex-col gap-4">
      {Object.entries(groups).map(([date, items]) => (
        <section key={date}>
          <h2 className="mb-2 text-sm text-muted xl:text-base">{date}</h2>
          <div className="flex flex-col gap-2">
            {items.map((transaction) => {
              const amount = Number(transaction.amount || 0).toFixed(2);
              const status = transaction.status;
              const title =
                status === "success"
                  ? "Payment received"
                  : status === "pending"
                    ? "Awaiting approval"
                    : "Payment failed";
              const statusLabel =
                status === "success"
                  ? "Successful"
                  : status === "pending"
                    ? "Awaiting approval"
                    : "Failed";
              const statusClass =
                status === "success"
                  ? "text-brand"
                  : status === "pending"
                    ? "text-gold"
                    : "text-danger";
              const statusTime =
                status === "success" ? transaction.paidAt : transaction.createdAt;
              const time = statusTime
                ? new Date(statusTime).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : "-";
              const network = NETWORKS[transaction.network]?.label || transaction.network;
              return (
                <div
                  key={transaction.id}
                  className="flex items-center gap-3 rounded-2xl border border-line p-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                    <ArrowDownIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{title}</p>
                    <p className="text-sm text-muted">
                      GHS {amount} - {network} - {transaction.maskedPhone}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-bold ${statusClass}`}>{statusLabel}</p>
                    <p className="text-xs text-muted">{time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function PinForm({ token, onSaved, onUnauthorized, blocking = false }) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/vendor/pin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-vendor-token": token,
        },
        body: JSON.stringify({ currentPin, newPin, confirmPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not update your PIN.");
        return;
      }
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      onSaved();
      if (!blocking) setSuccess("PIN updated");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
      {[
        ["Current PIN", currentPin, setCurrentPin, "current-password"],
        ["New PIN", newPin, setNewPin, "new-password"],
        ["Confirm new PIN", confirmPin, setConfirmPin, "new-password"],
      ].map(([label, value, setValue, autoComplete]) => (
        <label key={label} className="block">
          <span className="font-bold">{label}</span>
          <PasswordInput
            inputMode="numeric"
            minLength={6}
            maxLength={6}
            autoComplete={autoComplete}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
      ))}
      {error && <p className="text-sm text-danger">{error}</p>}
      {success && <p className="text-sm font-bold text-brand">{success}</p>}
      <button
        type="submit"
        disabled={saving}
        className="h-14 w-full rounded-ui bg-brand px-4 font-bold text-white disabled:opacity-50"
      >
        {saving ? "Saving..." : blocking ? "Save PIN" : "Change PIN"}
      </button>
    </form>
  );
}

export default function Profile() {
  const router = useRouter();
  const copyTimer = useRef(null);
  const vendorToken = useRef("");
  const signingOut = useRef(false);
  const logoInput = useRef(null);
  const payoutSection = useRef(null);
  const cardLinkSection = useRef(null);
  const pendingSettingsTarget = useRef(null);

  const [vendor, setVendor] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [logoError, setLogoError] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [activeView, setActiveView] = useState("home");
  const [transactions, setTransactions] = useState([]);
  const [today, setToday] = useState({ count: 0, total: 0 });
  const [transactionPlan, setTransactionPlan] = useState("");
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [confirmPhone, setConfirmPhone] = useState("");
  const [network, setNetwork] = useState("mtn");
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [cardLink, setCardLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const lastPayment = transactions.find((item) => item.status === "success");
  const lastPaymentTime =
    lastPayment?.paidAt != null
      ? new Date(lastPayment.paidAt).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })
      : "-";

  useEffect(() => {
    return () => clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    if (activeView !== "settings" || !pendingSettingsTarget.current) return;
    const target = pendingSettingsTarget.current;
    pendingSettingsTarget.current = null;
    requestAnimationFrame(() =>
      target.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }, [activeView]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      let saved;
      try {
        const raw = localStorage.getItem(STORE_KEY);
        saved = raw ? JSON.parse(raw) : null;
      } catch {
        saved = null;
      }

      if (typeof saved?.token !== "string" || !saved.token.trim()) {
        router.replace("/terminal");
        return;
      }

      sessionStorage.removeItem(STORE_KEY);
      const storedVendor = {
        slug: saved.slug,
        name: saved.name,
        plan: saved.plan,
        token: saved.token,
        mustChangePin: saved.mustChangePin === true,
      };
      vendorToken.current = storedVendor.token;
      localStorage.setItem(STORE_KEY, JSON.stringify(storedVendor));
      setVendor(storedVendor);
      try {
        const res = await fetch("/api/vendor/profile", {
          headers: {
            "x-vendor-token": storedVendor.token,
          },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          if (active) setPageError(data.error || "Could not load your profile.");
          return;
        }
        if (active) setProfile(data.profile);
        const updatedVendor = {
          ...storedVendor,
          mustChangePin: data.profile.mustChangePin === true,
        };
        localStorage.setItem(STORE_KEY, JSON.stringify(updatedVendor));
        if (active) setVendor(updatedVendor);
      } catch {
        if (active) setPageError("Could not reach the server. Check your connection.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    const token = vendor?.token;
    if (!token) return;
    let active = true;

    async function loadTransactions() {
      try {
        const res = await fetch("/api/vendor/transactions", {
          headers: { "x-vendor-token": token },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          throw new Error(data.error || "Could not load your transactions.");
        }
        if (active) {
          setTransactions(data.items || []);
          setToday(data.today || { count: 0, total: 0 });
          setTransactionPlan(data.plan || "");
        }
      } catch (error) {
        if (active) console.error("Could not load your transactions.", error);
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") loadTransactions();
    }

    loadTransactions();
    const interval = setInterval(loadTransactions, 8000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [vendor?.token, router]);

  function authHeaders() {
    return {
      "Content-Type": "application/json",
      "x-vendor-token": vendor.token,
    };
  }

  function handleUnauthorized() {
    signingOut.current = true;
    clearVendorStorage();
    vendorToken.current = "";
    router.replace("/terminal");
  }

  async function signOut(timedOut = false) {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      if (vendorToken.current) {
        const res = await fetch("/api/vendor/logout", {
          method: "POST",
          headers: { "x-vendor-token": vendorToken.current },
        });
        if (!res.ok) console.error("Could not end the vendor session.");
      }
    } catch (error) {
      console.error("Could not end the vendor session.", error);
    } finally {
      clearVendorStorage();
      vendorToken.current = "";
      router.replace(timedOut ? "/terminal?reason=timeout" : "/terminal");
    }
  }

  useEffect(() => {
    let lastActivityWrite = 0;
    try {
      lastActivityWrite = Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0;
    } catch (error) {
      console.error("Could not read vendor activity.", error);
    }

    function checkIdle() {
      if (!vendorToken.current || signingOut.current) return;
      let lastActive;
      try {
        lastActive = Number(localStorage.getItem(LAST_ACTIVE_KEY));
      } catch (error) {
        console.error("Could not read vendor activity.", error);
        return;
      }
      if (Number.isFinite(lastActive) && Date.now() - lastActive > SESSION_MS) {
        signOut(true);
      }
    }

    function markActivity() {
      if (!vendorToken.current || signingOut.current) return;
      const now = Date.now();
      if (now - lastActivityWrite < 30000) return;
      try {
        localStorage.setItem(LAST_ACTIVE_KEY, String(now));
        lastActivityWrite = now;
      } catch (error) {
        console.error("Could not update vendor activity.", error);
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") checkIdle();
    }

    checkIdle();
    const interval = setInterval(checkIdle, 60000);
    window.addEventListener("pointerdown", markActivity);
    window.addEventListener("keydown", markActivity);
    window.addEventListener("scroll", markActivity);
    window.addEventListener("touchstart", markActivity, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerdown", markActivity);
      window.removeEventListener("keydown", markActivity);
      window.removeEventListener("scroll", markActivity);
      window.removeEventListener("touchstart", markActivity);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router]);

  function startEditing() {
    setPhone("");
    setConfirmPhone("");
    setNetwork(profile.payoutNetwork);
    setPin("");
    setFormError("");
    setSuccess("");
    setEditing(true);
  }

  function openSettings(target) {
    if (activeView === "settings") {
      if (target) {
        requestAnimationFrame(() =>
          target.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        );
      }
    } else {
      pendingSettingsTarget.current = target;
    }
    setActiveView("settings");
  }

  function openPayoutEditor() {
    startEditing();
    openSettings(payoutSection);
  }

  async function savePayout(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setSuccess("");
    try {
      const res = await fetch("/api/vendor/profile", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ phone, confirmPhone, network, pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) {
        setFormError(data.error || "Could not update your payout number.");
        return;
      }
      setProfile(data.profile);
      setEditing(false);
      setSuccess("Payout number updated");
    } catch {
      setFormError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  function generateLink() {
    setCardLink(`${window.location.origin}/v/${vendor.slug}`);
    setCopyError("");
  }

  async function copyCardLink() {
    const link = cardLink || `${window.location.origin}/v/${vendor.slug}`;
    setCardLink(link);
    try {
      await navigator.clipboard.writeText(link);
      setCopyError("");
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Could not copy the link.");
    }
  }

  async function uploadLogo(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setLogoError("");
    setUploadingLogo(true);
    let objectUrl;
    try {
      objectUrl = URL.createObjectURL(file);
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("Could not read this image."));
        image.src = objectUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process this image.");

      const size = Math.min(image.naturalWidth, image.naturalHeight);
      const sx = (image.naturalWidth - size) / 2;
      const sy = (image.naturalHeight - size) / 2;
      context.drawImage(image, sx, sy, size, size, 0, 0, 256, 256);
      const logo = canvas.toDataURL("image/jpeg", 0.8);

      const res = await fetch("/api/vendor/logo", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ logo }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not update your logo.");
      }
      setProfile((current) => ({ ...current, logo: data.logo }));
    } catch (error) {
      setLogoError(error.message || "Could not update your logo.");
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      event.target.value = "";
      setUploadingLogo(false);
    }
  }

  function openLogoPicker() {
    logoInput.current?.click();
  }

  const networkLabel =
    NETWORKS[profile?.payoutNetwork]?.label || profile?.payoutNetwork || "";

  if (vendor?.mustChangePin || profile?.mustChangePin) {
    return (
      <main className="min-h-screen bg-white xl:bg-transparent">
        <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
          <DesktopSidebar items={[]} />
          <section className="rounded-2xl border border-line bg-white p-5 xl:mx-auto xl:w-full xl:max-w-2xl xl:p-8">
            <p className="hidden text-xs font-bold uppercase tracking-[0.2em] text-brand xl:block">
              One last step
            </p>
            <h1 className="text-2xl font-bold xl:mt-3 xl:text-4xl">Set your own PIN</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Staff gave you a temporary PIN. Choose a 6-digit PIN that only you know.
            </p>
            <PinForm
              token={vendor.token}
              blocking
              onUnauthorized={handleUnauthorized}
              onSaved={() => {
                const updatedVendor = { ...vendor, mustChangePin: false };
                localStorage.setItem(STORE_KEY, JSON.stringify(updatedVendor));
                setVendor(updatedVendor);
                setProfile((current) =>
                  current ? { ...current, mustChangePin: false } : current
                );
              }}
            />
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white xl:bg-transparent">
      <div className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-5 pb-28 pt-5 xl:ml-[264px] xl:max-w-none xl:px-12 xl:pb-12 xl:pt-10">
        <DesktopSidebar
          active={activeView}
          items={[
            {
              id: "home",
              label: "Home",
              Icon: HomeIcon,
              onClick: () => setActiveView("home"),
            },
            {
              id: "transactions",
              label: "Transactions",
              Icon: ReceiptIcon,
              onClick: () => setActiveView("transactions"),
            },
            {
              id: "settings",
              label: "Settings",
              Icon: SettingsIcon,
              onClick: () => setActiveView("settings"),
            },
            { id: "premium", label: "Plans", href: "/premium", Icon: CrownIcon },
            { id: "help", label: "Help", href: "/help", Icon: HelpCircleIcon },
          ]}
        />
        {profile && (
          <>
            <header className="flex items-center gap-3 xl:gap-5">
              <button
                type="button"
                onClick={openLogoPicker}
                disabled={uploadingLogo}
                aria-label="Change shop logo"
                className="relative h-14 w-14 shrink-0 rounded-full xl:h-16 xl:w-16"
              >
                {profile.logo ? (
                  <img
                    src={profile.logo}
                    alt={`${profile.name} logo`}
                    className="h-14 w-14 rounded-full object-cover xl:h-16 xl:w-16"
                  />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-xl font-bold text-white xl:h-16 xl:w-16 xl:text-2xl">
                    {profile.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 grid h-[22px] w-[22px] place-items-center rounded-full border border-line bg-white text-brand xl:h-7 xl:w-7">
                  <CameraIcon className="h-3 w-3 xl:h-4 xl:w-4" />
                </span>
              </button>
              <input
                ref={logoInput}
                type="file"
                accept="image/*"
                onChange={uploadLogo}
                className="hidden"
              />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold xl:text-3xl">
                  {profile.name}
                </h1>
                <span
                  className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    profile.plan === "premium"
                      ? "border-brand text-brand"
                      : "border-line text-muted"
                  }`}
                >
                  {profile.plan === "premium" ? "Premium" : "Free"}
                </span>
              </div>
            </header>

            {logoError && (
              <p className="rounded-2xl border border-danger px-4 py-3 text-sm text-danger">
                {logoError}
              </p>
            )}

            {activeView === "home" && (
              <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] xl:items-start">
                <section className="rounded-2xl bg-brand p-5 text-white xl:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-white/80">Payout number</p>
                      <p className="mt-2 text-2xl font-bold xl:text-4xl">
                        {profile.payoutMasked}
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-white/20 px-2 py-0.5 text-xs">
                        {networkLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={openPayoutEditor}
                      className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand"
                    >
                      Change
                    </button>
                  </div>
                  {!profile.paystackConnected && (
                    <p className="mt-4 text-sm text-white/80">
                      Payments not connected yet
                    </p>
                  )}
                </section>

                <section className="rounded-2xl border border-line bg-white p-5 xl:p-8">
                  <p className="text-sm text-muted">Today&apos;s sales</p>
                  <p className="mt-1 text-3xl font-bold xl:text-5xl">
                    GHS {Number(today.total || 0).toFixed(2)}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
                    <div>
                      <p className="text-sm text-muted">Payments received</p>
                      <p className="mt-1 font-bold">{today.count}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted">Last payment</p>
                      <p className="mt-1 font-bold">{lastPaymentTime}</p>
                    </div>
                  </div>
                </section>

                <section className="xl:col-span-2">
                  <h2 className="mb-4 text-lg font-bold xl:text-2xl">
                    Quick actions
                  </h2>
                  <div className="grid grid-cols-4 gap-x-2 gap-y-5 xl:grid-cols-8 xl:gap-4">
                    <button
                      type="button"
                      onClick={() => openSettings(cardLinkSection)}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <LinkIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Card link</span>
                    </button>
                    <button
                      type="button"
                      onClick={openPayoutEditor}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <WalletIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Payout</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView("transactions")}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <ReceiptIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">History</span>
                    </button>
                    <Link href="/premium" className={tileClass}>
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <CrownIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Premium</span>
                    </Link>
                    <button
                      type="button"
                      onClick={copyCardLink}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        {copied ? (
                          <CheckIcon className="h-6 w-6" />
                        ) : (
                          <CopyIcon className="h-6 w-6" />
                        )}
                      </span>
                      <span className="text-xs xl:text-sm">{copied ? "Copied" : "Copy link"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={openLogoPicker}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <CameraIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Logo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView("settings")}
                      className={tileClass}
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <SettingsIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Settings</span>
                    </button>
                    <button type="button" onClick={signOut} className={tileClass}>
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand xl:h-14 xl:w-14">
                        <LogoutIcon className="h-6 w-6" />
                      </span>
                      <span className="text-xs xl:text-sm">Sign out</span>
                    </button>
                  </div>
                  {copyError && <p className="mt-3 text-sm text-danger">{copyError}</p>}
                </section>

                <section className="xl:col-span-2">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-lg font-bold xl:text-2xl">
                      <ClockIcon className="h-5 w-5 text-brand" />
                      Recent transactions
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveView("transactions")}
                      className="rounded-full bg-soft px-3 py-1 text-sm font-bold text-brand"
                    >
                      See all
                    </button>
                  </div>
                  <TransactionList transactions={transactions} />
                  {transactionPlan === "free" && (
                    <p className="mt-3 text-sm text-muted">
                      Free plan shows your last 10 transactions.{" "}
                      <Link href="/premium" className="font-bold text-brand">
                        See Premium
                      </Link>
                    </p>
                  )}
                </section>
              </div>
            )}

            {activeView === "transactions" && (
              <section className="xl:rounded-2xl xl:border xl:border-line xl:bg-white xl:p-8">
                <h2 className="mb-4 text-xl font-bold xl:text-3xl">
                  Transactions
                </h2>
                <TransactionList transactions={transactions} />
                {transactionPlan === "free" && (
                  <p className="mt-3 text-sm text-muted">
                    Free plan shows your last 10 transactions.{" "}
                    <Link href="/premium" className="font-bold text-brand">
                      See Premium
                    </Link>
                  </p>
                )}
              </section>
            )}

            {activeView === "settings" && (
              <div className="flex flex-col gap-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-6">
                <section
                  ref={payoutSection}
                  className="scroll-mt-4 rounded-2xl border border-line p-5 xl:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">Payout number</h2>
                      <p className="mt-2 font-bold">{profile.payoutMasked}</p>
                      <p className="mt-1 text-sm text-muted">{networkLabel}</p>
                    </div>
                    {!editing && (
                      <button
                        type="button"
                        onClick={startEditing}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-2 text-sm font-bold"
                      >
                        <EditIcon className="h-4 w-4" />
                        Edit
                      </button>
                    )}
                  </div>
                  {!profile.paystackConnected && (
                    <p className="mt-3 text-sm text-muted">
                      Payments not connected yet
                    </p>
                  )}
                  {editing && (
                    <form onSubmit={savePayout} className="mt-5 flex flex-col gap-4">
                      <label className="block">
                        <span className="font-bold">New MoMo number</span>
                        <input
                          className={inputClass}
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                        />
                      </label>
                      <label className="block">
                        <span className="font-bold">Type it again</span>
                        <input
                          className={inputClass}
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={confirmPhone}
                          onChange={(event) => setConfirmPhone(event.target.value)}
                        />
                      </label>
                      <label className="block">
                        <span className="font-bold">Network</span>
                        <select
                          className={inputClass}
                          value={network}
                          onChange={(event) => setNetwork(event.target.value)}
                        >
                          {Object.entries(NETWORKS).map(([key, item]) => (
                            <option key={key} value={key}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="font-bold">Your PIN</span>
                        <PasswordInput
                          inputMode="numeric"
                          autoComplete="current-password"
                          value={pin}
                          onChange={(event) => setPin(event.target.value)}
                        />
                      </label>
                      {formError && <p className="text-sm text-danger">{formError}</p>}
                      <div className="flex gap-3">
                        <button
                          type="submit"
                          disabled={saving}
                          className="min-h-12 flex-1 rounded-2xl bg-brand px-4 font-bold text-white disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          disabled={saving}
                          className="min-h-12 rounded-2xl border border-line px-4 font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  {success && (
                    <p className="mt-3 text-sm font-bold text-brand">{success}</p>
                  )}
                </section>

                <section className="rounded-2xl border border-line p-5 xl:p-7">
                  <h2 className="text-lg font-bold xl:text-2xl">Security</h2>
                  <div className="mt-4 flex flex-col gap-3">
                    <Link
                      href="/profile/pin"
                      className="flex items-center gap-3 rounded-2xl border border-line p-4"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                        <ShieldIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">Change PIN</span>
                        <span className="block text-sm text-muted">
                          Update your 6-digit PIN
                        </span>
                      </span>
                      <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />
                    </Link>
                    <Link
                      href="/profile/recovery"
                      className="flex items-center gap-3 rounded-2xl border border-line p-4"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                        <MailIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">Recovery contact</span>
                        <span className="block text-sm text-muted">
                          Used to reset your PIN if you forget it
                        </span>
                      </span>
                      <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />
                    </Link>
                  </div>
                  <p className="mt-4 text-sm text-muted">
                    You are signed out automatically after 2 hours of inactivity.
                  </p>
                </section>

                <section
                  ref={cardLinkSection}
                  className="scroll-mt-4 rounded-2xl border border-line p-5 xl:p-7"
                >
                  <h2 className="text-lg font-bold xl:text-2xl">Card link</h2>
                  {!cardLink ? (
                    <button
                      type="button"
                      onClick={generateLink}
                      className="mt-4 min-h-12 w-full rounded-2xl bg-brand px-4 font-bold text-white"
                    >
                      Generate link
                    </button>
                  ) : (
                    <>
                      <div className="mt-4 flex items-start gap-2 rounded-2xl border border-line p-3">
                        <p className="min-w-0 flex-1 break-all py-1">{cardLink}</p>
                        <button
                          type="button"
                          onClick={copyCardLink}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-2 text-sm font-bold"
                        >
                          {copied ? (
                            <>
                              <CheckIcon className="h-4 w-4 text-brand" />
                              Copied
                            </>
                          ) : (
                            <>
                              <CopyIcon className="h-4 w-4" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      {copyError && <p className="mt-2 text-sm text-danger">{copyError}</p>}
                      <p className="mt-3 text-sm text-muted">
                        This link never changes. If you change your payout number, the
                        same card keeps working.
                      </p>
                    </>
                  )}
                </section>

                <section className="rounded-2xl border border-line p-5 xl:p-7">
                  <h2 className="text-lg font-bold xl:text-2xl">Account</h2>
                  <Link
                    href="/help"
                    className="mt-4 flex items-center gap-3 rounded-2xl border border-line p-4"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                      <HelpCircleIcon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">Help</span>
                      <span className="block text-sm text-muted">
                        Call us or send an email
                      </span>
                    </span>
                    <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line font-bold"
                  >
                    <LogoutIcon className="h-5 w-5" />
                    Sign out
                  </button>
                </section>
              </div>
            )}
          </>
        )}

        {loading && <p className="text-sm text-muted">Loading profile...</p>}
        {pageError && !profile && <p className="text-sm text-danger">{pageError}</p>}
      </div>

      {profile && (
        <nav
          aria-label="Profile sections"
          className="fixed bottom-0 left-0 right-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] xl:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-3 py-2">
            {[
              { id: "home", label: "Home", Icon: HomeIcon },
              { id: "transactions", label: "Transactions", Icon: ReceiptIcon },
              { id: "settings", label: "Settings", Icon: SettingsIcon },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                aria-current={activeView === id ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
                  activeView === id
                    ? "font-bold text-brand"
                    : "text-muted hover:bg-soft"
                }`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${
                    activeView === id ? "bg-brand text-white" : "text-muted"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs xl:text-sm">{label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </main>
  );
}
