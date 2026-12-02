"use client";

import { useEffect, useState } from "react";
import useVendorSession from "@/lib/useVendorSession";
import { startRegistration } from "@simplewebauthn/browser";
import BackButton from "@/components/BackButton";
import { FingerprintIcon } from "@/components/Icons";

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
  const hasBiometric = Number(count) > 0;
  const canManage = session.role === "manager";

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
        await loadStatus();
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeAll() {
    if (!window.confirm("Remove the current biometric? You can add a new one afterwards.")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await session.authFetch("/api/passkey/status", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not remove the biometric.");
        return;
      }
      localStorage.removeItem("softpos_passkey");
      setCount(0);
      setMessage("Biometric removed. You can set up a new one now.");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div>
        <BackButton fallbackHref={backHref} />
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
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Biometric status</p>
            <p className="mt-2 font-semibold">
              {count === null
                ? "Loading..."
                : hasBiometric
                  ? "One biometric is set up"
                  : "No biometric set up"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {hasBiometric
                ? "Delete the current biometric before adding another one."
                : "You can add one fingerprint or Face ID."}
            </p>
          </div>

          {!hasBiometric && (
            <button
              type="button"
              onClick={enable}
              disabled={busy || count === null}
              className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-on-brand disabled:opacity-50"
            >
              <FingerprintIcon className="h-6 w-6" />
              {busy ? "Setting up..." : "Turn on Face ID or Touch ID"}
            </button>
          )}

          {hasBiometric && canManage && (
            <button
              type="button"
              onClick={removeAll}
              disabled={busy}
              className="mt-4 h-12 w-full rounded-2xl border border-danger/30 font-bold text-danger disabled:opacity-50"
            >
              {busy ? "Removing..." : "Delete biometric"}
            </button>
          )}

          {hasBiometric && !canManage && (
            <p className="mt-4 text-center text-xs text-muted">
              Ask a manager to delete this biometric before replacing it.
            </p>
          )}
        </>
      )}
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {message && <p className="mt-4 text-sm text-muted">{message}</p>}
    </main>
  );
}
