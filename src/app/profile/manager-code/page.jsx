"use client";

import { useState } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function ChangeManagerPinPage() {
  const session = useVendorSession("manager");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (!session.ready) return null;

  async function submit(event) {
    event.preventDefault();
    setError("");
    const res = await session.authFetch("/api/vendor/manager-code", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPin, newPin, confirmPin }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Could not update manager PIN."); return; }
    setSaved(true);
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/profile" />
        <RoleSwitch />
      </div>
      <section className="rounded-2xl border border-line p-5">
        <h1 className="text-2xl font-bold">Change manager PIN</h1>
        {saved ? (
          <div className="mt-6 rounded-2xl border border-line p-5">
            <p className="font-bold text-brand">Manager PIN updated</p>
            <Link href="/profile" className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-brand font-bold text-on-brand">Back to profile</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            {[
              ["Current PIN", currentPin, setCurrentPin],
              ["New PIN", newPin, setNewPin],
              ["Confirm new PIN", confirmPin, setConfirmPin],
            ].map(([label, value, setValue]) => (
              <label key={label}><span className="font-bold">{label}</span><PasswordInput inputMode="numeric" maxLength={4} value={value} onChange={(e) => setValue(e.target.value)} /></label>
            ))}
            {error && <p className="text-sm text-danger">{error}</p>}
            <button type="submit" className="h-14 rounded-2xl bg-brand font-bold text-on-brand">Save</button>
          </form>
        )}
      </section>
    </main>
  );
}
