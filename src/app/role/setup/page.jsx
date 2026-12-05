"use client";

import { useState } from "react";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import ThemeToggle from "@/components/ThemeToggle";
import useVendorSession from "@/lib/useVendorSession";
import { AlertCircleIcon } from "@/components/Icons";
import { useRouter } from "next/navigation";
import { readVendorSession, saveVendorSession } from "@/lib/vendorSessionStorage";

export default function ManagerSetupPage() {
  const session = useVendorSession("staff");
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [managerPin, setManagerPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!session.ready || !session.profile) return null;

  async function submit(event) {
    event.preventEvent?.();
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await session.authFetch("/api/vendor/manager/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, managerPin, confirmPin, password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not set up manager access.");
        return;
      }
      const saved = readVendorSession() || {};
      saveVendorSession({ ...saved, role: "manager", username: session.profile.username });
      router.replace("/profile");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="vp-bg-auth mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/role" />
        <ThemeToggle />
      </div>
      <section className="vp-panel">
        <h1 className="text-2xl font-bold">Set up manager access</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You are the first manager of this shop. Choose your own manager PIN and a new password. The password is what your staff use to sign in, so tell them the new one.
        </p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          {!session.profile.username && (
            <label className="block">
              <span className="font-bold">Choose a username</span>
              <span className="mt-1 block text-sm text-muted">Letters, numbers, dot and underscore. 3 to 20 characters.</span>
              <input className="mt-1 w-full rounded-2xl border border-line px-4 py-3" value={username} onChange={(event) => setUsername(event.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" />
            </label>
          )}
          {[
            ["Manager PIN (4 digits)", managerPin, setManagerPin],
            ["Confirm manager PIN", confirmPin, setConfirmPin],
          ].map(([label, value, setValue]) => (
            <label key={label} className="block">
              <span className="font-bold">{label}</span>
              <PasswordInput inputMode="numeric" maxLength={4} value={value} onChange={(event) => setValue(event.target.value)} />
            </label>
          ))}
          {[
            ["New password", password, setPassword],
            ["Confirm new password", confirmPassword, setConfirmPassword],
          ].map(([label, value, setValue]) => (
            <label key={label} className="block">
              <span className="font-bold">{label}</span>
              <PasswordInput value={value} onChange={(event) => setValue(event.target.value)} />
            </label>
          ))}
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-soft p-4">
            <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <p className="text-sm">Never share your manager PIN with staff. Anyone with it controls the shop.</p>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="h-14 rounded-ui bg-brand font-bold text-on-brand disabled:bg-line">
            {busy ? "Saving..." : "Save"}
          </button>
        </form>
      </section>
    </main>
  );
}
