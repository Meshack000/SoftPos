"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { AlertCircleIcon, BackIcon } from "@/components/Icons";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";
const inputClass = "mt-1 w-full rounded-ui border border-line bg-white px-4 py-3 text-lg";

export default function Terminal() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [slugInput, setSlugInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    setTimedOut(new URLSearchParams(window.location.search).get("reason") === "timeout");
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (typeof saved?.token === "string" && saved.token.trim()) {
        router.replace("/profile");
        return;
      }
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(LAST_ACTIVE_KEY);
      sessionStorage.removeItem(STORE_KEY);
    } catch {
      // Show the sign-in form if browser storage is unavailable or invalid.
    }
    setChecked(true);
  }, [router]);

  async function login(event) {
    event.preventDefault();
    setLoginError("");
    setBusy(true);
    try {
      const res = await fetch("/api/vendor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slugInput, pin: pinInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Could not sign in.");
        return;
      }

      if (!data.token) {
        setLoginError("Could not sign in.");
        return;
      }

      const vendor = {
        slug: data.slug,
        name: data.name,
        plan: data.plan || "free",
        token: data.token,
        mustChangePin: data.mustChangePin === true,
      };
      try {
        const saved = JSON.stringify(vendor);
        localStorage.setItem(STORE_KEY, saved);
        localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch {
        try {
          localStorage.removeItem(STORE_KEY);
          localStorage.removeItem(LAST_ACTIVE_KEY);
        } catch {
          // Storage may be unavailable.
        }
        setLoginError("Could not save your sign in. Please try again.");
        return;
      }

      setPinInput("");
      router.replace("/profile");
    } catch {
      setLoginError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  if (!checked) return null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 self-start text-sm font-bold text-muted"
      >
        <BackIcon className="h-5 w-5" />
        Back
      </Link>

      <section className="mt-10 rounded-ui border border-line p-5">
        <h1 className="text-2xl font-bold">Vendor sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Sign in to manage your shop.
        </p>
        {timedOut && (
          <p className="mt-3 text-sm text-muted">
            You were signed out after 2 hours of inactivity.
          </p>
        )}
        <form onSubmit={login} className="mt-6 flex flex-col gap-4">
          <label className="block">
            <span className="font-bold">Vendor code</span>
            <input
              className={inputClass}
              value={slugInput}
              onChange={(event) => setSlugInput(event.target.value)}
              placeholder="kumasi-mart-7f3a"
              autoCapitalize="none"
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className="font-bold">PIN</span>
            <PasswordInput
              inputMode="numeric"
              value={pinInput}
              onChange={(event) => setPinInput(event.target.value)}
              autoComplete="off"
            />
          </label>
          <div className="-mt-2 flex justify-end">
            <Link href="/forgot" className="text-sm font-bold text-brand">
              Forgot PIN?
            </Link>
          </div>
          {loginError && (
            <p className="flex items-start gap-2 text-danger">
              <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
              {loginError}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !slugInput.trim() || !pinInput.trim()}
            className="h-14 rounded-ui bg-brand px-5 text-lg font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
