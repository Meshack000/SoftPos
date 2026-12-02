"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useVendorSession from "@/lib/useVendorSession";
import { startRegistration } from "@simplewebauthn/browser";
import { BackIcon, FingerprintIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";

export default function BiometricsPage() {
  const session = useVendorSession("staff");
  const [supported, setSupported] = useState(false);
  const [count, setCount] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadStatus() {
    const res = await session.authFetch("/api/passkey/status", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setCount(data.count);
    else setError(data.error || "Could not load biometric status.");
  }

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "PublicKeyCredential" in window);
  }, []);

  useEffect(() => {
    if (session.ready) loadStatus();
  }, [session.ready]);

  if (!session.ready) return null;
  const backHref = session.role === "manager" ? "/profile" : "/staff";

  async function enable() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const optionsRes = await session.authFetch("/api/passkey/register/options", { method: "POST" });
      const optionsData = await optionsRes.json().catch(() => ({}));
      if (!optionsRes.ok) throw new Error(optionsData.error || "Could not start biometric setup.");
      const response = await startRegistration({ optionsJSON: optionsData.options });
      const verifyRes = await session.authFetch("/api/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: optionsData.challengeId, response }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) throw new Error(verifyData.error || "Could not turn on biometrics. Try again.");
      localStorage.setItem("softpos_passkey", "1");
      setMessage("Biometrics turned on for this phone");
      await loadStatus();
    } catch (caught) {
      if (caught?.name === "NotAllowedError") {
        setMessage("Cancelled.");
      } else {
        setError(caught?.message || "Could not turn on biometrics. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeAll() {
    if (!window.confirm("Remove passkeys from all phones?")) return;
    setError("");
    setMessage("");
    try {
      const res = await session.authFetch("/api/passkey/status", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not remove passkeys.");
        return;
      }
      localStorage.removeItem("softpos_passkey");
      setCount(0);
      setMessage("Passkeys removed from all phones.");
    } catch {
      setError("Could not reach the server. Check your connection.");
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="flex items-center justify-between">
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm font-bold text-muted">
          <BackIcon className="h-5 w-5" /> Back
        </Link>
        <ThemeToggle />
      </div>
      <h1 className="mt-8 text-2xl font-bold">Fingerprint and Face ID</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign in faster on this phone. Your fingerprint or face is checked by your phone and never sent to us.
      </p>
      {!supported ? (
        <div className="mt-6 rounded-2xl border border-line p-5 text-sm text-muted">
          This browser does not support fingerprint or Face ID. Try Chrome or Safari, not an app&apos;s built-in browser.
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-2xl border border-line p-5">
            Phones with biometrics turned on: {count === null ? "Loading..." : count}
          </div>
          <button type="button" onClick={enable} disabled={busy} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-on-brand disabled:opacity-50">
            <FingerprintIcon className="h-6 w-6" />
            {busy ? "Setting up..." : "Turn on for this phone"}
          </button>
          {session.role === "manager" && (
            <button type="button" onClick={removeAll} className="mt-3 h-12 w-full rounded-2xl border border-line font-bold">
              Remove all phones
            </button>
          )}
        </>
      )}
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {message && <p className="mt-4 text-sm text-muted">{message}</p>}
    </main>
  );
}
