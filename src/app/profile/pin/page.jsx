"use client";

import { useState } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function ChangePasswordPage() {
  const session = useVendorSession("manager");
  const [managerPin, setManagerPin] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (!session.ready) return null;

  async function submit(event) {
    event.preventDefault();
    setError("");
    const res = await session.authFetch("/api/vendor/pin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ managerPin, newPassword, confirmPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Could not update password."); return; }
    setSaved(true);
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/profile" />
        <RoleSwitch />
      </div>
      <section className="rounded-2xl border border-line p-5">
        <h1 className="text-2xl font-bold">Change password</h1>
        {saved ? (
          <div className="mt-6">
            <p className="font-bold text-brand">Password updated. Staff must sign in again with the new password.</p>
            <Link href="/profile" className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-brand font-bold text-on-brand">Back to profile</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <label><span className="font-bold">Manager PIN</span><PasswordInput inputMode="numeric" maxLength={4} value={managerPin} onChange={(e) => setManagerPin(e.target.value)} /></label>
            <label><span className="font-bold">New password</span><PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
            <label><span className="font-bold">Confirm new password</span><PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></label>
            {error && <p className="text-sm text-danger">{error}</p>}
            <button type="submit" className="h-14 rounded-2xl bg-brand font-bold text-on-brand">Save</button>
          </form>
        )}
      </section>
    </main>
  );
}
