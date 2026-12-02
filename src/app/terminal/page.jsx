"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/AuthField";
import ModeToggle from "@/components/ModeToggle";
import { AlertCircleIcon, ArrowRightIcon, ArrowUpIcon, FaceIdIcon, UserIcon } from "@/components/Icons";
import { startAuthentication } from "@simplewebauthn/browser";

const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";
export default function Terminal() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [selectedRole, setSelectedRole] = useState("staff");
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
      router.replace(selectedRole === "manager" ? "/role?manager=1" : "/staff");
    } catch {
      setLoginError("Biometric sign-in failed. Use your password.");
    } finally {
      setBiometricBusy(false);
    }
  }

  if (!checked) return null;

  return (
    <main className="vp-bg-auth overflow-x-hidden">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-6 pt-4">
        <div className="flex justify-end">
          <ModeToggle value={selectedRole} onChange={setSelectedRole} />
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <img
            src="/vendor-pay-mark.png"
            alt=""
            width="88"
            height="88"
            className="h-[88px] w-[88px]"
          />
          <h1 className="mt-4 text-[32px] font-extrabold leading-tight text-[#00391F]">
            welcome back
          </h1>
          <p className="mt-1 text-sm font-semibold text-[#0B2A1A]">
            Sign in to continue
          </p>
        </div>

        <form onSubmit={login} className="vp-panel mt-6 flex flex-col gap-3">
          <AuthField
            icon={UserIcon}
            value={usernameInput}
            onChange={(event) => setUsernameInput(event.target.value)}
            placeholder={selectedRole === "manager" ? "Username" : "Staff username"}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
          />
          <AuthField
            password
            value={passwordInput}
            onChange={(event) => setPasswordInput(event.target.value)}
            placeholder="Password"
            autoComplete="current-password"
          />

          <div className="flex justify-end">
            <Link href="/forgot" className="text-sm font-bold text-[#00391F]">
              Forgot password?
            </Link>
          </div>

          {timedOut && (
            <p className="rounded-2xl bg-white p-3 text-sm font-semibold text-[#00391F]">
              You were signed out after 2 hours of inactivity.
            </p>
          )}

          {loginError && (
            <p className="flex items-start gap-2 rounded-2xl bg-white p-3 font-semibold text-danger">
              <AlertCircleIcon className="h-5 w-5 shrink-0" />
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !usernameInput.trim() || !passwordInput.trim()}
            className="vp-btn-primary"
          >
            <span>{busy ? "Signing in..." : "Login"}</span>
            <span className="vp-orb absolute right-2">
              <ArrowRightIcon />
            </span>
          </button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={biometricLogin}
            disabled={biometricBusy || !passkeyAvailable}
            className="vp-pill"
          >
            <FaceIdIcon className="h-[22px] w-[22px] text-brand" />
            {biometricBusy ? "Checking..." : "Use Face ID instead"}
          </button>

          {!passkeyAvailable && (
            <p className="w-full rounded-2xl bg-white p-3 text-center text-sm text-[#00391F]">
              Turn on Face ID in your profile to sign in faster.
            </p>
          )}

          <div className="flex w-full items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#00391F]/25" />
            <span className="text-xs font-semibold text-[#00391F]">or</span>
            <span className="h-px flex-1 bg-[#00391F]/25" />
          </div>

          <Link href="/program" className="vp-btn-light">
            <span className="vp-orb">
              <ArrowUpIcon />
            </span>
            <span className="flex-1 text-center">Create a vendor profile</span>
          </Link>
        </div>

        <Link href="/help" className="mt-4 text-center text-sm font-bold text-[#00391F]">
          Help?
        </Link>

        <div className="mt-auto pt-6 text-center">
          <img
            src="/brand/wordmark-light.png"
            alt="vendor Pay"
            width="130"
            style={{ width: "130px" }}
            className="mx-auto"
          />
        </div>
      </div>
    </main>
  );
}
