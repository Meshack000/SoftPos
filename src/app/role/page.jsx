"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import BrandLogo from "@/components/BrandLogo";
import { AlertCircleIcon, ChevronRightIcon, LockIcon, ShieldIcon, UserIcon } from "@/components/Icons";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";
import { readVendorSession, saveVendorSession } from "@/lib/vendorSessionStorage";

export default function RolePage() {
  const session = useVendorSession("staff");
  const router = useRouter();
  const formRef = useRef(null);
  const [step, setStep] = useState("choose");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("manager") === "1") setStep("manager");
  }, []);

  useEffect(() => {
    if (step === "manager" && code.length === 4 && !busy) {
      formRef.current?.requestSubmit();
    }
  }, [code, busy, step]);

  if (!session.ready || !session.profile) return null;

  async function continueManager(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await session.authFetch("/api/vendor/manager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.needsSetup) {
          router.push("/role/setup");
          return;
        }
        setError(data.error || "That PIN is not correct. Try again.");
        setCode("");
        return;
      }
      const saved = readVendorSession() || {};
      saveVendorSession({ ...saved, role: "manager" });
      router.replace("/profile");
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
      <div className="flex items-center justify-between gap-3">
        <BackButton fallbackHref="/terminal" />
        <RoleSwitch />
      </div>

      <Link href="/terminal" className="mt-8 flex justify-center" aria-label="Vendor Pay">
        <BrandLogo className="w-36" />
      </Link>

      {step === "choose" ? (
        <div className="mt-8">
          <h1 className="text-center text-2xl font-bold tracking-tight">Who is signing in?</h1>
          <p className="mt-1 text-center text-sm text-muted">{session.profile.name}</p>

          <div className="mt-6 grid gap-3">
            <Link
              href="/staff"
              className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-brand/40 hover:bg-soft"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
                <UserIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Staff</span>
                <span className="block text-sm text-muted">Take payments and see sales</span>
              </span>
              <ChevronRightIcon className="h-5 w-5 text-muted" />
            </Link>

            <button
              type="button"
              onClick={() => setStep("manager")}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-brand/40 hover:bg-soft"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
                <ShieldIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Manager</span>
                <span className="block text-sm text-muted">Control the shop, card and security</span>
              </span>
              <ChevronRightIcon className="h-5 w-5 text-muted" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-line/80 bg-surface p-5 shadow-[0_12px_32px_rgba(31,35,40,0.06)] sm:p-7 dark:shadow-none">
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand">
              <LockIcon className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-xl font-bold tracking-tight">Manager access</h1>
            <p className="mx-auto mt-1 max-w-[16rem] text-sm leading-relaxed text-muted">
              Enter your 4-digit manager PIN to open the manager dashboard.
            </p>
          </div>

          <form ref={formRef} onSubmit={continueManager} className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Manager PIN
              </span>
              <input
                autoFocus
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
                aria-label="Manager PIN"
                className="h-14 w-full rounded-xl border border-line bg-page text-center text-2xl font-bold tracking-[0.5em] tabular-nums placeholder:tracking-[0.5em] placeholder:text-muted/50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm font-medium text-danger"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || code.length < 4}
              className="h-12 w-full rounded-xl bg-brand font-bold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Checking…" : "Continue"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("choose");
                setCode("");
                setError("");
              }}
              className="text-sm font-semibold text-muted transition hover:text-ink"
            >
              Back to account choice
            </button>
          </form>

          <p className="mt-5 border-t border-line/70 pt-4 text-center text-xs leading-relaxed text-muted">
            Forgot the manager PIN? Ask the shop owner to reset manager access, or{" "}
            <Link href="/help" className="font-semibold text-brand hover:underline">
              get help
            </Link>
            .
          </p>
        </div>
      )}
    </main>
  );
}
