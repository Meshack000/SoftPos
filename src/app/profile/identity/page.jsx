"use client";

import { useEffect, useRef, useState } from "react";
import BackButton from "@/components/BackButton";
import PasswordInput from "@/components/PasswordInput";
import RoleSwitch from "@/components/RoleSwitch";
import useVendorSession from "@/lib/useVendorSession";
import { AlertCircleIcon } from "@/components/Icons";

export default function IdentityPage() {
  const session = useVendorSession("manager");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [nameStatus, setNameStatus] = useState({ remaining: 2, nextAt: null });
  const [usernameStatus, setUsernameStatus] = useState({ remaining: 2, nextAt: null });
  const [editing, setEditing] = useState(null);
  const [value, setValue] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dialog, setDialog] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const firstControl = useRef(null);

  async function load() {
    if (!session.ready) return;
    const res = await session.authFetch("/api/vendor/identity", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setName(data.name || "");
      setUsername(data.username || "");
      setNameStatus(data.nameStatus);
      setUsernameStatus(data.usernameStatus);
    }
  }

  useEffect(() => { load(); }, [session.ready]);
  useEffect(() => {
    if (!dialog) return;
    firstControl.current?.focus();
    function escape(event) { if (event.key === "Escape") setDialog(false); }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [dialog]);

  if (!session.ready) return null;

  function openEdit(kind) {
    setEditing(kind);
    setValue(kind === "name" ? name : username);
    setPin("");
    setError("");
    setSuccess("");
  }

  function dateLabel(nextAt) {
    return nextAt ? new Date(nextAt).toLocaleDateString() : "";
  }

  async function confirm() {
    setError("");
    const res = await session.authFetch("/api/vendor/identity", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: editing, value, pin, acknowledged: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Could not save this change."); return; }
    setName(data.name || name);
    setUsername(data.username || username);
    setNameStatus(data.nameStatus);
    setUsernameStatus(data.usernameStatus);
    setDialog(false);
    setEditing(null);
    setSuccess("Change saved.");
  }

  function continueToWarning(event) {
    event.preventDefault();
    setError("");
    setAcknowledged(false);
    setDialog(true);
  }

  const status = editing === "name" ? nameStatus : usernameStatus;
  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/profile" />
        <RoleSwitch />
      </div>
      <h1 className="text-2xl font-bold">Shop name and username</h1>
      <div className="mt-6 flex flex-col gap-4">
        {[
          ["name", "Shop name", name, nameStatus],
          ["username", "Username", username ? `@${username}` : "", usernameStatus],
        ].map(([kind, label, current, kindStatus]) => (
          <section key={kind} className="rounded-2xl border border-line p-5">
            <h2 className="font-bold">{label}</h2>
            <p className="mt-2 font-bold">{current}</p>
            <p className="mt-2 text-sm text-muted">{kindStatus.remaining} of 2 changes left in 30 days</p>
            {kindStatus.remaining === 0 && <p className="mt-1 text-sm text-muted">Available again on {dateLabel(kindStatus.nextAt)}</p>}
            <button type="button" disabled={kindStatus.remaining === 0} onClick={() => openEdit(kind)} className="mt-4 h-12 w-full rounded-2xl border border-line font-bold disabled:text-muted">
              Change
            </button>
          </section>
        ))}
      </div>

      {editing && (
        <form onSubmit={continueToWarning} className="mt-6 rounded-2xl border border-line p-5">
          <h2 className="font-bold">{editing === "name" ? "New shop name" : "New username"}</h2>
          <input className="mt-3 w-full rounded-2xl border border-line px-4 py-3" value={value} onChange={(event) => setValue(event.target.value)} />
          <label className="mt-4 block"><span className="font-bold">Manager PIN</span><PasswordInput inputMode="numeric" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value)} /></label>
          {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          {success && <p className="mt-3 text-sm font-bold text-brand">{success}</p>}
          <button type="submit" className="mt-4 h-12 w-full rounded-2xl bg-brand font-bold text-on-brand">Continue</button>
        </form>
      )}

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2"><AlertCircleIcon className="h-5 w-5 text-danger" /><h2 className="text-xl font-bold">Be careful</h2></div>
            <p className="mt-4 text-sm leading-relaxed">
              {editing === "name"
                ? `Customers will see "${value}" on the payment page and in receipts. You can only change your shop name 2 times every 30 days. You have ${status.remaining} left. This cannot be undone.`
                : `Your staff must sign in with "${value}" from now on. You can only change your username 2 times every 30 days. You have ${status.remaining} left. Your card keeps working.`}
            </p>
            <label className="mt-5 flex items-center gap-3"><input ref={firstControl} type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /><span>I understand</span></label>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDialog(false)} className="h-12 rounded-2xl border border-line font-bold">Cancel</button>
              <button type="button" disabled={!acknowledged} onClick={confirm} className="h-12 rounded-2xl bg-brand font-bold text-on-brand disabled:bg-line disabled:text-muted">Yes, change it</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
