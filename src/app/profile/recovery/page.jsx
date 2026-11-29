"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import { BackIcon, CheckIcon } from "@/components/Icons";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";
const inputClass = "mt-1 w-full rounded-2xl border border-line bg-white px-4 py-3";

function clearVendorStorage() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(LAST_ACTIVE_KEY);
}

export default function RecoveryPage() {
  const router = useRouter();
  const [vendor, setVendor] = useState(null);
  const [checked, setChecked] = useState(false);
  const [loadingRecovery, setLoadingRecovery] = useState(true);
  const [recovery, setRecovery] = useState(null);
  const [contact, setContact] = useState("");
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRecovery() {
      let storedVendor;
      try {
        const raw = localStorage.getItem(STORE_KEY);
        storedVendor = raw ? JSON.parse(raw) : null;
      } catch {
        storedVendor = null;
      }
      if (typeof storedVendor?.token !== "string" || !storedVendor.token.trim()) {
        router.replace("/terminal");
        return;
      }

      if (active) {
        setVendor(storedVendor);
        setChecked(true);
      }
      try {
        const res = await fetch("/api/vendor/recovery", {
          headers: { "x-vendor-token": storedVendor.token },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          clearVendorStorage();
          router.replace("/terminal");
          return;
        }
        if (!res.ok) {
          if (active) setError(data.error || "Could not load your recovery contact.");
          return;
        }
        if (active) setRecovery(data.recovery);
      } catch {
        if (active) setError("Could not reach the server. Check your connection.");
      } finally {
        if (active) setLoadingRecovery(false);
      }
    }

    loadRecovery();
    return () => {
      active = false;
    };
  }, [router]);

  async function submit(event) {
    event.preventDefault();
    if (!vendor) return;

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/vendor/recovery", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-vendor-token": vendor.token,
        },
        body: JSON.stringify({ contact, pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearVendorStorage();
        router.replace("/terminal");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not save your recovery contact.");
        return;
      }
      setRecovery(data.recovery);
      setContact("");
      setPin("");
      setSuccess("Recovery contact saved");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  if (!checked) return null;

  return (
    <main className="min-h-screen bg-white xl:bg-transparent">
      <div className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-5 py-6 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
        <DesktopSidebar items={[]} />
        <Link
          href="/profile"
          className="inline-flex items-center gap-1 self-start text-sm font-bold text-muted xl:hidden"
        >
          <BackIcon className="h-5 w-5" />
          Back
        </Link>

        <DesktopPageIntro
          eyebrow="Account recovery"
          title="Recovery contact"
          description="Give us a way to confirm it is really you if you ever forget your PIN."
        />

        <div className="xl:mt-8 xl:grid xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:items-start xl:gap-8">
          <section className="rounded-2xl border border-line bg-white p-5 xl:p-8">
          <h1 className="text-2xl font-bold">Recovery contact</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            We use this to confirm it is really you if you forget your PIN.
          </p>

          <div className="mt-5 rounded-2xl border border-line p-4">
            <p className="text-sm text-muted">Current recovery contact</p>
            <p className="mt-1 font-bold">
              {loadingRecovery ? "Loading..." : recovery?.masked || "Not set yet"}
            </p>
          </div>

          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <label className="block">
              <span className="font-bold">Email or phone number</span>
              <input
                className={inputClass}
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                autoComplete="email"
              />
            </label>
            <label className="block">
              <span className="font-bold">Your PIN</span>
              <PasswordInput
                inputMode="numeric"
                minLength={6}
                maxLength={6}
                autoComplete="current-password"
                value={pin}
                onChange={(event) => setPin(event.target.value)}
              />
            </label>
            {error && <p className="text-sm text-danger">{error}</p>}
            {success && <p className="text-sm font-bold text-brand">{success}</p>}
            <button
              type="submit"
              disabled={saving || loadingRecovery}
              className="h-14 w-full rounded-2xl bg-brand px-4 font-bold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </form>
          </section>

          <aside className="hidden xl:block xl:rounded-2xl xl:border xl:border-line xl:bg-white xl:p-8">
            <h2 className="text-2xl font-bold">Why we ask for this</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              When you request a PIN reset, our team uses this contact to confirm your
              identity before issuing a temporary PIN.
            </p>
            <ul className="mt-7 flex flex-col gap-4">
              {[
                "Use an email or number you always have access to",
                "We never share this contact with anyone else",
                "You can change it at any time with your PIN",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted">
                  <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                  {item}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </main>
  );
}
