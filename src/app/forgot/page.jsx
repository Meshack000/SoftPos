"use client";

import { useState } from "react";
import Link from "next/link";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import { BackIcon, CheckIcon, MailIcon } from "@/components/Icons";

const inputClass =
  "mt-1 w-full rounded-ui border border-line bg-white px-4 py-3 xl:py-4";

export default function ForgotPinPage() {
  const [slug, setSlug] = useState("");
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
        body: JSON.stringify({ slug, contact }),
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
      <Link
        href="/terminal"
        className="inline-flex items-center gap-1 self-start text-sm font-bold text-muted xl:hidden"
      >
        <BackIcon className="h-5 w-5" />
        Back
      </Link>

      <DesktopPageIntro
        eyebrow="Account recovery"
        title="Forgot your PIN?"
        description="Tell us your vendor code and the recovery contact you saved. We will verify your identity before issuing a new PIN."
      />

      <div className="xl:mt-10 xl:grid xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:items-start xl:gap-8">
        <section className="mt-10 rounded-2xl border border-line p-5 xl:mt-0 xl:p-8">
        <h1 className="text-2xl font-bold">Forgot your PIN?</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Enter your vendor code and the email or phone number you saved as your
          recovery contact. Our team will contact you to confirm it is you.
        </p>

        {message ? (
          <div className="mt-6 rounded-2xl border border-line p-5">
            <p className="text-sm leading-relaxed">{message}</p>
            <Link
              href="/terminal"
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-ui bg-brand px-4 font-bold text-white"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <label className="block">
              <span className="font-bold">Vendor code</span>
              <input
                className={inputClass}
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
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
              disabled={busy || !slug.trim() || !contact.trim()}
              className="h-14 rounded-ui bg-brand px-5 text-lg font-bold text-white disabled:bg-line disabled:text-muted"
            >
              {busy ? "Sending..." : "Send request"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
