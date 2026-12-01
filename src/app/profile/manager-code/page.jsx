"use client";

import { useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function ManagerCodePage() {
  const session = useVendorSession("manager");
  const [currentCode, setCurrentCode] = useState("");
  const [newCode, setNewCode] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (!session.ready) return null;

  async function submit(event) {
    event.preventDefault();
    setError("");
    const res = await session.authFetch("/api/vendor/manager-code", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentCode, newCode, confirmCode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Could not update manager code."); return; }
    setSaved(true);
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex justify-end"><RoleSwitch /></div>
      <section className="rounded-2xl border border-line p-5">
        <h1 className="text-2xl font-bold">Change manager code</h1>
        {saved ? (
          <div className="mt-6 rounded-2xl border border-line p-5">
            <p className="font-bold text-brand">Manager code updated</p>
            <Link href="/profile" className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-brand font-bold text-white">Back to profile</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            {[
              ["Current manager code", currentCode, setCurrentCode],
              ["New manager code", newCode, setNewCode],
              ["Confirm new manager code", confirmCode, setConfirmCode],
            ].map(([label, value, setValue]) => (
              <label key={label} className="block">
                <span className="font-bold">{label}</span>
                <PasswordInput inputMode="numeric" maxLength={6} value={value} onChange={(event) => setValue(event.target.value)} />
              </label>
            ))}
            {error && <p className="text-sm text-danger">{error}</p>}
            <button type="submit" className="h-14 rounded-2xl bg-brand font-bold text-white">Save</button>
          </form>
        )}
      </section>
    </main>
  );
}
