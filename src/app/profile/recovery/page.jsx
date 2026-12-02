"use client";

import { useEffect, useState } from "react";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function RecoveryPage() {
  const session = useVendorSession("manager");
  const [recovery, setRecovery] = useState(null);
  const [contact, setContact] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session.ready) return;
    (async () => {
      const res = await session.authFetch("/api/vendor/recovery");
      const data = await res.json().catch(() => ({}));
      if (res.ok) setRecovery(data.recovery);
    })();
  }, [session.ready]);

  if (!session.ready) return null;

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await session.authFetch("/api/vendor/recovery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Could not save recovery contact."); return; }
      setRecovery(data.recovery);
      setSuccess("Recovery contact saved");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/profile" />
        <RoleSwitch />
      </div>
      <section className="rounded-2xl border border-line p-5">
        <h1 className="text-2xl font-bold">Recovery contact</h1>
        <p className="mt-2 text-sm text-muted">Used to confirm it is you.</p>
        <div className="mt-5 rounded-2xl border border-line p-4">
          <p className="text-sm text-muted">Current recovery contact</p>
          <p className="mt-1 font-bold">{recovery?.masked || "Not set yet"}</p>
        </div>
        <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
          <label className="block">
            <span className="font-bold">Email or phone number</span>
            <input className="mt-1 w-full rounded-2xl border border-line px-4 py-3" value={contact} onChange={(event) => setContact(event.target.value)} />
          </label>
          <label className="block">
            <span className="font-bold">Manager PIN</span>
            <PasswordInput inputMode="numeric" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value)} />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          {success && <p className="text-sm font-bold text-brand">{success}</p>}
          <button type="submit" disabled={saving} className="h-14 rounded-2xl bg-brand font-bold text-on-brand">{saving ? "Saving..." : "Save"}</button>
        </form>
      </section>
    </main>
  );
}
