"use client";

import { useRouter } from "next/navigation";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import {
  BackIcon,
  CheckIcon,
  MailIcon,
  PhoneIcon,
} from "@/components/Icons";
import { SUPPORT } from "@/lib/support";

export default function HelpPage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1 self-start text-sm font-bold text-muted"
      >
        <BackIcon className="h-5 w-5" />
        Back
      </button>

      <h1 className="mt-8 text-2xl font-bold">Help</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Having a problem with the app? Call us or send an email and we will help you.
      </p>

      <section className="mt-6 rounded-2xl border border-line p-5">
        <h2 className="text-lg font-bold">Call us</h2>
        <div className="mt-3 flex flex-col gap-3">
          {SUPPORT.phones.map(({ label, tel }) => (
            <a
              key={tel}
              href={`tel:${tel}`}
              className="flex w-full items-center gap-3 rounded-2xl border border-line p-4"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                <PhoneIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-bold">{label}</span>
                <span className="block text-sm text-muted">Tap to call</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-line p-5">
        <h2 className="text-lg font-bold">Email us</h2>
        <a
          href={`mailto:${SUPPORT.email}?subject=SoftPOS%20help`}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-line p-4"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
            <MailIcon className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-bold">{SUPPORT.email}</span>
            <span className="block text-sm text-muted">Tap to send an email</span>
          </span>
        </a>
      </section>

      <p className="mt-auto pt-6 text-sm text-muted">
        When you contact us, tell us your shop name. Never share your PIN with anyone,
        even with us.
      </p>
    </main>
  );
}
