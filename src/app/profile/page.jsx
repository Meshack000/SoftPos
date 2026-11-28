"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  EditIcon,
  LinkIcon,
  LogoutIcon,
  NfcIcon,
  PhoneIcon,
} from "@/components/Icons";
import { NETWORKS } from "@/lib/phone";

const STORE_KEY = "softpos_vendor";
const inputClass = "mt-1 w-full rounded-ui border border-line bg-white px-4 py-3";
const actionClass =
  "flex min-h-24 flex-col items-center justify-center gap-2 rounded-ui border border-line bg-white p-3 text-center text-sm font-bold hover:bg-soft";

export default function Profile() {
  const router = useRouter();
  const copyTimer = useRef(null);
  const cardLinkRef = useRef(null);
  const transactionsRef = useRef(null);
  const [vendor, setVendor] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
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

  useEffect(() => {
    return () => clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      let saved;
      try {
        const raw = sessionStorage.getItem(STORE_KEY);
        saved = raw ? JSON.parse(raw) : null;
      } catch {
        saved = null;
      }

      if (!saved?.slug || !saved?.pin || !saved?.name) {
        router.replace("/terminal");
        return;
      }

      setVendor(saved);
      try {
        const res = await fetch("/api/vendor/profile", {
          headers: {
            "x-vendor-slug": saved.slug,
            "x-vendor-pin": saved.pin,
          },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          sessionStorage.removeItem(STORE_KEY);
          router.replace("/terminal");
          return;
        }
        if (!res.ok) {
          if (active) setPageError(data.error || "Could not load your profile.");
          return;
        }
        if (active) setProfile(data.profile);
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

  function authHeaders() {
    return {
      "Content-Type": "application/json",
      "x-vendor-slug": vendor.slug,
      "x-vendor-pin": vendor.pin,
    };
  }

  function signOut() {
    sessionStorage.removeItem(STORE_KEY);
    router.push("/terminal");
  }

  function startEditing() {
    setPhone("");
    setConfirmPhone("");
    setNetwork(profile.payoutNetwork);
    setPin("");
    setFormError("");
    setSuccess("");
    setEditing(true);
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
        sessionStorage.removeItem(STORE_KEY);
        router.replace("/terminal");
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

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(cardLink);
      setCopyError("");
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Could not copy the link.");
    }
  }

  function scrollTo(ref) {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="min-h-screen bg-soft">
      <div className="mx-auto flex min-h-screen max-w-md flex-col gap-5 px-4 pb-8 pt-5">
        {profile && (
          <>
            <header className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-ui bg-brand text-lg font-bold text-white">
                  S
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-bold">{profile.name}</h1>
                  <p className="text-sm text-muted">Vendor profile</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-ui border px-2.5 py-1 text-xs font-bold ${
                    profile.plan === "premium"
                      ? "border-brand bg-white text-brand"
                      : "border-line bg-white text-muted"
                  }`}
                >
                  {profile.plan === "premium" ? "Premium" : "Free"}
                </span>
                <button
                  type="button"
                  onClick={signOut}
                  aria-label="Sign out"
                  className="grid h-10 w-10 place-items-center rounded-ui border border-line bg-white text-muted hover:bg-soft"
                >
                  <LogoutIcon className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div className="flex items-center justify-between gap-3 rounded-ui bg-[#eaf2b8] px-4 py-3">
              <div>
                <p className="text-sm font-bold text-[#344a16]">
                  Your vendor page is ready
                </p>
                <p className="mt-0.5 text-xs text-[#526238]">
                  Share your card link to start receiving payments.
                </p>
              </div>
              <LinkIcon className="h-5 w-5 shrink-0 text-brand" />
            </div>

            <section className="rounded-ui bg-[#07524f] p-5 text-white">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                    Payout number
                  </p>
                  <p className="mt-3 text-2xl font-bold tracking-wide">
                    {profile.payoutMasked}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-sm text-white/80">
                    <PhoneIcon className="h-4 w-4" />
                    {NETWORKS[profile.payoutNetwork]?.label || profile.payoutNetwork}
                  </div>
                </div>
                {!editing && (
                  <button
                    type="button"
                    onClick={startEditing}
                    className="inline-flex items-center gap-1 rounded-ui border border-white/40 px-3 py-2 text-sm font-bold hover:bg-white/10"
                  >
                    <EditIcon className="h-4 w-4" />
                    Edit
                  </button>
                )}
              </div>
              <div className="mt-5 border-t border-white/20 pt-3">
                {profile.paystackConnected ? (
                  <p className="flex items-center gap-2 text-sm text-white/80">
                    <span className="h-2 w-2 rounded-full bg-[#d7ed70]" />
                    Payments connected
                  </p>
                ) : (
                  <p className="text-sm text-white/70">
                    Payments are not connected yet.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-ui border border-line bg-white p-4">
              <h2 className="text-sm font-bold">Account overview</h2>
              <div className="mt-4 grid grid-cols-3 divide-x divide-line">
                <div className="pr-2">
                  <p className="text-xs text-muted">Plan</p>
                  <p className="mt-1 truncate font-bold">
                    {profile.plan === "premium" ? "Premium" : "Free"}
                  </p>
                </div>
                <div className="px-3">
                  <p className="text-xs text-muted">Network</p>
                  <p className="mt-1 truncate font-bold">
                    {NETWORKS[profile.payoutNetwork]?.label.split(" ")[0] ||
                      profile.payoutNetwork}
                  </p>
                </div>
                <div className="pl-3">
                  <p className="text-xs text-muted">Card link</p>
                  <p className="mt-1 truncate font-bold text-brand">Ready</p>
                </div>
              </div>
            </section>

            <section className="rounded-ui border border-line bg-white p-4">
              <h2 className="text-lg font-bold">Quick actions</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={startEditing}
                  className={actionClass}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand">
                    <EditIcon className="h-5 w-5" />
                  </span>
                  Edit payout
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo(cardLinkRef)}
                  className={actionClass}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand">
                    <LinkIcon className="h-5 w-5" />
                  </span>
                  Your card link
                </button>
                <Link href="/terminal" className={actionClass}>
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand">
                    <NfcIcon className="h-5 w-5" />
                  </span>
                  Open terminal
                </Link>
                <button
                  type="button"
                  onClick={() => scrollTo(transactionsRef)}
                  className={actionClass}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand">
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  Transactions
                </button>
              </div>
            </section>

            {editing && (
              <section className="rounded-ui border border-line bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Update payout number</h2>
                    <p className="mt-1 text-sm text-muted">
                      Confirm your number and enter your PIN.
                    </p>
                  </div>
                  <PhoneIcon className="h-6 w-6 shrink-0 text-brand" />
                </div>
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
                      className="min-h-12 flex-1 rounded-ui bg-brand px-4 font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
                    >
                      {saving ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      disabled={saving}
                      className="min-h-12 rounded-ui border border-line px-4 font-bold hover:bg-soft"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </section>
            )}

            {success && (
              <p className="flex items-center gap-2 rounded-ui border border-brand bg-white px-4 py-3 text-sm font-bold text-brand">
                <CheckIcon className="h-5 w-5" />
                {success}
              </p>
            )}

            {pageError && (
              <p className="rounded-ui border border-danger bg-white px-4 py-3 text-sm text-danger">
                {pageError}
              </p>
            )}

            <section
              ref={cardLinkRef}
              className="scroll-mt-5 rounded-ui border border-line bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-brand">
                  <LinkIcon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold">Your card link</h2>
                  <p className="text-sm text-muted">A simple way for customers to pay.</p>
                </div>
              </div>
              {!cardLink ? (
                <button
                  type="button"
                  onClick={generateLink}
                  className="mt-4 min-h-12 w-full rounded-ui bg-brand px-4 font-bold text-white hover:bg-brand-dark"
                >
                  Generate link
                </button>
              ) : (
                <>
                  <div className="mt-4 flex items-start gap-2 rounded-ui border border-line bg-soft p-3">
                    <p className="min-w-0 flex-1 break-all py-1 font-bold">{cardLink}</p>
                    <button
                      type="button"
                      onClick={copyLink}
                      className="inline-flex shrink-0 items-center gap-1 rounded-ui border border-line bg-white px-3 py-2 text-sm font-bold hover:bg-soft"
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
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    This link never changes. If you change your payout number, the same
                    card keeps working.
                  </p>
                </>
              )}
            </section>

            <section ref={transactionsRef} className="scroll-mt-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Recent transactions</h2>
                  <p className="text-sm text-muted">Your latest payment activity</p>
                </div>
                <ClockIcon className="h-5 w-5 text-muted" />
              </div>
              <div className="rounded-ui border border-line bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-muted">
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  <p className="text-sm leading-relaxed text-muted">
                    No transactions yet. Payments will show here.
                  </p>
                </div>
              </div>
            </section>

            <Link
              href="/terminal"
              className="inline-flex min-h-12 items-center justify-center rounded-ui border border-brand bg-white px-4 font-bold text-brand hover:bg-soft"
            >
              Open terminal
            </Link>
          </>
        )}
        {loading && (
          <p className="rounded-ui border border-line bg-white px-4 py-3 text-sm text-muted">
            Loading profile...
          </p>
        )}
        {pageError && !profile && (
          <p className="rounded-ui border border-danger bg-white px-4 py-3 text-sm text-danger">
            {pageError}
          </p>
        )}
      </div>
    </main>
  );
}
