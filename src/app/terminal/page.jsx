"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/AuthField";
import BrandLogo from "@/components/BrandLogo";
import ModeToggle from "@/components/ModeToggle";
import ThemeToggle from "@/components/ThemeToggle";
import { AlertCircleIcon, FaceIdIcon } from "@/components/Icons";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";

export default function Terminal() {
  const router = useRouter();
  const [checked, setChecked] = useState(true);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [selectedRole, setSelectedRole] = useState("staff");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const optionsRef = useRef(null);
  const optionsAtRef = useRef(0);
  const optionsPendingRef = useRef(null);

  useEffect(() => {
    setTimedOut(new URLSearchParams(window.location.search).get("reason") === "timeout");
    let activeFlag = false;
    try {
      activeFlag = localStorage.getItem("softpos_passkey") === "1";
    } catch {
      activeFlag = false;
    }
    let cancelled = false;
    (async () => {
      let supported = false;
      try {
        supported =
          "PublicKeyCredential" in window &&
          (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.());
      } catch {
        supported = false;
      }
      if (!cancelled) setPasskeyAvailable(Boolean(supported || activeFlag));
    })();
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
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Warm up the passkey path so tapping the button opens the prompt immediately.
  useEffect(() => {
    if (!passkeyAvailable) return;
    import("@simplewebauthn/browser").catch(() => {});
    let activeFlag = false;
    try {
      activeFlag = localStorage.getItem("softpos_passkey") === "1";
    } catch {
      activeFlag = false;
    }
    if (activeFlag) primeOptions().catch(() => {});
  }, [passkeyAvailable]);

  async function primeOptions() {
    if (optionsPendingRef.current) return optionsPendingRef.current;
    const promise = (async () => {
      const res = await fetch("/api/passkey/login/options", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error("Passkey sign-in is unavailable.");
      optionsRef.current = data;
      optionsAtRef.current = Date.now();
      return data;
    })().finally(() => {
      optionsPendingRef.current = null;
    });
    optionsPendingRef.current = promise;
    return promise;
  }

  async function login(event) {
    event.preventDefault();
    setLoginError("");
    setBusy(true);
    try {
      const res = await fetch("/api/vendor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: usernameInput, password: passwordInput }),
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
      router.replace(selectedRole === "manager" ? "/role?manager=1" : "/staff");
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
      const { startAuthentication } = await import("@simplewebauthn/browser");

      let optionsData = optionsRef.current;
      optionsRef.current = null;
      if (!optionsData || Date.now() - optionsAtRef.current > 120000) {
        optionsData = await primeOptions();
        optionsRef.current = null;
      }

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
      router.replace(selectedRole === "manager" ? "/role?manager=1" : "/staff");
    } catch (caught) {
      if (caught?.name === "NotAllowedError") {
        setLoginError("Passkey sign-in was cancelled or no passkey was found. Use your password, or add one in Settings.");
      } else {
        setLoginError("Passkey sign-in failed. Use your password.");
      }
      primeOptions().catch(() => {});
    } finally {
      setBiometricBusy(false);
    }
  }

  if (!checked) return null;

  return (
    <main className="min-h-dvh bg-page">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 sm:py-12">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo className="w-36" />
          <ThemeToggle />
        </header>

        <section className="mt-6 rounded-2xl border border-line/80 bg-surface p-5 shadow-[0_12px_32px_rgba(31,35,40,0.06)] sm:p-7 dark:shadow-none">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted">Sign in to continue.</p>
          </div>

          <form onSubmit={login} className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">Continue as</span>
              <ModeToggle value={selectedRole} onChange={setSelectedRole} />
            </div>

            <AuthField
              label="Username, email or phone"
              value={usernameInput}
              onChange={(event) => setUsernameInput(event.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
            />
            <AuthField
              label="Password"
              password
              value={passwordInput}
              onChange={(event) => setPasswordInput(event.target.value)}
              autoComplete="current-password"
            />

            <div className="flex justify-end">
              <Link
                href="/forgot"
                className="text-sm font-semibold text-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {timedOut && (
              <p className="rounded-ui border border-line bg-soft px-3 py-2.5 text-sm text-ink">
                You were signed out after 2 hours of inactivity.
              </p>
            )}

            {loginError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-ui border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm font-medium text-danger"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !usernameInput.trim() || !passwordInput.trim()}
              className="h-12 w-full rounded-ui bg-brand font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </section>

        {passkeyAvailable ? (
          <section className="mt-5">
            <button
              type="button"
              onClick={biometricLogin}
              onPointerEnter={() => primeOptions().catch(() => {})}
              onFocus={() => primeOptions().catch(() => {})}
              disabled={biometricBusy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-ui border border-line bg-surface font-semibold text-ink transition hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaceIdIcon className="h-5 w-5 text-brand" />
              {biometricBusy ? "Checking…" : "Use passkey"}
            </button>
            <p className="mt-2 text-center text-[11px] text-muted">
              Face ID on phones · Windows Hello or a security key on laptops
            </p>
          </section>
        ) : (
          <p className="mt-5 text-center text-xs text-muted">
            Add a passkey in Settings to sign in faster.
          </p>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          New to Vendor Pay?{" "}
          <Link href="/program" className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
        </p>

        <div className="mt-auto pt-8 text-center">
          <Link
            href="/help"
            className="text-sm font-semibold text-muted hover:text-ink"
          >
            Need help?
          </Link>
        </div>
      </div>
    </main>
  );
}
