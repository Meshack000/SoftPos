"use client";

import { useRef, useState } from "react";
import { nfcSupported, writeCardLink, lockCard } from "@/lib/nfc";
import { NETWORKS, normalizePhone, detectNetwork } from "@/lib/phone";
import AuthField from "@/components/AuthField";
import BackButton from "@/components/BackButton";
import BrandLogo from "@/components/BrandLogo";
import { DesktopSidebar } from "@/components/Desktop";
import ThemeToggle from "@/components/ThemeToggle";
import { AlertCircleIcon, CheckIcon } from "@/components/Icons";

function resetRequestDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : date.toLocaleString();
}

export default function Program() {
  const [passcode, setPasscode] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmPhone, setConfirmPhone] = useState("");
  const [network, setNetwork] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [contact, setContact] = useState("");
  const [vendor, setVendor] = useState(null); // { slug, name, pin, managerCode, payoutName, url }
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("idle"); // idle | writing | written | locking | locked
  const [error, setError] = useState("");
  const [planMessage, setPlanMessage] = useState("");
  const [planError, setPlanError] = useState(false);
  const [planBusy, setPlanBusy] = useState(false);
  const [resetRequests, setResetRequests] = useState([]);
  const [resetRequestsLoaded, setResetRequestsLoaded] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [issuingResetId, setIssuingResetId] = useState("");
  const [issuedPassword, setIssuedPassword] = useState(null);
  const [managerResetUsername, setManagerResetUsername] = useState("");
  const [managerResetBusy, setManagerResetBusy] = useState(false);
  const [managerResetError, setManagerResetError] = useState("");
  const [issuedManagerReset, setIssuedManagerReset] = useState(null);
  const controller = useRef(null);

  const isLocal = vendor && /localhost|127\.0\.0\.1/.test(vendor.url);

  function onPhoneChange(value) {
    setPhone(value);
    const clean = normalizePhone(value);
    if (clean) {
      const detected = detectNetwork(clean);
      if (detected) setNetwork(detected);
    }
  }

  async function createVendor(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": passcode },
        body: JSON.stringify({
          name,
          username,
          password,
          phone,
          confirmPhone,
          network,
          recoveryEmail,
          recoveryPhone: contact,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create the vendor.");
        return;
      }
      setVendor({
        slug: data.slug,
        name: data.name,
        username: data.username,
        temporaryPassword: password,
        payoutName: data.payoutName,
        url: `${window.location.origin}/v/${data.slug}`,
      });
      setStep("idle");
    } catch {
      setError("Could Not Reach Server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePlan(plan) {
    setPlanMessage("");
    setPlanBusy(true);
    try {
      const res = await fetch(`/api/vendors/${vendor.slug}/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": passcode },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanError(true);
        setPlanMessage(data.error || "Could not update the plan.");
        return;
      }
      setPlanError(false);
      setPlanMessage(`Plan set to ${data.plan}`);
      setVendor((current) => (current ? { ...current, plan: data.plan } : current));
    } catch {
      setPlanError(true);
      setPlanMessage("Could not reach the server. Check your connection.");
    } finally {
      setPlanBusy(false);
    }
  }

  async function loadPinResets() {
    setResetError("");
    setResetLoading(true);
    try {
      const res = await fetch("/api/admin/pin-resets", {
        headers: { "x-admin-passcode": passcode },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetError(data.error || "Could not load password reset requests.");
        return;
      }
      setResetRequests(data.requests || []);
      setResetRequestsLoaded(true);
    } catch {
      setResetError("Could not reach the server. Check your connection.");
    } finally {
      setResetLoading(false);
    }
  }

  async function issueTemporaryPin(reset) {
    setResetError("");
    setIssuingResetId(reset.id);
    try {
      const res = await fetch(`/api/admin/pin-resets/${encodeURIComponent(reset.id)}`, {
        method: "POST",
        headers: { "x-admin-passcode": passcode },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetError(data.error || "Could not issue a temporary password.");
        return;
      }
      setIssuedPassword({ username: data.username, password: data.password });
      setResetRequests((current) => current.filter((item) => item.id !== reset.id));
    } catch {
      setResetError("Could not reach the server. Check your connection.");
    } finally {
      setIssuingResetId("");
    }
  }

  async function resetManagerCode(event) {
    event.preventDefault();
    setManagerResetError("");
    setIssuedManagerReset(null);
    setManagerResetBusy(true);
    try {
      const res = await fetch("/api/admin/manager-code", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": passcode },
        body: JSON.stringify({ username: managerResetUsername }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setManagerResetError(data.error || "Could not reset manager access.");
        return;
      }
      setIssuedManagerReset({ name: data.name, username: data.username });
    } catch {
      setManagerResetError("Could not reach the server. Check your connection.");
    } finally {
      setManagerResetBusy(false);
    }
  }

  function nfcError(err) {
    if (err.name === "NotAllowedError") return "NFC permission was blocked. Allow it and try again.";
    if (err.name === "NotSupportedError") return "This phone can't use NFC, or NFC is turned off.";
    return err.message || "Something went wrong. Try again.";
  }

  async function write() {
    setError("");
    if (!nfcSupported()) {
      setError("NFC isn't available here. Use Chrome on an Android phone with NFC turned on.");
      return;
    }
    controller.current = new AbortController();
    setStep("writing");
    try {
      await writeCardLink(vendor.url, controller.current.signal);
      setStep("written");
    } catch (err) {
      setStep("idle");
      if (err.name !== "AbortError") setError(nfcError(err));
    }
  }

  async function lock() {
    setError("");
    controller.current = new AbortController();
    setStep("locking");
    try {
      await lockCard(controller.current.signal);
      setStep("locked");
    } catch (err) {
      setStep("written");
      if (err.name !== "AbortError") setError(nfcError(err));
    }
  }

  function cancel() {
    controller.current?.abort();
  }

  function another() {
    setVendor(null);
    setName("");
    setUsername("");
    setPassword("");
    setPhone("");
    setConfirmPhone("");
    setNetwork("");
    setRecoveryEmail("");
    setContact("");
    setStep("idle");
    setError("");
    setPlanMessage("");
    setPlanError(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 sm:py-12 xl:ml-[264px] xl:max-w-none xl:items-center xl:px-12">
      <DesktopSidebar active="program" />

      <header className="flex w-full items-center justify-between gap-3 xl:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <BackButton
            variant="icon"
            fallbackHref="/"
            label="Back to overview"
          />
          <BrandLogo className="w-32" />
        </div>
        <ThemeToggle />
      </header>

      <div className="w-full max-w-md">
        <section className="mt-6 rounded-2xl border border-line/80 bg-surface p-5 shadow-[0_12px_32px_rgba(31,35,40,0.06)] sm:p-7 dark:shadow-none xl:mt-0">
          {!vendor && (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-bold tracking-tight">Create a vendor</h1>
                <p className="mt-1 text-sm text-muted">
                  Set up a shop, then write its payment card.
                </p>
              </div>

              <form onSubmit={createVendor} className="mt-6 flex flex-col gap-3.5">
                <AuthField
                  label="Staff passcode"
                  password
                  value={passcode}
                  onChange={(event) => setPasscode(event.target.value)}
                  autoComplete="off"
                />
                <AuthField
                  label="Shop name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Kumasi Mart"
                  autoComplete="off"
                />
                <AuthField
                  label="Username"
                  hint="Staff use this to sign in."
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="kumasi-mart"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                />
                <AuthField
                  label="Temporary password"
                  hint="The manager replaces this the first time they sign in."
                  password
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <AuthField
                  label="MoMo number"
                  hint="Where the vendor gets paid."
                  value={phone}
                  onChange={(event) => onPhoneChange(event.target.value)}
                  inputMode="tel"
                  placeholder="0241234567"
                  autoComplete="off"
                />
                <AuthField
                  label="Confirm MoMo number"
                  value={confirmPhone}
                  onChange={(event) => setConfirmPhone(event.target.value)}
                  inputMode="tel"
                  autoComplete="off"
                />

                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-ink">Network</span>
                  <div
                    className="grid grid-cols-3 gap-1 rounded-ui bg-soft p-1"
                    role="group"
                    aria-label="Network"
                  >
                    {Object.entries(NETWORKS).map(([key]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={network === key}
                        onClick={() => setNetwork(key)}
                        className={`flex h-10 items-center justify-center gap-1.5 rounded-[6px] text-xs font-semibold transition ${
                          network === key
                            ? "bg-surface text-ink shadow-sm"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              key === "mtn" ? "#FFCC00" : key === "vod" ? "#E60000" : "#0057B8",
                          }}
                        />
                        {key === "mtn" ? "MTN" : key === "vod" ? "Telecel" : "AirtelTigo"}
                      </button>
                    ))}
                  </div>
                </div>

                <AuthField
                  label="Recovery email (optional)"
                  hint="Can be used to sign in or reset the password."
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                  inputMode="email"
                  autoComplete="off"
                />

                <AuthField
                  label="Recovery phone (optional)"
                  hint="Can also be used to sign in or reset the password."
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  inputMode="tel"
                  autoComplete="off"
                />

                {error && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-ui border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm font-medium text-danger"
                  >
                    <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy || !passcode || !name.trim() || !username.trim() || !password || !phone || !confirmPhone || !network}
                  className="h-12 w-full rounded-ui bg-brand font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? "Creating…" : "Create vendor"}
                </button>
              </form>
            </>
          )}

          {vendor && (
            <div className="flex flex-col gap-4">
              <div className="text-center">
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand">
                  <CheckIcon className="h-6 w-6" />
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight">Vendor created</h1>
                <p className="mt-1 text-sm text-muted">{vendor.name}</p>
              </div>

              <div className="rounded-ui border border-gold/60 bg-soft p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                  Sign in details
                </p>
                <div className="mt-3 flex flex-col gap-3">
                  <div>
                    <p className="text-xs font-medium text-muted">Username</p>
                    <p className="break-all text-base font-bold">@{vendor.username}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted">Temporary password</p>
                    <p className="break-all text-base font-bold">{vendor.temporaryPassword}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  The manager signs in first, chooses Manager, and sets their own PIN and password
                  before sharing it with staff.
                </p>
              </div>

              <div className="divide-y divide-line overflow-hidden rounded-ui border border-line">
                <section className="p-4">
                  <p className="text-sm font-semibold">Payout account</p>
                  {vendor.payoutName ? (
                    <>
                      <p className="mt-1 text-sm text-ink">{vendor.payoutName}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        Paystack found this name for the number. Check that it matches the vendor.
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Paystack did not return a name, so confirm the number with the vendor.
                    </p>
                  )}
                </section>

                <section className="p-4">
                  <p className="text-sm font-semibold">Plan</p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => updatePlan("free")}
                      disabled={planBusy}
                      className="h-10 rounded-ui border border-line px-4 text-sm font-semibold transition hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Set Free
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePlan("premium")}
                      disabled={planBusy}
                      className="h-10 rounded-ui border border-line px-4 text-sm font-semibold transition hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Set Premium
                    </button>
                  </div>
                  {planMessage && (
                    <p className={`mt-2 text-xs ${planError ? "text-danger" : "text-muted"}`}>
                      {planMessage}
                    </p>
                  )}
                </section>

                <section className="p-4">
                  <p className="text-sm font-semibold">Card link</p>
                  <p className="mt-1 break-all text-xs text-muted">{vendor.url}</p>
                </section>
              </div>

              {isLocal && (
                <p className="rounded-ui border border-gold/60 bg-soft p-4 text-xs leading-relaxed text-ink">
                  This link points to your computer (localhost), so a card written now won&rsquo;t
                  work on anyone else&rsquo;s phone. Write real cards from the deployed website.
                </p>
              )}

              {step === "idle" && (
                <button
                  type="button"
                  onClick={write}
                  className="h-12 w-full rounded-ui bg-brand font-semibold text-on-brand transition hover:bg-brand-dark"
                >
                  Write to a card
                </button>
              )}

              {(step === "writing" || step === "locking") && (
                <div className="flex flex-col gap-2">
                  <p className="rounded-ui border border-line bg-soft p-4 text-sm text-ink">
                    Hold the card against the back of this phone.
                  </p>
                  <button
                    type="button"
                    onClick={cancel}
                    className="h-12 w-full rounded-ui border border-line bg-surface font-semibold text-ink transition hover:bg-soft"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {step === "written" && (
                <div className="flex flex-col gap-3">
                  <p className="flex items-center gap-2 rounded-ui border border-brand/30 bg-brand/5 p-4 text-sm font-semibold text-brand">
                    <CheckIcon className="h-5 w-5 shrink-0" />
                    Link written to the card.
                  </p>
                  <button
                    type="button"
                    onClick={lock}
                    className="h-12 w-full rounded-ui border border-line bg-surface font-semibold text-ink transition hover:bg-soft"
                  >
                    Lock the card (cannot be undone)
                  </button>
                  <p className="text-xs leading-relaxed text-muted">
                    Locking stops anyone from overwriting the card. Test that the link opens
                    correctly before you lock.
                  </p>
                </div>
              )}

              {step === "locked" && (
                <p className="flex items-center gap-2 rounded-ui border border-brand/30 bg-brand/5 p-4 text-sm font-semibold text-brand">
                  <CheckIcon className="h-5 w-5 shrink-0" />
                  Card locked. It can no longer be changed.
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-ui border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm font-medium text-danger"
                >
                  <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={another}
                className="h-12 w-full rounded-ui border border-line bg-surface font-semibold text-ink transition hover:bg-soft"
              >
                Set up another vendor
              </button>
            </div>
          )}
        </section>

        <details className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span>Password reset requests</span>
            <span className="text-xs font-medium text-muted">Staff tools</span>
          </summary>

          <div className="border-t border-line p-5">
            <button
              type="button"
              onClick={loadPinResets}
              disabled={resetLoading || !passcode.trim()}
              className="h-12 w-full rounded-ui border border-line bg-surface font-semibold text-ink transition hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resetLoading ? "Loading…" : "Load requests"}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Uses the staff passcode from the form.
            </p>
            {resetError && <p className="mt-3 text-sm text-danger">{resetError}</p>}

            {issuedPassword && (
              <div className="mt-4 rounded-ui border border-line bg-soft p-4">
                <p className="text-sm font-semibold">
                  Temporary password for @{issuedPassword.username}
                </p>
                <p className="mt-2 break-all text-lg font-bold">{issuedPassword.password}</p>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Only give this after confirming the manager or shop owner&rsquo;s identity.
                </p>
              </div>
            )}

            {resetRequestsLoaded && resetRequests.length === 0 && (
              <p className="mt-4 text-sm text-muted">No pending password reset requests.</p>
            )}

            {resetRequests.length > 0 && (
              <div className="mt-4 flex flex-col gap-3">
                {resetRequests.map((reset) => (
                  <article key={reset.id} className="rounded-ui border border-line p-4">
                    <p className="text-sm font-semibold">{reset.name}</p>
                    <p className="mt-1 text-xs text-muted">
                      @{reset.username || "Not set"}
                    </p>
                    <p className="mt-2 text-xs text-ink">Recovery contacts</p>
                    {reset.recoveryEmail && (
                      <p className="break-all text-xs text-ink">Email: {reset.recoveryEmail}</p>
                    )}
                    {reset.recoveryPhone && (
                      <p className="break-all text-xs text-ink">Phone: {reset.recoveryPhone}</p>
                    )}
                    {!reset.recoveryEmail && !reset.recoveryPhone && (
                      <p className="text-xs text-ink">Not set</p>
                    )}
                    <p className="mt-2 text-xs text-muted">
                      Requested {resetRequestDate(reset.createdAt)}
                    </p>
                    <button
                      type="button"
                      onClick={() => issueTemporaryPin(reset)}
                      disabled={Boolean(issuingResetId)}
                      className="mt-3 h-10 w-full rounded-ui border border-line px-4 text-sm font-semibold transition hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {issuingResetId === reset.id
                        ? "Issuing…"
                        : "Issue temporary password"}
                    </button>
                  </article>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-line pt-6">
              <p className="text-sm font-semibold">Reset manager access</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                The next person to choose Manager will set a new manager PIN.
              </p>
              <form onSubmit={resetManagerCode} className="mt-4 flex flex-col gap-3">
                <AuthField
                  label="Username, email or phone"
                  value={managerResetUsername}
                  onChange={(event) => setManagerResetUsername(event.target.value)}
                  autoComplete="off"
                />
                {managerResetError && (
                  <p className="text-sm text-danger">{managerResetError}</p>
                )}
                <button
                  type="submit"
                  disabled={managerResetBusy || !passcode.trim() || !managerResetUsername.trim()}
                  className="h-12 w-full rounded-ui bg-brand font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {managerResetBusy ? "Resetting…" : "Reset manager access"}
                </button>
              </form>
              {issuedManagerReset && (
                <div className="mt-4 rounded-ui border border-line bg-soft p-4">
                  <p className="text-sm font-semibold">
                    Manager access reset for @{issuedManagerReset.username}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    Do this only with the real manager present.
                  </p>
                </div>
              )}
            </div>
          </div>
        </details>
      </div>
    </main>
  );
}
