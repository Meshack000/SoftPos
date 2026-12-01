"use client";

import { useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function ChangePinPage() {
  const session = useVendorSession("manager");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!session.ready) return null;

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await session.authFetch("/api/vendor/pin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin, newPin, confirmPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Could not update your PIN."); return; }
      setSaved(true);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex justify-end"><RoleSwitch /></div>
      <section className="rounded-2xl border border-line p-5">
        <h1 className="text-2xl font-bold">Change shop PIN</h1>
        <p className="mt-2 text-sm text-muted">
          This is the PIN your staff use to sign in. After you change it, everyone is signed out and staff need the new PIN.
        </p>
        {saved ? (
          <div className="mt-6">
            <p className="font-bold text-brand">PIN updated</p>
            <Link href="/profile" className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-brand font-bold text-white">Back to profile</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            {[
              ["Current PIN", currentPin, setCurrentPin],
              ["New PIN", newPin, setNewPin],
              ["Confirm new PIN", confirmPin, setConfirmPin],
            ].map(([label, value, setValue]) => (
              <label key={label} className="block">
                <span className="font-bold">{label}</span>
                <PasswordInput inputMode="numeric" maxLength={6} value={value} onChange={(event) => setValue(event.target.value)} />
              </label>
            ))}
            {error && <p className="text-sm text-danger">{error}</p>}
            <button type="submit" disabled={saving} className="h-14 rounded-2xl bg-brand font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save PIN"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
