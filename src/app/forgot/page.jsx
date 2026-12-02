"use client";

import { useState } from "react";
import Link from "next/link";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import ThemeToggle from "@/components/ThemeToggle";
import { BackIcon, CheckIcon, MailIcon } from "@/components/Icons";

const inputClass =
  "mt-1 w-full rounded-ui border border-line bg-surface px-4 py-3 xl:py-4";

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/vendor/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send your request.");
        return;
      }
      setMessage(data.message);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
      <DesktopSidebar active="terminal" />
      <div className="flex items-center justify-between xl:hidden">
        <Link
          href="/terminal"
          className="inline-flex items-center gap-1 self-start text-sm font-bold text-muted"
        >
          <BackIcon className="h-5 w-5" />
          Back
        </Link>
        <ThemeToggle />
      </div>

      <DesktopPageIntro
        eyebrow="Account recovery"
        title="Forgot your password?"
        description="Tell us your username and the recovery contact you saved. We will verify your identity before issuing a new password."
      />

      <div className="xl:mt-10 xl:grid xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:items-start xl:gap-8">
        <section className="mt-10 rounded-2xl border border-line p-5 xl:mt-0 xl:p-8">
        <h1 className="text-2xl font-bold">Forgot your password?</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Enter your username and the email or phone number you saved as your
          recovery contact. Our team will contact you to confirm it is you.
        </p>

        {message ? (
          <div className="mt-6 rounded-2xl border border-line p-5">
            <p className="text-sm leading-relaxed">{message}</p>
            <Link
              href="/terminal"
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-ui bg-brand px-4 font-bold text-on-brand"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <label className="block">
              <span className="font-bold">Username</span>
              <input
                className={inputClass}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoCapitalize="none"
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="font-bold">Email or phone number</span>
              <input
                className={inputClass}
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                autoComplete="off"
              />
            </label>
            {error && <p className="text-sm text-danger">{error}</p>}
            <button
              type="submit"
              disabled={busy || !username.trim() || !contact.trim()}
              className="h-14 rounded-ui bg-brand px-5 text-lg font-bold text-on-brand disabled:bg-line disabled:text-muted"
            >
              {busy ? "Sending..." : "Send request"}
            </button>
          </form>
        )}
        </section>

        <aside className="hidden xl:block xl:rounded-2xl xl:border xl:border-line xl:bg-surface xl:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            What happens next
          </p>
          <h2 className="mt-3 text-2xl font-bold">We keep your shop safe</h2>
          <ol className="mt-7 flex flex-col gap-5">
            {[
              "You send your username and recovery contact",
              "Our team checks the details with you",
              "A temporary password is issued for you to change",
            ].map((item, index) => (
              <li key={item} className="flex items-start gap-3 text-muted">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-soft text-sm font-bold text-brand">
                  {index + 1}
                </span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex items-start gap-3 rounded-xl bg-soft p-4">
            <MailIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <p className="text-sm leading-relaxed text-muted">
              Never share your password with anyone, including our support team.
            </p>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm font-bold text-brand">
            <CheckIcon className="h-4 w-4" />
            No card machine required
          </p>
        </aside>
      </div>
    </main>
  );
}
