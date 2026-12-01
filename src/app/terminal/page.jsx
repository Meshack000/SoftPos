"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import AppHeader from "@/components/AppHeader";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import { AlertCircleIcon, CheckIcon } from "@/components/Icons";
import { FingerprintIcon } from "@/components/Icons";
import { startAuthentication } from "@simplewebauthn/browser";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";
const inputClass =
  "mt-1 w-full rounded-ui border border-line bg-white px-4 py-3 text-lg xl:py-4";

export default function Terminal() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);

  useEffect(() => {
    setTimedOut(new URLSearchParams(window.location.search).get("reason") === "timeout");
    setPasskeyAvailable(
      "PublicKeyCredential" in window &&
      localStorage.getItem("softpos_passkey") === "1"
    );
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (typeof saved?.token === "string" && saved.token.trim()) {
        router.replace(saved.role === "manager" ? "/profile" : "/staff");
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
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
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
        username: data.username,
        plan: data.plan || "free",
        token: data.token,
        role: "staff",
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

      setPasswordInput("");
      router.replace("/role");
    } catch {
      setLoginError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function biometricLogin() {
    setBiometricBusy(true);
    setLoginError("");
    try {
      const optionsRes = await fetch("/api/passkey/login/options", { method: "POST" });
      const optionsData = await optionsRes.json().catch(() => ({}));
      if (!optionsRes.ok) throw new Error("Biometric sign-in failed.");
      const response = await startAuthentication({ optionsJSON: optionsData.options });
      const verifyRes = await fetch("/api/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: optionsData.challengeId, response }),
      });
      const data = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !data.token) throw new Error("Biometric sign-in failed.");

      const vendor = {
        slug: data.slug,
        name: data.name,
        username: data.username,
        plan: data.plan || "free",
        token: data.token,
        role: "staff",
      };
      localStorage.setItem(STORE_KEY, JSON.stringify(vendor));
      localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      router.replace("/role");
    } catch {
      setLoginError("Biometric sign-in failed. Use your password.");
    } finally {
      setBiometricBusy(false);
    }
  }

  if (!checked) return null;

  return (
    <main className="terminal-screen mx-auto flex min-h-screen max-w-md flex-col px-5 py-6 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
      <DesktopSidebar active="terminal" />
      <AppHeader backHref="/" />

      <DesktopPageIntro
        eyebrow="Vendor access"
        title="Sign in"
        description="Use your username and password to access your shop."
      />

      <section className="terminal-welcome mt-10 text-center text-white xl:hidden">
        <h1 className="text-4xl font-bold leading-tight tracking-tight">
          Welcome back
        </h1>
        <p className="mt-2 text-sm font-bold tracking-[0.18em] text-ink">
          SIGN IN TO CONTINUE
        </p>
      </section>

      <div className="xl:mt-10 xl:grid xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)] xl:items-start xl:gap-8">
        <section className="terminal-login-card mt-8 rounded-2xl border border-white/70 bg-white/95 p-5 xl:mt-0 xl:border-line xl:bg-white xl:p-8">
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Sign in to manage your shop.
        </p>
        {timedOut && (
          <p className="mt-3 text-sm text-muted">
            You were signed out after 2 hours of inactivity.
          </p>
        )}
        {passkeyAvailable && (
          <button
            type="button"
            onClick={biometricLogin}
            disabled={biometricBusy}
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line font-bold disabled:opacity-50"
          >
            <FingerprintIcon className="h-6 w-6" />
            {biometricBusy ? "Checking..." : "Sign in with fingerprint or face"}
          </button>
        )}
        <form onSubmit={login} className="mt-6 flex flex-col gap-4">
          <label className="block">
            <span className="font-bold">Username</span>
            <input
              className={inputClass}
              value={usernameInput}
              onChange={(event) => setUsernameInput(event.target.value)}
              placeholder="kumasi-mart"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
            />
          </label>
          <label className="block">
            <span className="font-bold">Password</span>
            <PasswordInput
              value={passwordInput}
              onChange={(event) => setPasswordInput(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          <div className="-mt-2 flex justify-end">
            <Link href="/forgot" className="text-sm font-bold text-brand">
              Forgot password?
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
            disabled={busy || !usernameInput.trim() || !passwordInput.trim()}
            className="h-14 rounded-ui bg-brand px-5 text-lg font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
        </section>

        <aside className="terminal-checklist hidden xl:block xl:rounded-2xl xl:border xl:border-line xl:bg-white xl:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            Before you sign in
          </p>
          <h2 className="mt-3 text-2xl font-bold">Have these ready</h2>
          <ul className="mt-7 flex flex-col gap-5">
            {[
              "Your username",
              "The password given to you by the shop",
              "Your recovery email or phone number",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-muted">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-soft text-brand">
                  <CheckIcon className="h-4 w-4" />
                </span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm leading-relaxed text-muted">
              Can&apos;t find your password? Request a reset and our team will confirm it is
              really you.
            </p>
            <Link
              href="/help"
              className="mt-3 inline-flex text-sm font-bold text-brand hover:underline"
            >
              Get help signing in
            </Link>
          </div>
        </aside>
      </div>
      <p className="mt-6 text-center text-sm text-white xl:hidden">
        Need help?{" "}
        <Link href="/help" className="font-bold underline underline-offset-2">
          Get support
        </Link>
      </p>
    </main>
  );
}
