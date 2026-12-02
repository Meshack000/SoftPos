"use client";

import { useEffect, useState } from "react";
import useVendorSession from "@/lib/useVendorSession";
import { startRegistration } from "@simplewebauthn/browser";
import BackButton from "@/components/BackButton";
import { CheckCircleIcon, FaceIdIcon, TrashIcon } from "@/components/Icons";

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
    else setError(data.error || "Could not load Face ID status.");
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

  async function enable() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const optionsRes = await session.authFetch("/api/passkey/register/options", { method: "POST" });
      const optionsData = await optionsRes.json().catch(() => ({}));
      if (!optionsRes.ok) throw new Error(optionsData.error || "Could not start Face ID setup.");
      const response = await startRegistration({ optionsJSON: optionsData.options });
      const verifyRes = await session.authFetch("/api/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: optionsData.challengeId, response }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) throw new Error(verifyData.error || "Could not turn on Face ID. Try again.");
      localStorage.setItem("softpos_passkey", "1");
      setMessage("Face ID is on. You can now sign in with your face.");
      await loadStatus();
    } catch (caught) {
      if (caught?.name === "NotAllowedError") {
        setMessage("Cancelled.");
      } else if (caught?.name === "InvalidStateError") {
        setError("This device already has a saved Face ID. Remove it first.");
        await loadStatus();
      } else {
        setError(caught?.message || "Could not turn on Face ID. Try again.");
        await loadStatus();
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove the saved Face ID? You can add a new one afterwards.")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await session.authFetch("/api/passkey/status", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not remove Face ID.");
        return;
      }
      localStorage.removeItem("softpos_passkey");
      setCount(0);
      setMessage("Face ID removed. You can set up a new one now.");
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

      <span className="mt-8 grid h-16 w-16 place-items-center rounded-2xl bg-brand/10 text-brand">
        <FaceIdIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Face ID sign-in</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign in faster on this phone. Your face is checked by your phone and never sent to us.
      </p>

      {!supported ? (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5 text-sm text-muted">
          This browser does not support Face ID. Use Safari or Chrome, not an app&apos;s
          built-in browser.
        </div>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-line bg-surface">
            <div className="flex items-center gap-3 px-4 py-4">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                  hasBiometric ? "bg-brand/10 text-brand" : "bg-soft text-muted"
                }`}
              >
                {hasBiometric ? <CheckCircleIcon className="h-5 w-5" /> : <FaceIdIcon className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {count === null
                    ? "Checking…"
                    : hasBiometric
                      ? "Face ID is on"
                      : "Face ID is off"}
                </p>
                <p className="text-xs text-muted">
                  {hasBiometric
                    ? "One Face ID can be saved at a time."
                    : "Add your face to skip typing your password."}
                </p>
              </div>
            </div>

            {hasBiometric && (
              <div className="border-t border-line/70 px-4 py-3">
                <button
                  type="button"
                  onClick={remove}
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-danger/30 font-bold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                >
                  <TrashIcon className="h-4 w-4" />
                  {busy ? "Removing…" : "Remove saved Face ID"}
                </button>
                <p className="mt-2 text-center text-[11px] text-muted">
                  Remove it to add a new one on another phone.
                </p>
              </div>
            )}
          </section>

          {!hasBiometric && (
            <button
              type="button"
              onClick={enable}
              disabled={busy || count === null}
              className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-on-brand disabled:opacity-50"
            >
              <FaceIdIcon className="h-6 w-6" />
              {busy ? "Setting up…" : "Turn on Face ID"}
            </button>
          )}
        </>
      )}

      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {message && <p className="mt-4 text-sm text-brand">{message}</p>}
    </main>
  );
}
