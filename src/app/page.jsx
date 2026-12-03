import Link from "next/link";
import AutoResume from "@/components/AutoResume";
import PublicSiteShell, { BusinessContactDetails } from "@/components/PublicSiteShell";
import { BUSINESS } from "@/lib/business";

export const metadata = {
  title: "vendor Pay | Mobile money payments for shops in Ghana",
  description:
    "vendor Pay helps shops and market vendors in Ghana accept mobile money payments with a tap.",
};

const steps = [
  "The shop gets a vendor Pay card with a link on it.",
  "The customer taps the card with their phone, enters the amount and their MoMo number.",
  "They approve the prompt on their phone with their MoMo PIN, and the money is paid out to the shop's own mobile money number.",
];

export default function Home() {
  return (
    <PublicSiteShell aboutHref="#about">
      <main className="space-y-12 pb-4">
        <section className="vp-hero rounded-3xl bg-brand px-6 py-10 text-white shadow-lg sm:px-12 sm:py-14">
          <div className="max-w-3xl">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.16em] text-white/80">
              Mobile money for everyday business
            </p>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
              Accept mobile money payments with a tap
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
              vendor Pay lets shops and market vendors in Ghana get paid by mobile money. The
              customer taps the shop&apos;s NFC card or opens its link, enters the amount, and
              approves on their phone with their MoMo PIN. No card machine and no app for the
              customer.
            </p>
            <Link
              className="vp-btn-light mt-7 inline-flex items-center justify-center rounded-full bg-white px-6 py-3 font-bold text-brand transition hover:bg-white/90"
              href="/get-started"
            >
              Contact us
            </Link>
          </div>
        </section>

        <section aria-labelledby="how-it-works">
          <h2 className="text-2xl font-extrabold sm:text-3xl" id="how-it-works">
            How it works
          </h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li
                className="vp-card flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm"
                key={step}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
                  {index + 1}
                </span>
                <p className="pt-1 leading-relaxed text-muted">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <article className="vp-card rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="text-xl font-extrabold">Who it is for</h2>
            <p className="mt-3 leading-relaxed text-muted">
              Shops, market traders and small businesses that accept mobile money.
            </p>
          </article>
          <article className="vp-card rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="text-xl font-extrabold">What the shop gets</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              <li>A business dashboard with transactions and daily totals.</li>
              <li>Separate manager and staff access.</li>
              <li>Security features: sign-in lockout, automatic sign-out and manager PIN.</li>
            </ul>
          </article>
        </section>

        <section className="vp-card rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold">Payments and safety</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">
            Payments are processed by Paystack. We never see or store a customer&apos;s MoMo PIN;
            it is entered on the customer&apos;s own phone.
          </p>
          <p className="mt-3 font-semibold">Fees: please contact us for current pricing.</p>
        </section>

        <section
          aria-labelledby="about-heading"
          className="vp-card rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
          id="about"
        >
          <h2 className="text-xl font-extrabold" id="about-heading">
            About
          </h2>
          {(BUSINESS.operator || BUSINESS.location) && (
            <p className="mt-3 leading-relaxed text-muted">
              {BUSINESS.operator && <>Operated by {BUSINESS.operator}</>}
              {BUSINESS.operator && BUSINESS.location && ", "}
              {BUSINESS.location && BUSINESS.location}
              {(BUSINESS.operator || BUSINESS.location) && "."}
            </p>
          )}
          <BusinessContactDetails className="mt-4 flex flex-col gap-3 text-sm text-muted" />
        </section>
      </main>
      <AutoResume />
    </PublicSiteShell>
  );
}
