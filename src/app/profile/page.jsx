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
} from "@/components/Icons";
import { NETWORKS } from "@/lib/phone";

const STORE_KEY = "softpos_vendor";
const inputClass = "mt-1 w-full rounded-ui border border-line bg-white px-4 py-3";

export default function Profile() {
  const router = useRouter();
  const copyTimer = useRef(null);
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

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-5 py-6">
      {profile && (
        <>
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold">{profile.name}</h1>
              <span
                className={`mt-2 inline-flex rounded-ui border px-2.5 py-1 text-xs font-bold ${
                  profile.plan === "premium"
                    ? "border-brand text-brand"
                    : "border-line text-muted"
                }`}
              >
                {profile.plan === "premium" ? "Premium" : "Free"}
              </span>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex shrink-0 items-center gap-1 rounded-ui border border-line px-3 py-2 text-sm font-bold text-muted hover:bg-soft"
            >
              <LogoutIcon className="h-4 w-4" />
              Sign out
            </button>
          </header>

          <section className="rounded-ui border border-line p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Payout number</h2>
              {!editing && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1 rounded-ui border border-line px-3 py-2 text-sm font-bold hover:bg-soft"
                >
                  <EditIcon className="h-4 w-4" />
                  Edit
                </button>
              )}
            </div>
            {!editing ? (
              <>
                <p className="mt-4 text-lg font-bold">{profile.payoutMasked}</p>
                <p className="mt-1 text-sm text-muted">
                  {NETWORKS[profile.payoutNetwork]?.label || profile.payoutNetwork}
                </p>
                {!profile.paystackConnected && (
                  <p className="mt-3 text-sm text-muted">
                    Payments are not connected yet.
                  </p>
                )}
                {success && <p className="mt-3 text-sm text-brand">{success}</p>}
              </>
            ) : (
              <form onSubmit={savePayout} className="mt-4 flex flex-col gap-4">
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
            )}
          </section>

          <section className="rounded-ui border border-line p-5">
            <div className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5 text-muted" />
              <h2 className="text-lg font-bold">Your card link</h2>
            </div>
            {!cardLink ? (
              <button
                type="button"
                onClick={generateLink}
                className="mt-4 min-h-12 rounded-ui border border-line px-4 font-bold hover:bg-soft"
              >
                Generate link
              </button>
            ) : (
              <>
                <div className="mt-4 flex items-start gap-2 rounded-ui border border-line p-3">
                  <p className="min-w-0 flex-1 break-all py-1">{cardLink}</p>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex shrink-0 items-center gap-1 rounded-ui border border-line px-3 py-2 text-sm font-bold hover:bg-soft"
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
                  This link never changes. If you change your payout number, the same
                  card keeps working.
                </p>
              </>
            )}
          </section>

          <section>
            <div className="flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-muted" />
              <h2 className="text-lg font-bold">Recent transactions</h2>
            </div>
            <div className="mt-3 rounded-ui border border-line p-5">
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

          <Link href="/terminal" className="text-sm font-bold text-brand underline">
            Open terminal
          </Link>
        </>
      )}
      {loading && <p className="text-sm text-muted">Loading profile...</p>}
      {pageError && <p className="text-sm text-danger">{pageError}</p>}
    </main>
  );
}
