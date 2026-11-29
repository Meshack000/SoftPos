"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import { BackIcon, CheckIcon } from "@/components/Icons";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";

function clearVendorStorage() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(LAST_ACTIVE_KEY);
}

export default function ChangePinPage() {
  const router = useRouter();
  const [vendor, setVendor] = useState(null);
  const [checked, setChecked] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const storedVendor = raw ? JSON.parse(raw) : null;
      if (typeof storedVendor?.token !== "string" || !storedVendor.token.trim()) {
        router.replace("/terminal");
        return;
      }
      setVendor(storedVendor);
      setChecked(true);
    } catch {
      router.replace("/terminal");
    }
  }, [router]);

  async function submit(event) {
    event.preventDefault();
    if (!vendor) return;

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/vendor/pin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-vendor-token": vendor.token,
        },
        body: JSON.stringify({ currentPin, newPin, confirmPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearVendorStorage();
        router.replace("/terminal");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not update your PIN.");
        return;
      }

      const updatedVendor = { ...vendor, mustChangePin: false };
      localStorage.setItem(STORE_KEY, JSON.stringify(updatedVendor));
      setVendor(updatedVendor);
      setSaved(true);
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
          eyebrow="Security"
          title="Change your PIN"
          description="Keep your shop safe with a six-digit PIN that only you know."
        />

        <div className="xl:mt-8 xl:grid xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:items-start xl:gap-8">
          <section className="rounded-2xl border border-line bg-white p-5 xl:p-8">
          <h1 className="text-2xl font-bold">Change PIN</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Choose a 6-digit PIN that only you know.
          </p>

          {saved ? (
            <div className="mt-6 rounded-2xl border border-line p-5">
              <p className="font-bold text-brand">PIN updated</p>
              <Link
                href="/profile"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-4 font-bold text-white"
              >
                Back to profile
              </Link>
            </div>
          ) : (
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
              <button
                type="submit"
                disabled={saving}
                className="h-14 w-full rounded-2xl bg-brand px-4 font-bold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save PIN"}
              </button>
            </form>
          )}
          </section>

          <aside className="hidden xl:block xl:rounded-2xl xl:border xl:border-line xl:bg-white xl:p-8">
            <h2 className="text-2xl font-bold">A good PIN is easy to remember</h2>
            <ul className="mt-6 flex flex-col gap-4">
              {[
                "Use six digits you can recall without writing down",
                "Avoid birthdays, phone numbers or repeated digits",
                "Never share it with staff, customers or support",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted">
                  <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/help"
              className="mt-8 inline-flex text-sm font-bold text-brand hover:underline"
            >
              Need help? Contact support
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
