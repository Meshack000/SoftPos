"use client";

import { useRef, useState } from "react";
import { nfcSupported, writeCardLink, lockCard } from "@/lib/nfc";
import { NETWORKS, normalizePhone, detectNetwork } from "@/lib/phone";
import PasswordInput from "@/components/PasswordInput";
import AppHeader from "@/components/AppHeader";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import { AlertCircleIcon, CheckIcon } from "@/components/Icons";

const inputClass = "mt-1 w-full rounded-ui border border-line bg-white px-3 py-2 text-base";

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
        body: JSON.stringify({ name, username, password, phone, confirmPhone, network, contact }),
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
        setResetError(data.error || "Could not load PIN reset requests.");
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
        setResetError(data.error || "Could not issue a temporary PIN.");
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
        setManagerResetError(data.error || "Could not create a new manager code.");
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
    setPhone("");
    setConfirmPhone("");
    setNetwork("");
    setContact("");
    setStep("idle");
    setError("");
    setPlanMessage("");
    setPlanError(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-3 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
      <DesktopSidebar active="program" />
      <AppHeader backHref="/" />

      <DesktopPageIntro
        eyebrow="Card setup"
        title="Set up a vendor card"
        description="Create a vendor, hand over their one-time PIN and write the payment link to an NFC card."
      />

      <section className="mt-4 xl:hidden">
        <h1 className="text-2xl font-bold">Set up a vendor card</h1>
      </section>

      <div className="xl:mt-10 xl:grid xl:grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)] xl:items-start xl:gap-8">
        <div>
      {!vendor && (
        <form
          onSubmit={createVendor}
          className="mt-4 flex flex-col gap-2 rounded-ui border border-line p-4 xl:p-7"
        >
          <label className="block">
            <span className="text-sm font-bold">Staff passcode</span>
            <PasswordInput
              showLabel="Show passcode"
              hideLabel="Hide passcode"
              className="!px-3 !py-2 !text-base"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Shop name</span>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kumasi Mart"
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Username</span>
            <span className="mt-1 block text-sm text-muted">Letters, numbers, dot and underscore. Staff use this to sign in.</span>
            <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="kumasi-mart" autoCapitalize="none" autoCorrect="off" autoComplete="username" />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Temporary password</span>
            <span className="mt-1 block text-sm text-muted">The manager will replace this the first time they open manager access.</span>
            <PasswordInput className="!px-3 !py-2 !text-base" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Vendor&rsquo;s MoMo number (where they get paid)</span>
            <input
              className={inputClass}
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              inputMode="tel"
              placeholder="0241234567"
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Type the MoMo number again</span>
            <input
              className={inputClass}
              value={confirmPhone}
              onChange={(e) => setConfirmPhone(e.target.value)}
              inputMode="tel"
              autoComplete="off"
            />
          </label>
          <fieldset>
            <legend className="text-sm font-bold">Network</legend>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {Object.entries(NETWORKS).map(([key]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={network === key}
                  onClick={() => setNetwork(key)}
                  className={`relative flex min-h-10 items-center justify-center gap-2 rounded-ui px-2 py-2 text-sm font-bold ${
                    network === key ? "border-2 border-brand" : "border border-line"
                  }`}
                >
                  {network === key && (
                    <CheckIcon className="absolute right-1 top-1 h-4 w-4 text-brand" />
                  )}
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
          </fieldset>
          <label className="block">
            <span className="text-sm font-bold">
              Vendor&apos;s personal phone number (optional)
            </span>
            <span className="mt-1 block text-sm text-muted">
              Used to confirm their identity if they forget their PIN.
            </span>
            <input
              className={inputClass}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              inputMode="tel"
              autoComplete="off"
            />
          </label>
          {error && (
            <p className="flex items-start gap-2 text-danger">
              <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !passcode || !name.trim() || !phone || !confirmPhone || !network}
            className="h-12 rounded-ui bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted xl:h-14"
          >
            {busy ? "Creating..." : "Create vendor"}
          </button>
        </form>
      )}

      {vendor && (
        <div className="mt-6 flex flex-col gap-4 xl:mt-0">
          <div className="rounded-ui border border-gold bg-soft p-5">
            <p className="text-sm font-bold uppercase tracking-wide text-gold">Give these to everyone at the shop</p>
            <p className="mt-2 text-xl font-bold">{vendor.name}</p>
            <p className="mt-4 text-sm font-bold text-muted">Vendor code</p>
            <p className="break-all text-lg font-bold">{vendor.slug}</p>
            <p className="mt-4 text-sm font-bold text-muted">Temporary shop PIN</p>
            <p className="text-3xl font-bold tracking-widest">{vendor.pin}</p>
          </div>

          <div className="rounded-ui border border-line p-5">
            <p className="text-lg font-bold">Give this ONLY to the manager</p>
            <p className="mt-4 text-sm font-bold text-muted">Manager code</p>
            <p className="text-3xl font-bold tracking-widest">{vendor.managerCode}</p>
            <p className="mt-3 text-sm text-muted">
              Shown once. The manager will choose their own code and a new shop PIN the first time they sign in as manager.
            </p>
          </div>

          <div className="rounded-ui border border-line p-5">
            <p className="text-lg font-bold">Payout account</p>
            {vendor.payoutName ? (
              <>
                <p className="mt-1 text-lg">{vendor.payoutName}</p>
                <p className="mt-1 text-sm text-muted">
                  This is the name Paystack found for that number. Check that it matches the
                  vendor. If it doesn&rsquo;t, the number is wrong.
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">
                Paystack did not return an account name, so the number could not be
                checked. Confirm it with the vendor.
              </p>
            )}
          </div>

          <div className="rounded-ui border border-line p-5">
            <p className="text-lg font-bold">Plan</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => updatePlan("free")}
                disabled={planBusy}
                className="h-10 rounded-ui border border-line px-4 font-bold hover:bg-soft disabled:text-muted"
              >
                Set Free
              </button>
              <button
                type="button"
                onClick={() => updatePlan("premium")}
                disabled={planBusy}
                className="h-10 rounded-ui border border-line px-4 font-bold hover:bg-soft disabled:text-muted"
              >
                Set Premium
              </button>
            </div>
            {planMessage && (
              <p className={`mt-2 text-sm ${planError ? "text-danger" : "text-muted"}`}>
                {planMessage}
              </p>
            )}
          </div>

          <div className="rounded-ui border border-line p-5">
            <p className="text-lg font-bold">Link for the card</p>
            <p className="mt-1 break-all text-muted">{vendor.url}</p>
          </div>

          {isLocal && (
            <p className="rounded-ui border border-gold p-4 text-sm">
              This link points to your computer (localhost), so a card written now won&rsquo;t
              work on anyone else&rsquo;s phone. Write real cards from the deployed website.
            </p>
          )}

          {step === "idle" && (
            <button
              type="button"
              onClick={write}
              className="h-14 rounded-ui bg-brand px-5 text-lg font-bold text-white hover:bg-brand-dark"
            >
              Write to a card
            </button>
          )}

          {(step === "writing" || step === "locking") && (
            <div className="flex flex-col gap-2">
              <p className="rounded-ui border border-line bg-soft p-4">
                Hold the card against the back of this phone.
              </p>
              <button
                type="button"
                onClick={cancel}
                className="h-12 rounded-ui border border-line px-5 font-bold hover:bg-soft"
              >
                Cancel
              </button>
            </div>
          )}

          {step === "written" && (
            <div className="flex flex-col gap-3">
              <p className="flex items-center gap-2 rounded-ui border border-brand bg-soft p-4 font-bold text-brand">
                <CheckIcon className="h-5 w-5 shrink-0" />
                Link written to the card.
              </p>
              <button
                type="button"
                onClick={lock}
                className="h-14 rounded-ui border border-line px-5 font-bold hover:bg-soft"
              >
                Lock the card (cannot be undone)
              </button>
              <p className="text-sm text-muted">
                Locking stops anyone from overwriting the card. Test that the link opens
                correctly before you lock.
              </p>
            </div>
          )}

          {step === "locked" && (
            <p className="flex items-center gap-2 rounded-ui border border-brand bg-soft p-4 font-bold text-brand">
              <CheckIcon className="h-5 w-5 shrink-0" />
              Card locked. It can no longer be changed.
            </p>
          )}

          {error && (
            <p className="flex items-start gap-2 text-danger">
              <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={another}
            className="h-14 rounded-ui border border-line px-5 font-bold hover:bg-soft"
          >
            Set up another vendor
          </button>
        </div>
      )}
        </div>

        <section className="mt-6 rounded-2xl border border-line p-5 xl:mt-0 xl:p-7">
          <h2 className="text-lg font-bold">PIN reset requests</h2>
        <button
          type="button"
          onClick={loadPinResets}
          disabled={resetLoading || !passcode.trim()}
          className="mt-4 h-12 w-full rounded-ui bg-brand px-4 font-bold text-white disabled:bg-line disabled:text-muted"
        >
          {resetLoading ? "Loading..." : "Load requests"}
        </button>
        {resetError && <p className="mt-3 text-sm text-danger">{resetError}</p>}

        {issuedPin && (
          <div className="mt-4 rounded-2xl border border-line p-4">
            <p className="font-bold">Temporary PIN for {issuedPin.slug}</p>
            <p className="mt-2 text-3xl font-bold tracking-widest">{issuedPin.pin}</p>
            <p className="mt-3 text-sm text-muted">
              Give this temporary PIN to the vendor only after you have confirmed their
              identity. It is shown once. They must choose their own PIN at their next
              sign-in.
            </p>
          </div>
        )}

        {resetRequestsLoaded && resetRequests.length === 0 && (
          <p className="mt-4 text-sm text-muted">No pending PIN reset requests.</p>
        )}
        {resetRequests.length > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            {resetRequests.map((reset) => (
              <article
                key={reset.id}
                className="rounded-2xl border border-line p-4"
              >
                <p className="font-bold">{reset.name}</p>
                <p className="mt-1 text-sm text-muted">Vendor code: {reset.slug}</p>
                <p className="mt-2 text-sm">
                  Recovery type: {reset.recoveryType || "Not set"}
                </p>
                <p className="break-all text-sm">
                  Recovery contact: {reset.recoveryContact || "Not set"}
                </p>
                <p className="mt-2 text-sm text-muted">
                  Requested: {resetRequestDate(reset.createdAt)}
                </p>
                <button
                  type="button"
                  onClick={() => issueTemporaryPin(reset)}
                  disabled={Boolean(issuingResetId)}
                  className="mt-4 h-12 w-full rounded-ui border border-line px-4 font-bold disabled:text-muted"
                >
                  {issuingResetId === reset.id ? "Issuing..." : "Issue temporary PIN"}
                </button>
              </article>
            ))}
          </div>
        )}
        <section className="mt-6 border-t border-line pt-6">
          <h2 className="text-lg font-bold">Manager code reset</h2>
          <form onSubmit={resetManagerCode} className="mt-4 flex flex-col gap-3">
            <label className="block">
              <span className="text-sm font-bold">Vendor code</span>
              <input
                className={inputClass}
                value={managerResetSlug}
                onChange={(event) => setManagerResetSlug(event.target.value)}
                autoComplete="off"
              />
            </label>
            {managerResetError && <p className="text-sm text-danger">{managerResetError}</p>}
            <button
              type="submit"
              disabled={managerResetBusy || !passcode.trim() || !managerResetSlug.trim()}
              className="h-12 rounded-ui bg-brand px-4 font-bold text-white disabled:bg-line disabled:text-muted"
            >
              {managerResetBusy ? "Creating..." : "Create new manager code"}
            </button>
          </form>
          {issuedManagerCode && (
            <div className="mt-4 rounded-2xl border border-line p-4">
              <p className="font-bold">New manager code for {issuedManagerCode.name}</p>
              <p className="mt-2 text-3xl font-bold tracking-widest">{issuedManagerCode.code}</p>
              <p className="mt-3 text-sm text-muted">
                Shown once. Give it only to the manager.
              </p>
            </div>
          )}
        </section>
        </section>
      </div>
    </main>
  );
}
