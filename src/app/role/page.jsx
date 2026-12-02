"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import { ChevronRightIcon, ShieldIcon, UserIcon, BackIcon } from "@/components/Icons";
import useVendorSession from "@/lib/useVendorSession";
import RoleSwitch from "@/components/RoleSwitch";

export default function RolePage() {
  const session = useVendorSession("staff");
  const router = useRouter();
  const [step, setStep] = useState("choose");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("manager") === "1") setStep("manager");
  }, []);

  if (!session.ready || !session.profile) return null;

  async function continueManager(event) {
    event.preventDefault();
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
        setError(data.error || "Could not verify the manager PIN.");
        return;
      }
      const saved = JSON.parse(localStorage.getItem("softpos_vendor") || "{}");
      localStorage.setItem("softpos_vendor", JSON.stringify({ ...saved, role: "manager" }));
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
        <BackButton fallbackHref="/terminal" />
        <RoleSwitch />
      </div>
      {step === "choose" ? (
        <>
          <h1 className="text-2xl font-bold">Who is signing in?</h1>
          <p className="mt-2 text-lg">{session.profile.name}</p>
          <div className="mt-8 grid gap-4">
            <Link href="/staff" className="flex items-center gap-4 rounded-2xl border border-line p-5">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand">
                <UserIcon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Staff</span>
                <span className="block text-sm text-muted">Take payments and see sales</span>
              </span>
              <ChevronRightIcon className="h-6 w-6" />
            </Link>
            <button type="button" onClick={() => setStep("manager")} className="flex items-center gap-4 rounded-2xl border border-line p-5 text-left">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-brand">
                <ShieldIcon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Manager</span>
                <span className="block text-sm text-muted">Control the shop, card and security</span>
              </span>
              <ChevronRightIcon className="h-6 w-6" />
            </button>
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setStep("choose")} className="flex items-center gap-1 text-sm font-bold text-muted">
            <BackIcon className="h-5 w-5" /> Back
          </button>
          <h1 className="mt-8 text-2xl font-bold">Manager PIN</h1>
          <form onSubmit={continueManager} className="mt-6 flex flex-col gap-4">
            <PasswordInput inputMode="numeric" maxLength={4} value={code} onChange={(event) => setCode(event.target.value)} />
            {error && <p className="text-sm text-danger">{error}</p>}
            <button type="submit" disabled={busy} className="h-14 rounded-ui bg-brand font-bold text-on-brand disabled:bg-line disabled:text-muted">
              {busy ? "Checking..." : "Continue"}
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-muted">
            Forgot the manager PIN? Ask the staff team to reset manager access.
          </p>
          <Link href="/help" className="mt-2 block text-center text-sm font-bold text-brand">Help</Link>
        </>
      )}
    </main>
  );
}
