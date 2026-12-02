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
    <main className="vendor-login-screen">
      <header className="vendor-login-topbar">
        <div className="vendor-login-product">
          <span className="vendor-login-product__mark">S</span>
          <span>
            <strong>SoftPOS</strong>
            <small>Payments, made simple</small>
          </span>
        </div>
        <div className="vendor-login-role-wrap">
          <span>Switch User?</span>
          <div className="vendor-login-role" aria-label="Choose account role">
            <button
              type="button"
              aria-pressed={selectedRole === "manager"}
              onClick={() => setSelectedRole("manager")}
              className={selectedRole === "manager" ? "active" : ""}
            >
              <ShieldIcon />
              Manager
            </button>
            <button
              type="button"
              aria-pressed={selectedRole === "staff"}
              onClick={() => setSelectedRole("staff")}
              className={selectedRole === "staff" ? "active" : ""}
            >
              <UserIcon />
              Staff
            </button>
          </div>
        </div>
      </header>

      <div className="vendor-login-content">
        <div className="vendor-login-brand" aria-label="Vendor Pay">
          <img src="/vendor-pay-mark.png" alt="" />
        </div>

        <section className="vendor-login-card" aria-labelledby="vendor-login-title">
          <div className="vendor-login-heading">
            <h1 id="vendor-login-title">welcome back</h1>
            <p>sign in to continue</p>
          </div>

          {timedOut && (
            <p className="vendor-login-message">You were signed out after 2 hours of inactivity.</p>
          )}

          <form onSubmit={login} className="vendor-login-form">
            <label>
              <span className="sr-only">{selectedRole === "manager" ? "Manager name" : "Staff user name"}</span>
              <div className="vendor-login-field">
                <UserIcon />
                <input
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder={selectedRole === "manager" ? "Manager Name" : "Staff User Name"}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                />
              </div>
            </label>
            <label>
              <span className="sr-only">Password</span>
              <PasswordInput
                value={passwordInput}
                onChange={(event) => setPasswordInput(event.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                className="vendor-login-password"
              />
            </label>

            <div className="vendor-login-forgot">
              <Link href="/forgot">Forgot password?</Link>
            </div>

            {loginError && (
              <p className="vendor-login-error">
                <AlertCircleIcon />
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !usernameInput.trim() || !passwordInput.trim()}
              className="vendor-login-submit"
            >
              <span>{busy ? "Signing in..." : "Login"}</span>
              <span className="vendor-login-submit__arrow" aria-hidden="true">→</span>
            </button>
          </form>

          <button
            type="button"
            onClick={biometricLogin}
            disabled={biometricBusy || !passkeyAvailable}
            className="vendor-login-passkey"
          >
            <FingerprintIcon />
            {biometricBusy ? "Checking..." : "Use Face ID Instead?"}
          </button>

          <Link href="/forgot" className="vendor-login-profile">
            <span aria-hidden="true">↑</span>
            Create a Staff Profile
          </Link>

          <Link href="/help" className="vendor-login-help">Help?</Link>

          <div className="vendor-login-wordmark" aria-label="Vendor Pay">
            vendor Pay
          </div>
        </section>
      </div>
    </main>
  );
}
